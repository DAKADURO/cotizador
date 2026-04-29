/**
 * Environment validation — fail fast at startup
 *
 * Si falta una variable crítica, el proceso muere INMEDIATAMENTE
 * con un mensaje claro en lugar de fallar en runtime con un error críptico.
 */
import { z } from "zod";

const envSchema = z.object({
  // Required — el app no puede funcionar sin estos
  DATABASE_URL: z.string().min(1, "DATABASE_URL es requerida"),

  // Required en producción
  RESEND_API_KEY: z.string().optional().default(""),

  // Opcionales con defaults sensatos
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.string().default("5000").transform(Number).pipe(z.number().int().positive()),

  // Security
  ALLOWED_ORIGINS: z.string().optional().default(""),
  BACKUP_ENCRYPTION_KEY: z.string().optional().default(""),

  // Session
  SESSION_EXPIRY_DAYS: z.string().optional().default("7").transform(Number),
});

export type Env = z.infer<typeof envSchema>;

let _env: Env | null = null;

export function validateEnv(): Env {
  const result = envSchema.safeParse(process.env);

  if (!result.success) {
    console.error("\n╔══════════════════════════════════════════╗");
    console.error("║  FATAL: Invalid environment variables    ║");
    console.error("╚══════════════════════════════════════════╝\n");

    for (const issue of result.error.issues) {
      console.error(`  ✗ ${issue.path.join(".")}: ${issue.message}`);
    }

    console.error("\nConfigure las variables en .env o en el entorno del sistema.\n");
    process.exit(1);
  }

  // Enterprise: En producción, variables críticas son OBLIGATORIAS
  // Un sistema enterprise no debe arrancar en estado degradado
  if (result.data.NODE_ENV === "production") {
    const missingCritical: string[] = [];

    if (!result.data.RESEND_API_KEY) {
      missingCritical.push("RESEND_API_KEY (requerida para envío de OTP)");
    }
    if (!result.data.BACKUP_ENCRYPTION_KEY) {
      missingCritical.push("BACKUP_ENCRYPTION_KEY (requerida para encriptar backups)");
    }
    if (!result.data.ALLOWED_ORIGINS) {
      console.warn("⚠ ALLOWED_ORIGINS no configurado — CORS deshabilitado (solo same-origin)");
    }

    if (missingCritical.length > 0) {
      console.error("\n╔══════════════════════════════════════════════════╗");
      console.error("║  FATAL: Missing REQUIRED production variables    ║");
      console.error("╚══════════════════════════════════════════════════╝\n");
      for (const v of missingCritical) {
        console.error(`  ✗ ${v}`);
      }
      console.error("\nEl sistema NO puede operar en producción sin estas variables.\n");
      process.exit(1);
    }
  }

  _env = result.data;
  return result.data;
}

export function getEnv(): Env {
  if (!_env) {
    return validateEnv();
  }
  return _env;
}
