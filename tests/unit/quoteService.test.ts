/**
 * Tests unitarios — server/services/quoteService.ts
 *
 * Cobertura de QuoteService:
 * - createQuoteWithItems con transacción atómica
 * - Validación de proyecto y ownership
 * - Cálculo de precios server-side
 * - Validación y clampeo de margen
 * - Cálculo de IVA
 * - Fecha de validez (30 días)
 * - Manejo de errores
 */

import { vi, describe, it, expect, beforeEach } from "vitest";
import { BUSINESS_CONFIG } from "@shared/schema";

// ─── Mocks ─────────────────────────────────────────────────────

vi.mock("../../server/storage", () => ({
  storage: {
    getProjectById: vi.fn(),
    getProductById: vi.fn(),
    getProductsByIds: vi.fn(),
    getNextQuoteNumber: vi.fn(),
    createQuote: vi.fn(),
    createQuoteItem: vi.fn(),
    updateProject: vi.fn(),
    createProjectUpdate: vi.fn(),
  },
}));

vi.mock("../../server/db", () => ({
  db: {
    transaction: vi.fn((callback: (tx: null) => Promise<any>) => callback(null)),
  },
}));

vi.mock("../../server/lib/logger", () => ({
  logger: {
    info: vi.fn(),
    error: vi.fn(),
    warn: vi.fn(),
    debug: vi.fn(),
  },
}));

// ─── Imports ───────────────────────────────────────────────────

import {
  QuoteService,
  ServiceError,
  type CreateQuoteInput,
  type QuoteItemInput,
} from "../../server/services/quoteService";
import { storage } from "../../server/storage";
import { db } from "../../server/db";
import { logger } from "../../server/lib/logger";
import type { Distributor, Product, Project } from "@shared/schema";

// ─── Factories ─────────────────────────────────────────────────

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

function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: "prod-001",
    itemCode: "AIR-100",
    description: "Tubo AIRpipe 100mm",
    listPriceUsd: "100.00",
    category: "tubería",
    isActive: true,
    createdAt: new Date(),
    ...overrides,
  };
}

// ─── Tests ─────────────────────────────────────────────────────

describe("QuoteService", () => {
  let quoteService: QuoteService;

  beforeEach(() => {
    vi.clearAllMocks();
    quoteService = new QuoteService();
  });

  describe("createQuoteWithItems", () => {
    // TEST 1: Happy path — successfully creates a quote with items
    it("successfully creates a quote with items (happy path)", async () => {
      const distributor = makeDistributor();
      const product = makeProduct();
      const items: QuoteItemInput[] = [{ productId: "prod-001", quantity: 5, marginPercent: 20 }];

      const mockQuote = {
        id: "quote-001",
        quoteNumber: "Q-001",
        distributorId: distributor.id,
        projectId: null,
        totalUsd: "500.00",
      };

      vi.mocked(storage.getProductsByIds).mockResolvedValue(new Map([["prod-001", product]]));
      vi.mocked(storage.getNextQuoteNumber).mockResolvedValue("Q-001");
      vi.mocked(storage.createQuote).mockResolvedValue(mockQuote);
      vi.mocked(storage.createQuoteItem).mockResolvedValue({} as any);

      const input: CreateQuoteInput = {
        distributor,
        items,
        customerName: "Test Customer",
      };

      const result = await quoteService.createQuoteWithItems(input);

      expect(result.quote).toEqual(mockQuote);
      expect(result.validatedItems).toHaveLength(1);
      expect(vi.mocked(storage.createQuote)).toHaveBeenCalledOnce();
      expect(vi.mocked(storage.createQuoteItem)).toHaveBeenCalledOnce();
      expect(vi.mocked(db.transaction)).toHaveBeenCalledOnce();
      expect(vi.mocked(logger.info)).toHaveBeenCalledOnce();
    });

    // TEST 2: Throws ServiceError when project not found
    it("throws ServiceError when project not found", async () => {
      const distributor = makeDistributor();
      const items: QuoteItemInput[] = [{ productId: "prod-001", quantity: 1, marginPercent: 20 }];

      vi.mocked(storage.getProjectById).mockResolvedValue(null);

      const input: CreateQuoteInput = {
        distributor,
        items,
        projectId: "nonexistent-project",
      };

      await expect(quoteService.createQuoteWithItems(input)).rejects.toThrow(ServiceError);
      await expect(quoteService.createQuoteWithItems(input)).rejects.toThrow("Proyecto no encontrado");
    });

    // TEST 3: Throws ServiceError when project doesn't belong to distributor
    it("throws ServiceError when project doesn't belong to distributor", async () => {
      const distributor = makeDistributor();
      const otherDistributorId = "00000000-0000-0000-0000-000000000999";
      const project = makeProject({ distributorId: otherDistributorId });
      const items: QuoteItemInput[] = [{ productId: "prod-001", quantity: 1, marginPercent: 20 }];

      vi.mocked(storage.getProjectById).mockResolvedValue(project);

      const input: CreateQuoteInput = {
        distributor,
        items,
        projectId: project.id,
      };

      await expect(quoteService.createQuoteWithItems(input)).rejects.toThrow(ServiceError);
      await expect(quoteService.createQuoteWithItems(input)).rejects.toThrow("Proyecto no encontrado");
    });

    // TEST 4: Throws ServiceError when product not found
    it("throws ServiceError when product not found", async () => {
      const distributor = makeDistributor();
      const items: QuoteItemInput[] = [{ productId: "nonexistent-product", quantity: 1, marginPercent: 20 }];

      vi.mocked(storage.getProductsByIds).mockResolvedValue(new Map());

      const input: CreateQuoteInput = {
        distributor,
        items,
      };

      await expect(quoteService.createQuoteWithItems(input)).rejects.toThrow(ServiceError);
      await expect(quoteService.createQuoteWithItems(input)).rejects.toThrow(
        "Producto nonexistent-product no encontrado",
      );
    });

    // TEST 5: Correctly calculates server-side pricing (cost, sale, line total)
    it("correctly calculates server-side pricing (cost, sale, line total)", async () => {
      const distributor = makeDistributor();
      const product = makeProduct({ listPriceUsd: "100.00" });
      const items: QuoteItemInput[] = [{ productId: "prod-001", quantity: 5, marginPercent: 20 }];

      const mockQuote = {
        id: "quote-001",
        quoteNumber: "Q-001",
        distributorId: distributor.id,
        projectId: null,
        totalUsd: "420.00",
      };

      vi.mocked(storage.getProductsByIds).mockResolvedValue(new Map([["prod-001", product]]));
      vi.mocked(storage.getNextQuoteNumber).mockResolvedValue("Q-001");
      vi.mocked(storage.createQuote).mockResolvedValue(mockQuote);
      vi.mocked(storage.createQuoteItem).mockResolvedValue({} as any);

      const input: CreateQuoteInput = {
        distributor,
        items,
      };

      const result = await quoteService.createQuoteWithItems(input);

      const validatedItem = result.validatedItems[0];
      expect(validatedItem.listPriceUsd).toBe("100.00");
      // With 30% base discount: cost = 100 * (1 - 0.30) = 70
      expect(validatedItem.costPriceUsd).toBe("70.00");
      // With 20% margin: sale = 70 * (1 + 0.20) = 84
      expect(validatedItem.salePriceUsd).toBe("84.00");
      // Line total: 84 * 5 = 420
      expect(validatedItem.lineTotalUsd).toBe("420.00");
    });

    // TEST 6: Validates and clamps margin
    it("validates and clamps margin to min/max bounds", async () => {
      const distributor = makeDistributor();
      const product = makeProduct();
      const items: QuoteItemInput[] = [
        { productId: "prod-001", quantity: 1, marginPercent: 5 }, // Below MIN_MARGIN_PERCENT (10%)
      ];

      const mockQuote = {
        id: "quote-001",
        quoteNumber: "Q-001",
        distributorId: distributor.id,
        projectId: null,
        totalUsd: "77.00",
      };

      vi.mocked(storage.getProductsByIds).mockResolvedValue(new Map([["prod-001", product]]));
      vi.mocked(storage.getNextQuoteNumber).mockResolvedValue("Q-001");
      vi.mocked(storage.createQuote).mockResolvedValue(mockQuote);
      vi.mocked(storage.createQuoteItem).mockResolvedValue({} as any);

      const input: CreateQuoteInput = {
        distributor,
        items,
      };

      const result = await quoteService.createQuoteWithItems(input);

      // Should clamp to MIN_MARGIN_PERCENT (10%)
      expect(result.validatedItems[0].marginPercent).toBe("10.00");
      // Cost: 100 * (1 - 0.30) = 70
      // Sale: 70 * (1 + 0.10) = 77
      expect(result.validatedItems[0].salePriceUsd).toBe("77.00");
    });

    // TEST 7: Wraps everything in a DB transaction
    it("wraps everything in a DB transaction", async () => {
      const distributor = makeDistributor();
      const product = makeProduct();
      const items: QuoteItemInput[] = [{ productId: "prod-001", quantity: 1, marginPercent: 20 }];

      const mockQuote = {
        id: "quote-001",
        quoteNumber: "Q-001",
        distributorId: distributor.id,
        projectId: null,
        totalUsd: "84.00",
      };

      vi.mocked(storage.getProductsByIds).mockResolvedValue(new Map([["prod-001", product]]));
      vi.mocked(storage.getNextQuoteNumber).mockResolvedValue("Q-001");
      vi.mocked(storage.createQuote).mockResolvedValue(mockQuote);
      vi.mocked(storage.createQuoteItem).mockResolvedValue({} as any);

      const input: CreateQuoteInput = {
        distributor,
        items,
      };

      await quoteService.createQuoteWithItems(input);

      expect(vi.mocked(db.transaction)).toHaveBeenCalledOnce();
      expect(vi.mocked(db.transaction)).toHaveBeenCalledWith(expect.any(Function));
    });

    // TEST 8: Handles IVA calculation correctly
    it("handles IVA calculation correctly when includeIva is true", async () => {
      const distributor = makeDistributor();
      const product = makeProduct({ listPriceUsd: "100.00" });
      const items: QuoteItemInput[] = [{ productId: "prod-001", quantity: 1, marginPercent: 20 }];

      const mockQuote = {
        id: "quote-001",
        quoteNumber: "Q-001",
        distributorId: distributor.id,
        projectId: null,
        subtotalUsd: "84.00",
        ivaAmountUsd: "13.44",
        totalUsd: "97.44",
      };

      vi.mocked(storage.getProductsByIds).mockResolvedValue(new Map([["prod-001", product]]));
      vi.mocked(storage.getNextQuoteNumber).mockResolvedValue("Q-001");
      vi.mocked(storage.createQuote).mockResolvedValue(mockQuote);
      vi.mocked(storage.createQuoteItem).mockResolvedValue({} as any);

      const input: CreateQuoteInput = {
        distributor,
        items,
        includeIva: true,
      };

      const result = await quoteService.createQuoteWithItems(input);

      // The quote creation call should include IVA calculation
      expect(vi.mocked(storage.createQuote)).toHaveBeenCalledWith(
        expect.objectContaining({
          includeIva: true,
          ivaRate: "16.00",
        }),
      );
    });

    // TEST 9: Sets proper validUntil date (30 days from now)
    it("sets proper validUntil date (30 days from now)", async () => {
      const distributor = makeDistributor();
      const product = makeProduct();
      const items: QuoteItemInput[] = [{ productId: "prod-001", quantity: 1, marginPercent: 20 }];

      const mockQuote = {
        id: "quote-001",
        quoteNumber: "Q-001",
        distributorId: distributor.id,
        projectId: null,
        totalUsd: "84.00",
      };

      vi.mocked(storage.getProductsByIds).mockResolvedValue(new Map([["prod-001", product]]));
      vi.mocked(storage.getNextQuoteNumber).mockResolvedValue("Q-001");
      vi.mocked(storage.createQuote).mockResolvedValue(mockQuote);
      vi.mocked(storage.createQuoteItem).mockResolvedValue({} as any);

      const beforeCall = new Date();
      beforeCall.setDate(beforeCall.getDate() + 30);

      const input: CreateQuoteInput = {
        distributor,
        items,
      };

      await quoteService.createQuoteWithItems(input);

      const afterCall = new Date();
      afterCall.setDate(afterCall.getDate() + 30);

      // Check that validUntil is roughly 30 days from now
      const createQuoteCall = vi.mocked(storage.createQuote).mock.calls[0][0];
      const validUntil = createQuoteCall.validUntil as Date;

      expect(validUntil.getTime()).toBeGreaterThanOrEqual(beforeCall.getTime());
      expect(validUntil.getTime()).toBeLessThanOrEqual(afterCall.getTime() + 1000); // 1s tolerance
    });

    // TEST 10: Handles multiple items
    it("handles multiple items in a quote", async () => {
      const distributor = makeDistributor();
      const product1 = makeProduct({ id: "prod-001", listPriceUsd: "100.00" });
      const product2 = makeProduct({ id: "prod-002", listPriceUsd: "200.00" });
      const items: QuoteItemInput[] = [
        { productId: "prod-001", quantity: 2, marginPercent: 20 },
        { productId: "prod-002", quantity: 3, marginPercent: 25 },
      ];

      const mockQuote = {
        id: "quote-001",
        quoteNumber: "Q-001",
        distributorId: distributor.id,
        projectId: null,
        totalUsd: "720.00",
      };

      vi.mocked(storage.getProductsByIds).mockResolvedValue(
        new Map([
          ["prod-001", product1],
          ["prod-002", product2],
        ]),
      );
      vi.mocked(storage.getNextQuoteNumber).mockResolvedValue("Q-001");
      vi.mocked(storage.createQuote).mockResolvedValue(mockQuote);
      vi.mocked(storage.createQuoteItem).mockResolvedValue({} as any);

      const input: CreateQuoteInput = {
        distributor,
        items,
      };

      const result = await quoteService.createQuoteWithItems(input);

      expect(result.validatedItems).toHaveLength(2);
      expect(vi.mocked(storage.createQuoteItem)).toHaveBeenCalledTimes(2);
    });

    // TEST 11: Updates project status to quoted when project exists
    it("updates project status to quoted when project exists", async () => {
      const distributor = makeDistributor();
      const project = makeProject();
      const product = makeProduct();
      const items: QuoteItemInput[] = [{ productId: "prod-001", quantity: 1, marginPercent: 20 }];

      const mockQuote = {
        id: "quote-001",
        quoteNumber: "Q-001",
        distributorId: distributor.id,
        projectId: project.id,
        totalUsd: "84.00",
      };

      vi.mocked(storage.getProjectById).mockResolvedValue(project);
      vi.mocked(storage.getProductsByIds).mockResolvedValue(new Map([["prod-001", product]]));
      vi.mocked(storage.getNextQuoteNumber).mockResolvedValue("Q-001");
      vi.mocked(storage.createQuote).mockResolvedValue(mockQuote);
      vi.mocked(storage.createQuoteItem).mockResolvedValue({} as any);
      vi.mocked(storage.updateProject).mockResolvedValue(project);
      vi.mocked(storage.createProjectUpdate).mockResolvedValue({} as any);

      const input: CreateQuoteInput = {
        distributor,
        items,
        projectId: project.id,
      };

      await quoteService.createQuoteWithItems(input);

      expect(vi.mocked(storage.updateProject)).toHaveBeenCalledWith(project.id, { status: "quoted" });
      expect(vi.mocked(storage.createProjectUpdate)).toHaveBeenCalledOnce();
    });

    // TEST 12: Handles installation labor and materials costs
    it("handles installation labor and materials costs in total", async () => {
      const distributor = makeDistributor();
      const product = makeProduct({ listPriceUsd: "100.00" });
      const items: QuoteItemInput[] = [{ productId: "prod-001", quantity: 1, marginPercent: 20 }];

      const mockQuote = {
        id: "quote-001",
        quoteNumber: "Q-001",
        distributorId: distributor.id,
        projectId: null,
        subtotalUsd: "234.00",
        totalUsd: "234.00",
      };

      vi.mocked(storage.getProductsByIds).mockResolvedValue(new Map([["prod-001", product]]));
      vi.mocked(storage.getNextQuoteNumber).mockResolvedValue("Q-001");
      vi.mocked(storage.createQuote).mockResolvedValue(mockQuote);
      vi.mocked(storage.createQuoteItem).mockResolvedValue({} as any);

      const input: CreateQuoteInput = {
        distributor,
        items,
        installationLaborUsd: 100,
        installationMaterialsUsd: 50,
        includeIva: false,
      };

      const result = await quoteService.createQuoteWithItems(input);

      // Cost: 100 * (1 - 0.30) = 70, Sale: 70 * 1.20 = 84
      // Total: 84 + 100 + 50 = 234
      const createQuoteCall = vi.mocked(storage.createQuote).mock.calls[0][0];
      expect(createQuoteCall.installationLaborUsd).toBe("100.00");
      expect(createQuoteCall.installationMaterialsUsd).toBe("50.00");
    });
  });
});
