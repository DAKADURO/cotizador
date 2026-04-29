import { Router, Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { db } from '../db';
import { emailCampaigns, emailCampaignRecipients, campaignImages, hasPermission } from '@shared/schema';
import { eq, desc } from 'drizzle-orm';
import { authMiddleware, type AuthenticatedRequest } from '../middleware/auth';
import { sanitizeFilename, validateUploadedFile } from '../utils/uploadSecurity';
import {
  sendCampaign,
  sendTestEmail,
  getRecipientsForCampaign,
  checkDailyEmailLimit,
  generateEmailHTML
} from '../services/campaign-sender';
import logger from '../utils/logger';
const log = logger.child({ module: 'campaigns' });

const router = Router();

const sendCampaignLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 3,
  message: {
    error: 'Has excedido el límite de envíos. Máximo 3 campañas por hora.',
    retryAfter: 'Intenta de nuevo en 1 hora'
  },
  keyGenerator: (req: any) => req.user?.id || 'anonymous',
  standardHeaders: true,
  validate: { xForwardedForHeader: true },
});

const uploadImageLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 20,
  message: { error: 'Límite de subida de imágenes alcanzado (20/hora)' },
  keyGenerator: (req: any) => req.user?.id || 'anonymous',
  validate: { xForwardedForHeader: true },
});

const uploadsDir = path.join(process.cwd(), 'public', 'campaigns');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const upload = multer({
  storage: multer.diskStorage({
    destination: uploadsDir,
    filename: (_req, file, cb) => {
      cb(null, sanitizeFilename(file.originalname));
    }
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Solo se permiten imágenes JPG, PNG, GIF o WebP'));
    }
  }
});

const createCampaignSchema = z.object({
  title: z.string()
    .min(3, 'El título debe tener al menos 3 caracteres')
    .max(200, 'El título no puede exceder 200 caracteres')
    .trim(),
  subject: z.string()
    .min(3, 'El asunto debe tener al menos 3 caracteres')
    .max(200, 'El asunto no puede exceder 200 caracteres')
    .trim(),
  recipientType: z.enum(['distributors', 'customers', 'custom'], {
    errorMap: () => ({ message: 'Tipo de destinatario inválido' })
  }),
  recipientIds: z.array(z.string().uuid()).optional(),
});

const contentBlockSchema = z.object({
  id: z.string(),
  type: z.enum(['header', 'text', 'image', 'button', 'divider', 'spacer', 'footer']),
  data: z.object({
    text: z.string().optional(),
    level: z.number().optional(),
    src: z.string().optional(),
    alt: z.string().optional(),
    url: z.string().optional(),
    color: z.string().optional(),
    style: z.string().optional(),
    height: z.number().optional(),
  }).passthrough(),
  order: z.number().int().min(0),
});

const updateContentSchema = z.object({
  blocks: z.array(contentBlockSchema).max(50, 'Máximo 50 bloques por campaña'),
});

router.use(authMiddleware);

router.get('/', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!hasPermission(req.user!.role as any, 'campaigns.send')) {
      return res.status(403).json({ error: 'No tienes permisos para ver campañas' });
    }

    const campaigns = await db
      .select()
      .from(emailCampaigns)
      .orderBy(desc(emailCampaigns.createdAt))
      .limit(50);

    res.json({ campaigns, total: campaigns.length });
  } catch (error) {
    log.error({ err: error }, 'Error listing campaigns');
    res.status(500).json({ error: 'Error al obtener campañas' });
  }
});

router.get('/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!hasPermission(req.user!.role as any, 'campaigns.send')) {
      return res.status(403).json({ error: 'No tienes permisos para ver campañas' });
    }

    const campaignId = req.params.id as string;
    const [campaign] = await db
      .select()
      .from(emailCampaigns)
      .where(eq(emailCampaigns.id, campaignId));

    if (!campaign) {
      return res.status(404).json({ error: 'Campaña no encontrada' });
    }

    const recipients = await db
      .select()
      .from(emailCampaignRecipients)
      .where(eq(emailCampaignRecipients.campaignId, campaignId));

    res.json({ campaign, recipients });
  } catch (error) {
    log.error({ err: error }, 'Error getting campaign');
    res.status(500).json({ error: 'Error al obtener campaña' });
  }
});

router.post('/', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!hasPermission(req.user!.role as any, 'campaigns.send')) {
      return res.status(403).json({ error: 'No tienes permisos para crear campañas' });
    }

    const validated = createCampaignSchema.parse(req.body);

    const [campaign] = await db.insert(emailCampaigns)
      .values({
        title: validated.title,
        subject: validated.subject,
        recipientType: validated.recipientType,
        recipientIds: validated.recipientIds || [],
        content: [],
        status: 'draft',
        sentBy: req.user!.id
      })
      .returning();

    res.status(201).json({ campaign });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: 'Datos inválidos',
        details: error.errors
      });
    }
    log.error({ err: error }, 'Error creating campaign');
    res.status(500).json({ error: 'Error al crear campaña' });
  }
});

router.put('/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!hasPermission(req.user!.role as any, 'campaigns.send')) {
      return res.status(403).json({ error: 'No tienes permisos para editar campañas' });
    }

    const campaignId = req.params.id as string;
    const validated = createCampaignSchema.partial().parse(req.body);

    const [campaign] = await db
      .select()
      .from(emailCampaigns)
      .where(eq(emailCampaigns.id, campaignId));

    if (!campaign) {
      return res.status(404).json({ error: 'Campaña no encontrada' });
    }

    if (campaign.status !== 'draft') {
      return res.status(400).json({
        error: 'No se puede editar una campaña que ya fue enviada'
      });
    }

    const [updated] = await db.update(emailCampaigns)
      .set({
        ...validated,
        updatedAt: new Date()
      })
      .where(eq(emailCampaigns.id, campaignId))
      .returning();

    res.json({ campaign: updated });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: 'Datos inválidos',
        details: error.errors
      });
    }
    log.error({ err: error }, 'Error updating campaign');
    res.status(500).json({ error: 'Error al actualizar campaña' });
  }
});

router.put('/:id/content', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!hasPermission(req.user!.role as any, 'campaigns.send')) {
      return res.status(403).json({ error: 'No tienes permisos para editar campañas' });
    }

    const campaignId = req.params.id as string;
    const { blocks } = updateContentSchema.parse(req.body);

    const [campaign] = await db
      .select()
      .from(emailCampaigns)
      .where(eq(emailCampaigns.id, campaignId));

    if (!campaign) {
      return res.status(404).json({ error: 'Campaña no encontrada' });
    }

    if (campaign.status !== 'draft') {
      return res.status(400).json({
        error: 'No se puede editar una campaña que ya fue enviada'
      });
    }

    const htmlContent = generateEmailHTML(blocks, campaign.title);

    const [updated] = await db.update(emailCampaigns)
      .set({
        content: blocks,
        htmlContent,
        updatedAt: new Date()
      })
      .where(eq(emailCampaigns.id, campaignId))
      .returning();

    res.json({ campaign: updated });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: 'Contenido inválido',
        details: error.errors
      });
    }
    log.error({ err: error }, 'Error updating campaign content');
    res.status(500).json({ error: 'Error al actualizar contenido' });
  }
});

router.post('/:id/prepare', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!hasPermission(req.user!.role as any, 'campaigns.send')) {
      return res.status(403).json({ error: 'No tienes permisos para preparar campañas' });
    }

    const campaignId = req.params.id as string;

    const [campaign] = await db
      .select()
      .from(emailCampaigns)
      .where(eq(emailCampaigns.id, campaignId));

    if (!campaign) {
      return res.status(404).json({ error: 'Campaña no encontrada' });
    }

    const recipients = await getRecipientsForCampaign(campaign);

    if (recipients.length === 0) {
      return res.status(400).json({ error: 'No hay destinatarios para esta campaña' });
    }

    const limitCheck = await checkDailyEmailLimit(recipients.length);

    res.json({
      recipientCount: recipients.length,
      canSend: limitCheck.allowed,
      remaining: limitCheck.remaining,
      message: limitCheck.message,
      recipients: recipients.slice(0, 10)
    });
  } catch (error) {
    log.error({ err: error }, 'Error preparing campaign');
    res.status(500).json({ error: 'Error al preparar campaña' });
  }
});

router.post('/:id/send', sendCampaignLimiter, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!hasPermission(req.user!.role as any, 'campaigns.send')) {
      return res.status(403).json({ error: 'No tienes permisos para enviar campañas' });
    }

    const campaignId = req.params.id as string;

    const [campaign] = await db
      .select()
      .from(emailCampaigns)
      .where(eq(emailCampaigns.id, campaignId));

    if (!campaign) {
      return res.status(404).json({ error: 'Campaña no encontrada' });
    }

    const recipients = await getRecipientsForCampaign(campaign);

    if (recipients.length === 0) {
      return res.status(400).json({ error: 'No hay destinatarios para esta campaña' });
    }

    await db.insert(emailCampaignRecipients)
      .values(recipients.map(r => ({
        campaignId: campaignId,
        recipientId: r.id,
        email: r.email,
        name: r.name,
        recipientType: r.type,
        status: 'pending'
      })));

    await db.update(emailCampaigns)
      .set({ totalRecipients: recipients.length })
      .where(eq(emailCampaigns.id, campaignId));

    const result = await sendCampaign(campaignId, req.user!.id);

    res.json({
      message: `Campaña enviada: ${result.sentCount} de ${result.totalRecipients} emails`,
      ...result
    });

  } catch (error) {
    log.error({ err: error }, 'Error sending campaign');
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Error al enviar campaña'
    });
  }
});

router.post('/:id/test', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!hasPermission(req.user!.role as any, 'campaigns.send')) {
      return res.status(403).json({ error: 'No tienes permisos para probar campañas' });
    }

    const campaignId = req.params.id as string;
    const { email } = req.body;

    if (!email || !z.string().email().safeParse(email).success) {
      return res.status(400).json({ error: 'Email de prueba inválido' });
    }

    await sendTestEmail(campaignId, email);

    res.json({ success: true, message: `Email de prueba enviado a ${email}` });

  } catch (error) {
    log.error({ err: error }, 'Error sending test email');
    res.status(500).json({ error: 'Error al enviar email de prueba' });
  }
});

router.post('/:id/images', uploadImageLimiter, upload.single('image'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!hasPermission(req.user!.role as any, 'campaigns.send')) {
      return res.status(403).json({ error: 'No tienes permisos para subir imágenes' });
    }

    const campaignId = req.params.id as string;
    const file = req.file;

    if (!file) {
      return res.status(400).json({ error: 'No se recibió ninguna imagen' });
    }

    const isValid = await validateUploadedFile(file.path, file.mimetype, fs);
    if (!isValid) {
      fs.unlinkSync(file.path);
      return res.status(400).json({ error: 'Archivo inválido: contenido no coincide con el tipo declarado' });
    }

    const url = `/campaigns/${file.filename}`;

    const [image] = await db.insert(campaignImages)
      .values({
        campaignId: campaignId,
        filename: file.filename,
        originalName: file.originalname,
        url,
        size: file.size,
        mimeType: file.mimetype,
        uploadedBy: req.user!.id
      })
      .returning();

    res.json({ url: image.url, id: image.id });

  } catch (error) {
    log.error({ err: error }, 'Error uploading campaign image');
    res.status(500).json({ error: 'Error al subir imagen' });
  }
});

router.delete('/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!hasPermission(req.user!.role as any, 'campaigns.send')) {
      return res.status(403).json({ error: 'No tienes permisos para eliminar campañas' });
    }

    const campaignId = req.params.id as string;

    const [campaign] = await db
      .select()
      .from(emailCampaigns)
      .where(eq(emailCampaigns.id, campaignId));

    if (!campaign) {
      return res.status(404).json({ error: 'Campaña no encontrada' });
    }

    if (campaign.status === 'sending') {
      return res.status(400).json({ error: 'No se puede eliminar una campaña que se está enviando' });
    }

    await db.delete(emailCampaigns).where(eq(emailCampaigns.id, campaignId));

    res.json({ success: true, message: 'Campaña eliminada' });
  } catch (error) {
    log.error({ err: error }, 'Error deleting campaign');
    res.status(500).json({ error: 'Error al eliminar campaña' });
  }
});

export default router;
