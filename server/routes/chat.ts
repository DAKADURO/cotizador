import express, { Response } from "express";
import OpenAI from "openai";
import { db } from "../db";
import { chatConversations, chatMessages, products } from "@shared/schema";
import { eq, ilike, or, desc } from "drizzle-orm";
import { authMiddleware, type AuthenticatedRequest } from "../middleware/auth";
import logger from '../utils/logger';
const log = logger.child({ module: 'chat-route' });

const router = express.Router();

// Use OPENAI_API_KEY first, fallback to AI_INTEGRATIONS only if it's not a dummy value
const getValidApiKey = () => {
  const aiIntegrations = process.env.AI_INTEGRATIONS_OPENAI_API_KEY;
  const openaiKey = process.env.OPENAI_API_KEY;
  
  // Prefer the direct OPENAI_API_KEY if set
  if (openaiKey && !openaiKey.includes('DUMMY')) {
    return openaiKey;
  }
  // Use AI_INTEGRATIONS only if it's not a dummy
  if (aiIntegrations && !aiIntegrations.includes('DUMMY')) {
    return aiIntegrations;
  }
  return openaiKey || aiIntegrations;
};

const OPENAI_API_KEY = getValidApiKey();

const openai = new OpenAI({
  apiKey: OPENAI_API_KEY,
  baseURL: "https://api.openai.com/v1"
});

router.post("/", authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { message, conversationId } = req.body;

    if (!message) {
      return res.status(400).json({ success: false, error: "Mensaje requerido" });
    }

    const searchPattern = `%${message}%`;
    const searchResult = await db
      .select({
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
      .limit(5);

    const context = searchResult.length > 0
      ? `Productos encontrados:\n${searchResult.map(p =>
          `- ${p.itemCode}: ${p.description} (DN${p.nominalDiameterMm || 'N/A'}) - $${p.listPriceUsd}`
        ).join('\n')}`
      : '';

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: `Eres un asistente experto en sistemas de tuberia AIRpipe para aire comprimido.
                    Ayudas con dimensionamiento, especificaciones tecnicas y seleccion de productos.
                    Responde siempre en espanol.
                    ${context ? `\n\nContexto de productos:\n${context}` : ''}`
        },
        { role: 'user', content: message }
      ],
      max_tokens: 1000,
      temperature: 0.7
    });

    const responseText = completion.choices[0]?.message?.content || 'Sin respuesta';

    let convId = conversationId;
    if (!convId) {
      const [newConv] = await db
        .insert(chatConversations)
        .values({
          userId: req.user!.id,
          title: message.substring(0, 50),
        })
        .returning();
      convId = newConv.id;
    } else {
      const [existingConv] = await db
        .select()
        .from(chatConversations)
        .where(eq(chatConversations.id, convId))
        .limit(1);
      if (!existingConv || existingConv.userId !== req.user!.id) {
        return res.status(404).json({ success: false, error: "Conversación no encontrada" });
      }
    }

    await db.insert(chatMessages).values([
      { conversationId: convId, role: 'user', content: message },
      { conversationId: convId, role: 'assistant', content: responseText }
    ]);

    res.json({
      success: true,
      response: responseText,
      conversationId: convId,
      sources: searchResult
    });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Error desconocido";
    log.error({ error: errorMessage }, 'Chat error');
    res.status(500).json({ success: false, error: errorMessage });
  }
});

router.get("/conversations", authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const conversations = await db
      .select()
      .from(chatConversations)
      .where(eq(chatConversations.userId, req.user!.id))
      .orderBy(desc(chatConversations.updatedAt));

    res.json({ success: true, conversations });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Error desconocido";
    res.status(500).json({ success: false, error: errorMessage });
  }
});

router.get("/conversations/:id", authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const [conversation] = await db
      .select()
      .from(chatConversations)
      .where(eq(chatConversations.id, req.params.id))
      .limit(1);

    if (!conversation || conversation.userId !== req.user!.id) {
      return res.status(404).json({ success: false, error: "Conversación no encontrada" });
    }

    const conversationMessages = await db
      .select()
      .from(chatMessages)
      .where(eq(chatMessages.conversationId, req.params.id))
      .orderBy(chatMessages.createdAt);

    res.json({ success: true, messages: conversationMessages });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Error desconocido";
    res.status(500).json({ success: false, error: errorMessage });
  }
});

router.delete("/conversations/:id", authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const [conversation] = await db
      .select()
      .from(chatConversations)
      .where(eq(chatConversations.id, req.params.id))
      .limit(1);

    if (!conversation || conversation.userId !== req.user!.id) {
      return res.status(404).json({ success: false, error: "Conversación no encontrada" });
    }

    await db.delete(chatMessages).where(eq(chatMessages.conversationId, req.params.id));
    await db.delete(chatConversations).where(eq(chatConversations.id, req.params.id));
    res.json({ success: true });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Error desconocido";
    res.status(500).json({ success: false, error: errorMessage });
  }
});

export default router;
