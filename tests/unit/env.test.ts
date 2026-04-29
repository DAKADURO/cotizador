/**
 * Tests unitarios — server/config/env.ts
 *
 * Cobertura:
 * - validateEnv() con variables válidas
 * - validateEnv() falla sin DATABASE_URL
 * - Defaults correctos (PORT, NODE_ENV, SESSION_EXPIRY_DAYS)
 * - Transformaciones (PORT string→number, SESSION_EXPIRY_DAYS string→number)
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// Necesitamos re-importar en cada test porque el módulo cachea _env
// Usamos dynamic imports para poder manipular process.env antes

describe("validateEnv", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    // Reset module cache para cada test
    vi.resetModules();
    // Limpiar env y poner solo lo mínimo
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it("acepta env válido con DATABASE_URL", async () => {
    process.env.DATABASE_URL = "postgresql://user:pass@localhost:5432/test";
    process.env.NODE_ENV = "test";

    const { validateEnv } = await import("../../server/config/env");
    const env = validateEnv();

    expect(env.DATABASE_URL).toBe("postgresql://user:pass@localhost:5432/test");
    expect(env.NODE_ENV).toBe("test");
  });

  it("aplica defaults correctos", async () => {
    process.env.DATABASE_URL = "postgresql://localhost/test";
    delete process.env.NODE_ENV; // Vitest sets NODE_ENV=test, remove to test default

    const { validateEnv } = await import("../../server/config/env");
    const env = validateEnv();

    expect(env.PORT).toBe(5000);
    expect(env.NODE_ENV).toBe("development");
    expect(env.SESSION_EXPIRY_DAYS).toBe(7);
    expect(env.RESEND_API_KEY).toBe("");
    expect(env.ALLOWED_ORIGINS).toBe("");
    expect(env.BACKUP_ENCRYPTION_KEY).toBe("");
  });

  it("transforma PORT string a number", async () => {
    process.env.DATABASE_URL = "postgresql://localhost/test";
    process.env.PORT = "3000";

    const { validateEnv } = await import("../../server/config/env");
    const env = validateEnv();

    expect(env.PORT).toBe(3000);
    expect(typeof env.PORT).toBe("number");
  });

  it("transforma SESSION_EXPIRY_DAYS a number", async () => {
    process.env.DATABASE_URL = "postgresql://localhost/test";
    process.env.SESSION_EXPIRY_DAYS = "14";

    const { validateEnv } = await import("../../server/config/env");
    const env = validateEnv();

    expect(env.SESSION_EXPIRY_DAYS).toBe(14);
  });

  it("falla sin DATABASE_URL (process.exit)", async () => {
    delete process.env.DATABASE_URL;
    const mockExit = vi.spyOn(process, "exit").mockImplementation((() => {
      throw new Error("process.exit called");
    }) as any);
    const mockError = vi.spyOn(console, "error").mockImplementation(() => {});

    const { validateEnv } = await import("../../server/config/env");

    expect(() => validateEnv()).toThrow("process.exit called");
    expect(mockExit).toHaveBeenCalledWith(1);

    mockExit.mockRestore();
    mockError.mockRestore();
  });

  it("NODE_ENV solo acepta development|production|test", async () => {
    process.env.DATABASE_URL = "postgresql://localhost/test";
    process.env.NODE_ENV = "staging"; // no válido

    const mockExit = vi.spyOn(process, "exit").mockImplementation((() => {
      throw new Error("process.exit called");
    }) as any);
    const mockError = vi.spyOn(console, "error").mockImplementation(() => {});

    const { validateEnv } = await import("../../server/config/env");

    expect(() => validateEnv()).toThrow("process.exit called");

    mockExit.mockRestore();
    mockError.mockRestore();
  });

  it("PORT negativo falla validación", async () => {
    process.env.DATABASE_URL = "postgresql://localhost/test";
    process.env.PORT = "-1";

    const mockExit = vi.spyOn(process, "exit").mockImplementation((() => {
      throw new Error("process.exit called");
    }) as any);
    const mockError = vi.spyOn(console, "error").mockImplementation(() => {});

    const { validateEnv } = await import("../../server/config/env");

    expect(() => validateEnv()).toThrow("process.exit called");

    mockExit.mockRestore();
    mockError.mockRestore();
  });

  it("getEnv() retorna cached env después de validateEnv()", async () => {
    process.env.DATABASE_URL = "postgresql://localhost/test";

    const { validateEnv, getEnv } = await import("../../server/config/env");
    const env1 = validateEnv();
    const env2 = getEnv();

    expect(env2).toEqual(env1);
  });

  it("producción FATAL si falta RESEND_API_KEY o BACKUP_ENCRYPTION_KEY", async () => {
    process.env.DATABASE_URL = "postgresql://localhost/test";
    process.env.NODE_ENV = "production";
    // Enterprise: En producción, variables críticas son OBLIGATORIAS → process.exit(1)
    const mockExit = vi.spyOn(process, "exit").mockImplementation(() => { throw new Error("process.exit"); });
    const mockError = vi.spyOn(console, "error").mockImplementation(() => {});

    const { validateEnv } = await import("../../server/config/env");

    expect(() => validateEnv()).toThrow("process.exit");
    expect(mockExit).toHaveBeenCalledWith(1);

    mockExit.mockRestore();
    mockError.mockRestore();
  });

  it("producción OK si todas las variables críticas están presentes", async () => {
    process.env.DATABASE_URL = "postgresql://localhost/test";
    process.env.NODE_ENV = "production";
    process.env.RESEND_API_KEY = "re_test_key";
    process.env.BACKUP_ENCRYPTION_KEY = "32-char-encryption-key-for-test!";
    process.env.ALLOWED_ORIGINS = "https://app.airpipe.com";

    const { validateEnv } = await import("../../server/config/env");
    const env = validateEnv();

    expect(env.NODE_ENV).toBe("production");
    expect(env.RESEND_API_KEY).toBe("re_test_key");
  });
});
