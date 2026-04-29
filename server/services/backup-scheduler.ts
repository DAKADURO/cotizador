import cron from 'node-cron';
import logger from '../utils/logger';
import { createBackup, cleanupExpiredBackups } from './backup';

const log = logger.child({ module: 'backup-scheduler' });

let backupTask: cron.ScheduledTask | null = null;
let cleanupTask: cron.ScheduledTask | null = null;

const DEFAULT_BACKUP_CRON = '0 2 * * *';
const DEFAULT_CLEANUP_CRON = '0 3 * * 0';

export function startBackupScheduler() {
  const enabled = process.env.BACKUP_CRON_ENABLED === 'true';
  if (!enabled) {
    log.info('Backup scheduler disabled (BACKUP_CRON_ENABLED != true)');
    return;
  }

  const backupCron = process.env.BACKUP_CRON_SCHEDULE || DEFAULT_BACKUP_CRON;
  const cleanupCron = process.env.BACKUP_CLEANUP_SCHEDULE || DEFAULT_CLEANUP_CRON;

  backupTask = cron.schedule(backupCron, async () => {
    log.info('Scheduled backup starting');
    try {
      const result = await createBackup({
        createdBy: 'system-scheduler',
        notes: 'Respaldo automático programado',
      });
      log.info({ backupId: result.backupId, fileSize: result.fileSizeFormatted, encrypted: result.encrypted }, 'Scheduled backup completed');
    } catch (error) {
      log.error({ err: error }, 'Scheduled backup failed');
    }
  });

  cleanupTask = cron.schedule(cleanupCron, async () => {
    log.info('Scheduled backup cleanup starting');
    try {
      const result = await cleanupExpiredBackups();
      log.info({ result }, 'Scheduled backup cleanup completed');
    } catch (error) {
      log.error({ err: error }, 'Scheduled backup cleanup failed');
    }
  });

  log.info({ backupCron, cleanupCron }, 'Backup scheduler started');
}

export function stopBackupScheduler() {
  if (backupTask) {
    backupTask.stop();
    backupTask = null;
  }
  if (cleanupTask) {
    cleanupTask.stop();
    cleanupTask = null;
  }
  log.info('Backup scheduler stopped');
}
