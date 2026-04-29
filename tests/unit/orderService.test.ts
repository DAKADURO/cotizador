/**
 * Tests unitarios — server/services/orderService.ts
 *
 * Cobertura de OrderService:
 * - createOrderWithItems con transacción atómica
 * - Validación de proyecto y ownership
 * - Cálculo de precios server-side
 * - Aplicación de descuentos
 * - Manejo de prepaid payment type (descuento extra)
 * - Cálculo de line totals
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
    getNextOrderNumber: vi.fn(),
    createPurchaseOrder: vi.fn(),
    createPurchaseOrderItem: vi.fn(),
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
  OrderService,
  ServiceError,
  type CreateOrderInput,
  type OrderItemInput,
} from "../../server/services/orderService";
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

describe("OrderService", () => {
  let orderService: OrderService;

  beforeEach(() => {
    vi.clearAllMocks();
    orderService = new OrderService();
  });

  describe("createOrderWithItems", () => {
    // TEST 1: Happy path — successfully creates an order with items
    it("successfully creates an order with items (happy path)", async () => {
      const distributor = makeDistributor();
      const product = makeProduct();
      const items: OrderItemInput[] = [{ productId: "prod-001", quantity: 5 }];

      const mockOrder = {
        id: "order-001",
        orderNumber: "O-001",
        distributorId: distributor.id,
        projectId: null,
        totalUsd: "350.00",
      };

      vi.mocked(storage.getProductsByIds).mockResolvedValue(new Map([["prod-001", product]]));
      vi.mocked(storage.getNextOrderNumber).mockResolvedValue("O-001");
      vi.mocked(storage.createPurchaseOrder).mockResolvedValue(mockOrder);
      vi.mocked(storage.createPurchaseOrderItem).mockResolvedValue({} as any);

      const input: CreateOrderInput = {
        distributor,
        items,
      };

      const result = await orderService.createOrderWithItems(input);

      expect(result.order).toEqual(mockOrder);
      expect(result.validatedItems).toHaveLength(1);
      expect(vi.mocked(storage.createPurchaseOrder)).toHaveBeenCalledOnce();
      expect(vi.mocked(storage.createPurchaseOrderItem)).toHaveBeenCalledOnce();
      expect(vi.mocked(db.transaction)).toHaveBeenCalledOnce();
      expect(vi.mocked(logger.info)).toHaveBeenCalledOnce();
    });

    // TEST 2: Throws ServiceError when project not found
    it("throws ServiceError when project not found", async () => {
      const distributor = makeDistributor();
      const items: OrderItemInput[] = [{ productId: "prod-001", quantity: 1 }];

      vi.mocked(storage.getProjectById).mockResolvedValue(null);

      const input: CreateOrderInput = {
        distributor,
        items,
        projectId: "nonexistent-project",
      };

      await expect(orderService.createOrderWithItems(input)).rejects.toThrow(ServiceError);
      await expect(orderService.createOrderWithItems(input)).rejects.toThrow("Proyecto no encontrado");
    });

    // TEST 3: Throws ServiceError when product not found
    it("throws ServiceError when product not found", async () => {
      const distributor = makeDistributor();
      const items: OrderItemInput[] = [{ productId: "nonexistent-product", quantity: 1 }];

      vi.mocked(storage.getProductsByIds).mockResolvedValue(new Map());

      const input: CreateOrderInput = {
        distributor,
        items,
      };

      await expect(orderService.createOrderWithItems(input)).rejects.toThrow(ServiceError);
      await expect(orderService.createOrderWithItems(input)).rejects.toThrow(
        "Producto nonexistent-product no encontrado",
      );
    });

    // TEST 4: Correctly applies discount calculation (base 30%)
    it("correctly applies discount calculation (base 30%)", async () => {
      const distributor = makeDistributor();
      const product = makeProduct({ listPriceUsd: "100.00" });
      const items: OrderItemInput[] = [{ productId: "prod-001", quantity: 1 }];

      const mockOrder = {
        id: "order-001",
        orderNumber: "O-001",
        distributorId: distributor.id,
        projectId: null,
        totalUsd: "70.00",
      };

      vi.mocked(storage.getProductsByIds).mockResolvedValue(new Map([["prod-001", product]]));
      vi.mocked(storage.getNextOrderNumber).mockResolvedValue("O-001");
      vi.mocked(storage.createPurchaseOrder).mockResolvedValue(mockOrder);
      vi.mocked(storage.createPurchaseOrderItem).mockResolvedValue({} as any);

      const input: CreateOrderInput = {
        distributor,
        items,
      };

      const result = await orderService.createOrderWithItems(input);

      const validatedItem = result.validatedItems[0];
      expect(validatedItem.listPriceUsd).toBe("100.00");
      // With 30% base discount: 100 * (1 - 0.30) = 70
      expect(validatedItem.costPriceUsd).toBe("70.00");
      expect(validatedItem.discountPercent).toBe("30.00");
      expect(validatedItem.lineTotalUsd).toBe("70.00");
    });

    // TEST 5: Handles prepaid payment type (extra 10% discount)
    it("handles prepaid payment type (extra 10% discount)", async () => {
      const distributor = makeDistributor();
      const product = makeProduct({ listPriceUsd: "100.00" });
      const items: OrderItemInput[] = [{ productId: "prod-001", quantity: 1 }];

      const mockOrder = {
        id: "order-001",
        orderNumber: "O-001",
        distributorId: distributor.id,
        projectId: null,
        paymentType: "prepaid",
        totalUsd: "60.00",
      };

      vi.mocked(storage.getProductsByIds).mockResolvedValue(new Map([["prod-001", product]]));
      vi.mocked(storage.getNextOrderNumber).mockResolvedValue("O-001");
      vi.mocked(storage.createPurchaseOrder).mockResolvedValue(mockOrder);
      vi.mocked(storage.createPurchaseOrderItem).mockResolvedValue({} as any);

      const input: CreateOrderInput = {
        distributor,
        items,
        paymentType: "prepaid",
      };

      const result = await orderService.createOrderWithItems(input);

      const validatedItem = result.validatedItems[0];
      // With 30% base + 10% prepaid = 40% total discount
      // 100 * (1 - 0.40) = 60
      expect(validatedItem.discountPercent).toBe("40.00");
      expect(validatedItem.costPriceUsd).toBe("60.00");
      expect(validatedItem.lineTotalUsd).toBe("60.00");
    });

    // TEST 6: Wraps everything in a DB transaction
    it("wraps everything in a DB transaction", async () => {
      const distributor = makeDistributor();
      const product = makeProduct();
      const items: OrderItemInput[] = [{ productId: "prod-001", quantity: 1 }];

      const mockOrder = {
        id: "order-001",
        orderNumber: "O-001",
        distributorId: distributor.id,
        projectId: null,
        totalUsd: "70.00",
      };

      vi.mocked(storage.getProductsByIds).mockResolvedValue(new Map([["prod-001", product]]));
      vi.mocked(storage.getNextOrderNumber).mockResolvedValue("O-001");
      vi.mocked(storage.createPurchaseOrder).mockResolvedValue(mockOrder);
      vi.mocked(storage.createPurchaseOrderItem).mockResolvedValue({} as any);

      const input: CreateOrderInput = {
        distributor,
        items,
      };

      await orderService.createOrderWithItems(input);

      expect(vi.mocked(db.transaction)).toHaveBeenCalledOnce();
      expect(vi.mocked(db.transaction)).toHaveBeenCalledWith(expect.any(Function));
    });

    // TEST 7: Calculates line totals correctly
    it("calculates line totals correctly", async () => {
      const distributor = makeDistributor();
      const product = makeProduct({ listPriceUsd: "100.00" });
      const items: OrderItemInput[] = [{ productId: "prod-001", quantity: 5 }];

      const mockOrder = {
        id: "order-001",
        orderNumber: "O-001",
        distributorId: distributor.id,
        projectId: null,
        totalUsd: "350.00",
      };

      vi.mocked(storage.getProductsByIds).mockResolvedValue(new Map([["prod-001", product]]));
      vi.mocked(storage.getNextOrderNumber).mockResolvedValue("O-001");
      vi.mocked(storage.createPurchaseOrder).mockResolvedValue(mockOrder);
      vi.mocked(storage.createPurchaseOrderItem).mockResolvedValue({} as any);

      const input: CreateOrderInput = {
        distributor,
        items,
      };

      const result = await orderService.createOrderWithItems(input);

      const validatedItem = result.validatedItems[0];
      // Cost: 100 * (1 - 0.30) = 70
      // Line total: 70 * 5 = 350
      expect(validatedItem.costPriceUsd).toBe("70.00");
      expect(validatedItem.quantity).toBe(5);
      expect(validatedItem.lineTotalUsd).toBe("350.00");
    });

    // TEST 8: Throws error when project doesn't belong to distributor
    it("throws ServiceError when project doesn't belong to distributor", async () => {
      const distributor = makeDistributor();
      const otherDistributorId = "00000000-0000-0000-0000-000000000999";
      const project = makeProject({ distributorId: otherDistributorId });
      const items: OrderItemInput[] = [{ productId: "prod-001", quantity: 1 }];

      vi.mocked(storage.getProjectById).mockResolvedValue(project);

      const input: CreateOrderInput = {
        distributor,
        items,
        projectId: project.id,
      };

      await expect(orderService.createOrderWithItems(input)).rejects.toThrow(ServiceError);
      await expect(orderService.createOrderWithItems(input)).rejects.toThrow("Proyecto no encontrado");
    });

    // TEST 9: Handles multiple items in an order
    it("handles multiple items in an order", async () => {
      const distributor = makeDistributor();
      const product1 = makeProduct({ id: "prod-001", listPriceUsd: "100.00" });
      const product2 = makeProduct({ id: "prod-002", listPriceUsd: "200.00" });
      const items: OrderItemInput[] = [
        { productId: "prod-001", quantity: 2 },
        { productId: "prod-002", quantity: 3 },
      ];

      const mockOrder = {
        id: "order-001",
        orderNumber: "O-001",
        distributorId: distributor.id,
        projectId: null,
        totalUsd: "560.00",
      };

      vi.mocked(storage.getProductsByIds).mockResolvedValue(
        new Map([
          ["prod-001", product1],
          ["prod-002", product2],
        ]),
      );
      vi.mocked(storage.getNextOrderNumber).mockResolvedValue("O-001");
      vi.mocked(storage.createPurchaseOrder).mockResolvedValue(mockOrder);
      vi.mocked(storage.createPurchaseOrderItem).mockResolvedValue({} as any);

      const input: CreateOrderInput = {
        distributor,
        items,
      };

      const result = await orderService.createOrderWithItems(input);

      expect(result.validatedItems).toHaveLength(2);
      expect(vi.mocked(storage.createPurchaseOrderItem)).toHaveBeenCalledTimes(2);
      // Product1: 100 * 0.70 * 2 = 140
      // Product2: 200 * 0.70 * 3 = 420
      // Total: 560
      expect(result.validatedItems[0].lineTotalUsd).toBe("140.00");
      expect(result.validatedItems[1].lineTotalUsd).toBe("420.00");
    });

    // TEST 10: Uses credit payment type by default
    it("uses credit payment type by default", async () => {
      const distributor = makeDistributor();
      const product = makeProduct();
      const items: OrderItemInput[] = [{ productId: "prod-001", quantity: 1 }];

      const mockOrder = {
        id: "order-001",
        orderNumber: "O-001",
        distributorId: distributor.id,
        projectId: null,
        paymentType: "credit",
        totalUsd: "70.00",
      };

      vi.mocked(storage.getProductsByIds).mockResolvedValue(new Map([["prod-001", product]]));
      vi.mocked(storage.getNextOrderNumber).mockResolvedValue("O-001");
      vi.mocked(storage.createPurchaseOrder).mockResolvedValue(mockOrder);
      vi.mocked(storage.createPurchaseOrderItem).mockResolvedValue({} as any);

      const input: CreateOrderInput = {
        distributor,
        items,
      };

      await orderService.createOrderWithItems(input);

      const createOrderCall = vi.mocked(storage.createPurchaseOrder).mock.calls[0][0];
      expect(createOrderCall.paymentType).toBe("credit");
    });

    // TEST 11: Handles quantity clamping (minimum 1)
    it("handles quantity clamping (minimum 1)", async () => {
      const distributor = makeDistributor();
      const product = makeProduct();
      const items: OrderItemInput[] = [
        { productId: "prod-001", quantity: 0 }, // Should be clamped to 1
      ];

      const mockOrder = {
        id: "order-001",
        orderNumber: "O-001",
        distributorId: distributor.id,
        projectId: null,
        totalUsd: "70.00",
      };

      vi.mocked(storage.getProductsByIds).mockResolvedValue(new Map([["prod-001", product]]));
      vi.mocked(storage.getNextOrderNumber).mockResolvedValue("O-001");
      vi.mocked(storage.createPurchaseOrder).mockResolvedValue(mockOrder);
      vi.mocked(storage.createPurchaseOrderItem).mockResolvedValue({} as any);

      const input: CreateOrderInput = {
        distributor,
        items,
      };

      const result = await orderService.createOrderWithItems(input);

      expect(result.validatedItems[0].quantity).toBe(1);
      expect(result.validatedItems[0].lineTotalUsd).toBe("70.00");
    });

    // TEST 12: Logs order creation with correct metadata
    it("logs order creation with correct metadata", async () => {
      const distributor = makeDistributor();
      const product = makeProduct();
      const items: OrderItemInput[] = [{ productId: "prod-001", quantity: 1 }];

      const mockOrder = {
        id: "order-001",
        orderNumber: "O-001",
        distributorId: distributor.id,
        projectId: null,
        totalUsd: "70.00",
      };

      vi.mocked(storage.getProductsByIds).mockResolvedValue(new Map([["prod-001", product]]));
      vi.mocked(storage.getNextOrderNumber).mockResolvedValue("O-001");
      vi.mocked(storage.createPurchaseOrder).mockResolvedValue(mockOrder);
      vi.mocked(storage.createPurchaseOrderItem).mockResolvedValue({} as any);

      const input: CreateOrderInput = {
        distributor,
        items,
      };

      await orderService.createOrderWithItems(input);

      expect(vi.mocked(logger.info)).toHaveBeenCalledWith(
        expect.objectContaining({
          orderId: "order-001",
          orderNumber: "O-001",
          distributorId: distributor.id,
          itemCount: 1,
        }),
        "Purchase order created successfully",
      );
    });

    // TEST 13: Preserves product information in validated items
    it("preserves product information in validated items", async () => {
      const distributor = makeDistributor();
      const product = makeProduct({
        id: "prod-001",
        itemCode: "AIR-200",
        description: "Tubo AIRpipe 200mm",
      });
      const items: OrderItemInput[] = [{ productId: "prod-001", quantity: 1 }];

      const mockOrder = {
        id: "order-001",
        orderNumber: "O-001",
        distributorId: distributor.id,
        projectId: null,
        totalUsd: "70.00",
      };

      vi.mocked(storage.getProductsByIds).mockResolvedValue(new Map([["prod-001", product]]));
      vi.mocked(storage.getNextOrderNumber).mockResolvedValue("O-001");
      vi.mocked(storage.createPurchaseOrder).mockResolvedValue(mockOrder);
      vi.mocked(storage.createPurchaseOrderItem).mockResolvedValue({} as any);

      const input: CreateOrderInput = {
        distributor,
        items,
      };

      const result = await orderService.createOrderWithItems(input);

      const validatedItem = result.validatedItems[0];
      expect(validatedItem.productId).toBe("prod-001");
      expect(validatedItem.itemCode).toBe("AIR-200");
      expect(validatedItem.description).toBe("Tubo AIRpipe 200mm");
    });
  });
});
