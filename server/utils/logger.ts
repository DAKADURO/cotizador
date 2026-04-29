/**
 * Enterprise Structured Logger — Single Source of Truth
 *
 * JSON structured logging con Pino para Node.js production.
 * Cada línea de log es un JSON parseable por: ELK, Datadog, Grafana Loki, CloudWatch.
 *
 * Features:
 *   - PII redaction (cookies, passwords, tokens, OTPs)
 *   - Service metadata en cada línea (service, env, pid)
 *   - ISO 8601 timestamps para correlación cross-service
 *   - Request serializer (method, url, requestId, ip)
 *   - Pretty-print en dev, raw JSON en producción
 *
 * Uso:
 *   import { logger } from './utils/logger';    // from server/
 *   import { logger } from '../lib/logger';     // from routes/ (re-export)
 */
import pino from "pino";

const isProduction = process.env.NODE_ENV === "production";

export const logger = pino({
  level: process.env.LOG_LEVEL || (isProduction ? "info" : "debug"),

  // Enterprise: Campos base en CADA línea de log
  base: {
    service: "airpipe-b2b",
    env: process.env.NODE_ENV || "development",
    pid: process.pid,
  },

  // ISO 8601 timestamps para correlación entre servicios
  timestamp: pino.stdTimeFunctions.isoTime,

  // Security: Redactar PII de logs (OWASP Logging Cheat Sheet)
  redact: {
    paths: [
      "req.headers.cookie",
      "req.headers.authorization",
      "body.password",
      "body.currentPassword",
      "body.newPassword",
      "body.token",
      "body.otp",
      "body.code",
    ],
    censor: "[REDACTED]",
  },

  // Serializers estructurados
  serializers: {
    err: pino.stdSerializers.err,
    req: (req) => ({
      method: req.method,
      url: req.url,
      requestId: req.requestId,
      userAgent: req.headers?.["user-agent"],
      ip: req.ip || req.socket?.remoteAddress,
    }),
    res: (res) => ({
      statusCode: res.statusCode,
    }),
  },

  // Pretty print solo en desarrollo
  transport: isProduction
    ? undefined
    : {
        target: "pino-pretty",
        options: {
          colorize: true,
          translateTime: "HH:MM:ss.l",
          ignore: "pid,hostname,service,env",
          messageFormat: "{msg}",
        },
      },
});

/**
 * Child logger factory — crea loggers con contexto adicional (module, requestId, etc.)
 */
export function createChildLogger(bindings: Record<string, unknown>) {
  return logger.child(bindings);
}

export default logger;
