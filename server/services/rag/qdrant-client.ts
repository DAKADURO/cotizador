import { QdrantClient } from '@qdrant/js-client-rest';
import { QDRANT_CONFIG, FEATURES } from '../../config/features';
import logger from '../../utils/logger';

const log = logger.child({ module: 'qdrant-client' });

let qdrantClient: QdrantClient | null = null;

export function getQdrantClient(): QdrantClient {
  if (!qdrantClient) {
    qdrantClient = new QdrantClient({
      url: QDRANT_CONFIG.url,
      apiKey: QDRANT_CONFIG.apiKey,
    });
  }
  return qdrantClient;
}

export async function checkQdrantConnection(): Promise<boolean> {
  try {
    const client = getQdrantClient();
    const collections = await client.getCollections();
    log.info({ collections: collections.collections.map(c => c.name) }, 'Qdrant connected');
    return true;
  } catch (error) {
    log.error({ err: error }, 'Error connecting to Qdrant');
    return false;
  }
}

export async function ensureCollection(): Promise<void> {
  const client = getQdrantClient();
  const collectionName = QDRANT_CONFIG.collectionName;

  try {
    await client.getCollection(collectionName);
    log.info({ collectionName }, 'Collection exists');
  } catch (error) {
    log.info({ collectionName }, 'Creating collection');
    await client.createCollection(collectionName, {
      vectors: {
        size: FEATURES.EMBEDDING_DIMENSIONS,
        distance: 'Cosine',
      },
    });
    log.info({ collectionName }, 'Collection created');
  }
}

export async function searchSimilar(
  embedding: number[],
  limit: number = FEATURES.RAG_TOP_K,
  minScore: number = FEATURES.RAG_MIN_SCORE
): Promise<Array<{
  id: string;
  score: number;
  content: string;
  metadata: any;
}>> {
  const client = getQdrantClient();

  const results = await client.search(QDRANT_CONFIG.collectionName, {
    vector: embedding,
    limit,
    score_threshold: minScore,
    with_payload: true,
  });

  return results.map(result => ({
    id: result.id as string,
    score: result.score,
    content: (result.payload as any)?.content || '',
    metadata: {
      source: (result.payload as any)?.source,
      page: (result.payload as any)?.page,
      section: (result.payload as any)?.section,
      chunkIndex: (result.payload as any)?.chunk_index,
    },
  }));
}

export async function upsertDocuments(
  documents: Array<{
    id: string;
    embedding: number[];
    content: string;
    metadata: any;
  }>
): Promise<void> {
  const client = getQdrantClient();

  const points = documents.map(doc => ({
    id: doc.id,
    vector: doc.embedding,
    payload: {
      content: doc.content,
      ...doc.metadata,
    },
  }));

  await client.upsert(QDRANT_CONFIG.collectionName, {
    wait: true,
    points,
  });

  log.info({ count: documents.length }, 'Documents inserted into Qdrant');
}

export async function getCollectionStats(): Promise<{
  vectorCount: number;
  segmentsCount: number;
}> {
  const client = getQdrantClient();
  const info = await client.getCollection(QDRANT_CONFIG.collectionName);

  return {
    vectorCount: info.points_count || 0,
    segmentsCount: info.segments_count || 0,
  };
}

export async function deleteCollection(): Promise<void> {
  const client = getQdrantClient();
  await client.deleteCollection(QDRANT_CONFIG.collectionName);
  log.info({ collectionName: QDRANT_CONFIG.collectionName }, 'Collection deleted');
}

export const qdrantService = {
  getClient: getQdrantClient,
  checkConnection: checkQdrantConnection,
  ensureCollection,
  searchSimilar,
  upsertDocuments,
  getCollectionStats,
  deleteCollection,
};
