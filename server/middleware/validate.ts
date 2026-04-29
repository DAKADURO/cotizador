/**
 * Zod request validation middleware
 *
 * Uso:
 *   app.post("/api/quotes", authMiddleware, validateBody(createQuoteSchema), handler);
 *
 * Beneficios:
 * - Validación centralizada (no dispersa en cada handler)
 * - Errores consistentes en formato JSON
 * - TypeScript infiere el tipo del body validado
 * - Rechaza payloads inválidos ANTES de llegar al handler
 */
import type { Request, Response, NextFunction } from "express";
import { z, type ZodSchema } from "zod";

export function validateBody<T extends ZodSchema>(schema: T) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));

      return res.status(400).json({
        error: errors[0]?.message || "Datos inválidos",
        details: errors,
      });
    }

    // Reemplazar body con datos validados y sanitizados por Zod
    req.body = result.data;
    next();
  };
}

export function validateQuery<T extends ZodSchema>(schema: T) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.query);

    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));

      return res.status(400).json({
        error: errors[0]?.message || "Parámetros inválidos",
        details: errors,
      });
    }

    (req as any).validatedQuery = result.data;
    next();
  };
}

export function validateParams<T extends ZodSchema>(schema: T) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.params);

    if (!result.success) {
      return res.status(400).json({
        error: "Parámetros de ruta inválidos",
      });
    }

    next();
  };
}

// Schemas reutilizables
export const uuidParamSchema = z.object({
  id: z.string().uuid("ID debe ser un UUID válido"),
});

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  sort: z.string().optional(),
  order: z.enum(["asc", "desc"]).default("desc"),
  search: z.string().optional(),
});
