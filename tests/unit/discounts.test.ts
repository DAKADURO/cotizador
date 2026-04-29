/**
 * Tests unitarios — server/services/discounts.ts
 *
 * Cobertura completa de la lógica de descuentos:
 * - calculateDiscountBreakdown (base, VIP, proyecto, prepago, cap)
 * - calculateCostPrice (precio lista → precio costo)
 * - calculateSalePrice (precio costo + margen → precio venta)
 * - validateMargin (clamp + validación)
 */
import { describe, it, expect } from "vitest";
import {
  calculateDiscountBreakdown,
  calculateCostPrice,
  calculateSalePrice,
  validateMargin,
  type DiscountContext,
} from "../../server/services/discounts";
import { BUSINESS_CONFIG, type Distributor, type Project } from "@shared/schema";

// ─── Factories ───────────────────────────────────────────────────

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
    vipDiscountPercent: null,
    status: "active",
    approvedBy: null,
    approvedAt: null,
    logoUrl: null,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

function makeProject(overrides: Partial<Project> = {}): Project {
  const future = new Date();
  future.setDate(future.getDate() + 30);
  return {
    id: "00000000-0000-0000-0000-000000000010",
    projectNumber: "PROJ-001",
    distributorId: "00000000-0000-0000-0000-000000000001",
    customerName: "Cliente Test",
    customerContact: null,
    customerEmail: null,
    customerPhone: "5559999999",
    customerAddress: null,
    city: null,
    state: null,
    projectDescription: "Proyecto de prueba",
    estimatedValueUsd: "50000",
    status: "active",
    protectionExpiresAt: future.toISOString(),
    lastUpdateAt: new Date(),
    nextUpdateRequiredAt: null,
    notes: null,
    createdAt: new Date(),
    ...overrides,
  };
}

// ─── calculateDiscountBreakdown ──────────────────────────────────

describe("calculateDiscountBreakdown", () => {
  it("distributor estándar sin proyecto ni prepago → solo base (30%)", () => {
    const ctx: DiscountContext = { distributor: makeDistributor() };
    const result = calculateDiscountBreakdown(ctx);

    expect(result.baseDiscountPercent).toBe(BUSINESS_CONFIG.BASE_DISCOUNT_PERCENT);
    expect(result.projectBonusPercent).toBe(0);
    expect(result.prepayBonusPercent).toBe(0);
    expect(result.totalDiscountPercent).toBe(30);
  });

  it("distributor VIP con descuento custom (40%)", () => {
    const dist = makeDistributor({
      role: "distributor_vip",
      vipDiscountPercent: "40",
    });
    const result = calculateDiscountBreakdown({ distributor: dist });

    expect(result.baseDiscountPercent).toBe(40);
    expect(result.totalDiscountPercent).toBe(40);
  });

  it("distributor VIP sin vipDiscountPercent → usa base (30%)", () => {
    const dist = makeDistributor({
      role: "distributor_vip",
      vipDiscountPercent: null,
    });
    const result = calculateDiscountBreakdown({ distributor: dist });

    expect(result.baseDiscountPercent).toBe(30);
  });

  it("proyecto activo agrega bonus (5%)", () => {
    const project = makeProject({ status: "active" });
    const ctx: DiscountContext = {
      distributor: makeDistributor(),
      project,
    };
    const result = calculateDiscountBreakdown(ctx);

    expect(result.projectBonusPercent).toBe(BUSINESS_CONFIG.PROJECT_BONUS_PERCENT);
    expect(result.totalDiscountPercent).toBe(35);
  });

  it("proyecto expirado NO agrega bonus", () => {
    const past = new Date();
    past.setDate(past.getDate() - 10);
    const project = makeProject({
      status: "active",
      protectionExpiresAt: past.toISOString(),
    });
    const result = calculateDiscountBreakdown({
      distributor: makeDistributor(),
      project,
    });

    expect(result.projectBonusPercent).toBe(0);
    expect(result.totalDiscountPercent).toBe(30);
  });

  it("proyecto con status != active NO agrega bonus", () => {
    const project = makeProject({ status: "lost" });
    const result = calculateDiscountBreakdown({
      distributor: makeDistributor(),
      project,
    });

    expect(result.projectBonusPercent).toBe(0);
  });

  it("prepago agrega bonus (10%)", () => {
    const result = calculateDiscountBreakdown({
      distributor: makeDistributor(),
      isPrepaid: true,
    });

    expect(result.prepayBonusPercent).toBe(BUSINESS_CONFIG.PREPAY_BONUS_PERCENT);
    expect(result.totalDiscountPercent).toBe(40);
  });

  it("stack completo: base(30) + proyecto(5) + prepago(10) = 45%", () => {
    const result = calculateDiscountBreakdown({
      distributor: makeDistributor(),
      project: makeProject(),
      isPrepaid: true,
    });

    expect(result.totalDiscountPercent).toBe(45);
  });

  it("cap al 50%: VIP(45) + proyecto(5) + prepago(10) = 50 (no 60)", () => {
    const dist = makeDistributor({
      role: "distributor_vip",
      vipDiscountPercent: "45",
    });
    const result = calculateDiscountBreakdown({
      distributor: dist,
      project: makeProject(),
      isPrepaid: true,
    });

    expect(result.totalDiscountPercent).toBe(BUSINESS_CONFIG.MAX_DISCOUNT_PERCENT);
    expect(result.baseDiscountPercent).toBe(45);
    expect(result.projectBonusPercent).toBe(5);
    expect(result.prepayBonusPercent).toBe(10);
  });

  it("project null no agrega bonus", () => {
    const result = calculateDiscountBreakdown({
      distributor: makeDistributor(),
      project: null,
    });

    expect(result.projectBonusPercent).toBe(0);
  });
});

// ─── calculateCostPrice ──────────────────────────────────────────

describe("calculateCostPrice", () => {
  it("100 USD con 30% descuento → 70 USD", () => {
    expect(calculateCostPrice(100, 30)).toBe(70);
  });

  it("250 USD con 50% descuento → 125 USD", () => {
    expect(calculateCostPrice(250, 50)).toBe(125);
  });

  it("0% descuento → precio lista intacto", () => {
    expect(calculateCostPrice(100, 0)).toBe(100);
  });

  it("100% descuento → 0 USD", () => {
    expect(calculateCostPrice(100, 100)).toBe(0);
  });

  it("precio $0 con cualquier descuento → 0", () => {
    expect(calculateCostPrice(0, 30)).toBe(0);
  });

  it("maneja decimales correctamente", () => {
    const result = calculateCostPrice(99.99, 30);
    expect(result).toBeCloseTo(69.993, 2);
  });
});

// ─── calculateSalePrice ──────────────────────────────────────────

describe("calculateSalePrice", () => {
  it("costo 70 con 20% margen → 84 USD", () => {
    expect(calculateSalePrice(70, 20)).toBe(84);
  });

  it("margen mínimo forzado a 10% si es menor", () => {
    // Si pides 5%, se clampea a 10%
    const result = calculateSalePrice(100, 5);
    expect(result).toBeCloseTo(110, 2); // 100 * 1.10
  });

  it("margen máximo forzado a 100% si es mayor", () => {
    const result = calculateSalePrice(100, 150);
    expect(result).toBe(200); // 100 * 2.0
  });

  it("margen exactamente en el mínimo (10%) → se acepta", () => {
    expect(calculateSalePrice(100, 10)).toBeCloseTo(110, 2);
  });

  it("margen exactamente en el máximo (100%) → se acepta", () => {
    expect(calculateSalePrice(100, 100)).toBe(200);
  });
});

// ─── validateMargin ──────────────────────────────────────────────

describe("validateMargin", () => {
  it("margen válido (25%) → valid: true, sin cambio", () => {
    const result = validateMargin(25);
    expect(result.valid).toBe(true);
    expect(result.clamped).toBe(25);
  });

  it("margen bajo (5%) → valid: false, clamped a 10", () => {
    const result = validateMargin(5);
    expect(result.valid).toBe(false);
    expect(result.clamped).toBe(BUSINESS_CONFIG.MIN_MARGIN_PERCENT);
  });

  it("margen alto (150%) → valid: false, clamped a 100", () => {
    const result = validateMargin(150);
    expect(result.valid).toBe(false);
    expect(result.clamped).toBe(BUSINESS_CONFIG.MAX_MARGIN_PERCENT);
  });

  it("margen negativo → valid: false, clamped a 10", () => {
    const result = validateMargin(-20);
    expect(result.valid).toBe(false);
    expect(result.clamped).toBe(10);
  });

  it("margen exactamente 10 → valid: true", () => {
    expect(validateMargin(10).valid).toBe(true);
  });

  it("margen exactamente 100 → valid: true", () => {
    expect(validateMargin(100).valid).toBe(true);
  });

  it("margen 0 → valid: false, clamped a 10", () => {
    const result = validateMargin(0);
    expect(result.valid).toBe(false);
    expect(result.clamped).toBe(10);
  });
});
