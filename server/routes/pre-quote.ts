import express, { Response } from "express";
import { db } from "../db";
import { products, distributors } from "@shared/schema";
import { eq, and, inArray } from "drizzle-orm";
import { authMiddleware, type AuthenticatedRequest } from "../middleware/auth";
import {
  calculateDiscountBreakdown,
  calculateSalePrice,
} from "../services/discounts";
import logger from '../utils/logger';
const log = logger.child({ module: 'pre-quote' });

const router = express.Router();

interface QuoteItem {
  productId?: string;
  itemCode?: string;
  quantity: number;
}

interface CalculateRequest {
  items: QuoteItem[];
  installationIncluded?: boolean;
  installationCostPercent?: number;
  marginPercent?: number;
}

router.post("/calculate", authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { items, installationIncluded = false, installationCostPercent = 15, marginPercent = 25 }: CalculateRequest = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, error: "Items requeridos" });
    }

    const [userDistributor] = await db
      .select()
      .from(distributors)
      .where(eq(distributors.id, req.user!.id))
      .limit(1);

    const discountInfo = calculateDiscountBreakdown({
      distributor: userDistributor,
      project: null,
      isPrepaid: false,
    });

    const itemCodes = items
      .filter(item => item.itemCode)
      .map(item => item.itemCode!);
    
    const productIds = items
      .filter(item => item.productId)
      .map(item => item.productId!);

    let productResults: Array<{
      id: string;
      itemCode: string;
      description: string;
      listPriceUsd: string;
      nominalDiameterMm: number | null;
    }> = [];

    if (itemCodes.length > 0) {
      const byCode = await db
        .select({
          id: products.id,
          itemCode: products.itemCode,
          description: products.description,
          listPriceUsd: products.listPriceUsd,
          nominalDiameterMm: products.nominalDiameterMm,
        })
        .from(products)
        .where(inArray(products.itemCode, itemCodes));
      productResults = [...productResults, ...byCode];
    }

    if (productIds.length > 0) {
      const byId = await db
        .select({
          id: products.id,
          itemCode: products.itemCode,
          description: products.description,
          listPriceUsd: products.listPriceUsd,
          nominalDiameterMm: products.nominalDiameterMm,
        })
        .from(products)
        .where(inArray(products.id, productIds));
      productResults = [...productResults, ...byId];
    }

    const productMap = new Map(
      productResults.map(p => [p.itemCode, p])
    );
    const productMapById = new Map(
      productResults.map(p => [p.id, p])
    );

    const quoteLines: Array<{
      itemCode: string;
      description: string;
      quantity: number;
      listPrice: number;
      costPrice: number;
      salePrice: number;
      lineTotal: number;
      dn: number | null;
    }> = [];

    let subtotalList = 0;
    let subtotalCost = 0;
    let subtotalSale = 0;

    for (const item of items) {
      const product = item.itemCode 
        ? productMap.get(item.itemCode)
        : item.productId 
          ? productMapById.get(item.productId)
          : null;

      if (!product) {
        continue;
      }

      const listPrice = parseFloat(product.listPriceUsd);
      const costPrice = listPrice * (1 - discountInfo.totalDiscountPercent / 100);
      const salePrice = calculateSalePrice(costPrice, marginPercent);
      const lineTotal = salePrice * item.quantity;

      quoteLines.push({
        itemCode: product.itemCode,
        description: product.description,
        quantity: item.quantity,
        listPrice,
        costPrice,
        salePrice,
        lineTotal,
        dn: product.nominalDiameterMm,
      });

      subtotalList += listPrice * item.quantity;
      subtotalCost += costPrice * item.quantity;
      subtotalSale += lineTotal;
    }

    let installationCost = 0;
    if (installationIncluded) {
      installationCost = subtotalSale * (installationCostPercent / 100);
    }

    const total = subtotalSale + installationCost;

    res.json({
      success: true,
      quote: {
        lines: quoteLines,
        summary: {
          subtotalList,
          subtotalCost,
          subtotalSale,
          installationCost,
          installationIncluded,
          installationPercent: installationCostPercent,
          total,
          marginPercent,
          discountPercent: discountInfo.totalDiscountPercent,
          discountTier: discountInfo.levelName,
        },
        itemCount: quoteLines.length,
        totalQuantity: quoteLines.reduce((sum, line) => sum + line.quantity, 0),
      }
    });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Error desconocido";
    log.error({ error: errorMessage }, 'Pre-quote calculation error');
    res.status(500).json({ success: false, error: errorMessage });
  }
});

router.get("/products", authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { dn, category } = req.query;

    const result = await db
      .select({
        id: products.id,
        itemCode: products.itemCode,
        description: products.description,
        listPriceUsd: products.listPriceUsd,
        nominalDiameterMm: products.nominalDiameterMm,
        category: products.category,
      })
      .from(products)
      .where(eq(products.isActive, true));

    let filtered = result;
    if (dn) {
      filtered = filtered.filter(p => p.nominalDiameterMm === Number(dn));
    }
    if (category) {
      filtered = filtered.filter(p => p.category === category);
    }

    res.json({ success: true, products: filtered });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Error desconocido";
    res.status(500).json({ success: false, error: errorMessage });
  }
});

router.get("/sizing", authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { flowRate, pressure, length } = req.query;

    if (!flowRate || !pressure) {
      return res.status(400).json({ 
        success: false, 
        error: "Se requiere flowRate (CFM) y pressure (PSI)" 
      });
    }

    const cfm = Number(flowRate);
    const psi = Number(pressure);
    const pipeLength = Number(length) || 100;

    let recommendedDn: number;
    if (cfm <= 50) recommendedDn = 20;
    else if (cfm <= 100) recommendedDn = 25;
    else if (cfm <= 200) recommendedDn = 40;
    else if (cfm <= 400) recommendedDn = 50;
    else if (cfm <= 700) recommendedDn = 63;
    else if (cfm <= 1200) recommendedDn = 80;
    else if (cfm <= 2000) recommendedDn = 100;
    else if (cfm <= 3500) recommendedDn = 150;
    else recommendedDn = 200;

    const recommendedProducts = await db
      .select({
        id: products.id,
        itemCode: products.itemCode,
        description: products.description,
        listPriceUsd: products.listPriceUsd,
        nominalDiameterMm: products.nominalDiameterMm,
        category: products.category,
      })
      .from(products)
      .where(
        and(
          eq(products.nominalDiameterMm, recommendedDn),
          eq(products.isActive, true)
        )
      );

    res.json({
      success: true,
      sizing: {
        flowRate: cfm,
        pressure: psi,
        pipeLength,
        recommendedDn,
        recommendedProducts,
        notes: `Para un flujo de ${cfm} CFM a ${psi} PSI, se recomienda DN${recommendedDn}`
      }
    });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Error desconocido";
    res.status(500).json({ success: false, error: errorMessage });
  }
});

export default router;
