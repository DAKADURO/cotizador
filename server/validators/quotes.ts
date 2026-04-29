import { z } from "zod";

export const createQuoteSchema = z.object({
  customerId: z.string().min(1, "Cliente requerido"),
  items: z.array(z.object({
    productId: z.string().min(1, "Producto requerido"),
    quantity: z.coerce.number().int().positive("La cantidad debe ser positiva").max(999999),
    marginPercent: z.coerce.number().optional(),
  })).min(1, "Se requiere al menos un producto").max(100, "Máximo 100 productos"),
  projectId: z.string().optional().nullable(),
  notes: z.string().max(2000, "Las notas no pueden exceder 2000 caracteres").optional(),
  includeIva: z.boolean().optional(),
  installationLaborUsd: z.union([z.string(), z.number()]).optional(),
  installationMaterialsUsd: z.union([z.string(), z.number()]).optional(),
  customerName: z.string().optional(),
  customerCompany: z.string().optional(),
  customerEmail: z.string().optional(),
  customerPhone: z.string().optional(),
}).passthrough();

export const createOrderSchema = z.object({
  items: z.array(z.object({
    productId: z.string().min(1, "Producto requerido"),
    quantity: z.coerce.number().int().positive("La cantidad debe ser positiva").max(999999),
  })).min(1, "Se requiere al menos un producto").max(100, "Máximo 100 productos"),
  projectId: z.string().optional().nullable(),
  paymentType: z.enum(["credit", "prepaid"]).optional(),
  customerId: z.string().optional(),
  notes: z.string().max(2000).optional(),
  customerName: z.string().optional(),
  customerCompany: z.string().optional(),
}).passthrough();
