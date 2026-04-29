/**
 * Order Routes — /api/purchase-orders
 *
 * Órdenes de compra: CRUD + status updates + PDF generation.
 * POST /api/purchase-orders delega a OrderService.
 */
import type { Express } from "express";
import { storage, parsePagination } from "../storage";
import { hasPermission, type UserRole } from "@shared/schema";
import { validateBody, validateParams, uuidParamSchema } from "../middleware/validate";
import { authMiddleware, requirePermission, logAudit, type AuthenticatedRequest } from "../middleware/auth";
import { createRateLimiter } from "../middleware/rateLimit";
import { orderService } from "../services/orderService";
import { ServiceError } from "../services/quoteService";
import { generatePurchaseOrderPdf } from "../pdf";
import { z } from "zod";
import { asyncHandler } from "../middleware/asyncHandler";

const orderStatusSchema = z.object({
  status: z.enum(["pending", "approved", "processing", "shipped", "delivered", "cancelled"]),
});

export function registerOrderRoutes(app: Express) {
  app.get(
    "/api/purchase-orders",
    authMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const userRole = req.user!.role as UserRole;

      if (req.query.page) {
        const params = parsePagination(req.query as Record<string, any>);
        if (hasPermission(userRole, "orders.read_all")) {
          return res.json(await storage.getAllPurchaseOrdersPaginated(params));
        } else {
          return res.json(await storage.getPurchaseOrdersByDistributorPaginated(req.user!.id, params));
        }
      }

      if (hasPermission(userRole, "orders.read_all")) {
        const ordersList = await storage.getAllPurchaseOrders();
        res.json(ordersList);
      } else {
        const ordersList = await storage.getPurchaseOrdersByDistributor(req.user!.id);
        res.json(ordersList);
      }
    }),
  );

  // Enterprise: Thin handler — delega business logic a OrderService
  app.post(
    "/api/purchase-orders",
    authMiddleware,
    createRateLimiter,
    requirePermission("orders.create"),
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const { items } = req.body;

      if (!items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ error: "Se requieren productos en la orden" });
      }

      try {
        const { order } = await orderService.createOrderWithItems({
          distributor: req.user!,
          ...req.body,
        });

        await logAudit(
          req.user!.id,
          "order.create",
          "purchase_order",
          order.id,
          undefined,
          { orderNumber: order.orderNumber, paymentType: req.body.paymentType || "credit" },
          req,
        );

        res.json(order);
      } catch (error) {
        if (error instanceof ServiceError) {
          return res.status(error.statusCode).json({ error: error.message });
        }
        throw error;
      }
    }),
  );

  app.get(
    "/api/purchase-orders/:id",
    authMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const orderId = req.params.id as string;
      const order = await storage.getPurchaseOrderById(orderId);
      const userRole = req.user!.role as UserRole;

      if (!order) {
        return res.status(404).json({ error: "Orden no encontrada" });
      }

      if (!hasPermission(userRole, "orders.read_all") && order.distributorId !== req.user!.id) {
        return res.status(404).json({ error: "Orden no encontrada" });
      }

      const items = await storage.getPurchaseOrderItems(order.id);
      res.json({ ...order, items });
    }),
  );

  app.patch(
    "/api/purchase-orders/:id/status",
    authMiddleware,
    validateParams(uuidParamSchema),
    requirePermission("orders.read_all"),
    validateBody(orderStatusSchema),
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const orderId = req.params.id as string;
      const { status } = req.body;

      const order = await storage.getPurchaseOrderById(orderId);
      if (!order) {
        return res.status(404).json({ error: "Orden no encontrada" });
      }

      const previousStatus = order.status;
      const updatedOrder = await storage.updatePurchaseOrderStatus(orderId, status);

      await logAudit(
        req.user!.id,
        "order.status_change",
        "purchase_order",
        orderId,
        { status: previousStatus },
        { status, orderNumber: order.orderNumber },
        req,
      );

      if (order.distributorId) {
        const statusLabels: Record<string, string> = {
          pending: "Pendiente",
          approved: "Aprobada",
          processing: "En proceso",
          shipped: "Enviada",
          delivered: "Entregada",
          cancelled: "Cancelada",
        };
        await storage.createNotification({
          userId: order.distributorId,
          type: "order_update",
          title: `Orden ${order.orderNumber} actualizada`,
          message: `El estado de tu orden cambió a: ${statusLabels[status] || status}`,
        });
      }

      res.json(updatedOrder);
    }),
  );

  app.get(
    "/api/purchase-orders/:id/pdf",
    authMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const orderId = req.params.id as string;
      const order = await storage.getPurchaseOrderById(orderId);
      const userRole = req.user!.role as UserRole;

      if (!order) {
        return res.status(404).json({ error: "Orden no encontrada" });
      }

      if (!hasPermission(userRole, "orders.read_all") && order.distributorId !== req.user!.id) {
        return res.status(404).json({ error: "Orden no encontrada" });
      }

      const items = await storage.getPurchaseOrderItems(order.id);
      const distributor = await storage.getDistributorById(order.distributorId!);

      if (!distributor) {
        return res.status(404).json({ error: "Distribuidor no encontrado" });
      }

      const pdfBytes = await generatePurchaseOrderPdf(order, items, distributor);

      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", `inline; filename="${order.orderNumber}.pdf"`);
      res.setHeader("Content-Length", pdfBytes.length);

      res.send(Buffer.from(pdfBytes));
    }),
  );
}
