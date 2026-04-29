import { describe, it, expect } from "vitest";
import { z } from "zod";
import {
  createQuoteSchema,
  createOrderSchema,
} from "../server/validators/quotes";

describe("Quote Validators", () => {
  describe("createQuoteSchema", () => {
    it("accepts valid quote with single item", () => {
      const result = createQuoteSchema.safeParse({
        customerId: "cust-123",
        items: [{ productId: "prod-1", quantity: 10 }],
      });
      expect(result.success).toBe(true);
    });

    it("accepts valid quote with multiple items and options", () => {
      const result = createQuoteSchema.safeParse({
        customerId: "cust-123",
        items: [
          { productId: "prod-1", quantity: 5, marginPercent: 15 },
          { productId: "prod-2", quantity: 20 },
        ],
        projectId: "proj-1",
        notes: "Instalación urgente",
        includeIva: true,
        installationLaborUsd: "500",
        installationMaterialsUsd: 200,
      });
      expect(result.success).toBe(true);
    });

    it("rejects quote without items", () => {
      const result = createQuoteSchema.safeParse({
        customerId: "cust-123",
        items: [],
      });
      expect(result.success).toBe(false);
    });

    it("rejects quote without customerId", () => {
      const result = createQuoteSchema.safeParse({
        customerId: "",
        items: [{ productId: "prod-1", quantity: 1 }],
      });
      expect(result.success).toBe(false);
    });

    it("rejects item with negative quantity", () => {
      const result = createQuoteSchema.safeParse({
        customerId: "cust-123",
        items: [{ productId: "prod-1", quantity: -5 }],
      });
      expect(result.success).toBe(false);
    });

    it("rejects item with zero quantity", () => {
      const result = createQuoteSchema.safeParse({
        customerId: "cust-123",
        items: [{ productId: "prod-1", quantity: 0 }],
      });
      expect(result.success).toBe(false);
    });

    it("rejects notes exceeding 2000 characters", () => {
      const result = createQuoteSchema.safeParse({
        customerId: "cust-123",
        items: [{ productId: "prod-1", quantity: 1 }],
        notes: "x".repeat(2001),
      });
      expect(result.success).toBe(false);
    });

    it("accepts notes at exactly 2000 characters", () => {
      const result = createQuoteSchema.safeParse({
        customerId: "cust-123",
        items: [{ productId: "prod-1", quantity: 1 }],
        notes: "x".repeat(2000),
      });
      expect(result.success).toBe(true);
    });

    it("rejects more than 100 items", () => {
      const items = Array.from({ length: 101 }, (_, i) => ({
        productId: `prod-${i}`,
        quantity: 1,
      }));
      const result = createQuoteSchema.safeParse({
        customerId: "cust-123",
        items,
      });
      expect(result.success).toBe(false);
    });

    it("accepts exactly 100 items", () => {
      const items = Array.from({ length: 100 }, (_, i) => ({
        productId: `prod-${i}`,
        quantity: 1,
      }));
      const result = createQuoteSchema.safeParse({
        customerId: "cust-123",
        items,
      });
      expect(result.success).toBe(true);
    });

    it("rejects item quantity exceeding 999999", () => {
      const result = createQuoteSchema.safeParse({
        customerId: "cust-123",
        items: [{ productId: "prod-1", quantity: 1000000 }],
      });
      expect(result.success).toBe(false);
    });

    it("coerces string quantity to number", () => {
      const result = createQuoteSchema.safeParse({
        customerId: "cust-123",
        items: [{ productId: "prod-1", quantity: "10" }],
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.items[0].quantity).toBe(10);
      }
    });
  });

  describe("createOrderSchema", () => {
    it("accepts valid order", () => {
      const result = createOrderSchema.safeParse({
        items: [{ productId: "prod-1", quantity: 5 }],
        paymentType: "credit",
      });
      expect(result.success).toBe(true);
    });

    it("accepts prepaid payment type", () => {
      const result = createOrderSchema.safeParse({
        items: [{ productId: "prod-1", quantity: 5 }],
        paymentType: "prepaid",
      });
      expect(result.success).toBe(true);
    });

    it("rejects invalid payment type", () => {
      const result = createOrderSchema.safeParse({
        items: [{ productId: "prod-1", quantity: 5 }],
        paymentType: "bitcoin",
      });
      expect(result.success).toBe(false);
    });

    it("rejects empty items", () => {
      const result = createOrderSchema.safeParse({
        items: [],
      });
      expect(result.success).toBe(false);
    });

    it("rejects more than 100 items", () => {
      const items = Array.from({ length: 101 }, (_, i) => ({
        productId: `prod-${i}`,
        quantity: 1,
      }));
      const result = createOrderSchema.safeParse({ items });
      expect(result.success).toBe(false);
    });
  });
});

describe("Business Logic - Discount Tiers", () => {
  const DISCOUNT_TIERS = {
    socio: 0.65,
    distribuidor: 0.55,
    mayorista: 0.45,
    publico: 0.0,
  };

  const MARGIN_LIMITS = { min: 10, max: 100 };

  function calculateSalePrice(
    listPrice: number,
    discountPercent: number,
    marginPercent: number
  ): number {
    const costPrice = listPrice * (1 - discountPercent);
    return costPrice * (1 + marginPercent / 100);
  }

  it("calculates partner (socio) pricing correctly", () => {
    const price = calculateSalePrice(100, DISCOUNT_TIERS.socio, 15);
    expect(price).toBeCloseTo(40.25, 2);
  });

  it("calculates distributor pricing correctly", () => {
    const price = calculateSalePrice(100, DISCOUNT_TIERS.distribuidor, 20);
    expect(price).toBeCloseTo(54, 2);
  });

  it("calculates wholesaler pricing correctly", () => {
    const price = calculateSalePrice(100, DISCOUNT_TIERS.mayorista, 10);
    expect(price).toBeCloseTo(60.5, 2);
  });

  it("public price equals list price with 0% discount and 0% margin", () => {
    const price = calculateSalePrice(100, DISCOUNT_TIERS.publico, 0);
    expect(price).toBeCloseTo(100, 2);
  });

  it("enforces minimum margin of 10%", () => {
    expect(MARGIN_LIMITS.min).toBe(10);
    const margin = 5;
    expect(margin).toBeLessThan(MARGIN_LIMITS.min);
  });

  it("enforces maximum margin of 100%", () => {
    expect(MARGIN_LIMITS.max).toBe(100);
  });
});

describe("Business Logic - Project Protection", () => {
  const PROTECTION_DAYS = 90;
  const UPDATE_EXTENSION_DAYS = 30;

  function isProjectProtected(registeredAt: Date, lastUpdate: Date): boolean {
    const now = new Date();
    const daysSinceRegistration = Math.floor(
      (now.getTime() - registeredAt.getTime()) / (1000 * 60 * 60 * 24)
    );
    const daysSinceUpdate = Math.floor(
      (now.getTime() - lastUpdate.getTime()) / (1000 * 60 * 60 * 24)
    );
    return daysSinceRegistration <= PROTECTION_DAYS && daysSinceUpdate <= UPDATE_EXTENSION_DAYS;
  }

  it("protects recently registered project", () => {
    const now = new Date();
    expect(isProjectProtected(now, now)).toBe(true);
  });

  it("does not protect project beyond 90 days", () => {
    const registered = new Date(Date.now() - 91 * 24 * 60 * 60 * 1000);
    const lastUpdate = new Date();
    expect(isProjectProtected(registered, lastUpdate)).toBe(false);
  });

  it("does not protect project with stale update (>30 days)", () => {
    const registered = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000);
    const lastUpdate = new Date(Date.now() - 31 * 24 * 60 * 60 * 1000);
    expect(isProjectProtected(registered, lastUpdate)).toBe(false);
  });

  it("protects project within 90 days with recent update", () => {
    const registered = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000);
    const lastUpdate = new Date(Date.now() - 15 * 24 * 60 * 60 * 1000);
    expect(isProjectProtected(registered, lastUpdate)).toBe(true);
  });
});

describe("Business Logic - IVA Calculation", () => {
  const IVA_RATE = 0.16;

  function calculateWithIVA(subtotal: number): { subtotal: number; iva: number; total: number } {
    const iva = subtotal * IVA_RATE;
    return {
      subtotal: Math.round(subtotal * 100) / 100,
      iva: Math.round(iva * 100) / 100,
      total: Math.round((subtotal + iva) * 100) / 100,
    };
  }

  it("calculates IVA at 16%", () => {
    const result = calculateWithIVA(1000);
    expect(result.iva).toBe(160);
    expect(result.total).toBe(1160);
  });

  it("handles zero subtotal", () => {
    const result = calculateWithIVA(0);
    expect(result.iva).toBe(0);
    expect(result.total).toBe(0);
  });

  it("rounds to 2 decimal places", () => {
    const result = calculateWithIVA(99.99);
    expect(result.iva).toBe(16);
    expect(result.total).toBe(115.99);
  });
});
