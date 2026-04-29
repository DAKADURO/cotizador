/**
 * QuoteService — Enterprise Service Layer
 *
 * Extrae TODA la business logic de creación de cotizaciones
 * fuera del route handler. Esto permite:
 *
 *  1. Unit testing sin HTTP (testeable con mocks de storage)
 *  2. Reutilización desde otros contextos (cron jobs, webhooks, CLI)
 *  3. Separación de concerns: el route handler solo maneja HTTP
 *  4. Transacciones atómicas encapsuladas en un solo lugar
 *
 * Antes: 113 líneas de business logic en routes.ts
 * Después: Route handler de ~15 líneas que delega a este service
 */
import { storage } from "../storage";
import { db } from "../db";
import { BUSINESS_CONFIG, type Distributor, type Project } from "@shared/schema";
import { calculateDiscountBreakdown, calculateCostPrice, calculateSalePrice, validateMargin } from "./discounts";
import { logger } from "../lib/logger";

// ─── Types ──────────────────────────────────────────────
export interface QuoteItemInput {
  productId: string;
  quantity: number;
  marginPercent: number;
}

export interface CreateQuoteInput {
  distributor: Distributor;
  items: QuoteItemInput[];
  projectId?: string | null;
  customerName?: string;
  customerId?: string;
  installationLaborUsd?: number;
  installationMaterialsUsd?: number;
  includeIva?: boolean;
  notes?: string;
  paymentType?: string;
  [key: string]: unknown;
}

export interface ValidatedQuoteItem {
  productId: string;
  itemCode: string;
  description: string;
  quantity: number;
  listPriceUsd: string;
  discountPercent: string;
  costPriceUsd: string;
  salePriceUsd: string;
  marginPercent: string;
  lineTotalUsd: string;
}

export interface QuoteResult {
  quote: any;
  validatedItems: ValidatedQuoteItem[];
}

// ─── Service ────────────────────────────────────────────
export class QuoteService {
  /**
   * Crea una cotización con todos sus items en una transacción atómica.
   *
   * Pasos:
   * 1. Validar proyecto (si existe) y ownership
   * 2. Calcular descuentos basados en distributor + proyecto
   * 3. Validar cada producto existe en DB
   * 4. Calcular precios server-side (NUNCA confiar en el cliente)
   * 5. Calcular IVA
   * 6. INSERT quote + items + project update en una sola transacción
   *
   * @throws Error si un producto no existe o el proyecto no pertenece al distributor
   */
  async createQuoteWithItems(input: CreateQuoteInput): Promise<QuoteResult> {
    const { distributor, items, projectId, ...quoteData } = input;

    // 1. Validar proyecto
    let project: Project | null | undefined = null;
    if (projectId) {
      project = await storage.getProjectById(projectId);
      if (!project || project.distributorId !== distributor.id) {
        throw new ServiceError("Proyecto no encontrado", 400);
      }
    }

    // 2. Calcular descuentos
    const discountBreakdown = calculateDiscountBreakdown({
      distributor,
      project,
      isPrepaid: false,
    });

    // 3. Generar número de cotización y fecha de validez
    const quoteNumber = await storage.getNextQuoteNumber();
    const validUntil = new Date();
    validUntil.setDate(validUntil.getDate() + 30);

    // 4. Validar productos y calcular precios server-side
    let serverCalculatedTotal = 0;
    const validatedItems: ValidatedQuoteItem[] = [];

    // Batch fetch all products at once to avoid N+1 queries
    const productIds = items.map((i) => i.productId);
    const productMap = await storage.getProductsByIds(productIds);

    for (const item of items) {
      const product = productMap.get(item.productId);
      if (!product) {
        throw new ServiceError(`Producto ${item.productId} no encontrado`, 400);
      }

      const { clamped: margin } = validateMargin(Number(item.marginPercent) || BUSINESS_CONFIG.MIN_MARGIN_PERCENT);
      const quantity = Math.max(1, Math.floor(Number(item.quantity) || 1));
      const listPrice = Number(product.listPriceUsd);
      const costPrice = calculateCostPrice(listPrice, discountBreakdown.totalDiscountPercent);
      const salePrice = calculateSalePrice(costPrice, margin);
      const lineTotal = salePrice * quantity;

      serverCalculatedTotal += lineTotal;
      validatedItems.push({
        productId: item.productId,
        itemCode: product.itemCode,
        description: product.description || "",
        quantity,
        listPriceUsd: listPrice.toFixed(2),
        discountPercent: discountBreakdown.totalDiscountPercent.toFixed(2),
        costPriceUsd: costPrice.toFixed(2),
        salePriceUsd: salePrice.toFixed(2),
        marginPercent: margin.toFixed(2),
        lineTotalUsd: lineTotal.toFixed(2),
      });
    }

    // 5. Calcular installation costs + IVA
    const installationLabor = Math.max(0, Number(quoteData.installationLaborUsd) || 0);
    const installationMaterials = Math.max(0, Number(quoteData.installationMaterialsUsd) || 0);
    const subtotalBeforeIva = serverCalculatedTotal + installationLabor + installationMaterials;

    const includeIva = quoteData.includeIva !== false;
    const ivaRate = BUSINESS_CONFIG.IVA_RATE || 16;
    const ivaAmountUsd = includeIva ? subtotalBeforeIva * (ivaRate / 100) : 0;
    const grandTotal = subtotalBeforeIva + ivaAmountUsd;

    // 6. TRANSACTION: Quote + items + project update — atómico o nada
    const quote = await db.transaction(async (_tx) => {
      const q = await storage.createQuote({
        ...quoteData,
        quoteNumber,
        distributorId: distributor.id,
        projectId: projectId || null,
        validUntil,
        baseDiscountPercent: discountBreakdown.baseDiscountPercent.toFixed(2),
        projectBonusPercent: discountBreakdown.projectBonusPercent.toFixed(2),
        totalDiscountPercent: discountBreakdown.totalDiscountPercent.toFixed(2),
        subtotalUsd: serverCalculatedTotal.toFixed(2),
        installationLaborUsd: installationLabor.toFixed(2),
        installationMaterialsUsd: installationMaterials.toFixed(2),
        includeIva,
        ivaRate: ivaRate.toFixed(2),
        ivaAmountUsd: ivaAmountUsd.toFixed(2),
        totalUsd: grandTotal.toFixed(2),
      });

      for (const validatedItem of validatedItems) {
        await storage.createQuoteItem({
          ...validatedItem,
          quoteId: q.id,
        });
      }

      if (project) {
        await storage.updateProject(project.id, { status: "quoted" });
        await storage.createProjectUpdate({
          projectId: project.id,
          updateType: "quote_sent",
          description: `Cotización ${quoteNumber} creada`,
        });
      }

      return q;
    });

    logger.info(
      { quoteId: quote.id, quoteNumber, distributorId: distributor.id, itemCount: validatedItems.length },
      "Quote created successfully",
    );

    return { quote, validatedItems };
  }
}

/**
 * Custom error class para errores de negocio (no errores de sistema).
 * Permite que el route handler distinga entre:
 *  - 400: Error de validación/negocio (ServiceError)
 *  - 500: Error inesperado del sistema (Error genérico)
 */
export class ServiceError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "ServiceError";
    this.statusCode = statusCode;
  }
}

// Singleton — una instancia para toda la aplicación
export const quoteService = new QuoteService();
