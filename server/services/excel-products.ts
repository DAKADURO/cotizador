import * as XLSX from 'xlsx';
import { db } from '../db';
import { products, productCategories, bulkImportLogs, priceHistory } from '@shared/schema';
import { eq, and, inArray } from 'drizzle-orm';
import crypto from 'crypto';
import logger from '../utils/logger';
const log = logger.child({ module: 'excel-products' });

interface ExcelRow {
  'Número de Parte': string;
  'Descripción': string;
  'Diámetro (pulg)': string;
  'Diámetro (mm)': number | string;
  'Precio USD': number | string;
  'Activo': string | boolean | number;
}

interface ValidationError {
  row: number;
  field: string;
  message: string;
}

interface PriceAlert {
  itemCode: string;
  oldPrice: number;
  newPrice: number;
  changePercent: number;
}

interface ChangeDetail {
  itemCode: string;
  type: 'new' | 'update' | 'deactivate';
  fields: { field: string; oldValue: any; newValue: any }[];
}

interface ValidationResult {
  valid: boolean;
  validationToken: string;
  summary: {
    totalRows: number;
    newProducts: number;
    updatedProducts: number;
    deactivatedProducts: number;
    unchangedProducts: number;
    errors: ValidationError[];
  };
  priceAlerts: PriceAlert[];
  changes: ChangeDetail[];
}

const COLUMN_HEADERS = [
  'Número de Parte',
  'Descripción', 
  'Diámetro (pulg)',
  'Diámetro (mm)',
  'Precio USD',
  'Activo'
];

const validationTokens = new Map<string, { categoryId: string; data: ExcelRow[]; expiresAt: Date }>();

function parseActiveValue(value: any): boolean {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value === 1;
  if (typeof value === 'string') {
    const lower = value.toLowerCase().trim();
    return ['true', '1', 'sí', 'si', 'yes', 'activo'].includes(lower);
  }
  return true;
}

function validateRow(row: ExcelRow, rowIndex: number, existingItemCodes: Map<string, string>): ValidationError[] {
  const errors: ValidationError[] = [];
  const itemCode = row['Número de Parte']?.toString().trim();
  const description = row['Descripción']?.toString().trim();
  const priceStr = row['Precio USD'];

  if (!itemCode) {
    errors.push({ row: rowIndex, field: 'Número de Parte', message: 'El número de parte es requerido' });
  } else if (itemCode.length > 20) {
    errors.push({ row: rowIndex, field: 'Número de Parte', message: 'Máximo 20 caracteres' });
  } else if (!/^[a-zA-Z0-9\-_]+$/.test(itemCode)) {
    errors.push({ row: rowIndex, field: 'Número de Parte', message: 'Solo alfanumérico y guiones permitidos' });
  }

  if (!description) {
    errors.push({ row: rowIndex, field: 'Descripción', message: 'La descripción es requerida' });
  } else if (description.length > 500) {
    errors.push({ row: rowIndex, field: 'Descripción', message: 'Máximo 500 caracteres' });
  }

  const price = typeof priceStr === 'number' ? priceStr : parseFloat(priceStr?.toString() || '0');
  if (isNaN(price) || price <= 0) {
    errors.push({ row: rowIndex, field: 'Precio USD', message: 'El precio debe ser mayor a 0' });
  }

  const existingCategoryId = existingItemCodes.get(itemCode);
  if (existingCategoryId && existingCategoryId !== 'CURRENT_CATEGORY') {
    errors.push({ row: rowIndex, field: 'Número de Parte', message: `Ya existe en otra categoría` });
  }

  return errors;
}

export async function exportCategoryProducts(categoryId: string): Promise<{ buffer: Buffer; filename: string }> {
  const category = await db.select().from(productCategories).where(eq(productCategories.id, categoryId)).limit(1);
  if (!category.length) {
    throw new Error('Categoría no encontrada');
  }

  const categoryData = category[0];
  const categoryProducts = await db.select().from(products).where(eq(products.categoryId, categoryId));

  const data: ExcelRow[] = categoryProducts.length > 0 
    ? categoryProducts.map(p => ({
        'Número de Parte': p.itemCode,
        'Descripción': p.description,
        'Diámetro (pulg)': p.nominalDiameterInches || '',
        'Diámetro (mm)': p.nominalDiameterMm || '',
        'Precio USD': parseFloat(p.listPriceUsd),
        'Activo': p.isActive ? 'TRUE' : 'FALSE'
      }))
    : [{ 
        'Número de Parte': '', 
        'Descripción': '', 
        'Diámetro (pulg)': '', 
        'Diámetro (mm)': '',
        'Precio USD': '',
        'Activo': 'TRUE'
      }];

  if (categoryProducts.length === 0) {
    data.length = 0;
  }

  const ws = XLSX.utils.json_to_sheet(data, { header: COLUMN_HEADERS });
  
  ws['!cols'] = [
    { wch: 20 },
    { wch: 50 },
    { wch: 15 },
    { wch: 15 },
    { wch: 12 },
    { wch: 10 }
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Productos');

  const now = new Date();
  const dateStr = now.toISOString().replace(/[-:T]/g, '').slice(0, 15);
  const filename = `${categoryData.slug}_productos_${dateStr}.xlsx`;

  const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  
  return { buffer, filename };
}

export async function validateImport(
  categoryId: string, 
  fileBuffer: Buffer,
  fileName: string
): Promise<ValidationResult> {
  const category = await db.select().from(productCategories).where(eq(productCategories.id, categoryId)).limit(1);
  if (!category.length) {
    throw new Error('Categoría no encontrada');
  }

  let wb;
  try {
    wb = XLSX.read(fileBuffer, { type: 'buffer' });
  } catch (e) {
    return {
      valid: false,
      validationToken: '',
      summary: {
        totalRows: 0,
        newProducts: 0,
        updatedProducts: 0,
        deactivatedProducts: 0,
        unchangedProducts: 0,
        errors: [{ row: 0, field: 'archivo', message: 'Archivo Excel corrupto o formato inválido' }]
      },
      priceAlerts: [],
      changes: []
    };
  }

  if (!wb.SheetNames.length) {
    return {
      valid: false,
      validationToken: '',
      summary: {
        totalRows: 0,
        newProducts: 0,
        updatedProducts: 0,
        deactivatedProducts: 0,
        unchangedProducts: 0,
        errors: [{ row: 0, field: 'archivo', message: 'El archivo no contiene hojas de cálculo' }]
      },
      priceAlerts: [],
      changes: []
    };
  }

  const ws = wb.Sheets[wb.SheetNames[0]];
  const rows: ExcelRow[] = XLSX.utils.sheet_to_json(ws);

  if (rows.length === 0) {
    return {
      valid: false,
      validationToken: '',
      summary: {
        totalRows: 0,
        newProducts: 0,
        updatedProducts: 0,
        deactivatedProducts: 0,
        unchangedProducts: 0,
        errors: [{ row: 0, field: 'archivo', message: 'El archivo está vacío o no tiene datos' }]
      },
      priceAlerts: [],
      changes: []
    };
  }

  const firstRow = rows[0];
  const requiredHeaders = ['Número de Parte', 'Descripción', 'Precio USD'];
  const missingHeaders = requiredHeaders.filter(h => !(h in firstRow));
  if (missingHeaders.length > 0) {
    return {
      valid: false,
      validationToken: '',
      summary: {
        totalRows: rows.length,
        newProducts: 0,
        updatedProducts: 0,
        deactivatedProducts: 0,
        unchangedProducts: 0,
        errors: [{ row: 1, field: 'headers', message: `Columnas requeridas faltantes: ${missingHeaders.join(', ')}` }]
      },
      priceAlerts: [],
      changes: []
    };
  }

  if (rows.length > 5000) {
    return {
      valid: false,
      validationToken: '',
      summary: {
        totalRows: rows.length,
        newProducts: 0,
        updatedProducts: 0,
        deactivatedProducts: 0,
        unchangedProducts: 0,
        errors: [{ row: 0, field: 'archivo', message: 'Máximo 5000 filas permitidas' }]
      },
      priceAlerts: [],
      changes: []
    };
  }

  const allProducts = await db.select({
    itemCode: products.itemCode,
    categoryId: products.categoryId
  }).from(products);

  const existingItemCodes = new Map<string, string>();
  allProducts.forEach(p => {
    existingItemCodes.set(p.itemCode, p.categoryId === categoryId ? 'CURRENT_CATEGORY' : p.categoryId!);
  });

  const categoryProducts = await db.select().from(products).where(eq(products.categoryId, categoryId));
  const existingByCategoryMap = new Map(categoryProducts.map(p => [p.itemCode, p]));

  const errors: ValidationError[] = [];
  const priceAlerts: PriceAlert[] = [];
  const changes: ChangeDetail[] = [];
  const seenItemCodes = new Set<string>();

  let newProducts = 0;
  let updatedProducts = 0;
  let unchangedProducts = 0;

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const rowNumber = i + 2;
    const itemCode = row['Número de Parte']?.toString().trim();

    if (seenItemCodes.has(itemCode)) {
      errors.push({ row: rowNumber, field: 'Número de Parte', message: 'Código duplicado en el archivo' });
      continue;
    }
    if (itemCode) seenItemCodes.add(itemCode);

    const rowErrors = validateRow(row, rowNumber, existingItemCodes);
    errors.push(...rowErrors);

    if (rowErrors.length > 0) continue;

    const existingProduct = existingByCategoryMap.get(itemCode);
    const newPrice = typeof row['Precio USD'] === 'number' 
      ? row['Precio USD'] 
      : parseFloat(row['Precio USD']?.toString() || '0');
    const isActive = parseActiveValue(row['Activo']);

    if (!existingProduct) {
      newProducts++;
      changes.push({
        itemCode,
        type: 'new',
        fields: [
          { field: 'description', oldValue: null, newValue: row['Descripción'] },
          { field: 'listPriceUsd', oldValue: null, newValue: newPrice },
          { field: 'isActive', oldValue: null, newValue: isActive }
        ]
      });
    } else {
      const oldPrice = parseFloat(existingProduct.listPriceUsd);
      const changedFields: { field: string; oldValue: any; newValue: any }[] = [];

      if (existingProduct.description !== row['Descripción']?.toString().trim()) {
        changedFields.push({ field: 'description', oldValue: existingProduct.description, newValue: row['Descripción']?.toString().trim() });
      }
      if (Math.abs(oldPrice - newPrice) > 0.01) {
        changedFields.push({ field: 'listPriceUsd', oldValue: oldPrice, newValue: newPrice });
        
        const changePercent = Math.abs((newPrice - oldPrice) / oldPrice);
        if (changePercent > 0.20) {
          priceAlerts.push({
            itemCode,
            oldPrice,
            newPrice,
            changePercent: Math.round(changePercent * 100)
          });
        }
      }
      if (existingProduct.isActive !== isActive) {
        changedFields.push({ field: 'isActive', oldValue: existingProduct.isActive, newValue: isActive });
      }
      if ((existingProduct.nominalDiameterInches || '') !== (row['Diámetro (pulg)']?.toString() || '')) {
        changedFields.push({ field: 'nominalDiameterInches', oldValue: existingProduct.nominalDiameterInches, newValue: row['Diámetro (pulg)'] });
      }

      if (changedFields.length > 0) {
        updatedProducts++;
        changes.push({ itemCode, type: 'update', fields: changedFields });
      } else {
        unchangedProducts++;
      }
    }
  }

  const excelItemCodes = new Set(rows.map(r => r['Número de Parte']?.toString().trim()).filter(Boolean));
  const toDeactivate = categoryProducts.filter(p => p.isActive && !excelItemCodes.has(p.itemCode));
  
  toDeactivate.forEach(p => {
    changes.push({
      itemCode: p.itemCode,
      type: 'deactivate',
      fields: [{ field: 'isActive', oldValue: true, newValue: false }]
    });
  });

  const validationToken = crypto.randomBytes(32).toString('hex');
  validationTokens.set(validationToken, {
    categoryId,
    data: rows,
    expiresAt: new Date(Date.now() + 30 * 60 * 1000)
  });

  return {
    valid: errors.length === 0,
    validationToken,
    summary: {
      totalRows: rows.length,
      newProducts,
      updatedProducts,
      deactivatedProducts: toDeactivate.length,
      unchangedProducts,
      errors
    },
    priceAlerts,
    changes
  };
}

export async function applyImport(
  validationToken: string,
  userId: string,
  fileName: string
): Promise<{ success: boolean; logId: string; categoryId: string }> {
  const tokenData = validationTokens.get(validationToken);
  if (!tokenData || tokenData.expiresAt < new Date()) {
    throw new Error('Token de validación expirado o inválido');
  }

  const { categoryId, data: rows } = tokenData;
  validationTokens.delete(validationToken);

  const category = await db.select().from(productCategories).where(eq(productCategories.id, categoryId)).limit(1);
  if (!category.length) {
    throw new Error('Categoría no encontrada');
  }

  const categoryProducts = await db.select().from(products).where(eq(products.categoryId, categoryId));
  const existingMap = new Map(categoryProducts.map(p => [p.itemCode, p]));

  let createdCount = 0;
  let updatedCount = 0;
  let deactivatedCount = 0;
  const priceChanges: { productId: string; oldPrice: string; newPrice: string }[] = [];

  const excelItemCodes = new Set<string>();

  try {
    for (const row of rows) {
      const itemCode = row['Número de Parte']?.toString().trim();
      if (!itemCode) continue;

      excelItemCodes.add(itemCode);

      const description = row['Descripción']?.toString().trim();
      const nominalDiameterInches = row['Diámetro (pulg)']?.toString().trim() || null;
      const nominalDiameterMm = row['Diámetro (mm)'] ? parseInt(row['Diámetro (mm)'].toString()) : null;
      const listPriceUsd = typeof row['Precio USD'] === 'number' 
        ? row['Precio USD'].toFixed(2) 
        : parseFloat(row['Precio USD']?.toString() || '0').toFixed(2);
      const isActive = parseActiveValue(row['Activo']);

      const existing = existingMap.get(itemCode);

      if (!existing) {
        await db.insert(products).values({
          itemCode,
          description,
          category: category[0].name,
          categoryId,
          nominalDiameterInches,
          nominalDiameterMm,
          listPriceUsd,
          isActive,
          updatedBy: userId
        });
        createdCount++;
      } else {
        const oldPrice = existing.listPriceUsd;
        if (Math.abs(parseFloat(oldPrice) - parseFloat(listPriceUsd)) > 0.01) {
          priceChanges.push({ productId: existing.id, oldPrice, newPrice: listPriceUsd });
        }

        await db.update(products)
          .set({
            description,
          nominalDiameterInches,
          nominalDiameterMm,
          listPriceUsd,
          isActive,
          updatedBy: userId,
          updatedAt: new Date()
        })
        .where(eq(products.id, existing.id));
        updatedCount++;
      }
    }

    const toDeactivate = categoryProducts.filter(p => p.isActive && !excelItemCodes.has(p.itemCode));
    for (const p of toDeactivate) {
      await db.update(products)
        .set({ isActive: false, updatedBy: userId, updatedAt: new Date() })
        .where(eq(products.id, p.id));
      deactivatedCount++;
    }

    for (const change of priceChanges) {
      await db.insert(priceHistory).values({
        productId: change.productId,
        oldPrice: change.oldPrice,
        newPrice: change.newPrice,
        changedBy: userId,
        changeReason: `Importación Excel: ${fileName}`
      });
    }

    const [log] = await db.insert(bulkImportLogs).values({
      categoryId,
      fileName,
      totalRows: rows.length,
      createdCount,
      updatedCount,
      deactivatedCount,
      errorCount: 0,
      errors: [],
      status: 'completed',
      action: 'import',
      userId,
      completedAt: new Date()
    }).returning();

    return { success: true, logId: log.id, categoryId };
  } catch (error) {
    log.error({ err: error }, 'Import transaction error');
    throw new Error('Error al aplicar la importación. Los cambios no fueron guardados.');
  }
}

export async function logExport(categoryId: string, fileName: string, totalRows: number, userId: string) {
  await db.insert(bulkImportLogs).values({
    categoryId,
    fileName,
    totalRows,
    createdCount: 0,
    updatedCount: 0,
    deactivatedCount: 0,
    errorCount: 0,
    status: 'completed',
    action: 'export',
    userId,
    completedAt: new Date()
  });
}

export async function getImportHistory(categoryId: string, limit = 50) {
  const logs = await db.select()
    .from(bulkImportLogs)
    .where(eq(bulkImportLogs.categoryId, categoryId))
    .orderBy(bulkImportLogs.createdAt)
    .limit(limit);

  return logs.reverse();
}
