import { embeddingService } from './embeddings';
import { qdrantService } from './qdrant-client';
import { FEATURES } from '../../config/features';
import logger from '../../utils/logger';
const log = logger.child({ module: 'rag-service' });

interface RAGContext {
  content: string;
  source: string;
  page?: number;
  score: number;
}

interface RAGResult {
  contexts: RAGContext[];
  augmentedPrompt: string;
  totalChunks: number;
  avgScore: number;
}

export async function retrieveContext(query: string): Promise<RAGResult> {
  if (!FEATURES.USE_RAG) {
    return {
      contexts: [],
      augmentedPrompt: '',
      totalChunks: 0,
      avgScore: 0,
    };
  }

  try {
    const queryEmbedding = await embeddingService.generate(query);

    const results = await qdrantService.searchSimilar(
      queryEmbedding,
      FEATURES.RAG_TOP_K,
      FEATURES.RAG_MIN_SCORE
    );

    if (results.length === 0) {
      return {
        contexts: [],
        augmentedPrompt: '',
        totalChunks: 0,
        avgScore: 0,
      };
    }

    const contexts: RAGContext[] = results.map(r => ({
      content: r.content,
      source: r.metadata.source || 'Documento AIRpipe',
      page: r.metadata.page,
      score: r.score,
    }));

    const contextText = contexts
      .map((ctx, i) => {
        const pageInfo = ctx.page ? ` (página ${ctx.page})` : '';
        return `[Fuente ${i + 1}: ${ctx.source}${pageInfo}]\n${ctx.content}`;
      })
      .join('\n\n---\n\n');

    const augmentedPrompt = `
CONTEXTO DE DOCUMENTACIÓN AIRPIPE:
════════════════════════════════════════

${contextText}

════════════════════════════════════════
INSTRUCCIONES:
- Usa la información del contexto anterior para responder
- Si la información está en el contexto, cítala con la fuente
- Si no encuentras la respuesta en el contexto, indícalo claramente
- Sé preciso y técnico
════════════════════════════════════════
`;

    const avgScore = contexts.reduce((sum, c) => sum + c.score, 0) / contexts.length;

    return {
      contexts,
      augmentedPrompt,
      totalChunks: contexts.length,
      avgScore: Math.round(avgScore * 100) / 100,
    };
  } catch (error) {
    log.error({ err: error }, 'RAG retrieval error');
    return {
      contexts: [],
      augmentedPrompt: '',
      totalChunks: 0,
      avgScore: 0,
    };
  }
}

export function needsRAG(message: string): boolean {
  const ragIndicators = [
    'especificación', 'especificaciones', 'specs',
    'certificación', 'certificado', 'iso', 'fda',
    'instalación', 'instalar', 'montaje',
    'torque', 'apriete', 'presión máxima',
    'temperatura', 'material', 'aluminio',
    'garantía', 'manual', 'catálogo',
    'dimensiones', 'medidas', 'peso',
    'norma', 'estándar', 'cumple',
    'cómo se', 'cuál es el', 'qué dice',
    'según', 'documentación', 'ficha técnica',
    'dn20', 'dn25', 'dn40', 'dn50', 'dn63', 'dn80', 'dn100', 'dn150', 'dn200',
    'conector', 'codo', 'tee', 'válvula', 'quick drop',
    'sku', 'código', 'referencia',
    'resistencia', 'corrosión', 'vacío', 'vacuum',
    'limpieza', 'aire comprimido', 'pureza',
  ];

  const messageLower = message.toLowerCase();
  return ragIndicators.some(indicator => messageLower.includes(indicator));
}

export function formatResponseWithCitations(
  response: string,
  contexts: RAGContext[]
): string {
  if (contexts.length === 0) return response;

  const citations = contexts
    .map((ctx, i) => {
      const pageInfo = ctx.page ? `, pág. ${ctx.page}` : '';
      return `[${i + 1}] ${ctx.source}${pageInfo} (relevancia: ${Math.round(ctx.score * 100)}%)`;
    })
    .join('\n');

  return `${response}\n\n📚 **Fuentes consultadas:**\n${citations}`;
}

export const ragService = {
  retrieveContext,
  needsRAG,
  formatResponseWithCitations,
};
