/**
 * Admin Routes — /api/admin/users/*, /api/dashboard/stats
 *
 * User management: list, approve, reject, role changes.
 * Dashboard stats for admin and distributor views.
 */
import type { Express } from "express";
import { storage } from "../storage";
import { isAdminRole, type UserRole } from "@shared/schema";
import { z } from "zod";
import { validateBody, validateParams, uuidParamSchema } from "../middleware/validate";
import {
  authMiddleware,
  requireAdmin,
  requirePermission,
  logAudit,
  type AuthenticatedRequest,
} from "../middleware/auth";
import { asyncHandler } from "../middleware/asyncHandler";

const roleChangeSchema = z.object({
  role: z.enum(["superadmin", "admin", "support", "distributor_vip", "distributor"]),
  vipDiscountPercent: z.number().min(30).max(50).optional(),
});

export function registerAdminRoutes(app: Express) {
  app.get(
    "/api/dashboard/stats",
    authMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const userRole = req.user!.role as UserRole;

      if (isAdminRole(userRole)) {
        const stats = await storage.getAdminDashboardStats();
        res.json(stats);
      } else {
        const stats = await storage.getDashboardStats(req.user!.id);
        res.json(stats);
      }
    }),
  );

  app.get(
    "/api/admin/users",
    authMiddleware,
    requireAdmin,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const users = await storage.getAllDistributors();
      res.json(users);
    }),
  );

  app.get(
    "/api/admin/users/pending",
    authMiddleware,
    requireAdmin,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const users = await storage.getPendingDistributors();
      res.json(users);
    }),
  );

  app.post(
    "/api/admin/users/:id/approve",
    authMiddleware,
    requirePermission("users.approve"),
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const userId = req.params.id as string;
      const oldUser = await storage.getDistributorById(userId);
      if (!oldUser) {
        return res.status(404).json({ error: "Usuario no encontrado" });
      }

      const user = await storage.updateDistributor(userId, {
        status: "active",
        approvedBy: req.user!.id,
        approvedAt: new Date(),
      } as any);

      await logAudit(
        req.user!.id,
        "user.approve",
        "distributor",
        userId,
        { status: oldUser.status },
        { status: "active" },
        req,
      );

      await storage.createNotification({
        userId,
        type: "system",
        title: "Cuenta aprobada",
        message: "Tu cuenta ha sido aprobada. Ya puedes empezar a usar el sistema.",
      });

      res.json(user);
    }),
  );

  app.post(
    "/api/admin/users/:id/reject",
    authMiddleware,
    requirePermission("users.approve"),
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const userId = req.params.id as string;
      const oldUser = await storage.getDistributorById(userId);
      if (!oldUser) {
        return res.status(404).json({ error: "Usuario no encontrado" });
      }

      const user = await storage.updateDistributor(userId, {
        status: "rejected",
      });

      await logAudit(
        req.user!.id,
        "user.reject",
        "distributor",
        userId,
        { status: oldUser.status },
        { status: "rejected" },
        req,
      );

      res.json(user);
    }),
  );

  app.patch(
    "/api/admin/users/:id/role",
    authMiddleware,
    validateParams(uuidParamSchema),
    requirePermission("users.assign_role"),
    validateBody(roleChangeSchema),
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const userId = req.params.id as string;
      const { role, vipDiscountPercent } = req.body;
      const oldUser = await storage.getDistributorById(userId);

      if (!oldUser) {
        return res.status(404).json({ error: "Usuario no encontrado" });
      }

      if ((role === "superadmin" || role === "admin") && req.user!.role !== "superadmin") {
        return res.status(403).json({ error: "Solo SuperAdmin puede asignar roles de administración" });
      }

      const updateData: any = { role };
      if (role === "distributor_vip" && vipDiscountPercent) {
        const discount = Math.max(30, Math.min(50, Number(vipDiscountPercent)));
        updateData.vipDiscountPercent = discount.toFixed(2);
      }

      const user = await storage.updateDistributor(userId, updateData);

      await logAudit(
        req.user!.id,
        "user.role_change",
        "distributor",
        userId,
        { role: oldUser.role, vipDiscountPercent: oldUser.vipDiscountPercent },
        updateData,
        req,
      );

      res.json(user);
    }),
  );
}
