import rateLimit from 'express-rate-limit';
import { PostgresStore } from '@acpr/rate-limit-postgresql';
import { rateLimitPool } from '../db';

const isProd = process.env.NODE_ENV === 'production';

// En produccion: store PostgreSQL (persistente, sobrevive reinicios)
// En desarrollo: store en memoria (default, sin dependency extra)
function pgStore(tableName: string) {
  if (!isProd) return {};
  return {
    store: new PostgresStore(rateLimitPool, tableName),
  };
}

export const loginRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: isProd ? 5 : 20,
  message: {
    error: 'Demasiados intentos de inicio de sesión. Espera 1 minuto.',
    code: 'RATE_LIMIT_EXCEEDED',
    retryAfter: 60
  },
  standardHeaders: true,
  legacyHeaders: false,
  validate: { xForwardedForHeader: false },
  ...pgStore('rate_limit_login'),
});

export const otpRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: isProd ? 3 : 15,
  message: {
    error: 'Demasiados intentos de verificación. Espera 1 minuto.',
    code: 'OTP_RATE_LIMIT_EXCEEDED',
    retryAfter: 60
  },
  standardHeaders: true,
  legacyHeaders: false,
  validate: { xForwardedForHeader: false },
  ...pgStore('rate_limit_otp'),
});

export const apiRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: isProd ? 100 : 300,
  message: {
    error: 'Límite de solicitudes excedido. Espera un momento.',
    code: 'API_RATE_LIMIT_EXCEEDED'
  },
  standardHeaders: true,
  legacyHeaders: false,
  validate: { xForwardedForHeader: false },
  ...pgStore('rate_limit_api'),
});

// Enterprise: Prevenir spam de registros (account creation abuse)
export const registerRateLimiter = rateLimit({
  windowMs: 24 * 60 * 60 * 1000, // 24 horas
  max: isProd ? 5 : 50, // 5 registros por IP por día en producción
  message: {
    error: 'Demasiados intentos de registro. Intenta de nuevo mañana.',
    code: 'REGISTER_RATE_LIMIT_EXCEEDED',
    retryAfter: 86400
  },
  standardHeaders: true,
  legacyHeaders: false,
  validate: { xForwardedForHeader: false },
  ...pgStore('rate_limit_register'),
});

export const createRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: isProd ? 20 : 50,
  message: {
    error: 'Estás creando recursos muy rápido. Espera un momento.',
    code: 'CREATE_RATE_LIMIT_EXCEEDED'
  },
  standardHeaders: true,
  legacyHeaders: false,
  validate: { xForwardedForHeader: false },
  ...pgStore('rate_limit_create'),
});
