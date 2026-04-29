import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import * as XLSX from 'xlsx';
import {
  exportCategoryProducts,
  validateImport,
  applyImport,
  getImportHistory
} from '../services/excel-products';
import { db } from '../db';
import { products, productCategories, bulkImportLogs } from '@shared/schema';
import { eq } from 'drizzle-orm';
import crypto from 'crypto';

describe('Excel Import/Export System', () => {
  let testCategoryId: string;
  let testProductId: string;

  beforeAll(async () => {
    const categories = await db.select().from(productCategories).limit(1);
    if (categories.length > 0) {
      testCategoryId = categories[0].id;
    }

    const existingProducts = await db.select().from(products).limit(1);
    if (existingProducts.length > 0) {
      testProductId = existingProducts[0].id;
    }
  });

  describe('Export', () => {
    it('returns buffer and filename for category with products', async () => {
      if (!testCategoryId) return;
      const result = await exportCategoryProducts(testCategoryId);
      expect(result).toHaveProperty('buffer');
      expect(result).toHaveProperty('filename');
      expect(result.filename).toMatch(/\.xlsx$/);
      expect(Buffer.isBuffer(result.buffer)).toBe(true);
    });

    it('returns empty template for category with no products', async () => {
      const newCat = await db.insert(productCategories).values({
        id: crypto.randomUUID(),
        name: 'Test Empty Category',
        slug: 'test-empty-' + Date.now(),
        createdBy: 'test'
      }).returning();

      const result = await exportCategoryProducts(newCat[0].id);
      expect(result.buffer.length).toBeGreaterThan(0);

      await db.delete(productCategories).where(eq(productCategories.id, newCat[0].id));
    });

    it('throws error for non-existent category', async () => {
      await expect(exportCategoryProducts('non-existent-id')).rejects.toThrow('no encontrada');
    });
  });

  describe('Import Validation', () => {
    it('rejects empty files', async () => {
      if (!testCategoryId) return;
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.aoa_to_sheet([]);
      XLSX.utils.book_append_sheet(wb, ws, 'Productos');
      const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

      const result = await validateImport(testCategoryId, buffer, 'empty.xlsx');
      expect(result.valid).toBe(false);
      expect(result.summary.errors.length).toBeGreaterThan(0);
    });

    it('rejects files without required headers', async () => {
      if (!testCategoryId) return;
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet([{ 'Wrong Column': 'test' }]);
      XLSX.utils.book_append_sheet(wb, ws, 'Productos');
      const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

      const result = await validateImport(testCategoryId, buffer, 'wrong-headers.xlsx');
      expect(result.valid).toBe(false);
      expect(result.summary.errors[0].message).toContain('Columnas requeridas faltantes');
    });

    it('detects duplicate itemCodes in file', async () => {
      if (!testCategoryId) return;
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet([
        { 'Número de Parte': 'DUP001', 'Descripción': 'Test 1', 'Precio USD': 10 },
        { 'Número de Parte': 'DUP001', 'Descripción': 'Test 2', 'Precio USD': 20 }
      ]);
      XLSX.utils.book_append_sheet(wb, ws, 'Productos');
      const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

      const result = await validateImport(testCategoryId, buffer, 'duplicates.xlsx');
      expect(result.valid).toBe(false);
      expect(result.summary.errors.some(e => e.message.includes('duplicado'))).toBe(true);
    });

    it('rejects files with >5000 rows', async () => {
      if (!testCategoryId) return;
      const rows = Array.from({ length: 5001 }, (_, i) => ({
        'Número de Parte': `ITEM${i}`,
        'Descripción': `Product ${i}`,
        'Precio USD': 10
      }));
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(rows);
      XLSX.utils.book_append_sheet(wb, ws, 'Productos');
      const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

      const result = await validateImport(testCategoryId, buffer, 'too-many-rows.xlsx');
      expect(result.valid).toBe(false);
      expect(result.summary.errors[0].message).toContain('5000');
    });

    it('validates required fields', async () => {
      if (!testCategoryId) return;
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet([
        { 'Número de Parte': '', 'Descripción': 'Test', 'Precio USD': 10 },
        { 'Número de Parte': 'VALID', 'Descripción': '', 'Precio USD': 10 },
        { 'Número de Parte': 'VALID2', 'Descripción': 'Test', 'Precio USD': -5 }
      ]);
      XLSX.utils.book_append_sheet(wb, ws, 'Productos');
      const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

      const result = await validateImport(testCategoryId, buffer, 'invalid-fields.xlsx');
      expect(result.valid).toBe(false);
      expect(result.summary.errors.length).toBeGreaterThan(0);
    });

    it('detects price changes > 20%', async () => {
      if (!testCategoryId) return;
      const existingProducts = await db.select().from(products)
        .where(eq(products.categoryId, testCategoryId)).limit(1);
      
      if (existingProducts.length === 0) return;

      const product = existingProducts[0];
      const oldPrice = parseFloat(product.listPriceUsd);
      const newPrice = oldPrice * 1.25;

      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet([{
        'Número de Parte': product.itemCode,
        'Descripción': product.description,
        'Precio USD': newPrice
      }]);
      XLSX.utils.book_append_sheet(wb, ws, 'Productos');
      const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

      const result = await validateImport(testCategoryId, buffer, 'price-change.xlsx');
      expect(result.priceAlerts.length).toBeGreaterThan(0);
      expect(result.priceAlerts[0].changePercent).toBeGreaterThanOrEqual(20);
    });

    it('handles corrupted Excel file gracefully', async () => {
      if (!testCategoryId) return;
      const corruptBuffer = Buffer.from('not a valid xlsx file');
      
      const result = await validateImport(testCategoryId, corruptBuffer, 'corrupt.xlsx');
      expect(result.valid).toBe(false);
      expect(result.summary.errors[0].message).toContain('corrupto');
    });
  });

  describe('Import Apply', () => {
    it('requires valid validation token', async () => {
      await expect(applyImport('invalid-token', 'user-id', 'test.xlsx'))
        .rejects.toThrow();
    });
  });

  describe('Import History', () => {
    it('returns history for category', async () => {
      if (!testCategoryId) return;
      const history = await getImportHistory(testCategoryId, 10);
      expect(Array.isArray(history)).toBe(true);
    });

    it('respects limit parameter', async () => {
      if (!testCategoryId) return;
      const history = await getImportHistory(testCategoryId, 5);
      expect(history.length).toBeLessThanOrEqual(5);
    });
  });

  describe('Edge Cases', () => {
    it('handles special characters in description', async () => {
      if (!testCategoryId) return;
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet([{
        'Número de Parte': 'SPECIAL001',
        'Descripción': 'Válvula ñ áéíóú € © ® "quoted" <html>',
        'Precio USD': 100
      }]);
      XLSX.utils.book_append_sheet(wb, ws, 'Productos');
      const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

      const result = await validateImport(testCategoryId, buffer, 'special-chars.xlsx');
      expect(result.summary.errors.filter(e => e.field === 'Descripción')).toHaveLength(0);
    });

    it('validates itemCode format (alphanumeric and hyphens only)', async () => {
      if (!testCategoryId) return;
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet([{
        'Número de Parte': 'INVALID CODE!@#',
        'Descripción': 'Test product',
        'Precio USD': 100
      }]);
      XLSX.utils.book_append_sheet(wb, ws, 'Productos');
      const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

      const result = await validateImport(testCategoryId, buffer, 'invalid-code.xlsx');
      expect(result.valid).toBe(false);
      expect(result.summary.errors.some(e => e.message.includes('alfanumérico'))).toBe(true);
    });

    it('rejects description longer than 500 characters', async () => {
      if (!testCategoryId) return;
      const longDescription = 'A'.repeat(501);
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet([{
        'Número de Parte': 'LONG001',
        'Descripción': longDescription,
        'Precio USD': 100
      }]);
      XLSX.utils.book_append_sheet(wb, ws, 'Productos');
      const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

      const result = await validateImport(testCategoryId, buffer, 'long-desc.xlsx');
      expect(result.valid).toBe(false);
      expect(result.summary.errors.some(e => e.message.includes('500'))).toBe(true);
    });

    it('rejects itemCode longer than 20 characters', async () => {
      if (!testCategoryId) return;
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet([{
        'Número de Parte': 'VERYLONGITEMCODE12345',
        'Descripción': 'Test product',
        'Precio USD': 100
      }]);
      XLSX.utils.book_append_sheet(wb, ws, 'Productos');
      const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

      const result = await validateImport(testCategoryId, buffer, 'long-code.xlsx');
      expect(result.valid).toBe(false);
      expect(result.summary.errors.some(e => e.message.includes('20'))).toBe(true);
    });

    it('accepts valid import with all columns', async () => {
      if (!testCategoryId) return;
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet([{
        'Número de Parte': 'VALID001',
        'Descripción': 'Valid product description',
        'Diámetro (pulg)': '1/2"',
        'Diámetro (mm)': 15,
        'Precio USD': 50.99,
        'Activo': 'TRUE'
      }]);
      XLSX.utils.book_append_sheet(wb, ws, 'Productos');
      const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

      const result = await validateImport(testCategoryId, buffer, 'valid.xlsx');
      expect(result.summary.errors.length).toBe(0);
      expect(result.validationToken).toBeTruthy();
    });

    it('handles price with text gracefully', async () => {
      if (!testCategoryId) return;
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet([{
        'Número de Parte': 'PRICE001',
        'Descripción': 'Product with text price',
        'Precio USD': 'abc'
      }]);
      XLSX.utils.book_append_sheet(wb, ws, 'Productos');
      const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

      const result = await validateImport(testCategoryId, buffer, 'text-price.xlsx');
      expect(result.valid).toBe(false);
      expect(result.summary.errors.some(e => e.field === 'Precio USD')).toBe(true);
    });

    it('handles zero price as invalid', async () => {
      if (!testCategoryId) return;
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet([{
        'Número de Parte': 'ZERO001',
        'Descripción': 'Product with zero price',
        'Precio USD': 0
      }]);
      XLSX.utils.book_append_sheet(wb, ws, 'Productos');
      const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

      const result = await validateImport(testCategoryId, buffer, 'zero-price.xlsx');
      expect(result.valid).toBe(false);
      expect(result.summary.errors.some(e => e.field === 'Precio USD')).toBe(true);
    });

    it('handles negative price as invalid', async () => {
      if (!testCategoryId) return;
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet([{
        'Número de Parte': 'NEG001',
        'Descripción': 'Product with negative price',
        'Precio USD': -50
      }]);
      XLSX.utils.book_append_sheet(wb, ws, 'Productos');
      const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

      const result = await validateImport(testCategoryId, buffer, 'negative-price.xlsx');
      expect(result.valid).toBe(false);
      expect(result.summary.errors.some(e => e.field === 'Precio USD')).toBe(true);
    });
  });
});
