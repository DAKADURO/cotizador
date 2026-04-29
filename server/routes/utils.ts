/**
 * Shared route utilities — extracted from monolithic routes.ts
 * Used by all route modules.
 */
import type { Response, NextFunction } from "express";
import type { AuthenticatedRequest } from "../middleware/auth";
import type { Distributor } from "@shared/schema";

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Security: Filtrar campos internos antes de enviar al frontend
export function sanitizeDistributor(d: Distributor, requesterRole?: string) {
  if (requesterRole === 'admin' || requesterRole === 'superadmin') return d;
  const { vipDiscountPercent, approvedBy, approvedAt, ...safe } = d;
  return safe;
}

// Security: Sanitize input to prevent prototype pollution
const DANGEROUS_KEYS = ['__proto__', 'constructor', 'prototype'];

export function sanitizeInput<T extends Record<string, any>>(obj: T): T {
  if (!obj || typeof obj !== 'object') return obj;
  const sanitized = { ...obj };
  for (const key of DANGEROUS_KEYS) {
    if (key in sanitized) {
      delete (sanitized as any)[key];
    }
  }
  return sanitized;
}

// Security: Whitelists for allowed update fields per entity
export const ALLOWED_DISTRIBUTOR_FIELDS = ['companyName', 'contactName', 'phone', 'address', 'city', 'state', 'country'] as const;
export const ALLOWED_CUSTOMER_FIELDS = ['name', 'email', 'phone', 'company', 'address', 'city', 'state', 'country', 'taxId', 'notes'] as const;
export const ALLOWED_PROJECT_FIELDS = ['name', 'description', 'customerName', 'customerEmail', 'customerPhone', 'estimatedValue', 'status', 'notes'] as const;

// Security: Pick only allowed fields from an object
export function pickAllowedFields<T extends readonly string[]>(
  source: Record<string, any>,
  allowedFields: T
): Partial<Record<T[number], any>> {
  const sanitized = sanitizeInput(source);
  const result: Partial<Record<T[number], any>> = {};
  for (const field of allowedFields) {
    if (sanitized[field] !== undefined) {
      result[field as T[number]] = sanitized[field];
    }
  }
  return result;
}

export function validateEmail(email: string): { valid: boolean; error?: string } {
  if (!email || typeof email !== "string") {
    return { valid: false, error: "Email requerido" };
  }
  if (email.length > 255) {
    return { valid: false, error: "Email demasiado largo" };
  }
  if (!emailRegex.test(email)) {
    return { valid: false, error: "Formato de email inválido" };
  }
  return { valid: true };
}

// Security: UUID validation middleware
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function validateUUIDParam(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const id = req.params.id as string;
  if (id && !UUID_REGEX.test(id)) {
    return res.status(400).json({ error: "ID inválido" });
  }
  next();
}

// Middleware: Require superadmin role
export function requireSuperAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (req.user?.role !== 'superadmin') {
    return res.status(403).json({ error: 'Solo SuperAdmin puede acceder a respaldos' });
  }
  next();
}

// Security: Magic bytes validation
const IMAGE_MAGIC_BYTES: Record<string, { bytes: number[]; ext: string }[]> = {
  'image/png': [{ bytes: [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A], ext: '.png' }],
  'image/jpeg': [{ bytes: [0xFF, 0xD8, 0xFF], ext: '.jpg' }],
  'image/jpg': [{ bytes: [0xFF, 0xD8, 0xFF], ext: '.jpg' }],
  'image/webp': [{ bytes: [0x52, 0x49, 0x46, 0x46], ext: '.webp' }],
};

export function validateMagicBytes(buffer: Buffer, declaredMime: string): { valid: boolean; ext: string } {
  const signatures = IMAGE_MAGIC_BYTES[declaredMime];
  if (!signatures) return { valid: false, ext: '' };
  for (const sig of signatures) {
    if (buffer.length < sig.bytes.length) continue;
    const matches = sig.bytes.every((byte, i) => buffer[i] === byte);
    if (matches) return { valid: true, ext: sig.ext };
  }
  return { valid: false, ext: '' };
}
