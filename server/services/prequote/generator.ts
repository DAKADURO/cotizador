import { db } from "../../db";
import { products } from "@shared/schema";
import { eq, and, like, ilike } from "drizzle-orm";
import logger from '../../utils/logger';
const log = logger.child({ module: 'prequote-generator' });

const SKU_MAP: Record<string, Record<number, string>> = {
  pipe: { 20: '0020', 25: '0025', 40: '0040', 50: '0050', 63: '0063', 80: '0080', 100: '0100', 150: '0150', 200: '0200' },
  connector: { 20: '1002', 25: '2002', 40: '4002', 50: '5002', 63: '6002', 80: '7002', 100: '8002', 150: '9002', 200: 'A002' },
  elbow90: { 20: '1003', 25: '2003', 40: '4003', 50: '5003', 63: '6003', 80: '7003', 100: '8003', 150: '9003', 200: 'A003' },
  elbow45: { 20: '1004', 25: '2004', 40: '4004', 50: '5004', 63: '6004', 80: '7004', 100: '8004', 150: '9004', 200: 'A004' },
  tee: { 20: '1005', 25: '2005', 40: '4005', 50: '5005', 63: '6005', 80: '7005', 100: '8005', 150: '9005', 200: 'A005' },
  quickDrop: { 25: '2110', 40: '4110', 50: '5110', 63: '6110', 80: '7110', 100: '8110', 150: '9110', 200: 'A210' },
  ballValve: { 20: '1052', 25: '2052', 40: '4052', 50: '5052' },
  endCap: { 20: '1006', 25: '2006', 40: '4006', 50: '5006', 63: '6006', 80: '7006', 100: '8006', 150: '9006', 200: 'A006' }
};

const PIPE_LENGTH_PER_SECTION = 5.8;

export interface PrequoteInput {
  pipeDiameterDn: number;
  totalLengthM: number;
  num90Elbows?: number;
  num45Elbows?: number;
  numTees?: number;
  numQuickDrops?: number;
  numBallValves?: number;
  numEndCaps?: number;
  includeInstallation?: boolean;
  discountPercent?: number;
  clientName?: string;
  projectName?: string;
}

export interface QuoteItem {
  sku: string;
  description: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  total: number;
  category: string;
}

export interface PrequoteResult {
  success: boolean;
  quoteNumber: string;
  createdAt: string;
  items: QuoteItem[];
  summary: {
    materialsSubtotal: number;
    installationSubtotal: number;
    subtotal: number;
    discountPercent: number;
    discountAmount: number;
    total: number;
    currency: string;
  };
  specifications: {
    pipeDiameter: string;
    totalLengthM: number;
    numSections: number;
    components: Record<string, number>;
  };
  metadata: {
    clientName?: string;
    projectName?: string;
    validityDays: number;
    notes: string[];
  };
  error?: string;
}

async function getProductByCode(itemCode: string): Promise<{ price: number; description: string } | null> {
  try {
    const result = await db.select().from(products).where(eq(products.itemCode, itemCode)).limit(1);
    if (result.length > 0) {
      return {
        price: parseFloat(result[0].listPriceUsd),
        description: result[0].description
      };
    }
  } catch (error) {
    log.error({ err: error, itemCode }, 'Error fetching product');
  }
  return null;
}

async function findPipeProduct(dn: number): Promise<{ price: number; description: string; itemCode: string } | null> {
  try {
    const result = await db.select().from(products)
      .where(and(
        eq(products.nominalDiameterMm, dn),
        ilike(products.category, '%tuber%')
      ))
      .limit(1);
    
    if (result.length > 0) {
      return {
        price: parseFloat(result[0].listPriceUsd),
        description: result[0].description,
        itemCode: result[0].itemCode
      };
    }
  } catch (error) {
    log.error({ err: error, dn }, 'Error finding pipe');
  }
  return null;
}

export async function generatePrequote(input: PrequoteInput): Promise<PrequoteResult> {
  const {
    pipeDiameterDn,
    totalLengthM,
    num90Elbows = 0,
    num45Elbows = 0,
    numTees = 0,
    numQuickDrops = 0,
    numBallValves = 0,
    numEndCaps = 2,
    includeInstallation = false,
    discountPercent = 0,
    clientName,
    projectName
  } = input;

  const items: QuoteItem[] = [];
  let materialsSubtotal = 0;

  const pipeProduct = await findPipeProduct(pipeDiameterDn);
  if (pipeProduct) {
    const pipeTotal = totalLengthM * pipeProduct.price;
    items.push({
      sku: pipeProduct.itemCode,
      description: pipeProduct.description,
      quantity: Math.round(totalLengthM * 10) / 10,
      unit: 'metro',
      unitPrice: pipeProduct.price,
      total: Math.round(pipeTotal * 100) / 100,
      category: 'Tubería'
    });
    materialsSubtotal += pipeTotal;
  }

  const numSections = Math.ceil(totalLengthM / PIPE_LENGTH_PER_SECTION);
  const numConnectors = Math.max(0, numSections - 1) + num90Elbows * 2 + num45Elbows * 2 + numTees * 3;

  async function addComponent(skuMap: Record<number, string>, dn: number, qty: number, category: string, unit = 'pza') {
    if (qty <= 0) return;
    const sku = skuMap[dn];
    if (!sku) return;
    
    const product = await getProductByCode(sku);
    if (product) {
      const total = qty * product.price;
      items.push({
        sku,
        description: product.description,
        quantity: qty,
        unit,
        unitPrice: product.price,
        total: Math.round(total * 100) / 100,
        category
      });
      materialsSubtotal += total;
    }
  }

  await addComponent(SKU_MAP.connector, pipeDiameterDn, numConnectors, 'Conectores');
  await addComponent(SKU_MAP.elbow90, pipeDiameterDn, num90Elbows, 'Fittings');
  await addComponent(SKU_MAP.elbow45, pipeDiameterDn, num45Elbows, 'Fittings');
  await addComponent(SKU_MAP.tee, pipeDiameterDn, numTees, 'Fittings');
  await addComponent(SKU_MAP.quickDrop, pipeDiameterDn, numQuickDrops, 'Puntos de uso');
  await addComponent(SKU_MAP.ballValve, Math.min(pipeDiameterDn, 50), numBallValves, 'Válvulas');
  await addComponent(SKU_MAP.endCap, pipeDiameterDn, numEndCaps, 'Fittings');

  let installationSubtotal = 0;
  if (includeInstallation) {
    const RATE_PER_HOUR = 85;
    const HOURS_PER_METER = 0.15;

    let hours = totalLengthM * HOURS_PER_METER;
    hours += (num90Elbows + num45Elbows + numTees) * 0.25;
    hours += numQuickDrops * 0.5;
    hours += numBallValves * 0.2;

    installationSubtotal = hours * RATE_PER_HOUR;
    items.push({
      sku: 'INST-001',
      description: 'Mano de obra de instalación (estimado)',
      quantity: Math.round(hours * 10) / 10,
      unit: 'hora',
      unitPrice: RATE_PER_HOUR,
      total: Math.round(installationSubtotal * 100) / 100,
      category: 'Instalación'
    });
  }

  const subtotal = materialsSubtotal + installationSubtotal;
  const discountAmount = subtotal * (discountPercent / 100);
  const total = subtotal - discountAmount;

  return {
    success: true,
    quoteNumber: `PRE-${Date.now().toString(36).toUpperCase()}`,
    createdAt: new Date().toISOString(),
    items,
    summary: {
      materialsSubtotal: Math.round(materialsSubtotal * 100) / 100,
      installationSubtotal: Math.round(installationSubtotal * 100) / 100,
      subtotal: Math.round(subtotal * 100) / 100,
      discountPercent,
      discountAmount: Math.round(discountAmount * 100) / 100,
      total: Math.round(total * 100) / 100,
      currency: 'USD'
    },
    specifications: {
      pipeDiameter: `DN${pipeDiameterDn}`,
      totalLengthM,
      numSections,
      components: {
        'Codos 90°': num90Elbows,
        'Codos 45°': num45Elbows,
        'Tees': numTees,
        'Quick Drops': numQuickDrops,
        'Válvulas': numBallValves,
        'Tapas': numEndCaps
      }
    },
    metadata: {
      clientName,
      projectName,
      validityDays: 15,
      notes: [
        'Pre-cotización sujeta a verificación en sitio',
        'Precios no incluyen IVA',
        'Garantía AIRpipe: 10 años en productos',
        'Tiempos de entrega: consultar disponibilidad'
      ]
    }
  };
}

export const prequoteService = { generate: generatePrequote };
