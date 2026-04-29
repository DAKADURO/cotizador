import { db } from "../db";
import { verificationCodes, distributors, BUSINESS_CONFIG } from "@shared/schema";
import { eq, and, gt, desc, sql } from "drizzle-orm";
import crypto from "crypto";
import { logger } from "../lib/logger";

// Security: Hash OTP codes before storing (protects against DB dump attacks)
function hashOtp(code: string): string {
  return crypto.createHash("sha256").update(code).digest("hex");
}

// Security: Constant-time comparison to prevent timing attacks
function safeCompareOtp(storedHash: string, inputCode: string): boolean {
  const inputHash = hashOtp(inputCode);
  const a = Buffer.from(storedHash, "utf8");
  const b = Buffer.from(inputHash, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

import { Resend } from "resend";

// Resend integration using Replit connector
let connectionSettings: any;

async function getResendCredentials() {
  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
  const xReplitToken = process.env.REPL_IDENTITY 
    ? 'repl ' + process.env.REPL_IDENTITY 
    : process.env.WEB_REPL_RENEWAL 
    ? 'depl ' + process.env.WEB_REPL_RENEWAL 
    : null;

  if (!xReplitToken) {
    throw new Error('X_REPLIT_TOKEN not found for repl/depl');
  }

  connectionSettings = await fetch(
    'https://' + hostname + '/api/v2/connection?include_secrets=true&connector_names=resend',
    {
      headers: {
        'Accept': 'application/json',
        'X_REPLIT_TOKEN': xReplitToken
      }
    }
  ).then(res => res.json()).then(data => data.items?.[0]);

  if (!connectionSettings || (!connectionSettings.settings.api_key)) {
    throw new Error('Resend not connected');
  }
  return {
    apiKey: connectionSettings.settings.api_key, 
    fromEmail: connectionSettings.settings.from_email
  };
}

async function getResendClient() {
  const { apiKey, fromEmail } = await getResendCredentials();
  return {
    client: new Resend(apiKey),
    fromEmail
  };
}

const otpRequestLimits = new Map<string, { count: number; resetAt: number }>();
const OTP_RATE_LIMIT_WINDOW_MS = 60 * 1000;
const OTP_RATE_LIMIT_MAX_REQUESTS = 3;

export function checkOtpRateLimit(email: string): { allowed: boolean; waitSeconds?: number } {
  const key = email.toLowerCase();
  const now = Date.now();
  const limit = otpRequestLimits.get(key);

  if (!limit || now > limit.resetAt) {
    otpRequestLimits.set(key, { count: 1, resetAt: now + OTP_RATE_LIMIT_WINDOW_MS });
    return { allowed: true };
  }

  if (limit.count >= OTP_RATE_LIMIT_MAX_REQUESTS) {
    const waitSeconds = Math.ceil((limit.resetAt - now) / 1000);
    return { allowed: false, waitSeconds };
  }

  limit.count++;
  return { allowed: true };
}

export function generateOtpCode(): string {
  return crypto.randomInt(100000, 999999).toString();
}

export async function createOtpCode(
  distributorId: string,
  type: "registration" | "login",
  channel: "email" | "whatsapp",
  destination: string
): Promise<string> {
  const code = generateOtpCode();
  const expiresAt = new Date(
    Date.now() + BUSINESS_CONFIG.OTP_EXPIRY_MINUTES * 60 * 1000
  );

  await db.insert(verificationCodes).values({
    distributorId,
    code: hashOtp(code), // Security: almacenar hash, nunca texto plano
    type,
    channel,
    destination,
    expiresAt,
    used: false,
    attempts: 0,
  });

  return code;
}

export async function verifyOtpCode(
  email: string,
  code: string
): Promise<{ success: boolean; error?: string; distributorId?: string }> {
  const [distributor] = await db
    .select()
    .from(distributors)
    .where(eq(distributors.email, email.toLowerCase()))
    .limit(1);

  if (!distributor) {
    return { success: false, error: "Usuario no encontrado" };
  }

  const [verificationCode] = await db
    .select()
    .from(verificationCodes)
    .where(
      and(
        eq(verificationCodes.distributorId, distributor.id),
        eq(verificationCodes.used, false),
        gt(verificationCodes.expiresAt, new Date())
      )
    )
    .orderBy(desc(verificationCodes.createdAt))
    .limit(1);

  if (!verificationCode) {
    return { success: false, error: "Código expirado o no encontrado" };
  }

  if (verificationCode.attempts! >= BUSINESS_CONFIG.OTP_MAX_ATTEMPTS) {
    return { success: false, error: "Demasiados intentos. Solicita un nuevo código." };
  }

  // Security: Constant-time comparison prevents timing attacks
  if (!safeCompareOtp(verificationCode.code!, code)) {
    await db
      .update(verificationCodes)
      .set({ attempts: (verificationCode.attempts || 0) + 1 })
      .where(eq(verificationCodes.id, verificationCode.id));

    const attemptsLeft = BUSINESS_CONFIG.OTP_MAX_ATTEMPTS - (verificationCode.attempts || 0) - 1;
    return {
      success: false,
      error: `Código incorrecto. ${attemptsLeft} intento(s) restante(s).`
    };
  }

  // Marcar como usado atómicamente (previene doble-uso en requests concurrentes)
  const [updated] = await db
    .update(verificationCodes)
    .set({ used: true })
    .where(and(eq(verificationCodes.id, verificationCode.id), eq(verificationCodes.used, false)))
    .returning();

  if (!updated) {
    return { success: false, error: "Código ya fue utilizado" };
  }

  return { success: true, distributorId: distributor.id };
}

export async function sendOtpEmail(email: string, code: string): Promise<boolean> {
  try {
    const { client, fromEmail } = await getResendClient();
    
    const result = await client.emails.send({
      from: "AIRpipe <contacto@airpipe.com.mx>",
      to: [email],
      subject: "Tu código de verificación AIRpipe",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background-color: #ffffff; padding: 30px; text-align: center;">
            <img src="https://res.cloudinary.com/dszmvj8zh/image/upload/v1769897981/AIRpipe_Logo.png" alt="AIRpipe" width="180" style="max-width:180px;height:auto;">
            <p style="color: #6b7280; font-size: 14px; margin: 10px 0 0;">Sistema de Cotizaciones B2B</p>
          </div>
          
          <div style="background-color: #f8fafc; border-radius: 8px; padding: 30px; text-align: center;">
            <h2 style="color: #334155; margin-top: 0;">Código de Verificación</h2>
            <p style="color: #64748b; margin-bottom: 20px;">
              Usa el siguiente código para iniciar sesión. Este código expira en ${BUSINESS_CONFIG.OTP_EXPIRY_MINUTES} minutos.
            </p>
            <div style="background-color: #0284c7; color: white; font-size: 32px; font-weight: bold; letter-spacing: 8px; padding: 15px 30px; border-radius: 8px; display: inline-block;">
              ${code}
            </div>
            <p style="color: #94a3b8; font-size: 14px; margin-top: 20px;">
              Si no solicitaste este código, puedes ignorar este correo.
            </p>
          </div>
          
          <div style="text-align: center; margin-top: 30px; color: #94a3b8; font-size: 12px;">
            <p>© ${new Date().getFullYear()} AIRpipe México. Todos los derechos reservados.</p>
            <p>www.airpipe.com.mx | contacto@airpipe.com.mx</p>
          </div>
        </div>
      `,
    });

    // OTP sent successfully — no PII en logs
    return true;
  } catch (error) {
    logger.error({ err: error, email }, "Error sending OTP email");
    return false;
  }
}

export async function sendOtpWhatsApp(phone: string, code: string): Promise<boolean> {
  // WhatsApp OTP placeholder — no loggear código real
  return true;
}
