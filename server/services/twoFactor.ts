import speakeasy from "speakeasy";
import QRCode from "qrcode";
import crypto from "crypto";
import { db } from "../db";
import { distributors } from "@shared/schema";
import { eq } from "drizzle-orm";
import { encrypt, decrypt, isEncryptionConfigured } from "../utils/encryption";
import { withTransaction } from "../utils/transaction";

const APP_NAME = "AIRpipe";

function encryptIfConfigured(value: string): string {
  if (isEncryptionConfigured()) {
    return encrypt(value);
  }
  return value;
}

function isEncryptedFormat(value: string): boolean {
  return value.includes(':') && value.split(':').length === 3;
}

function decryptIfNeeded(value: string): string {
  if (!isEncryptionConfigured()) return value;
  try {
    if (isEncryptedFormat(value)) {
      return decrypt(value);
    }
    return value;
  } catch {
    return value;
  }
}

export async function migrateUnencryptedSecrets(): Promise<{ migrated: number; total: number }> {
  if (!isEncryptionConfigured()) {
    return { migrated: 0, total: 0 };
  }

  const users = await db
    .select()
    .from(distributors)
    .where(eq(distributors.twoFactorEnabled, true));

  let migrated = 0;
  for (const user of users) {
    const updates: Record<string, string> = {};

    if (user.twoFactorSecret && !isEncryptedFormat(user.twoFactorSecret)) {
      updates.twoFactorSecret = encrypt(user.twoFactorSecret);
    }

    if (user.twoFactorBackupCodes && !isEncryptedFormat(user.twoFactorBackupCodes)) {
      updates.twoFactorBackupCodes = encrypt(user.twoFactorBackupCodes);
    }

    if (Object.keys(updates).length > 0) {
      await db
        .update(distributors)
        .set(updates)
        .where(eq(distributors.id, user.id));
      migrated++;
    }
  }

  return { migrated, total: users.length };
}

// Generar secreto para 2FA
export async function generate2FASecret(userId: string, userEmail: string) {
  const secret = speakeasy.generateSecret({
    name: `${APP_NAME} (${userEmail})`,
    length: 20,
  });

  // Generar QR code como data URL
  const qrCodeUrl = await QRCode.toDataURL(secret.otpauth_url!);

  await db
    .update(distributors)
    .set({ twoFactorSecret: encryptIfConfigured(secret.base32) })
    .where(eq(distributors.id, userId));

  return {
    secret: secret.base32,
    qrCode: qrCodeUrl,
    manualEntry: secret.base32,
  };
}

// Verificar código TOTP
export function verifyTOTP(secret: string, token: string): boolean {
  return speakeasy.totp.verify({
    secret,
    encoding: "base32",
    token,
    window: 1, // Permite 1 intervalo de diferencia (30 segundos antes/después)
  });
}

// Activar 2FA después de verificar código
export async function enable2FA(userId: string, token: string) {
  const [user] = await db
    .select()
    .from(distributors)
    .where(eq(distributors.id, userId))
    .limit(1);

  if (!user || !user.twoFactorSecret) {
    return { success: false, error: "No hay configuración 2FA pendiente" };
  }

  const decryptedSecret = decryptIfNeeded(user.twoFactorSecret);
  const isValid = verifyTOTP(decryptedSecret, token);

  if (!isValid) {
    return { success: false, error: "Código inválido" };
  }

  const backupCodes = generateBackupCodes();

  await withTransaction('enable-2fa', async (tx) => {
    await tx
      .update(distributors)
      .set({
        twoFactorEnabled: true,
        twoFactorBackupCodes: encryptIfConfigured(JSON.stringify(backupCodes)),
        updatedAt: new Date(),
      })
      .where(eq(distributors.id, userId));
  });

  return { success: true, backupCodes };
}

// Desactivar 2FA
export async function disable2FA(userId: string, token: string) {
  const [user] = await db
    .select()
    .from(distributors)
    .where(eq(distributors.id, userId))
    .limit(1);

  if (!user) {
    return { success: false, error: "Usuario no encontrado" };
  }

  if (!user.twoFactorEnabled) {
    return { success: false, error: "2FA no está activado" };
  }

  const decryptedSecret = user.twoFactorSecret ? decryptIfNeeded(user.twoFactorSecret) : null;
  const isValidToken = decryptedSecret && verifyTOTP(decryptedSecret, token);
  const isValidBackup = await verifyBackupCode(userId, token);

  if (!isValidToken && !isValidBackup) {
    return { success: false, error: "Código inválido" };
  }

  await withTransaction('disable-2fa', async (tx) => {
    await tx
      .update(distributors)
      .set({
        twoFactorEnabled: false,
        twoFactorSecret: null,
        twoFactorBackupCodes: null,
        updatedAt: new Date(),
      })
      .where(eq(distributors.id, userId));
  });

  return { success: true };
}

// Verificar 2FA durante login
export async function verify2FALogin(userId: string, token: string) {
  const [user] = await db
    .select()
    .from(distributors)
    .where(eq(distributors.id, userId))
    .limit(1);

  if (!user || !user.twoFactorEnabled || !user.twoFactorSecret) {
    return { success: false, error: "2FA no configurado" };
  }

  const decryptedSecret = decryptIfNeeded(user.twoFactorSecret);
  if (verifyTOTP(decryptedSecret, token)) {
    return { success: true };
  }

  // Intentar como código de respaldo
  if (await verifyBackupCode(userId, token)) {
    return { success: true, usedBackupCode: true };
  }

  return { success: false, error: "Código inválido" };
}

// Generar códigos de respaldo
function generateBackupCodes(count: number = 8): string[] {
  const codes: string[] = [];
  for (let i = 0; i < count; i++) {
    const code = crypto.randomBytes(4).toString("hex").toUpperCase();
    codes.push(`${code.slice(0, 4)}-${code.slice(4)}`);
  }
  return codes;
}

// Verificar y consumir código de respaldo
async function verifyBackupCode(userId: string, code: string): Promise<boolean> {
  const [user] = await db
    .select()
    .from(distributors)
    .where(eq(distributors.id, userId))
    .limit(1);

  if (!user || !user.twoFactorBackupCodes) {
    return false;
  }

  const decryptedCodes = decryptIfNeeded(user.twoFactorBackupCodes);
  const backupCodes: string[] = JSON.parse(decryptedCodes);
  const normalizedCode = code.toUpperCase().replace(/\s/g, "");
  const index = backupCodes.findIndex(
    (c) => c.replace("-", "") === normalizedCode.replace("-", "")
  );

  if (index === -1) {
    return false;
  }

  backupCodes.splice(index, 1);

  await db
    .update(distributors)
    .set({
      twoFactorBackupCodes: encryptIfConfigured(JSON.stringify(backupCodes)),
      updatedAt: new Date(),
    })
    .where(eq(distributors.id, userId));

  return true;
}

// Regenerar códigos de respaldo
export async function regenerateBackupCodes(userId: string) {
  const [user] = await db
    .select()
    .from(distributors)
    .where(eq(distributors.id, userId))
    .limit(1);

  if (!user || !user.twoFactorEnabled) {
    return { success: false, error: "2FA no está activado" };
  }

  const backupCodes = generateBackupCodes();

  await withTransaction('regenerate-backup-codes', async (tx) => {
    await tx
      .update(distributors)
      .set({
        twoFactorBackupCodes: encryptIfConfigured(JSON.stringify(backupCodes)),
        updatedAt: new Date(),
      })
      .where(eq(distributors.id, userId));
  });

  return { success: true, backupCodes };
}
