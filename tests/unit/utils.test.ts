/**
 * Tests unitarios — server/routes/utils.ts
 *
 * Cobertura:
 * - sanitizeDistributor (filtro de campos internos)
 * - sanitizeInput (prevención prototype pollution)
 * - pickAllowedFields (whitelist de campos)
 * - validateEmail (formato + longitud)
 * - validateMagicBytes (firmas binarias de imágenes)
 */
import { describe, it, expect } from "vitest";
import {
  sanitizeDistributor,
  sanitizeInput,
  pickAllowedFields,
  validateEmail,
  validateMagicBytes,
  ALLOWED_DISTRIBUTOR_FIELDS,
  ALLOWED_CUSTOMER_FIELDS,
} from "../../server/routes/utils";
import type { Distributor } from "@shared/schema";

// ─── Factory ─────────────────────────────────────────────────────

function makeDistributor(overrides: Partial<Distributor> = {}): Distributor {
  return {
    id: "00000000-0000-0000-0000-000000000001",
    email: "test@airpipe.com",
    phone: "5551234567",
    companyName: "Test Corp",
    contactName: "Juan Test",
    address: null,
    city: null,
    state: null,
    country: "México",
    role: "distributor",
    vipDiscountPercent: "35.00",
    status: "active",
    approvedBy: "00000000-0000-0000-0000-000000000099",
    approvedAt: new Date(),
    logoUrl: null,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

// ─── sanitizeDistributor ─────────────────────────────────────────

describe("sanitizeDistributor", () => {
  const dist = makeDistributor();

  it("admin ve todos los campos (incluido vipDiscountPercent)", () => {
    const result = sanitizeDistributor(dist, "admin");
    expect(result).toBe(dist); // mismo objeto, sin filtrar
    expect((result as any).vipDiscountPercent).toBe("35.00");
  });

  it("superadmin ve todos los campos", () => {
    const result = sanitizeDistributor(dist, "superadmin");
    expect(result).toBe(dist);
  });

  it("distributor NO ve vipDiscountPercent", () => {
    const result = sanitizeDistributor(dist, "distributor") as any;
    expect(result.vipDiscountPercent).toBeUndefined();
  });

  it("distributor NO ve approvedBy ni approvedAt", () => {
    const result = sanitizeDistributor(dist, "distributor") as any;
    expect(result.approvedBy).toBeUndefined();
    expect(result.approvedAt).toBeUndefined();
  });

  it("sin rol especificado → filtra campos internos", () => {
    const result = sanitizeDistributor(dist) as any;
    expect(result.vipDiscountPercent).toBeUndefined();
    expect(result.approvedBy).toBeUndefined();
  });

  it("conserva campos seguros (email, companyName, etc.)", () => {
    const result = sanitizeDistributor(dist, "distributor") as any;
    expect(result.email).toBe("test@airpipe.com");
    expect(result.companyName).toBe("Test Corp");
    expect(result.role).toBe("distributor");
    expect(result.id).toBe("00000000-0000-0000-0000-000000000001");
  });
});

// ─── sanitizeInput ───────────────────────────────────────────────

describe("sanitizeInput", () => {
  it("remueve __proto__ como propiedad propia (own property)", () => {
    const malicious = Object.create(null);
    malicious.name = "test";
    malicious["__proto__"] = { admin: true };
    expect(Object.prototype.hasOwnProperty.call(malicious, "__proto__")).toBe(true);

    const result = sanitizeInput(malicious);
    // La propiedad propia __proto__ fue eliminada
    expect(Object.prototype.hasOwnProperty.call(result, "__proto__")).toBe(false);
    expect(result.name).toBe("test");
  });

  it("remueve constructor como propiedad propia", () => {
    const malicious = Object.create(null);
    malicious.name = "safe";
    malicious["constructor"] = "evil";
    const result = sanitizeInput(malicious);
    // La propiedad propia constructor fue eliminada
    expect(Object.prototype.hasOwnProperty.call(result, "constructor")).toBe(false);
    expect(result.name).toBe("safe");
  });

  it("remueve prototype", () => {
    const input = { name: "safe", prototype: {} } as any;
    const result = sanitizeInput(input);
    expect(result.prototype).toBeUndefined();
  });

  it("no modifica objetos limpios", () => {
    const input = { name: "Juan", email: "juan@test.com", city: "CDMX" };
    const result = sanitizeInput(input);
    expect(result).toEqual(input);
  });

  it("retorna null/undefined sin crash", () => {
    expect(sanitizeInput(null as any)).toBeNull();
    expect(sanitizeInput(undefined as any)).toBeUndefined();
  });

  it("retorna primitivos sin crash", () => {
    expect(sanitizeInput("string" as any)).toBe("string");
  });
});

// ─── pickAllowedFields ──────────────────────────────────────────

describe("pickAllowedFields", () => {
  it("solo selecciona campos de la whitelist", () => {
    const source = {
      companyName: "New Corp",
      contactName: "Ana",
      role: "superadmin", // no permitido
      status: "active", // no permitido
      city: "Monterrey",
    };
    const result = pickAllowedFields(source, ALLOWED_DISTRIBUTOR_FIELDS);

    expect(result.companyName).toBe("New Corp");
    expect(result.contactName).toBe("Ana");
    expect(result.city).toBe("Monterrey");
    expect((result as any).role).toBeUndefined();
    expect((result as any).status).toBeUndefined();
  });

  it("campos no presentes en el source → no aparecen en resultado", () => {
    const source = { companyName: "X" };
    const result = pickAllowedFields(source, ALLOWED_DISTRIBUTOR_FIELDS);
    expect(Object.keys(result)).toEqual(["companyName"]);
  });

  it("sanitiza antes de filtrar (remueve __proto__)", () => {
    const source = Object.create(null);
    source.name = "test";
    source["__proto__"] = { x: 1 };
    const result = pickAllowedFields(source, ALLOWED_CUSTOMER_FIELDS);
    expect(Object.prototype.hasOwnProperty.call(result, "__proto__")).toBe(false);
  });

  it("object vacío → resultado vacío", () => {
    const result = pickAllowedFields({}, ALLOWED_DISTRIBUTOR_FIELDS);
    expect(Object.keys(result)).toHaveLength(0);
  });
});

// ─── validateEmail ───────────────────────────────────────────────

describe("validateEmail", () => {
  it("email válido → valid: true", () => {
    expect(validateEmail("test@airpipe.com").valid).toBe(true);
  });

  it("email con subdomain → valid: true", () => {
    expect(validateEmail("user@sub.domain.co.mx").valid).toBe(true);
  });

  it("email vacío → valid: false", () => {
    const result = validateEmail("");
    expect(result.valid).toBe(false);
    expect(result.error).toBeDefined();
  });

  it("email sin @ → valid: false", () => {
    expect(validateEmail("notanemail").valid).toBe(false);
  });

  it("email sin dominio → valid: false", () => {
    expect(validateEmail("user@").valid).toBe(false);
  });

  it("email demasiado largo (>255) → valid: false", () => {
    const longEmail = "a".repeat(250) + "@test.com";
    expect(validateEmail(longEmail).valid).toBe(false);
  });

  it("null/undefined → valid: false (sin crash)", () => {
    expect(validateEmail(null as any).valid).toBe(false);
    expect(validateEmail(undefined as any).valid).toBe(false);
  });

  it("número → valid: false (sin crash)", () => {
    expect(validateEmail(12345 as any).valid).toBe(false);
  });
});

// ─── validateMagicBytes ──────────────────────────────────────────

describe("validateMagicBytes", () => {
  it("PNG válido (89 50 4E 47 0D 0A 1A 0A)", () => {
    const pngBuffer = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
    const result = validateMagicBytes(pngBuffer, "image/png");
    expect(result.valid).toBe(true);
    expect(result.ext).toBe(".png");
  });

  it("JPEG válido (FF D8 FF)", () => {
    const jpegBuffer = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
    const result = validateMagicBytes(jpegBuffer, "image/jpeg");
    expect(result.valid).toBe(true);
    expect(result.ext).toBe(".jpg");
  });

  it("WebP válido (52 49 46 46 = RIFF)", () => {
    const webpBuffer = Buffer.from([0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00]);
    const result = validateMagicBytes(webpBuffer, "image/webp");
    expect(result.valid).toBe(true);
    expect(result.ext).toBe(".webp");
  });

  it("MIME no soportado → valid: false", () => {
    const buffer = Buffer.from([0x00, 0x00, 0x00]);
    expect(validateMagicBytes(buffer, "image/gif").valid).toBe(false);
  });

  it("archivo que dice ser PNG pero no lo es → valid: false", () => {
    const fakeBuffer = Buffer.from([0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00]);
    expect(validateMagicBytes(fakeBuffer, "image/png").valid).toBe(false);
  });

  it("buffer demasiado corto → valid: false", () => {
    const shortBuffer = Buffer.from([0x89, 0x50]);
    expect(validateMagicBytes(shortBuffer, "image/png").valid).toBe(false);
  });

  it("image/jpg (alias) → funciona igual que image/jpeg", () => {
    const jpegBuffer = Buffer.from([0xff, 0xd8, 0xff, 0xe1]);
    expect(validateMagicBytes(jpegBuffer, "image/jpg").valid).toBe(true);
  });

  it("EXE disfrazado de imagen → valid: false", () => {
    // MZ header (PE executable)
    const exeBuffer = Buffer.from([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00]);
    expect(validateMagicBytes(exeBuffer, "image/png").valid).toBe(false);
    expect(validateMagicBytes(exeBuffer, "image/jpeg").valid).toBe(false);
  });
});
