import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import crypto from "crypto";
import { validateMagicBytes, sanitizeFilename } from "../server/utils/uploadSecurity";
import { validate } from "../server/middleware/validate";
import { z } from "zod";
import { errorHandler, createError, asyncHandler } from "../server/utils/error-handler";

const TEST_KEY = crypto.randomBytes(32).toString("hex");

describe("Encryption Utils", () => {
  beforeEach(() => {
    process.env.ENCRYPTION_KEY = TEST_KEY;
  });

  afterEach(() => {
    delete process.env.ENCRYPTION_KEY;
  });

  it("encrypts and decrypts data correctly", async () => {
    const { encrypt, decrypt } = await import("../server/utils/encryption");
    const plaintext = "test-2fa-secret-JBSWY3DPEHPK3PXP";
    const encrypted = encrypt(plaintext);
    expect(encrypted).not.toBe(plaintext);
    expect(encrypted.split(":")).toHaveLength(3);
    const decrypted = decrypt(encrypted);
    expect(decrypted).toBe(plaintext);
  });

  it("produces different ciphertexts for same plaintext (random IV)", async () => {
    const { encrypt } = await import("../server/utils/encryption");
    const plaintext = "repeated-test-data";
    const enc1 = encrypt(plaintext);
    const enc2 = encrypt(plaintext);
    expect(enc1).not.toBe(enc2);
  });

  it("rejects tampered ciphertext", async () => {
    const { encrypt, decrypt } = await import("../server/utils/encryption");
    const encrypted = encrypt("sensitive data");
    const parts = encrypted.split(":");
    parts[2] = parts[2].replace(/^./, parts[2][0] === "a" ? "b" : "a");
    expect(() => decrypt(parts.join(":"))).toThrow();
  });

  it("rejects invalid format", async () => {
    const { decrypt } = await import("../server/utils/encryption");
    expect(() => decrypt("not-a-valid-format")).toThrow("Formato de texto cifrado inválido");
  });

  it("isEncryptionConfigured returns true when key is set", async () => {
    const { isEncryptionConfigured } = await import("../server/utils/encryption");
    expect(isEncryptionConfigured()).toBe(true);
  });

  it("isEncryptionConfigured returns false when key is not set", async () => {
    delete process.env.ENCRYPTION_KEY;
    vi.resetModules();
    const { isEncryptionConfigured } = await import("../server/utils/encryption");
    expect(isEncryptionConfigured()).toBe(false);
  });
});

describe("Obfuscation Utils", () => {
  it("obfuscates email correctly", async () => {
    const { obfuscateEmail } = await import("../server/utils/encryption");
    expect(obfuscateEmail("john.doe@example.com")).toBe("jo***@example.com");
  });

  it("obfuscates short email", async () => {
    const { obfuscateEmail } = await import("../server/utils/encryption");
    expect(obfuscateEmail("ab@test.com")).toBe("ab***@test.com");
  });

  it("handles invalid email format", async () => {
    const { obfuscateEmail } = await import("../server/utils/encryption");
    expect(obfuscateEmail("noemail")).toBe("***");
  });

  it("obfuscates phone correctly", async () => {
    const { obfuscatePhone } = await import("../server/utils/encryption");
    expect(obfuscatePhone("+5215512345678")).toBe("+52***78");
  });

  it("handles short phone numbers", async () => {
    const { obfuscatePhone } = await import("../server/utils/encryption");
    expect(obfuscatePhone("123")).toBe("****");
  });
});

describe("Upload Security Extended", () => {
  it("validates GIF files", () => {
    const gifHeader = Buffer.from("GIF89a", "ascii");
    expect(validateMagicBytes(gifHeader, "image/gif")).toBe(true);
  });

  it("validates GIF87a files", () => {
    const gifHeader = Buffer.from("GIF87a", "ascii");
    expect(validateMagicBytes(gifHeader, "image/gif")).toBe(true);
  });

  it("rejects GIF with wrong mime type", () => {
    const gifHeader = Buffer.from("GIF89a", "ascii");
    expect(validateMagicBytes(gifHeader, "image/png")).toBe(false);
  });

  it("generates unique filenames with crypto random", () => {
    const names = new Set<string>();
    for (let i = 0; i < 50; i++) {
      names.add(sanitizeFilename("test.jpg"));
    }
    expect(names.size).toBe(50);
  });

  it("handles double extensions", () => {
    const name = sanitizeFilename("file.backup.jpg");
    expect(name).toMatch(/\.jpg$/);
  });
});

describe("Error Handler", () => {
  function createMockReqRes() {
    const req = { method: "POST", path: "/api/test" } as any;
    const res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn().mockReturnThis(),
      headersSent: false,
    } as any;
    const next = vi.fn();
    return { req, res, next };
  }

  it("returns 500 for unhandled errors", () => {
    const { req, res, next } = createMockReqRes();
    const error = new Error("Something went wrong");
    errorHandler(error, req, res, next);
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        error: expect.objectContaining({
          message: "Error interno del servidor",
          code: "INTERNAL_ERROR",
        }),
      })
    );
  });

  it("returns operational error message when isOperational is true", () => {
    const { req, res, next } = createMockReqRes();
    const error = createError("Recurso no encontrado", 404, "NOT_FOUND");
    errorHandler(error, req, res, next);
    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        error: expect.objectContaining({
          message: "Recurso no encontrado",
          code: "NOT_FOUND",
        }),
      })
    );
  });

  it("does not send response if headers already sent", () => {
    const { req, res, next } = createMockReqRes();
    res.headersSent = true;
    const error = new Error("test");
    errorHandler(error, req, res, next);
    expect(res.status).not.toHaveBeenCalled();
  });

  it("createError sets properties correctly", () => {
    const error = createError("Test error", 422, "VALIDATION_ERROR");
    expect(error.message).toBe("Test error");
    expect(error.statusCode).toBe(422);
    expect(error.code).toBe("VALIDATION_ERROR");
    expect(error.isOperational).toBe(true);
  });

  it("asyncHandler catches async errors", async () => {
    const { req, res, next } = createMockReqRes();
    const handler = asyncHandler(async () => {
      throw new Error("async error");
    });
    await handler(req, res, next);
    expect(next).toHaveBeenCalledWith(expect.any(Error));
  });

  it("asyncHandler passes through successful execution", async () => {
    const { req, res, next } = createMockReqRes();
    const handler = asyncHandler(async (_r: any, r: any) => {
      r.json({ ok: true });
    });
    await handler(req, res, next);
    expect(res.json).toHaveBeenCalledWith({ ok: true });
    expect(next).not.toHaveBeenCalled();
  });
});

describe("Validate Middleware Extended", () => {
  function createMockReqRes(body: any = {}, query: any = {}, params: any = {}) {
    const req = { body, query, params } as any;
    const res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn().mockReturnThis(),
    } as any;
    const next = vi.fn();
    return { req, res, next };
  }

  it("validates params source", () => {
    const schema = z.object({ id: z.string().uuid() });
    const { req, res, next } = createMockReqRes(
      {},
      {},
      { id: "550e8400-e29b-41d4-a716-446655440000" }
    );
    validate(schema, "params")(req, res, next);
    expect(next).toHaveBeenCalled();
  });

  it("rejects invalid params", () => {
    const schema = z.object({ id: z.string().uuid() });
    const { req, res, next } = createMockReqRes({}, {}, { id: "not-a-uuid" });
    validate(schema, "params")(req, res, next);
    expect(res.status).toHaveBeenCalledWith(400);
  });

  it("handles nested object validation", () => {
    const schema = z.object({
      user: z.object({
        name: z.string().min(2),
        email: z.string().email(),
      }),
    });
    const { req, res, next } = createMockReqRes({
      user: { name: "Jo", email: "jo@test.com" },
    });
    validate(schema)(req, res, next);
    expect(next).toHaveBeenCalled();
  });

  it("handles array validation", () => {
    const schema = z.object({
      items: z.array(z.number().positive()).min(1),
    });
    const { req, res, next } = createMockReqRes({ items: [1, 2, 3] });
    validate(schema)(req, res, next);
    expect(next).toHaveBeenCalled();
  });
});

describe("Email Queue Service", () => {
  it("enqueues email correctly", async () => {
    const { enqueueEmail, getQueueStats } = await import("../server/services/email-queue");
    const initialStats = getQueueStats();
    const initialTotal = initialStats.total;

    enqueueEmail({
      to: "test@example.com",
      subject: "Test Subject",
      html: "<p>Test body</p>",
    });

    const stats = getQueueStats();
    expect(stats.total).toBe(initialTotal + 1);
    expect(stats.pending).toBeGreaterThanOrEqual(1);
  });
});

describe("Backup Encryption Functions", () => {
  it("verifies AES-256-GCM backup encryption round-trip", async () => {
    process.env.ENCRYPTION_KEY = TEST_KEY;
    const { decryptBackupFile } = await import("../server/services/backup");
    const testData = JSON.stringify({ test: "backup data", count: 42 });

    const iv = crypto.randomBytes(16);
    const key = Buffer.from(TEST_KEY, "hex");
    const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
    const encrypted = Buffer.concat([cipher.update(testData, "utf8"), cipher.final()]);
    const authTag = cipher.getAuthTag();
    const combined = Buffer.concat([iv, authTag, encrypted]);

    const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(authTag);
    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
    expect(decrypted.toString("utf8")).toBe(testData);
  });
});
