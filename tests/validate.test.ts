import { describe, it, expect, vi } from "vitest";
import { z } from "zod";
import { validate } from "../server/middleware/validate";

function createMockReqRes(body: any = {}, query: any = {}, params: any = {}) {
  const req = { body, query, params } as any;
  const res = {
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
  } as any;
  const next = vi.fn();
  return { req, res, next };
}

describe("validate middleware", () => {
  const schema = z.object({
    email: z.string().email(),
    name: z.string().min(2),
  });

  it("passes valid body data", () => {
    const { req, res, next } = createMockReqRes({
      email: "test@example.com",
      name: "John",
    });

    validate(schema)(req, res, next);

    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });

  it("rejects invalid body data with 400", () => {
    const { req, res, next } = createMockReqRes({
      email: "not-an-email",
      name: "J",
    });

    validate(schema)(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        error: "Datos de entrada inválidos",
        details: expect.arrayContaining([
          expect.objectContaining({ field: "email" }),
          expect.objectContaining({ field: "name" }),
        ]),
      }),
    );
  });

  it("validates query parameters when source is query", () => {
    const querySchema = z.object({
      page: z.string().regex(/^\d+$/),
    });

    const { req, res, next } = createMockReqRes({}, { page: "1" });

    validate(querySchema, "query")(req, res, next);

    expect(next).toHaveBeenCalled();
  });

  it("rejects missing required fields", () => {
    const { req, res, next } = createMockReqRes({});

    validate(schema)(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(next).not.toHaveBeenCalled();
  });
});
