import crypto from 'crypto';
import { Resend } from 'resend';
import logger from '../utils/logger';
import { obfuscateEmail } from '../utils/encryption';

const log = logger.child({ module: 'email-queue' });

// TODO: This is an in-memory queue. If the process dies, pending emails are lost.
// For production, migrate to Redis or a PostgreSQL-backed queue table.
// In PM2 cluster mode, each worker has its own queue.

interface QueuedEmail {
  id: string;
  to: string;
  subject: string;
  html: string;
  from?: string;
  replyTo?: string;
  attempts: number;
  maxAttempts: number;
  nextRetryAt: Date;
  status: 'pending' | 'processing' | 'sent' | 'failed';
  error?: string;
  createdAt: Date;
}

const emailQueue: Map<string, QueuedEmail> = new Map();
let processingInterval: NodeJS.Timeout | null = null;

export function enqueueEmail(options: {
  to: string;
  subject: string;
  html: string;
  from?: string;
  replyTo?: string;
  maxAttempts?: number;
}): string {
  const id = crypto.randomUUID();
  const email: QueuedEmail = {
    id,
    to: options.to,
    subject: options.subject,
    html: options.html,
    from: options.from,
    replyTo: options.replyTo,
    attempts: 0,
    maxAttempts: options.maxAttempts || 3,
    nextRetryAt: new Date(),
    status: 'pending',
    createdAt: new Date(),
  };

  emailQueue.set(id, email);
  log.info({ id, recipient: obfuscateEmail(options.to) }, 'Email enqueued');
  return id;
}

async function sendViaResend(email: QueuedEmail): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error('RESEND_API_KEY not configured');
  }

  const resend = new Resend(apiKey);
  const fromEmail = email.from || process.env.RESEND_FROM_EMAIL || 'AIRpipe <onboarding@resend.dev>';

  await resend.emails.send({
    from: fromEmail,
    to: [email.to],
    subject: email.subject,
    html: email.html,
    ...(email.replyTo ? { replyTo: email.replyTo } : {}),
  });
}

export async function processQueue(): Promise<void> {
  const now = new Date();
  const pendingEmails = Array.from(emailQueue.values()).filter(
    (e) => e.status === 'pending' && e.nextRetryAt <= now
  );

  for (const email of pendingEmails) {
    email.status = 'processing';

    try {
      await sendViaResend(email);
      email.status = 'sent';
      log.info({ id: email.id, recipient: obfuscateEmail(email.to) }, 'Queued email sent successfully');
    } catch (err: any) {
      email.attempts++;
      const errorMsg = err instanceof Error ? err.message : 'Unknown error';
      email.error = errorMsg;

      if (email.attempts < email.maxAttempts) {
        email.status = 'pending';
        const delayMs = Math.pow(2, email.attempts) * 60 * 1000;
        email.nextRetryAt = new Date(Date.now() + delayMs);
        log.warn(
          { id: email.id, attempt: email.attempts, nextRetryInMs: delayMs },
          'Email send failed, will retry'
        );
      } else {
        email.status = 'failed';
        log.error(
          { id: email.id, attempts: email.attempts, error: errorMsg },
          'Email permanently failed after max attempts'
        );
      }
    }
  }
}

export function startEmailQueueProcessor(): void {
  if (processingInterval) return;
  processingInterval = setInterval(() => {
    processQueue().catch((err) => {
      log.error({ err }, 'Error processing email queue');
    });
  }, 30000);
  log.info('Email queue processor started (30s interval)');
}

export function stopEmailQueueProcessor(): void {
  if (processingInterval) {
    clearInterval(processingInterval);
    processingInterval = null;
    log.info('Email queue processor stopped');
  }
}

export function getQueueStats(): {
  pending: number;
  processing: number;
  sent: number;
  failed: number;
  total: number;
} {
  let pending = 0;
  let processing = 0;
  let sent = 0;
  let failed = 0;

  for (const email of emailQueue.values()) {
    switch (email.status) {
      case 'pending': pending++; break;
      case 'processing': processing++; break;
      case 'sent': sent++; break;
      case 'failed': failed++; break;
    }
  }

  return { pending, processing, sent, failed, total: emailQueue.size };
}
