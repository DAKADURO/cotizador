/**
 * Quote Routes — /api/quotes, /api/discount-info
 *
 * Cotizaciones: CRUD + PDF generation + discount info.
 * POST /api/quotes delega a QuoteService para business logic.
 */
import type { Express } from "express";
import { storage, parsePagination } from "../storage";
import { BUSINESS_CONFIG, hasPermission, type UserRole } from "@shared/schema";
import { authMiddleware, requirePermission, logAudit, type AuthenticatedRequest } from "../middleware/auth";
import { createRateLimiter } from "../middleware/rateLimit";
import { calculateDiscountBreakdown } from "../services/discounts";
import { quoteService, ServiceError } from "../services/quoteService";
import { generateQuotePdf } from "../pdf";
import { asyncHandler } from "../middleware/asyncHandler";

export function registerQuoteRoutes(app: Express) {
  app.get(
    "/api/quotes",
    authMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const userRole = req.user!.role as UserRole;

      if (req.query.page) {
        const params = parsePagination(req.query as Record<string, any>);
        if (hasPermission(userRole, "quotes.read_all")) {
          return res.json(await storage.getAllQuotesPaginated(params));
        } else {
          return res.json(await storage.getQuotesByDistributorPaginated(req.user!.id, params));
        }
      }

      if (hasPermission(userRole, "quotes.read_all")) {
        const quotesList = await storage.getAllQuotes();
        res.json(quotesList);
      } else {
        const quotesList = await storage.getQuotesByDistributor(req.user!.id);
        res.json(quotesList);
      }
    }),
  );

  // Enterprise: Thin handler — delega business logic a QuoteService
  app.post(
    "/api/quotes",
    authMiddleware,
    createRateLimiter,
    requirePermission("quotes.create"),
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const { items } = req.body;

      if (!items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ error: "Se requieren productos en la cotización" });
      }

      try {
        const { quote } = await quoteService.createQuoteWithItems({
          distributor: req.user!,
          ...req.body,
        });

        await logAudit(
          req.user!.id,
          "quote.create",
          "quote",
          quote.id,
          undefined,
          { quoteNumber: quote.quoteNumber },
          req,
        );

        res.json(quote);
      } catch (error) {
        if (error instanceof ServiceError) {
          return res.status(error.statusCode).json({ error: error.message });
        }
        throw error;
      }
    }),
  );

  app.get(
    "/api/quotes/:id",
    authMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const quoteId = req.params.id as string;
      const quote = await storage.getQuoteById(quoteId);
      const userRole = req.user!.role as UserRole;

      if (!quote) {
        return res.status(404).json({ error: "Cotización no encontrada" });
      }

      if (!hasPermission(userRole, "quotes.read_all") && quote.distributorId !== req.user!.id) {
        return res.status(404).json({ error: "Cotización no encontrada" });
      }

      const items = await storage.getQuoteItems(quote.id);
      res.json({ ...quote, items });
    }),
  );

  app.get(
    "/api/quotes/:id/pdf",
    authMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const quoteId = req.params.id as string;
      const quote = await storage.getQuoteById(quoteId);
      const userRole = req.user!.role as UserRole;

      if (!quote) {
        return res.status(404).json({ error: "Cotización no encontrada" });
      }

      if (!hasPermission(userRole, "quotes.read_all") && quote.distributorId !== req.user!.id) {
        return res.status(404).json({ error: "Cotización no encontrada" });
      }

      const items = await storage.getQuoteItems(quote.id);
      const distributor = await storage.getDistributorById(quote.distributorId!);

      if (!distributor) {
        return res.status(404).json({ error: "Distribuidor no encontrado" });
      }

      const pdfBytes = await generateQuotePdf(quote, items, distributor);

      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", `inline; filename="${quote.quoteNumber}.pdf"`);
      res.setHeader("Content-Length", pdfBytes.length);

      res.send(Buffer.from(pdfBytes));
    }),
  );

  app.get(
    "/api/discount-info",
    authMiddleware,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const { projectId } = req.query;

      let project = null;
      if (projectId) {
        project = await storage.getProjectById(projectId as string);
      }

      const baseBreakdown = calculateDiscountBreakdown({
        distributor: req.user!,
        project,
        isPrepaid: false,
      });

      const prepaidBreakdown = calculateDiscountBreakdown({
        distributor: req.user!,
        project,
        isPrepaid: true,
      });

      res.json({
        base: baseBreakdown,
        withPrepay: prepaidBreakdown,
        config: {
          minMarginPercent: BUSINESS_CONFIG.MIN_MARGIN_PERCENT,
          maxMarginPercent: BUSINESS_CONFIG.MAX_MARGIN_PERCENT,
          baseDiscountPercent: BUSINESS_CONFIG.BASE_DISCOUNT_PERCENT,
          projectBonusPercent: BUSINESS_CONFIG.PROJECT_BONUS_PERCENT,
          prepayBonusPercent: BUSINESS_CONFIG.PREPAY_BONUS_PERCENT,
          maxDiscountPercent: BUSINESS_CONFIG.MAX_DISCOUNT_PERCENT,
        },
      });
    }),
  );
}
