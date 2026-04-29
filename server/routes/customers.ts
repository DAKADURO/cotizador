/**
 * Customer Routes — /api/customers
 *
 * CRUD de clientes. Cada distribuidor solo ve/modifica sus propios clientes.
 * Usa sanitizeInput y whitelist fields para seguridad.
 */
import type { Express } from "express";
import { storage, parsePagination } from "../storage";
import { insertCustomerSchema } from "@shared/schema";
import { z } from "zod";
import { authMiddleware, logAudit, type AuthenticatedRequest } from "../middleware/auth";
import { asyncHandler } from "../middleware/asyncHandler";
import { sanitizeInput, pickAllowedFields, ALLOWED_CUSTOMER_FIELDS } from "./utils";

export function registerCustomerRoutes(app: Express) {
  app.get(
    "/api/customers",
    authMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      if (req.query.page) {
        const params = parsePagination(req.query as Record<string, any>);
        const result = await storage.getCustomersByDistributorPaginated(req.user!.id, params);
        return res.json(result);
      }
      const customersList = await storage.getCustomersByDistributor(req.user!.id);
      res.json(customersList);
    }),
  );

  app.post(
    "/api/customers",
    authMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      try {
        const sanitizedBody = sanitizeInput(req.body);
        const data = insertCustomerSchema.parse({
          ...sanitizedBody,
          distributorId: req.user!.id,
        });
        const customer = await storage.createCustomer(data);
        res.json(customer);
      } catch (error) {
        if (error instanceof z.ZodError) {
          return res.status(400).json({ error: error.errors[0].message });
        }
        throw error;
      }
    }),
  );

  app.patch(
    "/api/customers/:id",
    authMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const customerId = req.params.id as string;
      const customer = await storage.getCustomerById(customerId);
      if (!customer || customer.distributorId !== req.user!.id) {
        return res.status(404).json({ error: "Cliente no encontrado" });
      }
      const updateData = pickAllowedFields(req.body, ALLOWED_CUSTOMER_FIELDS);
      const updated = await storage.updateCustomer(customerId, updateData);

      await logAudit(req.user!.id, "customer.update", "customer", customerId, customer, updateData, req);

      res.json(updated);
    }),
  );

  app.delete(
    "/api/customers/:id",
    authMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const customerId = req.params.id as string;
      const customer = await storage.getCustomerById(customerId);
      if (!customer || customer.distributorId !== req.user!.id) {
        return res.status(404).json({ error: "Cliente no encontrado" });
      }
      await storage.deleteCustomer(customerId);

      await logAudit(req.user!.id, "customer.delete", "customer", customerId, customer, undefined, req);

      res.json({ success: true });
    }),
  );
}
