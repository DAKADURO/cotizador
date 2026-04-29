import { Resend } from 'resend';
import { db } from '../db';
import { emailCampaigns, emailCampaignRecipients, distributors, customers, EmailCampaign, EmailCampaignRecipient } from '@shared/schema';
import { eq, and, gte, sql, desc } from 'drizzle-orm';
import logger from '../utils/logger';
const log = logger.child({ module: 'campaign-sender' });

function getResendClient(): { client: Resend; fromEmail: string } {
  const apiKey = process.env.RESEND_API_KEY;
  
  if (!apiKey) {
    throw new Error('RESEND_API_KEY no está configurada. Configure esta variable de entorno para habilitar el envío de emails.');
  }
  
  const fromEmail = process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev';
  
  return {
    client: new Resend(apiKey),
    fromEmail
  };
}

const DAILY_EMAIL_LIMIT = 100;

export async function checkDailyEmailLimit(recipientCount: number): Promise<{
  allowed: boolean;
  remaining: number;
  message?: string;
}> {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const sentToday = await db
    .select({ count: sql<number>`count(*)::integer` })
    .from(emailCampaignRecipients)
    .where(
      and(
        gte(emailCampaignRecipients.sentAt, today),
        eq(emailCampaignRecipients.status, 'sent')
      )
    );

  const currentCount = Number(sentToday[0]?.count || 0);
  const remaining = DAILY_EMAIL_LIMIT - currentCount;

  if (recipientCount > remaining) {
    return {
      allowed: false,
      remaining,
      message: `Límite diario: ${remaining} emails restantes de ${DAILY_EMAIL_LIMIT}. Esta campaña tiene ${recipientCount} destinatarios.`
    };
  }

  return { allowed: true, remaining };
}

export async function getRecipientsForCampaign(campaign: EmailCampaign): Promise<{
  id?: string;
  email: string;
  name: string;
  type: 'distributor' | 'customer';
}[]> {
  const recipients: { id?: string; email: string; name: string; type: 'distributor' | 'customer' }[] = [];

  if (campaign.recipientType === 'distributors' || campaign.recipientType === 'custom') {
    const distList = await db
      .select({
        id: distributors.id,
        email: distributors.email,
        name: distributors.companyName,
      })
      .from(distributors)
      .where(
        and(
          eq(distributors.isActive, true),
          eq(distributors.status, 'active')
        )
      );

    if (campaign.recipientType === 'custom') {
      const customIds = campaign.recipientIds as string[] || [];
      distList
        .filter(d => customIds.includes(d.id))
        .forEach(d => recipients.push({ 
          id: d.id, 
          email: d.email, 
          name: d.name || '', 
          type: 'distributor' 
        }));
    } else {
      distList.forEach(d => recipients.push({ 
        id: d.id, 
        email: d.email, 
        name: d.name || '', 
        type: 'distributor' 
      }));
    }
  }

  if (campaign.recipientType === 'customers') {
    try {
      const custList = await db
        .select({
          id: customers.id,
          email: customers.email,
          name: customers.companyName,
        })
        .from(customers);

      custList.forEach(c => {
        if (c.email) {
          recipients.push({ 
            id: c.id, 
            email: c.email, 
            name: c.name || '', 
            type: 'customer' 
          });
        }
      });
    } catch (error) {
      log.info({ err: error }, 'Customers table may not exist');
    }
  }

  return recipients;
}

interface RecipientWithId {
  id: string;
  email: string;
  name?: string | null;
  recipientType?: string | null;
}

async function processCampaignSend(
  campaign: EmailCampaign,
  recipients: RecipientWithId[]
): Promise<{ success: boolean; sentCount: number; failedCount: number; totalRecipients: number }> {
  const { client: resend, fromEmail } = getResendClient();
  const batchSize = 5;
  const delayBetweenBatches = 1000;
  const maxRetries = 2;

  let sentCount = 0;
  let failedCount = 0;
  const errors: string[] = [];

  for (let i = 0; i < recipients.length; i += batchSize) {
    const batch = recipients.slice(i, i + batchSize);

    for (const recipient of batch) {
      let success = false;
      let lastError = '';

      for (let attempt = 0; attempt <= maxRetries && !success; attempt++) {
        try {
          const response = await resend.emails.send({
            from: fromEmail,
            to: recipient.email,
            subject: campaign.subject,
            html: campaign.htmlContent || '<p>Sin contenido</p>',
            tags: [
              { name: 'campaign_id', value: campaign.id },
              { name: 'recipient_type', value: recipient.recipientType || 'unknown' }
            ]
          });

          await db.update(emailCampaignRecipients)
            .set({
              status: 'sent',
              resendId: response.data?.id || null,
              sentAt: new Date(),
              retryCount: attempt
            })
            .where(eq(emailCampaignRecipients.id, recipient.id));

          sentCount++;
          success = true;

        } catch (error) {
          lastError = error instanceof Error ? error.message : 'Error desconocido';

          if (lastError.includes('rate') || lastError.includes('429')) {
            await new Promise(r => setTimeout(r, 5000));
          } else if (attempt < maxRetries) {
            await new Promise(r => setTimeout(r, 1000));
          }
        }
      }

      if (!success) {
        await db.update(emailCampaignRecipients)
          .set({
            status: 'failed',
            errorMessage: lastError,
            retryCount: maxRetries + 1
          })
          .where(eq(emailCampaignRecipients.id, recipient.id));

        failedCount++;
        errors.push(`${recipient.email}: ${lastError}`);
      }
    }

    if (i + batchSize < recipients.length) {
      await new Promise(r => setTimeout(r, delayBetweenBatches));
    }
  }

  const finalStatus = failedCount === recipients.length ? 'failed' : 'sent';

  await db.update(emailCampaigns)
    .set({
      status: finalStatus,
      sentCount,
      failedCount,
      sentAt: new Date(),
      errorLog: errors.length > 0 ? errors.slice(0, 20).join('\n') : null
    })
    .where(eq(emailCampaigns.id, campaign.id));

  return {
    success: finalStatus === 'sent',
    sentCount,
    failedCount,
    totalRecipients: recipients.length
  };
}

export async function sendCampaign(campaignId: string, userId: string) {
  const campaign = await db.query.emailCampaigns.findFirst({
    where: eq(emailCampaigns.id, campaignId)
  });

  if (!campaign) {
    throw new Error('Campaña no encontrada');
  }

  if (campaign.status === 'sending') {
    throw new Error('Esta campaña ya se está enviando');
  }

  if (campaign.status === 'sent') {
    throw new Error('Esta campaña ya fue enviada anteriormente');
  }

  if (campaign.status !== 'draft') {
    throw new Error(`No se puede enviar una campaña en estado: ${campaign.status}`);
  }

  const [updated] = await db
    .update(emailCampaigns)
    .set({
      status: 'sending',
      sentBy: userId,
      updatedAt: new Date()
    })
    .where(
      and(
        eq(emailCampaigns.id, campaignId),
        eq(emailCampaigns.status, 'draft')
      )
    )
    .returning();

  if (!updated) {
    throw new Error('No se pudo iniciar el envío. La campaña puede haber cambiado de estado.');
  }

  const recipientRecords = await db
    .select()
    .from(emailCampaignRecipients)
    .where(eq(emailCampaignRecipients.campaignId, campaignId));

  const limitCheck = await checkDailyEmailLimit(recipientRecords.length);

  if (!limitCheck.allowed) {
    await db.update(emailCampaigns)
      .set({ status: 'draft', errorLog: limitCheck.message })
      .where(eq(emailCampaigns.id, campaignId));
    throw new Error(limitCheck.message);
  }

  try {
    const result = await processCampaignSend(campaign, recipientRecords as RecipientWithId[]);
    return result;
  } catch (error) {
    await db.update(emailCampaigns)
      .set({
        status: 'failed',
        errorLog: error instanceof Error ? error.message : 'Error desconocido'
      })
      .where(eq(emailCampaigns.id, campaignId));
    throw error;
  }
}

export async function sendTestEmail(campaignId: string, testEmail: string): Promise<void> {
  const campaign = await db.query.emailCampaigns.findFirst({
    where: eq(emailCampaigns.id, campaignId)
  });

  if (!campaign || !campaign.htmlContent) {
    throw new Error('Campaña sin contenido');
  }

  const { client: resend, fromEmail } = getResendClient();

  await resend.emails.send({
    from: fromEmail,
    to: testEmail,
    subject: `[PRUEBA] ${campaign.subject}`,
    html: campaign.htmlContent
  });
}

export function generateEmailHTML(blocks: any[], title: string): string {
  let html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: #0284c7; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
    .content { background: #f9fafb; padding: 20px; }
    .button { display: inline-block; background: #0284c7; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 10px 0; }
    .footer { background: #1f2937; color: #9ca3af; padding: 20px; text-align: center; font-size: 12px; border-radius: 0 0 8px 8px; }
    .divider { border-top: 1px solid #e5e7eb; margin: 20px 0; }
    .spacer { height: 20px; }
    img { max-width: 100%; height: auto; }
  </style>
</head>
<body>
`;

  for (const block of blocks) {
    switch (block.type) {
      case 'header':
        html += `<div class="header"><h1>${block.data?.text || title}</h1></div>`;
        break;
      case 'text':
        html += `<div class="content"><p>${block.data?.text || ''}</p></div>`;
        break;
      case 'image':
        html += `<div class="content"><img src="${block.data?.url || ''}" alt="${block.data?.alt || 'Imagen'}" /></div>`;
        break;
      case 'button':
        html += `<div class="content" style="text-align: center;"><a href="${block.data?.url || '#'}" class="button">${block.data?.text || 'Click aquí'}</a></div>`;
        break;
      case 'divider':
        html += `<div class="divider"></div>`;
        break;
      case 'spacer':
        html += `<div class="spacer"></div>`;
        break;
      case 'footer':
        html += `<div class="footer"><p>${block.data?.text || '© AIRpipe México'}</p></div>`;
        break;
    }
  }

  html += `
</body>
</html>
`;

  return html;
}
