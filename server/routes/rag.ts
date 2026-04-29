import express, { Response } from "express";
import OpenAI from "openai";
import { db } from "../db";
import { products } from "@shared/schema";
import { ilike, or, sql } from "drizzle-orm";
import { authMiddleware, type AuthenticatedRequest } from "../middleware/auth";
import logger from '../utils/logger';
const log = logger.child({ module: 'rag-route' });

const router = express.Router();

// Use OPENAI_API_KEY first, skip DUMMY values
const getValidApiKey = () => {
  const openaiKey = process.env.OPENAI_API_KEY;
  const aiIntegrations = process.env.AI_INTEGRATIONS_OPENAI_API_KEY;
  if (openaiKey && !openaiKey.includes('DUMMY')) return openaiKey;
  if (aiIntegrations && !aiIntegrations.includes('DUMMY')) return aiIntegrations;
  return openaiKey || aiIntegrations;
};
const OPENAI_API_KEY = getValidApiKey();

const openai = new OpenAI({
  apiKey: OPENAI_API_KEY,
  baseURL: "https://api.openai.com/v1"
});

router.post("/search", authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { query, limit = 5 } = req.body;

    if (!query) {
      return res.status(400).json({ success: false, error: "Query requerido" });
    }

    const searchPattern = `%${query}%`;

    const productResults = await db
      .select({
        id: products.id,
        itemCode: products.itemCode,
        description: products.description,
        nominalDiameterMm: products.nominalDiameterMm,
        category: products.category,
        listPriceUsd: products.listPriceUsd,
      })
      .from(products)
      .where(
        or(
          ilike(products.description, searchPattern),
          ilike(products.itemCode, searchPattern)
        )
      )
      .limit(Number(limit));

    let documentResults: Array<{ id: string; title: string; content: string; source: string | null; category: string | null }> = [];
    try {
      const docQuery = await db.execute(sql`
        SELECT id, title, content, source, category
        FROM rag_documents
        WHERE title ILIKE ${searchPattern} OR content ILIKE ${searchPattern}
        LIMIT ${Number(limit)}
      `);
      documentResults = docQuery.rows as any[];
    } catch (docError) {
      log.info('rag_documents table not available, continuing without documents');
    }

    res.json({
      success: true,
      results: {
        products: productResults,
        documents: documentResults,
        totalProducts: productResults.length,
        totalDocuments: documentResults.length,
      }
    });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Error desconocido";
    log.error({ error: errorMessage }, 'RAG search error');
    res.status(500).json({ success: false, error: errorMessage });
  }
});

router.post("/embed", authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { text } = req.body;

    if (!text) {
      return res.status(400).json({ success: false, error: "Texto requerido" });
    }

    const embeddingResponse = await openai.embeddings.create({
      model: "text-embedding-3-small",
      input: text,
    });

    const embedding = embeddingResponse.data[0].embedding;

    res.json({
      success: true,
      embedding,
      dimensions: embedding.length
    });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Error desconocido";
    log.error({ error: errorMessage }, 'RAG embedding error');
    res.status(500).json({ success: false, error: errorMessage });
  }
});

router.get("/stats", authMiddleware, async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const productCount = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(products);

    let documentCount = 0;
    try {
      const docCountResult = await db.execute(sql`SELECT count(*)::int as count FROM rag_documents`);
      documentCount = (docCountResult.rows[0] as any)?.count || 0;
    } catch (e) {
      log.info('rag_documents table not available');
    }

    res.json({
      success: true,
      stats: {
        totalProducts: productCount[0]?.count || 0,
        totalDocuments: documentCount,
      }
    });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Error desconocido";
    res.status(500).json({ success: false, error: errorMessage });
  }
});

export default router;
