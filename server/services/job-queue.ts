import PgBoss from 'pg-boss';
import { Resend } from 'resend';
import logger from '../utils/logger';

const log = logger.child({ module: 'job-queue' });

let boss: PgBoss | null = null;

export async function initJobQueue(): Promise<PgBoss | null> {
  if (!process.env.DATABASE_URL) {
    log.warn('DATABASE_URL not set - job queue disabled');
    return null;
  }

  try {
    boss = new PgBoss({
      connectionString: process.env.DATABASE_URL,
      retryLimit: 3,
      retryDelay: 120,
      retryBackoff: true,
      expireInMinutes: 60,
      archiveCompletedAfterSeconds: 86400,
      deleteAfterDays: 7,
      monitorStateIntervalMinutes: 5,
      schema: 'pgboss',
    });

    boss.on('error', (error) => {
      log.error({ err: error }, 'pg-boss error');
    });

    boss.on('monitor-states', (states) => {
      log.debug({ states }, 'pg-boss queue stats');
    });

    await boss.start();
    log.info('pg-boss job queue started');

    await registerWorkers(boss);

    return boss;
  } catch (err) {
    log.error({ err }, 'Failed to start pg-boss - falling back to in-memory queue');
    boss = null;
    return null;
  }
}

export async function stopJobQueue(): Promise<void> {
  if (boss) {
    try {
      await boss.stop({ graceful: true, timeout: 10000 });
      log.info('pg-boss job queue stopped gracefully');
    } catch (err) {
      log.error({ err }, 'Error stopping pg-boss');
    }
    boss = null;
  }
}

export function getJobQueue(): PgBoss | null {
  return boss;
}

interface SendEmailJob {
  to: string;
  subject: string;
  html: string;
  from?: string;
  replyTo?: string;
  source: string;
}

interface SessionCleanupJob {
  type: 'expired' | 'idle';
}

interface BackupJob {
  createdBy: string;
  notes?: string;
}

async function registerWorkers(boss: PgBoss): Promise<void> {
  await boss.createQueue('send-email').catch(() => {});
  await boss.createQueue('session-cleanup').catch(() => {});
  await boss.createQueue('create-backup').catch(() => {});

  await boss.work<SendEmailJob>('send-email', { teamSize: 2, teamConcurrency: 1 }, async (job) => {
    const { to, subject, html, from, replyTo, source } = job.data;
    const maskedTo = to.substring(0, 3) + '***';
    log.info({ to: maskedTo, source }, 'Processing email job');

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      throw new Error('RESEND_API_KEY not configured');
    }

    const resend = new Resend(apiKey);
    const fromEmail = from || process.env.RESEND_FROM_EMAIL || 'AIRpipe <onboarding@resend.dev>';

    await resend.emails.send({
      from: fromEmail,
      to: [to],
      subject,
      html,
      ...(replyTo ? { replyTo } : {}),
    });

    log.info({ to: maskedTo, source }, 'Email sent successfully via job queue');
  });

  await boss.work<SessionCleanupJob>('session-cleanup', async (_job) => {
    log.info('Running session cleanup job');
    const { cleanExpiredSessions } = await import('./cleanup');
    if (typeof cleanExpiredSessions === 'function') {
      await cleanExpiredSessions();
    }
  });

  await boss.work<BackupJob>('create-backup', async (job) => {
    log.info('Running backup job');
    const { createBackup } = await import('./backup');
    await createBackup(job.data);
  });

  log.info('pg-boss workers registered');
}

export async function enqueueEmail(data: SendEmailJob): Promise<string | null> {
  if (!boss) {
    log.debug('Job queue not available - email will use fallback');
    return null;
  }
  try {
    return await boss.send('send-email', data, {
      retryLimit: 3,
      retryDelay: 120,
      expireInMinutes: 60,
    });
  } catch (err) {
    log.warn({ err }, 'Failed to enqueue email to pg-boss');
    return null;
  }
}

export async function enqueueBackup(data: BackupJob): Promise<string | null> {
  if (!boss) return null;
  try {
    return await boss.send('create-backup', data, {
      retryLimit: 1,
      expireInMinutes: 30,
    });
  } catch {
    return null;
  }
}

export async function scheduleRecurringJobs(): Promise<void> {
  if (!boss) return;

  try {
    await boss.schedule('session-cleanup', '0 * * * *', { type: 'expired' as const });

    if (process.env.BACKUP_CRON_ENABLED === 'true') {
      await boss.schedule('create-backup', '0 2 * * *', {
        createdBy: 'system-auto',
        notes: 'Backup automatico programado',
      });
    }

    log.info('Recurring jobs scheduled via pg-boss');
  } catch (err) {
    log.warn({ err }, 'Failed to schedule recurring jobs');
  }
}

export async function getJobStats(): Promise<{
  queues: Record<string, { pending: number; active: number; completed: number; failed: number }>;
  summary: { totalPending: number; totalActive: number; totalCompleted: number; totalFailed: number };
} | null> {
  if (!boss) return null;

  try {
    const queues = ['send-email', 'session-cleanup', 'create-backup'];
    const result: Record<string, { pending: number; active: number; completed: number; failed: number }> = {};
    let totalPending = 0, totalActive = 0, totalCompleted = 0, totalFailed = 0;

    for (const queue of queues) {
      const size = await boss.getQueueSize(queue, { before: 'completed' });
      const completedSize = await boss.getQueueSize(queue, { before: 'archived' }).catch(() => 0);
      const failedSize = 0;

      result[queue] = {
        pending: size || 0,
        active: 0,
        completed: typeof completedSize === 'number' ? completedSize : 0,
        failed: failedSize,
      };
      totalPending += result[queue].pending;
      totalCompleted += result[queue].completed;
    }

    return {
      queues: result,
      summary: { totalPending, totalActive, totalCompleted, totalFailed },
    };
  } catch (err) {
    log.error({ err }, 'Error getting job stats');
    return null;
  }
}
