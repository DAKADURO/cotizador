import { Request, Response, NextFunction } from 'express';
import logger from './logger';

const log = logger.child({ module: 'error-handler' });

export interface AppError extends Error {
  statusCode?: number;
  code?: string;
  isOperational?: boolean;
}

export function errorHandler(
  err: AppError,
  req: Request,
  res: Response,
  _next: NextFunction
) {
  log.error({
    err,
    method: req.method,
    path: req.path,
  }, 'Unhandled error');

  const statusCode = err.statusCode || 500;

  if (res.headersSent) {
    return;
  }

  res.status(statusCode).json({
    success: false,
    error: {
      message: err.isOperational ? err.message : 'Error interno del servidor',
      code: err.code || 'INTERNAL_ERROR',
    }
  });
}

export function asyncHandler(fn: Function) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export function createError(message: string, statusCode: number, code?: string): AppError {
  const error: AppError = new Error(message);
  error.statusCode = statusCode;
  error.code = code;
  error.isOperational = true;
  return error;
}
