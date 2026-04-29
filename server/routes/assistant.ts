import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { sizingService } from '../services/sizing/calculator';
import { prequoteService } from '../services/prequote/generator';
import { chatService } from '../services/llm/chat';
import { historyService } from '../services/chat/history';
import { shareService } from '../services/share/quote-share';
import { guardrailsService } from '../services/llm/guardrails';
import { ragService } from '../services/rag/rag-service';
import { qdrantService } from '../services/rag/qdrant-client';
import { indexAllDocuments } from '../scripts/index-documents';
import { FEATURES } from '../config/features';
import { authMiddleware, type AuthenticatedRequest } from '../middleware/auth';
import logger from '../utils/logger';
const log = logger.child({ module: 'assistant' });

const router = Router();

const sizingSchema = z.object({
  systemLengthM: z.union([z.string(), z.number()]).transform(val => {
    const num = typeof val === 'string' ? parseFloat(val) : val;
    if (isNaN(num) || num <= 0) throw new Error('Longitud debe ser un número positivo');
    return num;
  }),
  flowScfm: z.union([z.string(), z.number()]).transform(val => {
    const num = typeof val === 'string' ? parseFloat(val) : val;
    if (isNaN(num) || num <= 0) throw new Error('Flujo debe ser un número positivo');
    return num;
  }),
  pressurePsi: z.union([z.string(), z.number()]).transform(val => {
    const num = typeof val === 'string' ? parseFloat(val) : val;
    if (isNaN(num) || num <= 0) throw new Error('Presión debe ser un número positivo');
    return num;
  }),
  systemType: z.enum(['closed_loop', 'linear'], {
    errorMap: () => ({ message: 'Tipo de sistema debe ser closed_loop o linear' })
  }),
});

const prequoteSchema = z.object({
  pipeDiameterDn: z.union([z.string(), z.number()]).transform(val => {
    const num = typeof val === 'string' ? parseInt(val, 10) : val;
    if (isNaN(num) || ![20, 25, 40, 50, 63, 80, 100, 150, 200].includes(num)) {
      throw new Error('Diámetro inválido');
    }
    return num;
  }),
  totalLengthM: z.union([z.string(), z.number()]).transform(val => {
    const num = typeof val === 'string' ? parseFloat(val) : val;
    if (isNaN(num) || num <= 0) throw new Error('Longitud debe ser un número positivo');
    return num;
  }),
  num90Elbows: z.union([z.string(), z.number()]).optional().transform(val => {
    if (val === undefined || val === '') return 0;
    const num = typeof val === 'string' ? parseInt(val, 10) : val;
    return isNaN(num) ? 0 : Math.max(0, num);
  }),
  num45Elbows: z.union([z.string(), z.number()]).optional().transform(val => {
    if (val === undefined || val === '') return 0;
    const num = typeof val === 'string' ? parseInt(val, 10) : val;
    return isNaN(num) ? 0 : Math.max(0, num);
  }),
  numTees: z.union([z.string(), z.number()]).optional().transform(val => {
    if (val === undefined || val === '') return 0;
    const num = typeof val === 'string' ? parseInt(val, 10) : val;
    return isNaN(num) ? 0 : Math.max(0, num);
  }),
  numQuickDrops: z.union([z.string(), z.number()]).optional().transform(val => {
    if (val === undefined || val === '') return 0;
    const num = typeof val === 'string' ? parseInt(val, 10) : val;
    return isNaN(num) ? 0 : Math.max(0, num);
  }),
  numBallValves: z.union([z.string(), z.number()]).optional().transform(val => {
    if (val === undefined || val === '') return 0;
    const num = typeof val === 'string' ? parseInt(val, 10) : val;
    return isNaN(num) ? 0 : Math.max(0, num);
  }),
  numEndCaps: z.union([z.string(), z.number()]).optional().transform(val => {
    if (val === undefined || val === '') return 2;
    const num = typeof val === 'string' ? parseInt(val, 10) : val;
    return isNaN(num) ? 2 : Math.max(0, num);
  }),
  includeInstallation: z.boolean().optional().default(false),
  discountPercent: z.union([z.string(), z.number()]).optional().transform(val => {
    if (val === undefined || val === '') return 0;
    const num = typeof val === 'string' ? parseFloat(val) : val;
    return isNaN(num) ? 0 : Math.min(100, Math.max(0, num));
  }),
  clientName: z.string().optional(),
  projectName: z.string().optional(),
});

const chatSchema = z.object({
  message: z.string().min(1, 'Se requiere el campo message'),
  conversationId: z.string().uuid().optional(),
  history: z.array(z.object({
    role: z.enum(['user', 'assistant']),
    content: z.string()
  })).optional().default([]),
});

router.get('/features', (req: Request, res: Response) => {
  res.json({
    showChat: FEATURES.SHOW_CHAT_TAB,
    showSizingForm: FEATURES.SHOW_SIZING_FORM,
    showPrequoteForm: FEATURES.SHOW_PREQUOTE_FORM,
    showDocsSearch: FEATURES.SHOW_DOCS_SEARCH,
    llmEnabled: FEATURES.USE_LLM_FOR_CHAT,
    shareEnabled: FEATURES.ENABLE_SHARE_QUOTE,
    historyEnabled: FEATURES.SAVE_CONVERSATION_HISTORY
  });
});

router.post('/sizing', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const validated = sizingSchema.safeParse(req.body);

    if (!validated.success) {
      return res.status(400).json({
        success: false,
        error: validated.error.errors.map(e => e.message).join(', ')
      });
    }

    const result = sizingService.calculate(validated.data);
    res.json(result);
  } catch (error) {
    log.error({ err: error }, 'Sizing error');
    res.status(500).json({ success: false, error: 'Error calculando dimensionamiento' });
  }
});

router.post('/prequote', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const validated = prequoteSchema.safeParse(req.body);

    if (!validated.success) {
      return res.status(400).json({
        success: false,
        error: validated.error.errors.map(e => e.message).join(', ')
      });
    }

    const result = await prequoteService.generate(validated.data);
    res.json(result);
  } catch (error) {
    log.error({ err: error }, 'Prequote error');
    res.status(500).json({ success: false, error: 'Error generando pre-cotización' });
  }
});

router.post('/chat', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!FEATURES.USE_LLM_FOR_CHAT) {
      return res.status(503).json({
        success: false,
        error: 'El chat con IA no está habilitado actualmente'
      });
    }

    const validated = chatSchema.safeParse(req.body);

    if (!validated.success) {
      return res.status(400).json({
        success: false,
        error: validated.error.errors.map(e => e.message).join(', ')
      });
    }

    const { message, conversationId, history } = validated.data;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ success: false, error: 'No autenticado' });
    }

    if (FEATURES.SAVE_CONVERSATION_HISTORY && (conversationId || history.length === 0)) {
      const response = await chatService.chat({
        message,
        conversationId,
        userId
      });

      return res.json({
        success: true,
        message: response.message,
        conversationId: response.conversationId,
        toolResults: response.toolResults,
        usage: response.usage,
        warnings: response.warnings
      });
    }

    const response = await chatService.legacyChat([
      ...history,
      { role: 'user', content: message }
    ]);

    res.json({
      success: true,
      message: response.message,
      toolResults: response.toolResults
    });
  } catch (error: any) {
    log.error({ err: error }, 'Chat error');
    res.status(500).json({
      success: false,
      error: error.message || 'Error procesando mensaje. Intenta de nuevo.'
    });
  }
});

router.get('/conversations', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, error: 'No autenticado' });
    }

    const conversations = await historyService.getConversations(userId);
    res.json({ success: true, conversations });
  } catch (error) {
    log.error({ err: error }, 'Error fetching conversations');
    res.status(500).json({ success: false, error: 'Error obteniendo conversaciones' });
  }
});

router.get('/conversations/:id', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const userId = req.user?.id as string;

    if (!userId) {
      return res.status(401).json({ success: false, error: 'No autenticado' });
    }

    const conversation = await historyService.getConversationWithMessages(id, userId);

    if (!conversation) {
      return res.status(404).json({ success: false, error: 'Conversación no encontrada' });
    }

    res.json({ success: true, conversation });
  } catch (error) {
    log.error({ err: error }, 'Error fetching conversation');
    res.status(500).json({ success: false, error: 'Error obteniendo conversación' });
  }
});

router.delete('/conversations/:id', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const userId = req.user?.id as string;

    if (!userId) {
      return res.status(401).json({ success: false, error: 'No autenticado' });
    }

    const deleted = await historyService.deleteConversation(id, userId);

    if (!deleted) {
      return res.status(404).json({ success: false, error: 'Conversación no encontrada' });
    }

    res.json({ success: true });
  } catch (error) {
    log.error({ err: error }, 'Error deleting conversation');
    res.status(500).json({ success: false, error: 'Error eliminando conversación' });
  }
});

router.post('/share/whatsapp', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { quoteData, recipientPhone, customMessage } = req.body;
    const user = req.user;

    const result = shareService.generateWhatsAppUrl({
      quoteData,
      recipientPhone,
      senderName: user?.contactName || 'Vendedor AIRpipe',
      senderCompany: user?.companyName || 'AIRpipe',
      customMessage
    });

    res.json(result);
  } catch (error) {
    log.error({ err: error }, 'Error generating WhatsApp share');
    res.status(500).json({ success: false, error: 'Error generando enlace' });
  }
});

router.post('/share/email', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { quoteData, recipientEmail, customMessage } = req.body;
    const user = req.user;

    const urlResult = shareService.generateMailtoUrl({
      quoteData,
      recipientEmail,
      senderName: user?.contactName || 'Vendedor AIRpipe',
      senderCompany: user?.companyName || 'AIRpipe',
      customMessage
    });

    const emailContent = shareService.generateEmailContent({
      quoteData,
      senderName: user?.contactName || 'Vendedor AIRpipe',
      senderCompany: user?.companyName || 'AIRpipe',
      customMessage
    });

    res.json({
      ...urlResult,
      emailContent
    });
  } catch (error) {
    log.error({ err: error }, 'Error generating email share');
    res.status(500).json({ success: false, error: 'Error generando email' });
  }
});

router.get('/usage', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, error: 'No autenticado' });
    }

    const stats = guardrailsService.getUsageStats(userId);

    res.json({
      success: true,
      usage: stats || {
        requestCount: 0,
        tokenCount: 0,
        costEstimate: 0
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Error obteniendo estadísticas' });
  }
});

router.get('/rag/status', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const connected = await qdrantService.checkConnection();
    
    if (!connected) {
      return res.json({
        success: true,
        status: 'disconnected',
        ragEnabled: FEATURES.USE_RAG,
        message: 'No se puede conectar a Qdrant'
      });
    }

    const stats = await qdrantService.getCollectionStats();
    
    res.json({
      success: true,
      status: 'connected',
      collection: FEATURES.RAG_COLLECTION_NAME,
      vectorCount: stats.vectorCount,
      ragEnabled: FEATURES.USE_RAG
    });
  } catch (error) {
    log.error({ err: error }, 'Error checking RAG status');
    res.json({
      success: false,
      status: 'error',
      ragEnabled: FEATURES.USE_RAG,
      error: 'Error verificando estado de RAG'
    });
  }
});

router.post('/rag/search', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { query } = req.body;
    
    if (!query || typeof query !== 'string') {
      return res.status(400).json({ success: false, error: 'Se requiere query' });
    }

    const result = await ragService.retrieveContext(query);
    
    res.json({
      success: true,
      query,
      totalChunks: result.totalChunks,
      avgScore: result.avgScore,
      contexts: result.contexts
    });
  } catch (error) {
    log.error({ err: error }, 'Error in RAG search');
    res.status(500).json({ success: false, error: 'Error en búsqueda RAG' });
  }
});

router.post('/rag/index', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user || (user.role !== 'superadmin' && user.role !== 'admin')) {
      return res.status(403).json({ success: false, error: 'No autorizado' });
    }

    const { clearBeforeIndex } = req.body;
    
    if (clearBeforeIndex) {
      try {
        await qdrantService.deleteCollection();
        log.info('Collection cleared before reindexing');
      } catch (e) {
        log.info('Could not clear collection (may not exist)');
      }
    }

    const docsPath = './server/data/documents';
    const result = await indexAllDocuments(docsPath);
    
    res.json({
      success: result.success,
      chunksIndexed: result.chunksIndexed,
      error: result.error
    });
  } catch (error) {
    log.error({ err: error }, 'Error indexing documents');
    res.status(500).json({ success: false, error: 'Error indexando documentos' });
  }
});

export default router;
