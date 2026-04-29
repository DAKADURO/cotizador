/**
 * Project Routes — /api/projects
 *
 * Registro de proyectos con protección territorial.
 * Incluye validación de duplicados y actualizaciones de seguimiento.
 */
import type { Express } from "express";
import { storage, parsePagination } from "../storage";
import { BUSINESS_CONFIG, isAdminRole, type UserRole } from "@shared/schema";
import { authMiddleware, requirePermission, logAudit, type AuthenticatedRequest } from "../middleware/auth";
import { sanitizeInput } from "./utils";
import { asyncHandler } from "../middleware/asyncHandler";

export function registerProjectRoutes(app: Express) {
  app.get(
    "/api/projects",
    authMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const userRole = req.user!.role as UserRole;

      if (req.query.page) {
        const params = parsePagination(req.query as Record<string, any>);
        if (isAdminRole(userRole)) {
          return res.json(await storage.getAllProjectsPaginated(params));
        } else {
          return res.json(await storage.getProjectsByDistributorPaginated(req.user!.id, params));
        }
      }

      if (isAdminRole(userRole)) {
        const projectsList = await storage.getAllProjects();
        res.json(projectsList);
      } else {
        const projectsList = await storage.getProjectsByDistributor(req.user!.id);
        res.json(projectsList);
      }
    }),
  );

  app.post(
    "/api/projects",
    authMiddleware,
    requirePermission("projects.create"),
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const sanitizedBody = sanitizeInput(req.body);
      const { customerPhone, customerEmail, customerName, projectDescription, estimatedValueUsd } = sanitizedBody;

      if (!customerPhone || !customerName || !projectDescription) {
        return res.status(400).json({ error: "Teléfono, nombre de cliente y descripción son requeridos" });
      }

      const duplicate = await storage.checkProjectDuplicate(customerPhone, customerEmail || null);
      if (duplicate && duplicate.distributorId !== req.user!.id) {
        const expiresDate = new Date(duplicate.protectionExpiresAt).toLocaleDateString("es-MX");
        return res.status(400).json({
          error: `Este cliente ya está registrado por otro distribuidor hasta el ${expiresDate}`,
        });
      }

      const projectNumber = await storage.getNextProjectNumber();
      const protectionExpires = new Date();
      protectionExpires.setDate(protectionExpires.getDate() + BUSINESS_CONFIG.PROJECT_PROTECTION_DAYS);

      const nextUpdate = new Date();
      nextUpdate.setDate(nextUpdate.getDate() + BUSINESS_CONFIG.PROJECT_UPDATE_REQUIRED_DAYS);

      const project = await storage.createProject({
        projectNumber,
        distributorId: req.user!.id,
        customerName,
        customerPhone,
        customerEmail: customerEmail || null,
        projectDescription,
        estimatedValueUsd: estimatedValueUsd ? estimatedValueUsd.toString() : null,
        protectionExpiresAt: protectionExpires.toISOString().split("T")[0],
        nextUpdateRequiredAt: nextUpdate.toISOString().split("T")[0],
        status: "active",
      });

      await storage.createProjectUpdate({
        projectId: project.id,
        updateType: "activity",
        description: "Proyecto registrado",
      });

      await logAudit(req.user!.id, "project.create", "project", project.id, undefined, { projectNumber }, req);

      res.json(project);
    }),
  );

  app.get(
    "/api/projects/:id",
    authMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const projectId = req.params.id as string;
      const project = await storage.getProjectById(projectId);
      const userRole = req.user!.role as UserRole;

      if (!project) {
        return res.status(404).json({ error: "Proyecto no encontrado" });
      }

      if (!isAdminRole(userRole) && project.distributorId !== req.user!.id) {
        return res.status(404).json({ error: "Proyecto no encontrado" });
      }

      const updates = await storage.getProjectUpdates(project.id);
      res.json({ ...project, updates });
    }),
  );

  app.post(
    "/api/projects/:id/update",
    authMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const projectId = req.params.id as string;
      const project = await storage.getProjectById(projectId);

      if (!project || project.distributorId !== req.user!.id) {
        return res.status(404).json({ error: "Proyecto no encontrado" });
      }

      const sanitizedBody = sanitizeInput(req.body);
      const { updateType, description, status } = sanitizedBody;

      if (!description) {
        return res.status(400).json({ error: "Descripción requerida" });
      }

      await storage.createProjectUpdate({
        projectId: project.id,
        updateType: updateType || "activity",
        description,
      });

      if (status && ["active", "quoted", "won", "lost"].includes(status)) {
        await storage.updateProject(project.id, { status });
      }

      const updated = await storage.getProjectById(project.id);
      res.json(updated);
    }),
  );
}
