/**
 * Backup Routes — /api/admin/backups/*
 *
 * Gestión de respaldos: crear, listar, descargar, validar, restaurar, eliminar.
 * Todas las rutas requieren SuperAdmin.
 * Usa structured logging en lugar de console.error.
 */
import type { Express } from "express";
import { authMiddleware, logAudit, type AuthenticatedRequest } from "../middleware/auth";
import { requireSuperAdmin } from "./utils";
import {
  createBackup,
  getBackupList,
  getBackupById,
  deleteBackup,
  getBackupFilePath,
  validateBackupFile,
  restoreBackup,
  readAndDecryptBackup,
} from "../services/backup";
import multer from "multer";
import { asyncHandler } from "../middleware/asyncHandler";

const backupUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === "application/json" || file.originalname.endsWith(".json")) {
      cb(null, true);
    } else {
      cb(new Error("Solo se permiten archivos JSON"));
    }
  },
});

export function registerBackupRoutes(app: Express) {
  app.get(
    "/api/admin/backups",
    authMiddleware,
    requireSuperAdmin,
    asyncHandler(async (_req: AuthenticatedRequest, res) => {
      const backupList = await getBackupList();
      res.json(backupList);
    }),
  );

  app.post(
    "/api/admin/backups",
    authMiddleware,
    requireSuperAdmin,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const { notes } = req.body;

      const result = await createBackup({
        createdBy: req.user!.id,
        notes: notes || `Respaldo manual - ${new Date().toLocaleString("es-MX")}`,
      });

      await logAudit(
        req.user!.id,
        "backup.create",
        "backup",
        result.backupId,
        undefined,
        { filename: result.filename },
        req,
      );

      res.json({
        success: true,
        message: "Respaldo creado exitosamente",
        backup: result,
      });
    }),
  );

  app.get(
    "/api/admin/backups/:id",
    authMiddleware,
    requireSuperAdmin,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const backupId = req.params.id as string;
      const backup = await getBackupById(backupId);

      if (!backup) {
        return res.status(404).json({ error: "Respaldo no encontrado" });
      }

      res.json(backup);
    }),
  );

  app.get(
    "/api/admin/backups/:id/download",
    authMiddleware,
    requireSuperAdmin,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const backupId = req.params.id as string;
      const filepath = await getBackupFilePath(backupId);

      if (!filepath) {
        return res.status(404).json({ error: "Archivo de respaldo no encontrado" });
      }

      const backup = await getBackupById(backupId);

      const decryptedJson = await readAndDecryptBackup(filepath);

      res.setHeader("Content-Type", "application/json");
      res.setHeader("Content-Disposition", `attachment; filename="${backup?.filename || "backup.json"}"`);
      res.send(decryptedJson);
    }),
  );

  app.delete(
    "/api/admin/backups/:id",
    authMiddleware,
    requireSuperAdmin,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const backupId = req.params.id as string;
      const backup = await getBackupById(backupId);

      if (!backup) {
        return res.status(404).json({ error: "Respaldo no encontrado" });
      }

      await deleteBackup(backupId);
      await logAudit(req.user!.id, "backup.delete", "backup", backupId, { filename: backup.filename }, undefined, req);

      res.json({ success: true, message: "Respaldo eliminado" });
    }),
  );

  app.post(
    "/api/admin/backups/validate",
    authMiddleware,
    requireSuperAdmin,
    backupUpload.single("file"),
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const file = req.file;

      if (!file) {
        return res.status(400).json({ valid: false, error: "Archivo requerido" });
      }

      const fileContent = file.buffer.toString("utf-8");
      const validation = await validateBackupFile(fileContent);

      res.json(validation);
    }),
  );

  app.post(
    "/api/admin/backups/restore",
    authMiddleware,
    requireSuperAdmin,
    backupUpload.single("file"),
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const file = req.file;
      const { mode = "merge" } = req.body;

      if (!file) {
        return res.status(400).json({ success: false, error: "Archivo requerido" });
      }

      const fileContent = file.buffer.toString("utf-8");

      const result = await restoreBackup({
        restoredBy: req.user!.id,
        fileContent,
        mode: mode as "merge" | "replace",
      });

      await logAudit(
        req.user!.id,
        "backup.restore",
        "backup",
        undefined,
        undefined,
        { mode, tablesRestored: result.tablesRestored, recordsRestored: result.recordsRestored },
        req,
      );

      res.json(result);
    }),
  );
}
