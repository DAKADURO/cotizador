/**
 * OrderService — Enterprise Service Layer
 *
 * Encapsula la business logic de creación de órdenes de compra.
 * Paralelo al QuoteService, permite unit testing sin HTTP,
 * reutilización desde cron jobs/webhooks, y transacciones atómicas.
 */
import { storage } from "../storage";
import { db } from "../db";
import { type Distributor, type Project } from "@shared/schema";
import { calculateDiscountBreakdown, calculateCostPrice } from "./discounts";
import { ServiceError } from "./quoteService";
import { logger } from "../lib/logger";

export interface OrderItemInput {
  productId: string;
  quantity: number;
}

export interface CreateOrderInput {
  distributor: Distributor;
  items: OrderItemInput[];
  projectId?: string | null;
  paymentType?: string;
  [key: string]: unknown;
}

export interface ValidatedOrderItem {
  productId: string;
  itemCode: string;
  description: string;
  quantity: number;
  listPriceUsd: string;
  discountPercent: string;
  costPriceUsd: string;
  lineTotalUsd: string;
}

export interface OrderResult {
  order: any;
  validatedItems: ValidatedOrderItem[];
}

export class OrderService {
  async createOrderWithItems(input: CreateOrderInput): Promise<OrderResult> {
    const { distributor, items, projectId, paymentType = "credit", ...orderData } = input;

    // 1. Validar proyecto
    let project: Project | null | undefined = null;
    if (projectId) {
      project = await storage.getProjectById(projectId);
      if (!project || project.distributorId !== distributor.id) {
        throw new ServiceError("Proyecto no encontrado", 400);
      }
    }

    // 2. Calcular descuentos (con prepago si aplica)
    const isPrepaid = paymentType === "prepaid";
    const discountBreakdown = calculateDiscountBreakdown({
      distributor,
      project,
      isPrepaid,
    });

    // 3. Generar número de orden
    const orderNumber = await storage.getNextOrderNumber();

    // 4. Validar productos y calcular precios server-side
    let serverCalculatedTotal = 0;
    const validatedItems: ValidatedOrderItem[] = [];

    // Batch fetch all products at once to avoid N+1 queries
    const productIds = items.map((i) => i.productId);
    const productMap = await storage.getProductsByIds(productIds);

    for (const item of items) {
      const product = productMap.get(item.productId);
      if (!product) {
        throw new ServiceError(`Producto ${item.productId} no encontrado`, 400);
      }

      const quantity = Math.max(1, Math.floor(Number(item.quantity) || 1));
      const listPrice = Number(product.listPriceUsd);
      const costPrice = calculateCostPrice(listPrice, discountBreakdown.totalDiscountPercent);
      const lineTotal = costPrice * quantity;

      serverCalculatedTotal += lineTotal;
      validatedItems.push({
        productId: item.productId,
        itemCode: product.itemCode,
        description: product.description || "",
        quantity,
        listPriceUsd: listPrice.toFixed(2),
        discountPercent: discountBreakdown.totalDiscountPercent.toFixed(2),
        costPriceUsd: costPrice.toFixed(2),
        lineTotalUsd: lineTotal.toFixed(2),
      });
    }

    // 5. TRANSACTION: Order + items — atómico o nada
    const order = await db.transaction(async (_tx) => {
      const o = await storage.createPurchaseOrder({
        ...orderData,
        orderNumber,
        distributorId: distributor.id,
        projectId: projectId || null,
        paymentType,
        discountPercent: discountBreakdown.totalDiscountPercent.toFixed(2),
        subtotalUsd: serverCalculatedTotal.toFixed(2),
        totalUsd: serverCalculatedTotal.toFixed(2),
      });

      for (const validatedItem of validatedItems) {
        await storage.createPurchaseOrderItem({
          ...validatedItem,
          purchaseOrderId: o.id,
        });
      }

      return o;
    });

    logger.info(
      { orderId: order.id, orderNumber, distributorId: distributor.id, itemCount: validatedItems.length },
      "Purchase order created successfully",
    );

    return { order, validatedItems };
  }
}

// Re-export ServiceError for consistency
export { ServiceError } from "./quoteService";

// Singleton
export const orderService = new OrderService();
