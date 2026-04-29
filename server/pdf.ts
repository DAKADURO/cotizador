import { PDFDocument, PDFPage, rgb, StandardFonts, PDFFont, PDFImage } from "pdf-lib";
import type { Quote, QuoteItem, PurchaseOrder, PurchaseOrderItem, Distributor } from "@shared/schema";
import fs from "fs";
import path from "path";
import { logger } from "./lib/logger";

const AIRPIPE_LOGO_PATH = path.join(process.cwd(), "attached_assets", "AIRpipe_Stacked_Logo_1769704415968.png");

const AIRPIPE_BLUE = rgb(0.008, 0.518, 0.78);
const GRAY_TEXT = rgb(0.39, 0.45, 0.54);
const DARK_TEXT = rgb(0.11, 0.13, 0.16);
const ROW_ALT_BG = rgb(0.97, 0.98, 0.99);
const WHITE = rgb(1, 1, 1);
const RED_TEXT = rgb(0.86, 0.15, 0.15);

const PAGE_WIDTH = 612;
const PAGE_HEIGHT = 792;
const MARGIN_LEFT = 50;
const MARGIN_RIGHT = 50;
const MARGIN_TOP = 50;
const MARGIN_BOTTOM = 80;
const ROW_HEIGHT = 18;
const HEADER_ROW_HEIGHT = 20;

function formatCurrency(value: string | number | null): string {
  if (value === null) return "$0.00";
  const num = typeof value === "string" ? parseFloat(value) : value;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  }).format(num);
}

function formatDate(date: Date | null): string {
  if (!date) return "-";
  return new Intl.DateTimeFormat("es-MX", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date(date));
}

function truncateText(text: string, maxLen: number): string {
  if (text.length <= maxLen) return text;
  return text.slice(0, maxLen - 3) + "...";
}

interface PdfContext {
  pdfDoc: PDFDocument;
  helvetica: PDFFont;
  helveticaBold: PDFFont;
  currentPage: PDFPage;
  y: number;
  pageNumber: number;
  airpipeLogo?: PDFImage;
  distributorLogo?: PDFImage;
}

async function loadAirpipeLogo(pdfDoc: PDFDocument): Promise<PDFImage | undefined> {
  try {
    if (fs.existsSync(AIRPIPE_LOGO_PATH)) {
      const logoBytes = fs.readFileSync(AIRPIPE_LOGO_PATH);
      return await pdfDoc.embedPng(logoBytes);
    }
  } catch (e) {
    logger.warn({ err: e }, "Error loading AIRpipe logo");
  }
  return undefined;
}

async function loadDistributorLogo(pdfDoc: PDFDocument, logoUrl: string | null): Promise<PDFImage | undefined> {
  if (!logoUrl) return undefined;
  try {
    const logoPath = path.join(process.cwd(), "public", logoUrl);
    if (fs.existsSync(logoPath)) {
      const logoBytes = fs.readFileSync(logoPath);
      const ext = path.extname(logoPath).toLowerCase();
      if (ext === ".png") {
        return await pdfDoc.embedPng(logoBytes);
      } else if (ext === ".jpg" || ext === ".jpeg") {
        return await pdfDoc.embedJpg(logoBytes);
      }
    }
  } catch (e) {
    logger.warn({ err: e, logoUrl }, "Error loading distributor logo");
  }
  return undefined;
}

async function createNewPage(ctx: PdfContext): Promise<void> {
  ctx.currentPage = ctx.pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  ctx.y = PAGE_HEIGHT - MARGIN_TOP;
  ctx.pageNumber++;
}

function drawQuoteHeader(ctx: PdfContext, quote: Quote, distributor: Distributor): void {
  const page = ctx.currentPage;
  let y = ctx.y;

  if (ctx.airpipeLogo) {
    const logoHeight = 40;
    const logoWidth = (ctx.airpipeLogo.width / ctx.airpipeLogo.height) * logoHeight;
    page.drawImage(ctx.airpipeLogo, {
      x: MARGIN_LEFT,
      y: y - logoHeight + 10,
      width: logoWidth,
      height: logoHeight,
    });
  } else {
    page.drawText("AIRpipe", {
      x: MARGIN_LEFT,
      y,
      size: 24,
      font: ctx.helveticaBold,
      color: AIRPIPE_BLUE,
    });
    y -= 18;
    page.drawText("Sistema de Tuberia de Aluminio", {
      x: MARGIN_LEFT,
      y,
      size: 10,
      font: ctx.helvetica,
      color: GRAY_TEXT,
    });
  }

  page.drawText("COTIZACION", {
    x: PAGE_WIDTH - MARGIN_RIGHT - 105,
    y: ctx.y,
    size: 16,
    font: ctx.helveticaBold,
    color: DARK_TEXT,
  });

  page.drawText(quote.quoteNumber, {
    x: PAGE_WIDTH - MARGIN_RIGHT - 100,
    y: ctx.y - 18,
    size: 12,
    font: ctx.helveticaBold,
    color: AIRPIPE_BLUE,
  });

  y = ctx.y - 50;

  let distributorX = MARGIN_LEFT;
  
  if (ctx.distributorLogo) {
    const logoHeight = 30;
    const logoWidth = (ctx.distributorLogo.width / ctx.distributorLogo.height) * logoHeight;
    page.drawImage(ctx.distributorLogo, {
      x: MARGIN_LEFT,
      y: y - logoHeight - 10,
      width: Math.min(logoWidth, 60),
      height: logoHeight,
    });
    distributorX = MARGIN_LEFT + Math.min(logoWidth, 60) + 8;
  }

  page.drawText("Distribuidor:", { x: distributorX, y, size: 9, font: ctx.helvetica, color: GRAY_TEXT });
  page.drawText("Cliente:", { x: 280, y, size: 9, font: ctx.helvetica, color: GRAY_TEXT });
  page.drawText("Fecha:", { x: 450, y, size: 9, font: ctx.helvetica, color: GRAY_TEXT });

  y -= 14;
  page.drawText(truncateText(distributor.companyName, 25), { x: distributorX, y, size: 11, font: ctx.helveticaBold, color: DARK_TEXT });
  page.drawText(truncateText(quote.customerName || "N/A", 22), { x: 280, y, size: 11, font: ctx.helveticaBold, color: DARK_TEXT });
  page.drawText(formatDate(quote.createdAt), { x: 450, y, size: 10, font: ctx.helvetica, color: DARK_TEXT });

  y -= 14;
  page.drawText(truncateText(distributor.email, 30), { x: distributorX, y, size: 9, font: ctx.helvetica, color: GRAY_TEXT });
  if (quote.customerEmail) {
    page.drawText(truncateText(quote.customerEmail, 25), { x: 280, y, size: 9, font: ctx.helvetica, color: GRAY_TEXT });
  }

  y -= 14;
  page.drawText("Valida hasta:", { x: 450, y, size: 9, font: ctx.helvetica, color: GRAY_TEXT });
  y -= 14;
  page.drawText(formatDate(quote.validUntil), { x: 450, y, size: 10, font: ctx.helvetica, color: DARK_TEXT });

  ctx.y = y - 30;
}

function drawQuoteTableHeader(ctx: PdfContext): void {
  const page = ctx.currentPage;
  const y = ctx.y;

  page.drawRectangle({
    x: MARGIN_LEFT,
    y: y - 15,
    width: PAGE_WIDTH - MARGIN_LEFT - MARGIN_RIGHT,
    height: HEADER_ROW_HEIGHT,
    color: AIRPIPE_BLUE,
  });

  const headers = ["Codigo", "Descripcion", "Cant.", "Precio Unit.", "Total"];
  const headerX = [55, 120, 340, 410, 490];

  for (let i = 0; i < headers.length; i++) {
    page.drawText(headers[i], { x: headerX[i], y: y - 11, size: 9, font: ctx.helveticaBold, color: WHITE });
  }

  ctx.y = y - HEADER_ROW_HEIGHT;
}

function needsNewPage(ctx: PdfContext, requiredSpace: number = ROW_HEIGHT): boolean {
  return ctx.y - requiredSpace < MARGIN_BOTTOM;
}

export async function generateQuotePdf(
  quote: Quote,
  items: QuoteItem[],
  distributor: Distributor
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const airpipeLogo = await loadAirpipeLogo(pdfDoc);
  const distributorLogo = await loadDistributorLogo(pdfDoc, distributor.logoUrl ?? null);

  const ctx: PdfContext = {
    pdfDoc,
    helvetica,
    helveticaBold,
    currentPage: null as unknown as PDFPage,
    y: 0,
    pageNumber: 0,
    airpipeLogo,
    distributorLogo,
  };

  await createNewPage(ctx);
  drawQuoteHeader(ctx, quote, distributor);
  drawQuoteTableHeader(ctx);

  const headerX = [55, 120, 340, 410, 490];

  for (let i = 0; i < items.length; i++) {
    if (needsNewPage(ctx)) {
      await createNewPage(ctx);
      ctx.y -= 30;
      drawQuoteTableHeader(ctx);
    }

    const item = items[i];
    ctx.y -= ROW_HEIGHT;

    if (i % 2 === 0) {
      ctx.currentPage.drawRectangle({
        x: MARGIN_LEFT,
        y: ctx.y - 5,
        width: PAGE_WIDTH - MARGIN_LEFT - MARGIN_RIGHT,
        height: ROW_HEIGHT,
        color: ROW_ALT_BG,
      });
    }

    const code = truncateText(item.itemCode || "", 12);
    const desc = truncateText(item.description || "", 32);

    ctx.currentPage.drawText(code, { x: headerX[0], y: ctx.y, size: 8, font: helvetica, color: DARK_TEXT });
    ctx.currentPage.drawText(desc, { x: headerX[1], y: ctx.y, size: 8, font: helvetica, color: DARK_TEXT });
    ctx.currentPage.drawText(String(item.quantity), { x: headerX[2] + 10, y: ctx.y, size: 8, font: helvetica, color: DARK_TEXT });
    ctx.currentPage.drawText(formatCurrency(item.salePriceUsd), { x: headerX[3], y: ctx.y, size: 8, font: helvetica, color: DARK_TEXT });
    ctx.currentPage.drawText(formatCurrency(item.lineTotalUsd), { x: headerX[4], y: ctx.y, size: 8, font: helvetica, color: DARK_TEXT });
  }

  if (needsNewPage(ctx, 100)) {
    await createNewPage(ctx);
    ctx.y -= 50;
  }

  ctx.y -= 40;

  ctx.currentPage.drawText("Subtotal Productos:", { x: 380, y: ctx.y, size: 10, font: helvetica, color: DARK_TEXT });
  ctx.currentPage.drawText(formatCurrency(quote.subtotalUsd), { x: 490, y: ctx.y, size: 10, font: helvetica, color: DARK_TEXT });

  ctx.y -= 16;
  ctx.currentPage.drawText(`Descuento (${quote.discountPercent || 0}%):`, { x: 380, y: ctx.y, size: 10, font: helvetica, color: DARK_TEXT });
  ctx.currentPage.drawText(`-${formatCurrency(quote.discountAmountUsd)}`, { x: 490, y: ctx.y, size: 10, font: helvetica, color: RED_TEXT });

  const laborCost = Number(quote.installationLaborUsd || 0);
  const materialsCost = Number(quote.installationMaterialsUsd || 0);
  
  if (laborCost > 0) {
    ctx.y -= 16;
    ctx.currentPage.drawText("Mano de Obra:", { x: 380, y: ctx.y, size: 10, font: helvetica, color: DARK_TEXT });
    ctx.currentPage.drawText(`+${formatCurrency(laborCost)}`, { x: 490, y: ctx.y, size: 10, font: helvetica, color: rgb(0.13, 0.55, 0.13) });
  }
  
  if (materialsCost > 0) {
    ctx.y -= 16;
    ctx.currentPage.drawText("Materiales Instalación:", { x: 380, y: ctx.y, size: 10, font: helvetica, color: DARK_TEXT });
    ctx.currentPage.drawText(`+${formatCurrency(materialsCost)}`, { x: 490, y: ctx.y, size: 10, font: helvetica, color: rgb(0.13, 0.55, 0.13) });
  }

  const includeIva = quote.includeIva !== false;
  const ivaRate = Number(quote.ivaRate || 16);
  const ivaAmount = Number(quote.ivaAmountUsd || 0);

  if (includeIva && ivaAmount > 0) {
    ctx.y -= 16;
    ctx.currentPage.drawText(`IVA (${ivaRate}%):`, { x: 380, y: ctx.y, size: 10, font: helvetica, color: DARK_TEXT });
    ctx.currentPage.drawText(`+${formatCurrency(ivaAmount)}`, { x: 490, y: ctx.y, size: 10, font: helvetica, color: DARK_TEXT });
  }

  ctx.y -= 20;
  ctx.currentPage.drawText("TOTAL USD:", { x: 380, y: ctx.y, size: 12, font: helveticaBold, color: DARK_TEXT });
  ctx.currentPage.drawText(formatCurrency(quote.totalUsd), { x: 490, y: ctx.y, size: 12, font: helveticaBold, color: AIRPIPE_BLUE });

  if (!includeIva) {
    ctx.y -= 14;
    ctx.currentPage.drawText("* Precio no incluye IVA", { x: 380, y: ctx.y, size: 8, font: helvetica, color: GRAY_TEXT });
  }

  if (quote.notes) {
    ctx.y -= 40;
    ctx.currentPage.drawText("Notas:", { x: MARGIN_LEFT, y: ctx.y, size: 9, font: helvetica, color: GRAY_TEXT });
    ctx.y -= 14;
    const noteLines = wrapText(quote.notes, 80);
    for (const line of noteLines.slice(0, 3)) {
      ctx.currentPage.drawText(line, { x: MARGIN_LEFT, y: ctx.y, size: 9, font: helvetica, color: DARK_TEXT });
      ctx.y -= 12;
    }
  }

  drawFooter(ctx);

  return pdfDoc.save();
}

function drawFooter(ctx: PdfContext): void {
  ctx.currentPage.drawText("Gracias por su preferencia", { x: 240, y: 60, size: 10, font: ctx.helvetica, color: AIRPIPE_BLUE });
  ctx.currentPage.drawText("www.airpipe.com.mx | contacto@airpipe.com.mx", { x: 180, y: 45, size: 9, font: ctx.helvetica, color: GRAY_TEXT });
}

function wrapText(text: string, maxChars: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let currentLine = "";

  for (const word of words) {
    if ((currentLine + " " + word).trim().length <= maxChars) {
      currentLine = (currentLine + " " + word).trim();
    } else {
      if (currentLine) lines.push(currentLine);
      currentLine = word;
    }
  }
  if (currentLine) lines.push(currentLine);

  return lines;
}

function drawOrderHeader(ctx: PdfContext, order: PurchaseOrder, distributor: Distributor): void {
  const page = ctx.currentPage;
  let y = ctx.y;

  if (ctx.airpipeLogo) {
    const logoHeight = 40;
    const logoWidth = (ctx.airpipeLogo.width / ctx.airpipeLogo.height) * logoHeight;
    page.drawImage(ctx.airpipeLogo, {
      x: MARGIN_LEFT,
      y: y - logoHeight + 10,
      width: logoWidth,
      height: logoHeight,
    });
  } else {
    page.drawText("AIRpipe", {
      x: MARGIN_LEFT,
      y,
      size: 24,
      font: ctx.helveticaBold,
      color: AIRPIPE_BLUE,
    });
    y -= 18;
    page.drawText("Sistema de Tuberia de Aluminio", {
      x: MARGIN_LEFT,
      y,
      size: 10,
      font: ctx.helvetica,
      color: GRAY_TEXT,
    });
  }

  page.drawText("ORDEN DE COMPRA", {
    x: PAGE_WIDTH - MARGIN_RIGHT - 130,
    y: ctx.y,
    size: 14,
    font: ctx.helveticaBold,
    color: DARK_TEXT,
  });

  page.drawText(order.orderNumber, {
    x: PAGE_WIDTH - MARGIN_RIGHT - 130,
    y: ctx.y - 18,
    size: 12,
    font: ctx.helveticaBold,
    color: AIRPIPE_BLUE,
  });

  y = ctx.y - 50;

  let distributorX = MARGIN_LEFT;
  
  if (ctx.distributorLogo) {
    const logoHeight = 30;
    const logoWidth = (ctx.distributorLogo.width / ctx.distributorLogo.height) * logoHeight;
    page.drawImage(ctx.distributorLogo, {
      x: MARGIN_LEFT,
      y: y - logoHeight - 10,
      width: Math.min(logoWidth, 60),
      height: logoHeight,
    });
    distributorX = MARGIN_LEFT + Math.min(logoWidth, 60) + 8;
  }

  page.drawText("Distribuidor:", { x: distributorX, y, size: 9, font: ctx.helvetica, color: GRAY_TEXT });
  page.drawText("Enviar a:", { x: 280, y, size: 9, font: ctx.helvetica, color: GRAY_TEXT });
  page.drawText("Fecha:", { x: 450, y, size: 9, font: ctx.helvetica, color: GRAY_TEXT });

  y -= 14;
  page.drawText(truncateText(distributor.companyName, 25), { x: distributorX, y, size: 11, font: ctx.helveticaBold, color: DARK_TEXT });
  page.drawText("AIRpipe", { x: 280, y, size: 11, font: ctx.helveticaBold, color: DARK_TEXT });
  page.drawText(formatDate(order.createdAt), { x: 450, y, size: 10, font: ctx.helvetica, color: DARK_TEXT });

  y -= 14;
  page.drawText(truncateText(distributor.email, 30), { x: distributorX, y, size: 9, font: ctx.helvetica, color: GRAY_TEXT });
  page.drawText("almacen@airpipe.com.mx", { x: 280, y, size: 9, font: ctx.helvetica, color: GRAY_TEXT });

  ctx.y = y - 30;
}

function drawOrderTableHeader(ctx: PdfContext): void {
  const page = ctx.currentPage;
  const y = ctx.y;

  page.drawRectangle({
    x: MARGIN_LEFT,
    y: y - 15,
    width: PAGE_WIDTH - MARGIN_LEFT - MARGIN_RIGHT,
    height: HEADER_ROW_HEIGHT,
    color: AIRPIPE_BLUE,
  });

  const headers = ["Codigo", "Descripcion", "Cant.", "Lista", "Costo", "Total"];
  const headerX = [55, 110, 295, 350, 410, 490];

  for (let i = 0; i < headers.length; i++) {
    page.drawText(headers[i], { x: headerX[i], y: y - 11, size: 8, font: ctx.helveticaBold, color: WHITE });
  }

  ctx.y = y - HEADER_ROW_HEIGHT;
}

export async function generatePurchaseOrderPdf(
  order: PurchaseOrder,
  items: PurchaseOrderItem[],
  distributor: Distributor
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const airpipeLogo = await loadAirpipeLogo(pdfDoc);
  const distributorLogo = await loadDistributorLogo(pdfDoc, distributor.logoUrl ?? null);

  const ctx: PdfContext = {
    pdfDoc,
    helvetica,
    helveticaBold,
    currentPage: null as unknown as PDFPage,
    y: 0,
    pageNumber: 0,
    airpipeLogo,
    distributorLogo,
  };

  await createNewPage(ctx);
  drawOrderHeader(ctx, order, distributor);
  drawOrderTableHeader(ctx);

  const headerX = [55, 110, 295, 350, 410, 490];

  for (let i = 0; i < items.length; i++) {
    if (needsNewPage(ctx)) {
      await createNewPage(ctx);
      ctx.y -= 30;
      drawOrderTableHeader(ctx);
    }

    const item = items[i];
    ctx.y -= ROW_HEIGHT;

    if (i % 2 === 0) {
      ctx.currentPage.drawRectangle({
        x: MARGIN_LEFT,
        y: ctx.y - 5,
        width: PAGE_WIDTH - MARGIN_LEFT - MARGIN_RIGHT,
        height: ROW_HEIGHT,
        color: ROW_ALT_BG,
      });
    }

    const code = truncateText(item.itemCode || "", 10);
    const desc = truncateText(item.description || "", 26);

    ctx.currentPage.drawText(code, { x: headerX[0], y: ctx.y, size: 8, font: helvetica, color: DARK_TEXT });
    ctx.currentPage.drawText(desc, { x: headerX[1], y: ctx.y, size: 8, font: helvetica, color: DARK_TEXT });
    ctx.currentPage.drawText(String(item.quantity), { x: headerX[2] + 10, y: ctx.y, size: 8, font: helvetica, color: DARK_TEXT });
    ctx.currentPage.drawText(formatCurrency(item.listPriceUsd), { x: headerX[3], y: ctx.y, size: 8, font: helvetica, color: DARK_TEXT });
    ctx.currentPage.drawText(formatCurrency(item.costPriceUsd), { x: headerX[4], y: ctx.y, size: 8, font: helvetica, color: DARK_TEXT });
    ctx.currentPage.drawText(formatCurrency(item.lineTotalUsd), { x: headerX[5], y: ctx.y, size: 8, font: helvetica, color: DARK_TEXT });
  }

  if (needsNewPage(ctx, 100)) {
    await createNewPage(ctx);
    ctx.y -= 50;
  }

  ctx.y -= 40;

  ctx.currentPage.drawText("TOTAL ORDEN USD:", { x: 380, y: ctx.y, size: 12, font: helveticaBold, color: DARK_TEXT });
  ctx.currentPage.drawText(formatCurrency(order.totalUsd), { x: 490, y: ctx.y, size: 12, font: helveticaBold, color: AIRPIPE_BLUE });

  if (order.notes) {
    ctx.y -= 40;
    ctx.currentPage.drawText("Notas:", { x: MARGIN_LEFT, y: ctx.y, size: 9, font: ctx.helvetica, color: GRAY_TEXT });
    ctx.y -= 14;
    const noteLines = wrapText(order.notes, 80);
    for (const line of noteLines.slice(0, 3)) {
      ctx.currentPage.drawText(line, { x: MARGIN_LEFT, y: ctx.y, size: 9, font: ctx.helvetica, color: DARK_TEXT });
      ctx.y -= 12;
    }
  }

  ctx.currentPage.drawText("Enviar esta orden a almacen@airpipe.com.mx", { x: 180, y: 60, size: 10, font: ctx.helvetica, color: AIRPIPE_BLUE });
  ctx.currentPage.drawText("www.airpipe.com.mx | contacto@airpipe.com.mx", { x: 180, y: 45, size: 9, font: ctx.helvetica, color: GRAY_TEXT });

  return pdfDoc.save();
}
