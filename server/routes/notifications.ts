/**
 * Notification Routes — /api/notifications
 *
 * Notificaciones del usuario: listar, marcar como leída, marcar todas.
 * Incluye verificación de ownership antes de marcar como leída.
 */
import type { Express } from "express";
import { storage, parsePagination } from "../storage";
import { authMiddleware, type AuthenticatedRequest } from "../middleware/auth";
import { asyncHandler } from "../middleware/asyncHandler";

export function registerNotificationRoutes(app: Express) {
  app.get(
    "/api/notifications",
    authMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      if (req.query.page) {
        const params = parsePagination(req.query as Record<string, any>);
        const result = await storage.getNotificationsByUserPaginated(req.user!.id, params);
        return res.json(result);
      }
      const notificationsList = await storage.getNotificationsByUser(req.user!.id);
      res.json(notificationsList);
    }),
  );

  app.post(
    "/api/notifications/:id/read",
    authMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const notificationId = req.params.id as string;

      const notification = await storage.getNotificationById(notificationId);
      if (!notification || notification.userId !== req.user!.id) {
        return res.status(404).json({ error: "Notificación no encontrada" });
      }

      await storage.markNotificationRead(notificationId);
      res.json({ success: true });
    }),
  );

  app.post(
    "/api/notifications/read-all",
    authMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      await storage.markAllNotificationsRead(req.user!.id);
      res.json({ success: true });
    }),
  );
}
