/**
 * Distributor Profile Routes — /api/distributors/me/*
 *
 * Perfil de distribuidor: actualizar datos, subir/eliminar logo.
 * Usa whitelist fields para prevenir mass assignment.
 */
import type { Express } from "express";
import { storage } from "../storage";
import { authMiddleware, logAudit, type AuthenticatedRequest } from "../middleware/auth";
import { sanitizeDistributor, pickAllowedFields, validateMagicBytes, ALLOWED_DISTRIBUTOR_FIELDS } from "./utils";
import multer from "multer";
import path from "path";
import fs from "fs";
import { asyncHandler } from "../middleware/asyncHandler";

const logoUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ["image/png", "image/jpeg", "image/jpg", "image/webp"];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Solo se permiten imágenes PNG, JPG o WebP"));
    }
  },
});

export function registerDistributorRoutes(app: Express) {
  app.patch(
    "/api/distributors/me",
    authMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const updateData = pickAllowedFields(req.body, ALLOWED_DISTRIBUTOR_FIELDS);

      const oldData = { ...req.user! };
      const distributor = await storage.updateDistributor(req.user!.id, updateData);
      if (!distributor) {
        return res.status(404).json({ error: "Distribuidor no encontrado" });
      }

      await logAudit(req.user!.id, "profile.update", "distributor", req.user!.id, oldData, updateData, req);

      res.json(sanitizeDistributor(distributor, req.user!.role));
    }),
  );

  app.post(
    "/api/distributors/me/logo",
    authMiddleware,
    logoUpload.single("logo"),
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      if (!req.file || !req.file.buffer) {
        return res.status(400).json({ error: "No se proporcionó un archivo" });
      }

      const { valid, ext } = validateMagicBytes(req.file.buffer, req.file.mimetype);
      if (!valid) {
        return res.status(400).json({ error: "El contenido del archivo no coincide con el tipo declarado" });
      }

      const dir = path.join(process.cwd(), "public", "logos");
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const filename = `${req.user!.id}-${Date.now()}${ext}`;
      const filepath = path.join(dir, filename);
      fs.writeFileSync(filepath, req.file.buffer);

      const logoUrl = `/logos/${filename}`;
      const distributor = await storage.updateDistributor(req.user!.id, { logoUrl });

      await logAudit(req.user!.id, "profile.logo_upload", "distributor", req.user!.id, undefined, { logoUrl }, req);

      res.json({ logoUrl, distributor });
    }),
  );

  app.delete(
    "/api/distributors/me/logo",
    authMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const distributor = req.user!;
      if (distributor.logoUrl) {
        const filePath = path.join(process.cwd(), "public", distributor.logoUrl);
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      }
      const updated = await storage.updateDistributor(distributor.id, { logoUrl: null });

      await logAudit(
        req.user!.id,
        "profile.logo_delete",
        "distributor",
        distributor.id,
        { logoUrl: distributor.logoUrl },
        { logoUrl: null },
        req,
      );

      res.json(updated);
    }),
  );
}
