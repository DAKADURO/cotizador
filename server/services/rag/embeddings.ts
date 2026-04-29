import OpenAI from 'openai';
import { FEATURES } from '../../config/features';
import logger from '../../utils/logger';
const log = logger.child({ module: 'embeddings' });

// Use OPENAI_API_KEY first, skip DUMMY values
const getValidApiKey = () => {
  const openaiKey = process.env.OPENAI_API_KEY;
  const aiIntegrations = process.env.AI_INTEGRATIONS_OPENAI_API_KEY;
  if (openaiKey && !openaiKey.includes('DUMMY')) return openaiKey;
  if (aiIntegrations && !aiIntegrations.includes('DUMMY')) return aiIntegrations;
  return openaiKey || aiIntegrations;
};

// For embeddings, use direct OpenAI API (not Replit proxy which doesn't support embeddings)
const openai = new OpenAI({
  apiKey: getValidApiKey(),
  // Don't use AI_INTEGRATIONS_OPENAI_BASE_URL for embeddings - it doesn't support this endpoint
});

// NOTE: In PM2 cluster mode, each worker has its own embeddingCache Map.
// This means cache is per-worker (reduced hit rate but still functional).
// For shared cache across workers, migrate to Redis.
const embeddingCache = new Map<string, { embedding: number[]; timestamp: number }>();

export async function generateEmbedding(text: string): Promise<number[]> {
  const normalizedText = text.toLowerCase().trim().substring(0, 500);
  const cacheKey = normalizedText;

  if (FEATURES.CACHE_EMBEDDINGS) {
    const cached = embeddingCache.get(cacheKey);
    if (cached) {
      const ageHours = (Date.now() - cached.timestamp) / (1000 * 60 * 60);
      if (ageHours < FEATURES.EMBEDDING_CACHE_TTL_HOURS) {
        return cached.embedding;
      }
      embeddingCache.delete(cacheKey);
    }
  }

  try {
    const response = await openai.embeddings.create({
      model: FEATURES.EMBEDDING_MODEL,
      input: text,
    });

    const embedding = response.data[0].embedding;

    if (FEATURES.CACHE_EMBEDDINGS) {
      embeddingCache.set(cacheKey, {
        embedding,
        timestamp: Date.now(),
      });

      if (embeddingCache.size > 1000) {
        const oldestKey = embeddingCache.keys().next().value;
        if (oldestKey) embeddingCache.delete(oldestKey);
      }
    }

    return embedding;
  } catch (error) {
    log.error({ err: error }, 'Error generating embedding');
    throw new Error(`Failed to generate embedding: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

export async function generateEmbeddingsBatch(texts: string[]): Promise<number[][]> {
  const batchSize = 100;
  const allEmbeddings: number[][] = [];

  try {
    for (let i = 0; i < texts.length; i += batchSize) {
      const batch = texts.slice(i, i + batchSize);

      const response = await openai.embeddings.create({
        model: FEATURES.EMBEDDING_MODEL,
        input: batch,
      });

      const embeddings = response.data.map(d => d.embedding);
      allEmbeddings.push(...embeddings);

      if (i + batchSize < texts.length) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }

    return allEmbeddings;
  } catch (error) {
    log.error({ err: error }, 'Error generating batch embeddings');
    throw new Error(`Failed to generate batch embeddings: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

export function estimateEmbeddingCost(textCount: number, avgTokensPerText: number = 200): number {
  const totalTokens = textCount * avgTokensPerText;
  return (totalTokens / 1000) * 0.00002;
}

export const embeddingService = {
  generate: generateEmbedding,
  generateBatch: generateEmbeddingsBatch,
  estimateCost: estimateEmbeddingCost,
};
