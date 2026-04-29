/**
 * Product Routes — /api/products
 *
 * Catálogo de productos con paginación y búsqueda.
 * Solo lectura para distribuidores autenticados.
 */
import type { Express } from "express";
import { storage, parsePagination } from "../storage";
import { authMiddleware } from "../middleware/auth";
import { asyncHandler } from "../middleware/asyncHandler";

export function registerProductRoutes(app: Express) {
  app.get(
    "/api/products",
    authMiddleware,
    asyncHandler(async (req, res) => {
      if (req.query.page) {
        const params = parsePagination(req.query as Record<string, any>);
        const result = await storage.getAllProductsPaginated(params, req.query.search as string);
        return res.json(result);
      }
      const productsList = await storage.getAllProducts();
      res.json(productsList);
    }),
  );
}
