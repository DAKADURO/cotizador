/**
 * Enterprise Request ID Middleware
 *
 * Genera un UUID v4 único por cada request HTTP.
 * Este ID se propaga a:
 *   - Todos los logs (via req.requestId)
 *   - Response headers (X-Request-Id)
 *   - Error responses (para que el usuario pueda reportar issues)
 *
 * Esto permite correlacionar logs de un mismo request a través de
 * todo el stack: middleware → route → service → storage → DB.
 *
 * Es el fundamento de observabilidad enterprise.
 */
import { Request, Response, NextFunction } from "express";
import { v4 as uuidv4 } from "uuid";
import { logger } from "../lib/logger";

// Extender Request para incluir requestId
// eslint-disable-next-line @typescript-eslint/no-namespace
declare global { namespace Express { interface Request { requestId?: string; } } }

export function requestIdMiddleware(req: Request, res: Response, next: NextFunction) {
  // Aceptar request ID del cliente/proxy (para distributed tracing)
  // o generar uno nuevo si no existe
  const requestId = (req.headers["x-request-id"] as string) || uuidv4();

  req.requestId = requestId;

  // Exponer en response headers para debugging del cliente
  res.setHeader("X-Request-Id", requestId);

  next();
}

/**
 * Enterprise Request Logger Middleware
 *
 * Logea cada request API con:
 *   - Método HTTP, path, status code
 *   - Duración en ms
 *   - Request ID para correlación
 *   - User ID si autenticado
 *
 * NO logea body de request/response (protección PII).
 */
export function requestLoggerMiddleware(req: Request, res: Response, next: NextFunction) {
  const start = Date.now();

  res.on("finish", () => {
    // Solo logear requests a la API (no assets estáticos)
    if (!req.path.startsWith("/api") && !req.path.startsWith("/health")) {
      return;
    }

    const duration = Date.now() - start;
    const logData = {
      requestId: req.requestId,
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      durationMs: duration,
      userId: (req as any).user?.id,
      ip: req.ip || req.socket?.remoteAddress,
    };

    if (res.statusCode >= 500) {
      logger.error(logData, `${req.method} ${req.path} ${res.statusCode} [${duration}ms]`);
    } else if (res.statusCode >= 400) {
      logger.warn(logData, `${req.method} ${req.path} ${res.statusCode} [${duration}ms]`);
    } else {
      logger.info(logData, `${req.method} ${req.path} ${res.statusCode} [${duration}ms]`);
    }
  });

  next();
}
