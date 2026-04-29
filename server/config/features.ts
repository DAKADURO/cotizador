// server/config/features.ts - FASE 3: RAG con Qdrant

export const FEATURES = {
  // UI
  SHOW_CHAT_TAB: true,
  SHOW_SIZING_FORM: true,
  SHOW_PREQUOTE_FORM: true,
  SHOW_DOCS_SEARCH: true,

  // LLM - FASE 2: Activar extracción de datos
  USE_LLM_FOR_CHAT: true,
  USE_LLM_FOR_SIZING: true,
  USE_LLM_FOR_PREQUOTE: true,

  // Guardrails - FASE 2: Activar
  STRICT_GUARDRAILS: true,
  TOKEN_BUDGETING: true,
  MAX_TOKENS_PER_REQUEST: 2000,
  MAX_REQUESTS_PER_MINUTE: 20,

  // Cache - FASE 2: Activar
  USE_RESPONSE_CACHE: true,
  CACHE_TTL_MINUTES: 30,

  // Histórico - FASE 2: Activar
  SAVE_CONVERSATION_HISTORY: true,

  // Compartir - FASE 2: Activar
  ENABLE_SHARE_QUOTE: true,

  // Multi-LLM (Fase 3+)
  MULTI_LLM_ENABLED: false,

  // ═══════════════════════════════════════════════════════════════
  // FASE 3: RAG con Qdrant
  // ═══════════════════════════════════════════════════════════════
  USE_RAG: true,
  RAG_TOP_K: 5,
  RAG_MIN_SCORE: 0.5,
  RAG_COLLECTION_NAME: 'airpipe_docs',

  // Embeddings
  EMBEDDING_MODEL: 'text-embedding-3-small',
  EMBEDDING_DIMENSIONS: 1536,

  // Cache de embeddings
  CACHE_EMBEDDINGS: true,
  EMBEDDING_CACHE_TTL_HOURS: 24,
};

// Configuración de Qdrant
export const QDRANT_CONFIG = {
  url: process.env.QDRANT_URL || 'http://localhost:6333',
  apiKey: process.env.QDRANT_API_KEY,
  collectionName: 'airpipe_docs',
};

// Configuración de LLM
export const LLM_CONFIG = {
  model: 'gpt-4o',
  maxTokens: 2000,
  temperature: 0.7,
  costs: {
    input: 0.0025,
    output: 0.01
  }
};

export function isFeatureEnabled(feature: keyof typeof FEATURES): boolean {
  return FEATURES[feature] === true;
}
