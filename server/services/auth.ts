import bcrypt from "bcrypt";
import crypto from "crypto";
import { db } from "../db";
import { distributors, sessions } from "@shared/schema";
import { eq, and, gt } from "drizzle-orm";
import { setCachedSession, deleteCachedSession } from './session-cache';
import logger from '../utils/logger';

const log = logger.child({ module: 'auth-service' });

const SALT_ROUNDS = 12;
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MINUTES = 30;

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function generateSessionToken(): string {
  return crypto.randomBytes(48).toString("hex");
}

export function generateResetToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

export interface LoginResult {
  success: boolean;
  error?: string;
  distributor?: any;
  requiresTwoFactor?: boolean;
  isLocked?: boolean;
  lockoutMinutesRemaining?: number;
}

const DUMMY_HASH = "$2b$12$LJ3m4ys3Lk0TSwHilQidoexmPu2sPN.rs/bMO.SAkNJiRjhSq6pAe";

export async function authenticateWithPassword(email: string, password: string): Promise<LoginResult> {
  try {
    const [distributor] = await db
      .select()
      .from(distributors)
      .where(eq(distributors.email, email.toLowerCase().trim()))
      .limit(1);

    if (!distributor) {
      await bcrypt.compare(password, DUMMY_HASH);
      return { success: false, error: "Credenciales inválidas" };
    }

    if (distributor.lockedUntil && new Date(distributor.lockedUntil) > new Date()) {
      await bcrypt.compare(password, DUMMY_HASH);
      return {
        success: false,
        error: "Credenciales inválidas",
      };
    }

    if (!distributor.passwordHash) {
      await bcrypt.compare(password, DUMMY_HASH);
      return { success: false, error: "Credenciales inválidas" };
    }

    const isValid = await verifyPassword(password, distributor.passwordHash);

    if (!isValid) {
      const newAttempts = (distributor.failedLoginAttempts || 0) + 1;
      const updateData: any = { failedLoginAttempts: newAttempts };

      if (newAttempts >= MAX_FAILED_ATTEMPTS) {
        updateData.lockedUntil = new Date(Date.now() + LOCKOUT_MINUTES * 60 * 1000);
      }

      await db.update(distributors).set(updateData).where(eq(distributors.id, distributor.id));

      return { success: false, error: "Credenciales inválidas" };
    }

    if (distributor.status !== "active") {
      return { success: false, error: "Credenciales inválidas" };
    }

    await db.update(distributors).set({
      failedLoginAttempts: 0,
      lockedUntil: null,
      lastLoginAt: new Date(),
    }).where(eq(distributors.id, distributor.id));

    if (distributor.twoFactorEnabled) {
      return { success: true, requiresTwoFactor: true, distributor };
    }

    return { success: true, distributor };
  } catch (error) {
    log.error({ err: error }, 'Auth error');
    return { success: false, error: "Error de autenticación" };
  }
}

export async function createAuthSession(
  distributorId: string,
  options: { rememberMe?: boolean; userAgent?: string; ipAddress?: string } = {}
): Promise<string> {
  const token = generateSessionToken();
  const expiryDays = options.rememberMe ? 30 : 1;
  const expiresAt = new Date(Date.now() + expiryDays * 24 * 60 * 60 * 1000);

  const [inserted] = await db.insert(sessions).values({
    distributorId,
    token,
    expiresAt,
    rememberMe: options.rememberMe || false,
    userAgent: options.userAgent || null,
    ipAddress: options.ipAddress || null,
    lastActivityAt: new Date(),
  }).returning({ id: sessions.id });

  const [dist] = await db.select({ role: distributors.role })
    .from(distributors)
    .where(eq(distributors.id, distributorId))
    .limit(1);

  await setCachedSession(token, {
    id: inserted.id,
    distributorId,
    role: dist?.role || 'distribuidor',
    lastActivityAt: new Date().toISOString(),
    expiresAt: expiresAt.toISOString(),
  });

  return token;
}

export async function invalidateSession(token: string): Promise<void> {
  await deleteCachedSession(token);
  await db.delete(sessions).where(eq(sessions.token, token));
}

export async function initiatePasswordReset(email: string) {
  const [distributor] = await db
    .select()
    .from(distributors)
    .where(eq(distributors.email, email.toLowerCase().trim()))
    .limit(1);

  if (!distributor || distributor.status !== "active") {
    return { success: true };
  }

  const token = generateResetToken();
  const expires = new Date(Date.now() + 24 * 60 * 60 * 1000);

  await db.update(distributors).set({
    passwordResetToken: token,
    passwordResetExpires: expires,
  }).where(eq(distributors.id, distributor.id));

  return { success: true, token, distributorId: distributor.id };
}

export async function completePasswordReset(token: string, newPassword: string) {
  const [distributor] = await db
    .select()
    .from(distributors)
    .where(and(
      eq(distributors.passwordResetToken, token),
      gt(distributors.passwordResetExpires, new Date())
    ))
    .limit(1);

  if (!distributor) {
    return { success: false, error: "Token inválido o expirado" };
  }

  const passwordHash = await hashPassword(newPassword);

  await db.update(distributors).set({
    passwordHash,
    passwordChangedAt: new Date(),
    passwordResetToken: null,
    passwordResetExpires: null,
    failedLoginAttempts: 0,
    lockedUntil: null,
  }).where(eq(distributors.id, distributor.id));

  return { success: true };
}

export async function changePassword(distributorId: string, currentPassword: string, newPassword: string) {
  const [distributor] = await db
    .select()
    .from(distributors)
    .where(eq(distributors.id, distributorId))
    .limit(1);

  if (!distributor) {
    return { success: false, error: "Usuario no encontrado" };
  }

  if (distributor.passwordHash) {
    const isValid = await verifyPassword(currentPassword, distributor.passwordHash);
    if (!isValid) {
      return { success: false, error: "Contraseña actual incorrecta" };
    }
  }

  const passwordHash = await hashPassword(newPassword);

  await db.update(distributors).set({
    passwordHash,
    passwordChangedAt: new Date(),
    failedLoginAttempts: 0,
    lockedUntil: null,
  }).where(eq(distributors.id, distributor.id));

  return { success: true };
}
