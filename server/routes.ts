/**
 * Route Aggregator — Enterprise Modular Architecture
 *
 * Antes: 1332 líneas de routes monolíticas en un solo archivo.
 * Después: Agregador delgado que monta módulos de ruta independientes.
 *
 * Cada módulo es:
 *   - Independiente (importa sus propias dependencias)
 *   - Testeable en aislamiento
 *   - Responsable de un solo dominio de negocio
 *
 * Estructura:
 *   routes/auth.ts          — Autenticación OTP (register, login, verify)
 *   routes/admin.ts         — Gestión de usuarios + dashboard
 *   routes/distributors.ts  — Perfil de distribuidor + logo
 *   routes/products.ts      — Catálogo de productos
 *   routes/customers.ts     — CRUD clientes
 *   routes/projects.ts      — Registro de proyectos
 *   routes/notifications.ts — Sistema de notificaciones
 *   routes/quotes.ts        — Cotizaciones + descuentos
 *   routes/orders.ts        — Órdenes de compra
 *   routes/backups.ts       — Respaldos del sistema
 */
import type { Express } from "express";
import { type Server } from "http";
import type { Distributor } from "@shared/schema";

// ─── Route Modules ──────────────────────────────────────
import { registerAuthRoutes } from "./routes/auth";
import { registerAdminRoutes } from "./routes/admin";
import { registerDistributorRoutes } from "./routes/distributors";
import { registerProductRoutes } from "./routes/products";
import { registerCustomerRoutes } from "./routes/customers";
import { registerProjectRoutes } from "./routes/projects";
import { registerNotificationRoutes } from "./routes/notifications";
import { registerQuoteRoutes } from "./routes/quotes";
import { registerOrderRoutes } from "./routes/orders";
import { registerBackupRoutes } from "./routes/backups";

// ─── Global Type Augmentation ───────────────────────────
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: Distributor;
      sessionId?: string;
    }
  }
}

// ─── Route Registration ─────────────────────────────────
export async function registerRoutes(httpServer: Server, app: Express): Promise<Server> {
  // Auth — public + authenticated endpoints
  registerAuthRoutes(app);

  // Admin — user management + dashboard
  registerAdminRoutes(app);

  // Distributor profile — self-service
  registerDistributorRoutes(app);

  // Product catalog — read-only
  registerProductRoutes(app);

  // Customer management — per-distributor
  registerCustomerRoutes(app);

  // Project registration — territorial protection
  registerProjectRoutes(app);

  // Notification system
  registerNotificationRoutes(app);

  // Quotes — creation via QuoteService
  registerQuoteRoutes(app);

  // Purchase orders — creation via OrderService
  registerOrderRoutes(app);

  // Backups — SuperAdmin only
  registerBackupRoutes(app);

  // Catch-all for undefined API routes — returns 404 instead of falling through to SPA
  app.all("/api/{*path}", (_req, res) => {
    res.status(404).json({ error: "Ruta no encontrada" });
  });

  return httpServer;
}
