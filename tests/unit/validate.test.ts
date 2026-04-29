/**
 * Tests unitarios — server/middleware/validate.ts
 *
 * Cobertura:
 * - validateBody middleware (happy path + error response)
 * - validateQuery middleware
 * - validateParams middleware
 * - uuidParamSchema
 * - paginationQuerySchema (defaults + clamp)
 */
import { describe, it, expect, vi } from "vitest";
import { z } from "zod";
import {
  validateBody,
  validateQuery,
  validateParams,
  uuidParamSchema,
  paginationQuerySchema,
} from "../../server/middleware/validate";

// ─── Mock Express req/res ────────────────────────────────────────

function mockReq(overrides: Record<string, any> = {}) {
  return {
    body: {},
    query: {},
    params: {},
    ...overrides,
  } as any;
}

function mockRes() {
  const res: any = {
    statusCode: 200,
    body: null,
  };
  res.status = vi.fn((code: number) => {
    res.statusCode = code;
    return res;
  });
  res.json = vi.fn((data: any) => {
    res.body = data;
    return res;
  });
  return res;
}

function mockNext() {
  return vi.fn();
}

// ─── validateBody ────────────────────────────────────────────────

describe("validateBody", () => {
  const schema = z.object({
    name: z.string().min(2),
    email: z.string().email(),
  });

  it("body válido → llama next() y reemplaza body", () => {
    const req = mockReq({ body: { name: "Juan", email: "juan@test.com" } });
    const res = mockRes();
    const next = mockNext();

    validateBody(schema)(req, res, next);

    expect(next).toHaveBeenCalled();
    expect(req.body).toEqual({ name: "Juan", email: "juan@test.com" });
    expect(res.status).not.toHaveBeenCalled();
  });

  it("body inválido → 400 con detalles", () => {
    const req = mockReq({ body: { name: "J", email: "not-email" } });
    const res = mockRes();
    const next = mockNext();

    validateBody(schema)(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.body.error).toBeDefined();
    expect(res.body.details).toBeInstanceOf(Array);
    expect(res.body.details.length).toBeGreaterThan(0);
  });

  it("body vacío → 400", () => {
    const req = mockReq({ body: {} });
    const res = mockRes();
    const next = mockNext();

    validateBody(schema)(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
  });

  it("Zod strip extra fields (schema strictness)", () => {
    const req = mockReq({
      body: { name: "Juan", email: "j@test.com", role: "superadmin" },
    });
    const res = mockRes();
    const next = mockNext();

    validateBody(schema)(req, res, next);

    expect(next).toHaveBeenCalled();
    // Zod .object por defecto hace strip de campos extra
    expect(req.body.role).toBeUndefined();
  });
});

// ─── validateQuery ───────────────────────────────────────────────

describe("validateQuery", () => {
  const schema = z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().min(1).max(100).default(25),
  });

  it("query válida → llama next()", () => {
    const req = mockReq({ query: { page: "2", limit: "50" } });
    const res = mockRes();
    const next = mockNext();

    validateQuery(schema)(req, res, next);

    expect(next).toHaveBeenCalled();
    expect((req as any).validatedQuery).toEqual({ page: 2, limit: 50 });
  });

  it("query inválida → 400", () => {
    const req = mockReq({ query: { page: "abc" } });
    const res = mockRes();
    const next = mockNext();

    validateQuery(schema)(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
  });
});

// ─── validateParams ──────────────────────────────────────────────

describe("validateParams", () => {
  it("UUID válido → llama next()", () => {
    const req = mockReq({ params: { id: "550e8400-e29b-41d4-a716-446655440000" } });
    const res = mockRes();
    const next = mockNext();

    validateParams(uuidParamSchema)(req, res, next);

    expect(next).toHaveBeenCalled();
  });

  it("ID no-UUID → 400", () => {
    const req = mockReq({ params: { id: "not-a-uuid" } });
    const res = mockRes();
    const next = mockNext();

    validateParams(uuidParamSchema)(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
  });
});

// ─── uuidParamSchema ─────────────────────────────────────────────

describe("uuidParamSchema", () => {
  it("UUID v4 válido", () => {
    const result = uuidParamSchema.safeParse({ id: "550e8400-e29b-41d4-a716-446655440000" });
    expect(result.success).toBe(true);
  });

  it("string vacío → inválido", () => {
    expect(uuidParamSchema.safeParse({ id: "" }).success).toBe(false);
  });

  it("número como string → inválido", () => {
    expect(uuidParamSchema.safeParse({ id: "12345" }).success).toBe(false);
  });

  it("UUID con mayúsculas → válido (Zod UUID acepta ambos)", () => {
    const result = uuidParamSchema.safeParse({ id: "550E8400-E29B-41D4-A716-446655440000" });
    expect(result.success).toBe(true);
  });
});

// ─── paginationQuerySchema ───────────────────────────────────────

describe("paginationQuerySchema", () => {
  it("defaults: page=1, limit=25, order=desc", () => {
    const result = paginationQuerySchema.safeParse({});
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.page).toBe(1);
      expect(result.data.limit).toBe(25);
      expect(result.data.order).toBe("desc");
    }
  });

  it("limit máximo 100", () => {
    const result = paginationQuerySchema.safeParse({ limit: "200" });
    expect(result.success).toBe(false);
  });

  it("limit mínimo 1", () => {
    const result = paginationQuerySchema.safeParse({ limit: "0" });
    expect(result.success).toBe(false);
  });

  it("page debe ser positivo", () => {
    const result = paginationQuerySchema.safeParse({ page: "0" });
    expect(result.success).toBe(false);
  });

  it("order solo asc o desc", () => {
    const result = paginationQuerySchema.safeParse({ order: "random" });
    expect(result.success).toBe(false);
  });

  it("coerce strings a numbers", () => {
    const result = paginationQuerySchema.safeParse({ page: "3", limit: "50" });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.page).toBe(3);
      expect(result.data.limit).toBe(50);
    }
  });

  it("search es opcional", () => {
    const result = paginationQuerySchema.safeParse({ search: "tubo 3 pulgadas" });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.search).toBe("tubo 3 pulgadas");
    }
  });
});
