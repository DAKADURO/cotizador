import { Router, Response, NextFunction } from 'express';
import multer from 'multer';
import { authMiddleware, requirePermission, AuthenticatedRequest } from '../middleware/auth';
import { 
  exportCategoryProducts, 
  validateImport, 
  applyImport, 
  logExport,
  getImportHistory 
} from '../services/excel-products';
import logger from '../utils/logger';
const log = logger.child({ module: 'excel-products-route' });

const router = Router();

// NOTE: In PM2 cluster mode, each worker has its own importRateLimits Map.
// Rate limiting is per-worker, which is acceptable for import operations.
const importRateLimits = new Map<string, { count: number; resetAt: number }>();
const IMPORT_RATE_LIMIT = 5;
const IMPORT_RATE_WINDOW = 60 * 1000;

function importRateLimiter(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const userId = req.user?.id;
  if (!userId) return res.status(401).json({ error: 'No autorizado' });

  const now = Date.now();
  const userLimit = importRateLimits.get(userId);

  if (!userLimit || now > userLimit.resetAt) {
    importRateLimits.set(userId, { count: 1, resetAt: now + IMPORT_RATE_WINDOW });
    return next();
  }

  if (userLimit.count >= IMPORT_RATE_LIMIT) {
    const waitSeconds = Math.ceil((userLimit.resetAt - now) / 1000);
    return res.status(429).json({ 
      error: `Límite de importaciones excedido. Intente de nuevo en ${waitSeconds} segundos.` 
    });
  }

  userLimit.count++;
  next();
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet') {
      cb(null, true);
    } else {
      cb(new Error('Solo se permiten archivos .xlsx'));
    }
  }
});

router.get(
  '/categories/:categoryId/export',
  authMiddleware,
  requirePermission('products.export'),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { categoryId } = req.params;
      const userId = req.user!.id;

      const { buffer, filename } = await exportCategoryProducts(categoryId);

      await logExport(categoryId, filename, 0, userId);

      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(buffer);
    } catch (error: any) {
      log.error({ err: error }, 'Export error');
      const statusCode = error.message?.includes('no encontrada') ? 404 : 500;
      res.status(statusCode).json({ error: error.message || 'Error al exportar productos' });
    }
  }
);

router.post(
  '/categories/:categoryId/import/validate',
  authMiddleware,
  requirePermission('products.import'),
  importRateLimiter,
  upload.single('file'),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { categoryId } = req.params;
      const file = req.file;

      if (!file) {
        return res.status(400).json({ error: 'No se recibió ningún archivo' });
      }

      const result = await validateImport(categoryId, file.buffer, file.originalname);
      res.json(result);
    } catch (error: any) {
      log.error({ err: error }, 'Validation error');
      const statusCode = error.message?.includes('no encontrada') ? 404 : 500;
      res.status(statusCode).json({ error: error.message || 'Error al validar archivo' });
    }
  }
);

router.post(
  '/categories/:categoryId/import/apply',
  authMiddleware,
  requirePermission('products.import'),
  importRateLimiter,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { validationToken, fileName } = req.body;
      const userId = req.user!.id;

      if (!validationToken) {
        return res.status(400).json({ error: 'Token de validación requerido' });
      }

      const result = await applyImport(validationToken, userId, fileName || 'import.xlsx');
      res.json(result);
    } catch (error: any) {
      log.error({ err: error }, 'Apply import error');
      let statusCode = 500;
      if (error.message?.includes('no encontrada')) {
        statusCode = 404;
      } else if (error.message?.includes('expirado') || error.message?.includes('inválido')) {
        statusCode = 400;
      }
      res.status(statusCode).json({ error: error.message || 'Error al aplicar importación' });
    }
  }
);

router.get(
  '/categories/:categoryId/import-history',
  authMiddleware,
  requirePermission('products.export'),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { categoryId } = req.params;
      const limit = parseInt(req.query.limit as string) || 50;

      const logs = await getImportHistory(categoryId, Math.min(limit, 50));
      res.json(logs);
    } catch (error: any) {
      log.error({ err: error }, 'Import history error');
      res.status(500).json({ error: error.message || 'Error al obtener historial' });
    }
  }
);

export default router;
