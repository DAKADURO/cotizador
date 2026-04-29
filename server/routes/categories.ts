import express, { Request, Response, NextFunction } from "express";
import multer from "multer";
import { categoryService } from "../services/products/category-service";
import { excelService } from "../services/products/excel-service";
import { authMiddleware, type AuthenticatedRequest } from "../middleware/auth";

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

function requireSuperAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  if (req.user?.role !== "superadmin") {
    return res
      .status(403)
      .json({ success: false, error: "Acceso denegado. Solo superadmin." });
  }
  next();
}

router.get("/", authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const categories = await categoryService.getVisibleCategories(
      req.user!.id,
      req.user!.role
    );
    res.json({ success: true, categories });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Error desconocido";
    res.status(500).json({ success: false, error: message });
  }
});

router.get("/all", authMiddleware, requireSuperAdmin, async (_req: Request, res: Response) => {
  try {
    const categories = await categoryService.getAllCategories();
    res.json({ success: true, categories });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Error desconocido";
    res.status(500).json({ success: false, error: message });
  }
});

router.get("/:id", authMiddleware, async (req: Request, res: Response) => {
  try {
    const category = await categoryService.getCategoryById(req.params.id);
    if (!category) {
      return res
        .status(404)
        .json({ success: false, error: "Categoría no encontrada" });
    }
    res.json({ success: true, category });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Error desconocido";
    res.status(500).json({ success: false, error: message });
  }
});

router.post("/", authMiddleware, requireSuperAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { name, description, icon, customFields } = req.body;

    if (!name) {
      return res
        .status(400)
        .json({ success: false, error: "Nombre es requerido" });
    }

    const category = await categoryService.createCategory({
      name,
      description,
      icon,
      customFields: customFields || [],
      userId: req.user!.id,
    });

    res.json({ success: true, category });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Error desconocido";
    res.status(500).json({ success: false, error: message });
  }
});

router.put("/:id", authMiddleware, requireSuperAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const category = await categoryService.updateCategory(req.params.id, {
      ...req.body,
      userId: req.user!.id,
    });

    if (!category) {
      return res
        .status(404)
        .json({ success: false, error: "Categoría no encontrada" });
    }

    res.json({ success: true, category });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Error desconocido";
    res.status(500).json({ success: false, error: message });
  }
});

router.delete("/:id", authMiddleware, requireSuperAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    await categoryService.deleteCategory(req.params.id, req.user!.id);
    res.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Error desconocido";
    res.status(500).json({ success: false, error: message });
  }
});

router.get("/:id/visibility", authMiddleware, requireSuperAdmin, async (req: Request, res: Response) => {
  try {
    const users = await categoryService.getUsersWithVisibility(req.params.id);
    res.json({ success: true, users });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Error desconocido";
    res.status(500).json({ success: false, error: message });
  }
});

router.post("/:id/visibility", authMiddleware, requireSuperAdmin, async (req: Request, res: Response) => {
  try {
    const { userId, isVisible } = req.body;

    if (!userId) {
      return res
        .status(400)
        .json({ success: false, error: "userId es requerido" });
    }

    await categoryService.setCategoryVisibility(
      req.params.id,
      userId,
      isVisible !== false
    );

    res.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Error desconocido";
    res.status(500).json({ success: false, error: message });
  }
});

router.post("/:id/visibility/bulk", authMiddleware, requireSuperAdmin, async (req: Request, res: Response) => {
  try {
    const { visibilitySettings } = req.body;

    if (!Array.isArray(visibilitySettings)) {
      return res
        .status(400)
        .json({ success: false, error: "visibilitySettings debe ser un array" });
    }

    for (const setting of visibilitySettings) {
      await categoryService.setCategoryVisibility(
        req.params.id,
        setting.userId,
        setting.isVisible
      );
    }

    res.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Error desconocido";
    res.status(500).json({ success: false, error: message });
  }
});

router.get("/:id/template", authMiddleware, requireSuperAdmin, async (req: Request, res: Response) => {
  try {
    const category = await categoryService.getCategoryById(req.params.id);
    if (!category) {
      return res
        .status(404)
        .json({ success: false, error: "Categoría no encontrada" });
    }

    const buffer = await excelService.generateTemplate(req.params.id);
    const fileName = `plantilla_${category.slug}_${new Date().toISOString().split("T")[0]}.xlsx`;

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader("Content-Disposition", `attachment; filename="${fileName}"`);
    res.send(buffer);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Error desconocido";
    res.status(500).json({ success: false, error: message });
  }
});

router.post(
  "/:id/import",
  authMiddleware,
  requireSuperAdmin,
  upload.single("file"),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!req.file) {
        return res
          .status(400)
          .json({ success: false, error: "No se recibió archivo" });
      }

      const originalFileName = req.file.originalname || "import.xlsx";

      const result = await excelService.processImport(
        req.params.id,
        req.file.buffer,
        req.user!.id,
        originalFileName
      );

      res.json({ success: true, result });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Error desconocido";
      res.status(500).json({ success: false, error: message });
    }
  }
);

router.get("/:id/import-history", authMiddleware, requireSuperAdmin, async (req: Request, res: Response) => {
  try {
    const history = await excelService.getImportHistory(req.params.id);
    res.json({ success: true, history });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Error desconocido";
    res.status(500).json({ success: false, error: message });
  }
});

export default router;
