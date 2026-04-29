// server/services/share/quote-share.ts

interface QuoteItem {
  sku?: string;
  description: string;
  quantity: number;
  unitPrice?: number;
  total?: number;
}

interface QuoteSummary {
  subtotal: number;
  discountPercent: number;
  discountAmount: number;
  total: number;
  currency: string;
}

interface QuoteData {
  quoteNumber: string;
  items: QuoteItem[];
  summary: QuoteSummary;
  clientName?: string;
  projectName?: string;
}

interface ShareOptions {
  quoteData: QuoteData;
  recipientPhone?: string;
  recipientEmail?: string;
  senderName: string;
  senderCompany: string;
  customMessage?: string;
}

interface ShareResult {
  success: boolean;
  method: 'whatsapp' | 'email';
  shareUrl?: string;
  error?: string;
}

export function generateQuoteSummary(quoteData: QuoteData): string {
  const { items, summary } = quoteData;
  
  let text = `*Pre-Cotización AIRpipe ${quoteData.quoteNumber}*\n`;
  text += `━━━━━━━━━━━━━━━━━━━━━━\n\n`;
  
  if (quoteData.clientName) {
    text += `Cliente: ${quoteData.clientName}\n`;
  }
  if (quoteData.projectName) {
    text += `Proyecto: ${quoteData.projectName}\n`;
  }
  text += `\n`;

  text += `*Lista de Materiales:*\n`;
  items.forEach((item, idx) => {
    text += `${idx + 1}. ${item.description}\n`;
    text += `   Cant: ${item.quantity} | $${item.total?.toLocaleString()} ${summary.currency}\n`;
  });

  text += `\n━━━━━━━━━━━━━━━━━━━━━━\n`;
  text += `Subtotal: $${summary.subtotal?.toLocaleString()} ${summary.currency}\n`;
  if (summary.discountPercent > 0) {
    text += `Descuento (${summary.discountPercent}%): -$${summary.discountAmount?.toLocaleString()}\n`;
  }
  text += `*TOTAL: $${summary.total?.toLocaleString()} ${summary.currency}*\n`;

  return text;
}

export function generateWhatsAppUrl(options: ShareOptions): ShareResult {
  try {
    const { quoteData, recipientPhone, senderName, senderCompany, customMessage } = options;
    
    let message = generateQuoteSummary(quoteData);
    message += `\n━━━━━━━━━━━━━━━━━━━━━━\n`;
    message += `Enviado por: ${senderName}\n`;
    message += `${senderCompany}\n`;
    
    if (customMessage) {
      message += `\n${customMessage}\n`;
    }
    
    message += `\n_Pre-cotización sujeta a verificación. Precios no incluyen IVA._`;
    message += `\n_Garantía AIRpipe: 10 años en productos._`;

    const encodedMessage = encodeURIComponent(message);
    let whatsappUrl = 'https://wa.me/';
    
    if (recipientPhone) {
      const cleanPhone = recipientPhone.replace(/[^0-9]/g, '');
      whatsappUrl += cleanPhone;
    }
    
    whatsappUrl += `?text=${encodedMessage}`;

    return {
      success: true,
      method: 'whatsapp',
      shareUrl: whatsappUrl
    };

  } catch (error) {
    return {
      success: false,
      method: 'whatsapp',
      error: 'Error generando enlace de WhatsApp'
    };
  }
}

export function generateEmailContent(options: ShareOptions): { subject: string; body: string; html: string } {
  const { quoteData, senderName, senderCompany, customMessage } = options;
  const { items, summary } = quoteData;

  const subject = `Pre-Cotización AIRpipe ${quoteData.quoteNumber}${quoteData.projectName ? ` - ${quoteData.projectName}` : ''}`;

  let body = `Pre-Cotización AIRpipe ${quoteData.quoteNumber}\n`;
  body += `================================\n\n`;
  
  if (quoteData.clientName) {
    body += `Cliente: ${quoteData.clientName}\n`;
  }
  if (quoteData.projectName) {
    body += `Proyecto: ${quoteData.projectName}\n`;
  }
  body += `\n`;

  body += `Lista de Materiales:\n`;
  body += `--------------------\n`;
  items.forEach((item, idx) => {
    body += `${idx + 1}. ${item.description}\n`;
    body += `   Cantidad: ${item.quantity} | Total: $${item.total?.toLocaleString()} ${summary.currency}\n`;
  });

  body += `\n================================\n`;
  body += `Subtotal: $${summary.subtotal?.toLocaleString()} ${summary.currency}\n`;
  if (summary.discountPercent > 0) {
    body += `Descuento (${summary.discountPercent}%): -$${summary.discountAmount?.toLocaleString()}\n`;
  }
  body += `TOTAL: $${summary.total?.toLocaleString()} ${summary.currency}\n`;

  if (customMessage) {
    body += `\nMensaje: ${customMessage}\n`;
  }

  body += `\n================================\n`;
  body += `Enviado por: ${senderName} - ${senderCompany}\n`;
  body += `Pre-cotización sujeta a verificación en sitio. Precios no incluyen IVA.\n`;
  body += `Garantía AIRpipe: 10 años en productos.\n`;

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #0284c7; color: white; padding: 20px; text-align: center; }
        .content { padding: 20px; }
        table { width: 100%; border-collapse: collapse; margin: 15px 0; }
        th, td { padding: 10px; text-align: left; border-bottom: 1px solid #ddd; }
        th { background: #f5f5f5; }
        .total { font-size: 1.2em; font-weight: bold; color: #0284c7; }
        .footer { background: #f5f5f5; padding: 15px; font-size: 0.9em; color: #666; margin-top: 20px; }
        .quote-info { background: #e0f2fe; padding: 10px; border-radius: 5px; margin: 10px 0; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Pre-Cotización AIRpipe</h1>
          <p>${quoteData.quoteNumber}</p>
        </div>
        
        <div class="content">
          ${quoteData.clientName ? `<div class="quote-info"><strong>Cliente:</strong> ${quoteData.clientName}</div>` : ''}
          ${quoteData.projectName ? `<div class="quote-info"><strong>Proyecto:</strong> ${quoteData.projectName}</div>` : ''}
          
          <h3>Lista de Materiales</h3>
          <table>
            <tr>
              <th>#</th>
              <th>Descripción</th>
              <th>Cant.</th>
              <th>Total</th>
            </tr>
            ${items.map((item, idx) => `
              <tr>
                <td>${idx + 1}</td>
                <td>${item.description}</td>
                <td>${item.quantity}</td>
                <td>$${item.total?.toLocaleString()}</td>
              </tr>
            `).join('') || ''}
          </table>

          <div style="text-align: right; margin-top: 20px;">
            <p>Subtotal: $${summary.subtotal?.toLocaleString()} ${summary.currency}</p>
            ${summary.discountPercent > 0 ? `<p>Descuento (${summary.discountPercent}%): -$${summary.discountAmount?.toLocaleString()}</p>` : ''}
            <p class="total">TOTAL: $${summary.total?.toLocaleString()} ${summary.currency}</p>
          </div>

          ${customMessage ? `<div class="quote-info"><p><strong>Mensaje:</strong> ${customMessage}</p></div>` : ''}

          <div class="footer">
            <p>Enviado por: ${senderName} - ${senderCompany}</p>
            <p>Pre-cotización sujeta a verificación en sitio. Precios no incluyen IVA.</p>
            <p>Garantía AIRpipe: 10 años en productos.</p>
          </div>
        </div>
      </div>
    </body>
    </html>
  `;

  return { subject, body, html };
}

export function generateMailtoUrl(options: ShareOptions): ShareResult {
  try {
    const { recipientEmail } = options;
    const { subject, body } = generateEmailContent(options);

    const mailtoUrl = `mailto:${recipientEmail || ''}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

    return {
      success: true,
      method: 'email',
      shareUrl: mailtoUrl
    };

  } catch (error) {
    return {
      success: false,
      method: 'email',
      error: 'Error generando enlace de email'
    };
  }
}

export const shareService = {
  generateWhatsAppUrl,
  generateEmailContent,
  generateMailtoUrl,
  generateQuoteSummary
};
