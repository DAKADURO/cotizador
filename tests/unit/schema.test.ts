/**
 * Tests unitarios — shared/schema.ts
 *
 * Cobertura:
 * - hasPermission (RBAC por rol)
 * - isAdminRole / isDistributorRole
 * - calculateDistributorDiscount (función pura en schema)
 * - BUSINESS_CONFIG (constantes inmutables)
 * - Schemas Zod (loginSchema, otpVerifySchema, registerSchema)
 */
import { describe, it, expect } from "vitest";
import {
  hasPermission,
  isAdminRole,
  isDistributorRole,
  calculateDistributorDiscount,
  BUSINESS_CONFIG,
  PERMISSIONS,
  userRoles,
  loginSchema,
  otpVerifySchema,
  registerSchema,
  type UserRole,
} from "@shared/schema";

// ─── hasPermission ───────────────────────────────────────────────

describe("hasPermission", () => {
  it("superadmin tiene acceso total a users.create", () => {
    expect(hasPermission("superadmin", "users.create")).toBe(true);
  });

  it("superadmin tiene acceso a rebates.manage", () => {
    expect(hasPermission("superadmin", "rebates.manage")).toBe(true);
  });

  it("admin NO puede crear usuarios", () => {
    expect(hasPermission("admin", "users.create")).toBe(false);
  });

  it("admin puede leer usuarios", () => {
    expect(hasPermission("admin", "users.read")).toBe(true);
  });

  it("support puede leer productos", () => {
    expect(hasPermission("support", "products.read")).toBe(true);
  });

  it("support NO puede crear productos", () => {
    expect(hasPermission("support", "products.create")).toBe(false);
  });

  it("support tiene permiso support.respond", () => {
    expect(hasPermission("support", "support.respond")).toBe(true);
  });

  it("distributor puede crear cotizaciones", () => {
    expect(hasPermission("distributor", "quotes.create")).toBe(true);
  });

  it("distributor NO puede leer todas las cotizaciones", () => {
    expect(hasPermission("distributor", "quotes.read_all")).toBe(false);
  });

  it("distributor_vip tiene mismos permisos que distributor", () => {
    expect(hasPermission("distributor_vip", "quotes.create")).toBe(true);
    expect(hasPermission("distributor_vip", "profile.update")).toBe(true);
  });

  it("permiso inexistente → false para cualquier rol", () => {
    expect(hasPermission("superadmin", "nonexistent.permission")).toBe(false);
  });

  it("todos los roles definidos tienen al menos 1 permiso", () => {
    for (const role of userRoles) {
      expect(PERMISSIONS[role].length).toBeGreaterThan(0);
    }
  });
});

// ─── isAdminRole ─────────────────────────────────────────────────

describe("isAdminRole", () => {
  it("superadmin → true", () => {
    expect(isAdminRole("superadmin")).toBe(true);
  });

  it("admin → true", () => {
    expect(isAdminRole("admin")).toBe(true);
  });

  it("support → true", () => {
    expect(isAdminRole("support")).toBe(true);
  });

  it("distributor → false", () => {
    expect(isAdminRole("distributor")).toBe(false);
  });

  it("distributor_vip → false", () => {
    expect(isAdminRole("distributor_vip")).toBe(false);
  });
});

// ─── isDistributorRole ───────────────────────────────────────────

describe("isDistributorRole", () => {
  it("distributor → true", () => {
    expect(isDistributorRole("distributor")).toBe(true);
  });

  it("distributor_vip → true", () => {
    expect(isDistributorRole("distributor_vip")).toBe(true);
  });

  it("superadmin → false", () => {
    expect(isDistributorRole("superadmin")).toBe(false);
  });

  it("admin → false", () => {
    expect(isDistributorRole("admin")).toBe(false);
  });

  it("support → false", () => {
    expect(isDistributorRole("support")).toBe(false);
  });
});

// ─── calculateDistributorDiscount ────────────────────────────────

describe("calculateDistributorDiscount", () => {
  it("distributor sin bonos → 30%", () => {
    expect(calculateDistributorDiscount("distributor", null, false, false)).toBe(30);
  });

  it("distributor con proyecto → 35%", () => {
    expect(calculateDistributorDiscount("distributor", null, true, false)).toBe(35);
  });

  it("distributor con prepago → 40%", () => {
    expect(calculateDistributorDiscount("distributor", null, false, true)).toBe(40);
  });

  it("distributor stack completo → 45%", () => {
    expect(calculateDistributorDiscount("distributor", null, true, true)).toBe(45);
  });

  it("VIP con descuento custom 42% → 42% base", () => {
    expect(calculateDistributorDiscount("distributor_vip", 42, false, false)).toBe(42);
  });

  it("VIP 42% + proyecto + prepago = 50% (cap)", () => {
    expect(calculateDistributorDiscount("distributor_vip", 42, true, true)).toBe(50);
  });

  it("VIP con null → usa base 30%", () => {
    expect(calculateDistributorDiscount("distributor_vip", null, false, false)).toBe(30);
  });

  it("VIP con 0 descuento → usa base 30% (0 es falsy)", () => {
    expect(calculateDistributorDiscount("distributor_vip", 0, false, false)).toBe(30);
  });

  it("nunca excede MAX_DISCOUNT_PERCENT (50%)", () => {
    const result = calculateDistributorDiscount("distributor_vip", 50, true, true);
    expect(result).toBe(BUSINESS_CONFIG.MAX_DISCOUNT_PERCENT);
  });
});

// ─── BUSINESS_CONFIG ─────────────────────────────────────────────

describe("BUSINESS_CONFIG", () => {
  it("constantes de negocio correctas (contrato con el frontend)", () => {
    expect(BUSINESS_CONFIG.BASE_DISCOUNT_PERCENT).toBe(30);
    expect(BUSINESS_CONFIG.PROJECT_BONUS_PERCENT).toBe(5);
    expect(BUSINESS_CONFIG.PREPAY_BONUS_PERCENT).toBe(10);
    expect(BUSINESS_CONFIG.MAX_DISCOUNT_PERCENT).toBe(50);
    expect(BUSINESS_CONFIG.MIN_MARGIN_PERCENT).toBe(10);
    expect(BUSINESS_CONFIG.MAX_MARGIN_PERCENT).toBe(100);
    expect(BUSINESS_CONFIG.IVA_RATE).toBe(16);
    expect(BUSINESS_CONFIG.OTP_EXPIRY_MINUTES).toBe(10);
    expect(BUSINESS_CONFIG.OTP_MAX_ATTEMPTS).toBe(3);
    expect(BUSINESS_CONFIG.SESSION_EXPIRY_DAYS).toBe(7);
    expect(BUSINESS_CONFIG.PROJECT_PROTECTION_DAYS).toBe(90);
  });

  it("MAX_DISCOUNT >= BASE_DISCOUNT + PROJECT_BONUS + PREPAY_BONUS (lógica consistente)", () => {
    const maxPossibleStack =
      BUSINESS_CONFIG.BASE_DISCOUNT_PERCENT +
      BUSINESS_CONFIG.PROJECT_BONUS_PERCENT +
      BUSINESS_CONFIG.PREPAY_BONUS_PERCENT;
    expect(BUSINESS_CONFIG.MAX_DISCOUNT_PERCENT).toBeLessThanOrEqual(100);
    expect(maxPossibleStack).toBeLessThanOrEqual(BUSINESS_CONFIG.MAX_DISCOUNT_PERCENT);
  });
});

// ─── Zod Schemas ─────────────────────────────────────────────────

describe("loginSchema", () => {
  it("acepta email válido", () => {
    const result = loginSchema.safeParse({ email: "test@airpipe.com" });
    expect(result.success).toBe(true);
  });

  it("rechaza email inválido", () => {
    const result = loginSchema.safeParse({ email: "not-an-email" });
    expect(result.success).toBe(false);
  });

  it("rechaza email vacío", () => {
    const result = loginSchema.safeParse({ email: "" });
    expect(result.success).toBe(false);
  });
});

describe("otpVerifySchema", () => {
  it("acepta email + código de 6 dígitos", () => {
    const result = otpVerifySchema.safeParse({ email: "test@airpipe.com", code: "123456" });
    expect(result.success).toBe(true);
  });

  it("rechaza código con menos de 6 caracteres", () => {
    const result = otpVerifySchema.safeParse({ email: "test@airpipe.com", code: "123" });
    expect(result.success).toBe(false);
  });

  it("rechaza código con más de 6 caracteres", () => {
    const result = otpVerifySchema.safeParse({ email: "test@airpipe.com", code: "1234567" });
    expect(result.success).toBe(false);
  });
});

describe("registerSchema", () => {
  it("acepta registro válido con campos requeridos", () => {
    const result = registerSchema.safeParse({
      email: "nuevo@empresa.com",
      phone: "5551234567",
      companyName: "Mi Empresa",
      contactName: "Juan Pérez",
    });
    expect(result.success).toBe(true);
  });

  it("acepta registro con campos opcionales", () => {
    const result = registerSchema.safeParse({
      email: "nuevo@empresa.com",
      phone: "5551234567",
      companyName: "Mi Empresa",
      contactName: "Juan Pérez",
      address: "Calle 123",
      city: "CDMX",
      state: "CDMX",
    });
    expect(result.success).toBe(true);
  });

  it("rechaza teléfono corto (< 10 caracteres)", () => {
    const result = registerSchema.safeParse({
      email: "nuevo@empresa.com",
      phone: "12345",
      companyName: "Mi Empresa",
      contactName: "Juan",
    });
    expect(result.success).toBe(false);
  });

  it("rechaza nombre de empresa muy corto (< 2 chars)", () => {
    const result = registerSchema.safeParse({
      email: "nuevo@empresa.com",
      phone: "5551234567",
      companyName: "A",
      contactName: "Juan",
    });
    expect(result.success).toBe(false);
  });
});
