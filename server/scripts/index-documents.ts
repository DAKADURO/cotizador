import * as fs from 'fs';
import * as path from 'path';
import { embeddingService } from '../services/rag/embeddings';
import { qdrantService } from '../services/rag/qdrant-client';
import { v4 as uuidv4 } from 'uuid';
import logger from '../utils/logger';

const log = logger.child({ module: 'index-documents' });

let pdfParse: any = null;
async function getPdfParse() {
  if (!pdfParse) {
    try {
      const mod = require('pdf-parse');
      pdfParse = mod.PDFParse || mod.default || mod;
    } catch (error) {
      log.warn({ err: error }, 'pdf-parse not available, PDF processing disabled');
      return null;
    }
  }
  return pdfParse;
}

interface DocumentChunk {
  id: string;
  content: string;
  metadata: {
    source: string;
    page?: number;
    section?: string;
    chunk_index: number;
  };
}

function chunkText(text: string, chunkSize: number = 500, overlap: number = 50): string[] {
  const chunks: string[] = [];
  const sentences = text.split(/(?<=[.!?])\s+/);

  let currentChunk = '';

  for (const sentence of sentences) {
    if ((currentChunk + sentence).length > chunkSize && currentChunk.length > 0) {
      chunks.push(currentChunk.trim());
      const words = currentChunk.split(' ');
      currentChunk = words.slice(-Math.floor(overlap / 5)).join(' ') + ' ' + sentence;
    } else {
      currentChunk += ' ' + sentence;
    }
  }

  if (currentChunk.trim().length > 0) {
    chunks.push(currentChunk.trim());
  }

  return chunks;
}

async function processPDF(filePath: string): Promise<DocumentChunk[]> {
  const fileName = path.basename(filePath, '.pdf');
  
  try {
    const PDFParser = await getPdfParse();
    if (!PDFParser) {
      log.warn({ fileName }, 'Skipping PDF - pdf-parse not available');
      return [];
    }
    
    const buffer = fs.readFileSync(filePath);
    const uint8Array = new Uint8Array(buffer);
    const parser = new PDFParser(uint8Array);
    await parser.load();
    const pdfText = await parser.getText() || '';
    const info = await parser.getInfo().catch(() => ({}));
    
    const numPages = info?.numPages || 1;
    log.info({ fileName, numPages }, 'Processing PDF');

    const chunks: DocumentChunk[] = [];
    const pages = pdfText.split(/\f/);

    for (let pageNum = 0; pageNum < pages.length; pageNum++) {
      const pageText = pages[pageNum].trim();
      if (pageText.length < 50) continue;

      const pageChunks = chunkText(pageText, 500, 50);

      for (let i = 0; i < pageChunks.length; i++) {
        chunks.push({
          id: uuidv4(),
          content: pageChunks[i],
          metadata: {
            source: fileName,
            page: pageNum + 1,
            chunk_index: i,
          },
        });
      }
    }

    log.info({ fileName, chunkCount: chunks.length }, 'Chunks generated');
    return chunks;
  } catch (error) {
    log.error({ err: error, fileName }, 'Error processing PDF');
    return [];
  }
}

async function processJSON(filePath: string): Promise<DocumentChunk[]> {
  const fileName = path.basename(filePath, '.json');
  const content = JSON.parse(fs.readFileSync(filePath, 'utf-8'));

  const chunks: DocumentChunk[] = [];

  if (content.sections) {
    for (const section of content.sections) {
      chunks.push({
        id: uuidv4(),
        content: `${section.title}\n\n${section.content}`,
        metadata: {
          source: fileName,
          section: section.id,
          chunk_index: chunks.length,
        },
      });
    }
  }

  log.info({ fileName, chunkCount: chunks.length }, 'Processing JSON');
  return chunks;
}

async function processTextFile(filePath: string): Promise<DocumentChunk[]> {
  const fileName = path.basename(filePath, path.extname(filePath));
  const content = fs.readFileSync(filePath, 'utf-8');

  const textChunks = chunkText(content, 500, 50);
  const chunks: DocumentChunk[] = textChunks.map((text, i) => ({
    id: uuidv4(),
    content: text,
    metadata: {
      source: fileName,
      chunk_index: i,
    },
  }));

  log.info({ fileName, chunkCount: chunks.length }, 'Processing TXT');
  return chunks;
}

export async function indexAllDocuments(docsPath: string): Promise<{ success: boolean; chunksIndexed: number; error?: string }> {
  log.info('Starting document indexation');

  try {
    const connected = await qdrantService.checkConnection();
    if (!connected) {
      return { success: false, chunksIndexed: 0, error: 'No se puede conectar a Qdrant' };
    }

    await qdrantService.ensureCollection();

    if (!fs.existsSync(docsPath)) {
      return { success: false, chunksIndexed: 0, error: `Directorio no existe: ${docsPath}` };
    }

    const files = fs.readdirSync(docsPath);
    const pdfFiles = files.filter(f => f.endsWith('.pdf'));
    const jsonFiles = files.filter(f => f.endsWith('.json'));
    const txtFiles = files.filter(f => f.endsWith('.txt'));

    log.info({ pdfCount: pdfFiles.length, jsonCount: jsonFiles.length, txtCount: txtFiles.length }, 'Files found');

    let allChunks: DocumentChunk[] = [];

    for (const file of pdfFiles) {
      const chunks = await processPDF(path.join(docsPath, file));
      allChunks = allChunks.concat(chunks);
    }

    for (const file of jsonFiles) {
      const chunks = await processJSON(path.join(docsPath, file));
      allChunks = allChunks.concat(chunks);
    }

    for (const file of txtFiles) {
      const chunks = await processTextFile(path.join(docsPath, file));
      allChunks = allChunks.concat(chunks);
    }

    if (allChunks.length === 0) {
      return { success: true, chunksIndexed: 0, error: 'No hay documentos para indexar' };
    }

    const estimatedCost = embeddingService.estimateCost(allChunks.length, 200);
    log.info({ totalChunks: allChunks.length, estimatedCost: estimatedCost.toFixed(4) }, 'Starting embedding generation');

    const contents = allChunks.map(c => c.content);
    const embeddings = await embeddingService.generateBatch(contents);

    const documents = allChunks.map((chunk, i) => ({
      id: chunk.id,
      embedding: embeddings[i],
      content: chunk.content,
      metadata: chunk.metadata,
    }));

    log.info('Uploading to Qdrant');
    const batchSize = 100;
    for (let i = 0; i < documents.length; i += batchSize) {
      const batch = documents.slice(i, i + batchSize);
      await qdrantService.upsertDocuments(batch);
      log.info({ progress: `${Math.min(i + batchSize, documents.length)}/${documents.length}` }, 'Upload progress');
    }

    const stats = await qdrantService.getCollectionStats();
    log.info({ vectorCount: stats.vectorCount, chunksIndexed: allChunks.length }, 'Indexation completed');

    return { success: true, chunksIndexed: allChunks.length };
  } catch (error) {
    log.error({ err: error }, 'Error in indexation');
    return { success: false, chunksIndexed: 0, error: String(error) };
  }
}
