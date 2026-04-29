import * as XLSX from "xlsx";
import { db } from "../../db";
import { products, bulkImportLogs, productAuditLog } from "@shared/schema";
import { eq, and } from "drizzle-orm";
import { categoryService } from "./category-service";

interface ImportResult {
  success: boolean;
  totalRows: number;
  created: number;
  updated: number;
  deleted: number;
  errors: Array<{ row: number; field: string; message: string }>;
}

interface CustomField {
  name: string;
  label: string;
  type: string;
  required: boolean;
}

export async function generateTemplate(categoryId: string): Promise<Buffer> {
  const category = await categoryService.getCategoryById(categoryId);
  if (!category) {
    throw new Error("Categoría no encontrada");
  }

  const existingProducts = await db
    .select()
    .from(products)
    .where(eq(products.categoryId, categoryId));

  const fixedFields = ["item_code", "description", "list_price_usd", "is_active"];
  const customFields = category.customFields as CustomField[];
  const customFieldNames = customFields.map((f) => f.name);
  const allFields = [...fixedFields, ...customFieldNames];

  const headerLabels: Record<string, string> = {
    item_code: "Código (SKU)",
    description: "Descripción",
    list_price_usd: "Precio Lista (USD)",
    is_active: "Activo (true/false)",
  };

  customFields.forEach((f) => {
    headerLabels[f.name] = f.label;
  });

  const rows: Record<string, unknown>[] = [];

  rows.push({
    item_code:
      "[INSTRUCCIONES] No modificar esta fila. Codigo es unico. Para eliminar, poner ELIMINAR en descripcion.",
  });

  const headerRow: Record<string, string> = {};
  allFields.forEach((field) => {
    headerRow[field] = headerLabels[field] || field;
  });
  rows.push(headerRow);

  existingProducts.forEach((product) => {
    const row: Record<string, unknown> = {
      item_code: product.itemCode,
      description: product.description,
      list_price_usd: product.listPriceUsd,
      is_active: product.isActive ? "true" : "false",
    };

    const customData = (product.customData as Record<string, unknown>) || {};
    customFieldNames.forEach((fieldName) => {
      row[fieldName] = customData[fieldName] ?? "";
    });

    rows.push(row);
  });

  for (let i = 0; i < 20; i++) {
    const emptyRow: Record<string, string> = {};
    allFields.forEach((field) => {
      emptyRow[field] = "";
    });
    rows.push(emptyRow);
  }

  const worksheet = XLSX.utils.json_to_sheet(rows, { skipHeader: true });

  worksheet["!cols"] = [
    { wch: 15 },
    { wch: 50 },
    { wch: 15 },
    { wch: 12 },
    ...customFieldNames.map(() => ({ wch: 15 })),
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    workbook,
    worksheet,
    category.name.substring(0, 31)
  );

  const refSheet = XLSX.utils.aoa_to_sheet([
    ["REFERENCIA DE CAMPOS"],
    [""],
    ["Campo", "Tipo", "Requerido", "Descripción"],
    ["item_code", "texto", "Sí", "Código único del producto (SKU)"],
    ["description", "texto", "Sí", "Descripción del producto"],
    ["list_price_usd", "número", "Sí", "Precio de lista en USD"],
    ["is_active", "true/false", "No", "Si el producto está activo"],
    ...customFields.map((f) => [
      f.name,
      f.type,
      f.required ? "Sí" : "No",
      f.label,
    ]),
    [""],
    ["INSTRUCCIONES:"],
    ["- Para CREAR: llenar una fila vacía con todos los campos requeridos"],
    ["- Para ACTUALIZAR: modificar los valores en la fila existente"],
    ['- Para ELIMINAR: escribir "ELIMINAR" en el campo descripcion'],
  ]);

  refSheet["!cols"] = [{ wch: 20 }, { wch: 15 }, { wch: 12 }, { wch: 50 }];
  XLSX.utils.book_append_sheet(workbook, refSheet, "Referencia");

  return Buffer.from(
    XLSX.write(workbook, { type: "buffer", bookType: "xlsx" })
  );
}

export async function processImport(
  categoryId: string,
  fileBuffer: Buffer,
  userId: string,
  originalFileName: string = "import.xlsx"
): Promise<ImportResult> {
  const category = await categoryService.getCategoryById(categoryId);
  if (!category) {
    throw new Error("Categoría no encontrada");
  }

  const workbook = XLSX.read(fileBuffer, { type: "buffer" });
  const sheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];
  const rawData = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as unknown[][];

  const dataRows = rawData
    .slice(2)
    .filter((row: unknown[]) => row.length > 0 && row[0]);

  const result: ImportResult = {
    success: true,
    totalRows: dataRows.length,
    created: 0,
    updated: 0,
    deleted: 0,
    errors: [],
  };

  const fixedFields = ["item_code", "description", "list_price_usd", "is_active"];
  const customFields = category.customFields as CustomField[];
  const customFieldNames = customFields.map((f) => f.name);
  const allFields = [...fixedFields, ...customFieldNames];

  const existingProducts = await db
    .select({ itemCode: products.itemCode })
    .from(products)
    .where(eq(products.categoryId, categoryId));
  const existingCodes = new Set(existingProducts.map((p) => p.itemCode));

  const importLogResult = await db
    .insert(bulkImportLogs)
    .values({
      categoryId,
      fileName: originalFileName,
      totalRows: dataRows.length,
      status: "processing",
      userId,
    })
    .returning();
  const importLogId = importLogResult[0].id;

  for (let i = 0; i < dataRows.length; i++) {
    const row = dataRows[i] as unknown[];
    const rowNum = i + 3;

    try {
      const data: Record<string, unknown> = {};
      allFields.forEach((field, index) => {
        data[field] = row[index];
      });

      if (!data.item_code) continue;

      const itemCode = String(data.item_code).trim();
      const description = String(data.description || "").trim();

      if (description.toUpperCase() === "ELIMINAR") {
        if (existingCodes.has(itemCode)) {
          const [deletedProduct] = await db
            .select()
            .from(products)
            .where(
              and(
                eq(products.itemCode, itemCode),
                eq(products.categoryId, categoryId)
              )
            )
            .limit(1);

          await db
            .delete(products)
            .where(
              and(
                eq(products.itemCode, itemCode),
                eq(products.categoryId, categoryId)
              )
            );

          if (deletedProduct) {
            await db.insert(productAuditLog).values({
              entityType: "product",
              entityId: deletedProduct.id,
              action: "delete",
              changes: { deleted: deletedProduct },
              userId,
            });
          }

          result.deleted++;
        }
        continue;
      }

      if (!description) {
        result.errors.push({
          row: rowNum,
          field: "description",
          message: "Descripción es requerida",
        });
        continue;
      }

      const listPriceUsd = parseFloat(String(data.list_price_usd));
      if (isNaN(listPriceUsd) || listPriceUsd < 0) {
        result.errors.push({
          row: rowNum,
          field: "list_price_usd",
          message: "Precio debe ser un número válido",
        });
        continue;
      }

      const customData: Record<string, unknown> = {};
      let hasCustomError = false;

      for (const field of customFields) {
        const value = data[field.name];

        if (
          field.required &&
          (value === undefined || value === null || value === "")
        ) {
          result.errors.push({
            row: rowNum,
            field: field.name,
            message: `${field.label} es requerido`,
          });
          hasCustomError = true;
          continue;
        }

        if (value !== undefined && value !== null && value !== "") {
          if (field.type === "number") {
            const numValue = parseFloat(String(value));
            if (isNaN(numValue)) {
              result.errors.push({
                row: rowNum,
                field: field.name,
                message: `${field.label} debe ser un número`,
              });
              hasCustomError = true;
              continue;
            }
            customData[field.name] = numValue;
          } else if (field.type === "boolean") {
            customData[field.name] = String(value).toLowerCase() === "true";
          } else {
            customData[field.name] = String(value);
          }
        }
      }

      if (hasCustomError) continue;

      const isActive =
        data.is_active === undefined || data.is_active === ""
          ? true
          : String(data.is_active).toLowerCase() === "true";

      if (existingCodes.has(itemCode)) {
        const [existingProduct] = await db
          .select()
          .from(products)
          .where(
            and(
              eq(products.itemCode, itemCode),
              eq(products.categoryId, categoryId)
            )
          )
          .limit(1);

        await db
          .update(products)
          .set({
            description,
            listPriceUsd: String(listPriceUsd),
            isActive,
            customData,
            updatedAt: new Date(),
            updatedBy: userId,
          })
          .where(
            and(
              eq(products.itemCode, itemCode),
              eq(products.categoryId, categoryId)
            )
          );

        if (existingProduct) {
          await db.insert(productAuditLog).values({
            entityType: "product",
            entityId: existingProduct.id,
            action: "update",
            changes: {
              description: { old: existingProduct.description, new: description },
              listPriceUsd: { old: existingProduct.listPriceUsd, new: String(listPriceUsd) },
              isActive: { old: existingProduct.isActive, new: isActive },
              customData: { old: existingProduct.customData, new: customData },
            },
            userId,
          });
        }

        result.updated++;
      } else {
        const [newProduct] = await db.insert(products).values({
          itemCode,
          description,
          category: category.name,
          listPriceUsd: String(listPriceUsd),
          isActive,
          categoryId,
          customData,
          updatedBy: userId,
        }).returning();

        await db.insert(productAuditLog).values({
          entityType: "product",
          entityId: newProduct.id,
          action: "create",
          changes: { created: { itemCode, description, listPriceUsd, isActive, customData } },
          userId,
        });

        result.created++;
        existingCodes.add(itemCode);
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Error desconocido";
      result.errors.push({ row: rowNum, field: "general", message });
    }
  }

  await db
    .update(bulkImportLogs)
    .set({
      status: result.errors.length > 0 ? "completed_with_errors" : "completed",
      createdCount: result.created,
      updatedCount: result.updated,
      deactivatedCount: result.deleted,
      errorCount: result.errors.length,
      errors: result.errors,
      completedAt: new Date(),
    })
    .where(eq(bulkImportLogs.id, importLogId));

  await db.insert(productAuditLog).values({
    entityType: "category",
    entityId: categoryId,
    action: "bulk_import",
    changes: {
      totalRows: result.totalRows,
      created: result.created,
      updated: result.updated,
      deleted: result.deleted,
      errors: result.errors.length,
    },
    userId,
  });

  result.success = result.errors.length === 0;
  return result;
}

export async function getImportHistory(
  categoryId: string,
  limit: number = 10
): Promise<unknown[]> {
  const result = await db
    .select()
    .from(bulkImportLogs)
    .where(eq(bulkImportLogs.categoryId, categoryId))
    .orderBy(bulkImportLogs.createdAt)
    .limit(limit);

  return result;
}

export const excelService = {
  generateTemplate,
  processImport,
  getImportHistory,
};
