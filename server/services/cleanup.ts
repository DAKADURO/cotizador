import cron from 'node-cron';
import { db } from '../db';
import { verificationCodes, sessions, notifications } from '@shared/schema';
import { lt, and, eq } from 'drizzle-orm';
import { logger } from '../lib/logger';

export function initCleanupJobs() {
  // Cada 15 min: limpiar OTPs expirados
  cron.schedule('*/15 * * * *', async () => {
    try {
      const now = new Date();
      await db.delete(verificationCodes)
        .where(lt(verificationCodes.expiresAt, now));
    } catch (error) {
      logger.error({ err: error }, "Cleanup: Error cleaning expired OTP codes");
    }
  });

  // Cada hora: limpiar sesiones expiradas
  cron.schedule('0 * * * *', async () => {
    try {
      const now = new Date();
      await db.delete(sessions)
        .where(lt(sessions.expiresAt, now));
    } catch (error) {
      logger.error({ err: error }, "Cleanup: Error cleaning expired sessions");
    }
  });

  // 3 AM diario: limpiar notificaciones leídas de hace 30+ días
  cron.schedule('0 3 * * *', async () => {
    try {
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      await db.delete(notifications)
        .where(and(
          eq(notifications.isRead, true),
          lt(notifications.createdAt, thirtyDaysAgo)
        ));
    } catch (error) {
      logger.error({ err: error }, "Cleanup: Error cleaning old notifications");
    }
  });
}
