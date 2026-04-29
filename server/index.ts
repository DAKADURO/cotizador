import express, { type Request, Response, NextFunction } from "express";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import compression from "compression";
import { registerRoutes } from "./routes";
import { serveStatic } from "./static";
import { createServer } from "http";
import path from "path";
import cors from "cors";
import { initCleanupJobs } from "./services/cleanup";
import { pool } from "./db";
import { validateEnv } from "./config/env";
import { logger } from "./lib/logger";
import { requestIdMiddleware, requestLoggerMiddleware } from "./middleware/requestId";

// Enterprise: Fail fast — validar env ANTES de inicializar cualquier cosa
validateEnv();

const app = express();
const isDev = process.env.NODE_ENV !== "production";
app.use(
  helmet({
    contentSecurityPolicy: isDev
      ? false
      : {
          directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            imgSrc: ["'self'", "data:", "blob:", "https://images.cloudinary.com", "https://res.cloudinary.com"],
            fontSrc: ["'self'", "https://fonts.googleapis.com", "https://fonts.gstatic.com"],
            connectSrc: ["'self'"],
            objectSrc: ["'none'"],
          },
        },
  }),
);
app.disable("x-powered-by");

// CORS — orígenes permitidos (mismo origen por defecto, configurable via env)
const allowedOrigins = process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(",").map((s) => s.trim()) : [];
if (allowedOrigins.length > 0) {
  app.use(
    cors({
      origin: allowedOrigins,
      credentials: true,
    }),
  );
}

// Performance: gzip/deflate compression — 60-80% smaller responses
app.use(compression());

app.use(cookieParser());

// Enterprise: Request ID + structured logging ANTES de cualquier route
app.use(requestIdMiddleware);
app.use(requestLoggerMiddleware);

// Robustness: Request timeout — evitar requests colgados que agotan el pool
app.use((req: Request, _res: Response, next: NextFunction) => {
  req.setTimeout(30000); // 30s timeout
  next();
});

// Enterprise Health Checks — para PM2, load balancers, Kubernetes probes
app.get("/health", (_req, res) => {
  const mem = process.memoryUsage();
  res.json({
    status: "ok",
    uptime: Math.floor(process.uptime()),
    memory: {
      rss: `${Math.round(mem.rss / 1024 / 1024)}MB`,
      heapUsed: `${Math.round(mem.heapUsed / 1024 / 1024)}MB`,
      heapTotal: `${Math.round(mem.heapTotal / 1024 / 1024)}MB`,
    },
    version: process.env.npm_package_version || "unknown",
  });
});
app.get("/health/ready", async (_req, res) => {
  try {
    const dbStart = Date.now();
    await pool.query("SELECT 1");
    const dbLatency = Date.now() - dbStart;
    const poolStatus = {
      total: pool.totalCount,
      idle: pool.idleCount,
      waiting: pool.waitingCount,
    };
    res.json({
      status: "ready",
      db: { connected: true, latencyMs: dbLatency, pool: poolStatus },
    });
  } catch (err) {
    logger.error({ err }, "Health check failed: database unreachable");
    res.status(503).json({ status: "not_ready", db: { connected: false } });
  }
});
app.use("/logos", express.static(path.join(process.cwd(), "public", "logos")));
const httpServer = createServer(app);

declare module "http" {
  interface IncomingMessage {
    rawBody: unknown;
  }
}

// Security: Body size limits — prevenir OOM attacks (OWASP)
app.use(
  express.json({
    limit: "1mb",
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  }),
);

app.use(express.urlencoded({ extended: false, limit: "1mb" }));

// Enterprise: Backward-compatible log function (migra gradualmente a logger.info)
export function log(message: string, source = "express") {
  logger.info({ source }, message);
}

(async () => {
  await registerRoutes(httpServer, app);

  app.use((err: any, req: Request, res: Response, next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const requestId = req.requestId;

    // Enterprise Security: NUNCA exponer detalles internos en producción
    const isProduction = process.env.NODE_ENV === "production";
    const message = isProduction && status >= 500 ? "Internal Server Error" : err.message || "Internal Server Error";

    // Structured error logging con contexto completo
    logger.error(
      {
        err,
        requestId,
        statusCode: status,
        method: req.method,
        path: req.path,
        userId: (req as any).user?.id,
      },
      `Unhandled error: ${err.message}`,
    );

    if (res.headersSent) {
      return next(err);
    }

    // Incluir requestId en respuesta para que el usuario pueda reportar el error
    return res.status(status).json({
      message,
      ...(requestId && { requestId }),
    });
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (process.env.NODE_ENV === "production") {
    serveStatic(app);
  } else {
    const { setupVite } = await import("./vite");
    await setupVite(httpServer, app);
  }

  // ALWAYS serve the app on the port specified in the environment variable PORT
  // Other ports are firewalled. Default to 5000 if not specified.
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  const port = parseInt(process.env.PORT || "5000", 10);
  httpServer.listen(
    {
      port,
      host: "0.0.0.0",
      reusePort: true,
    },
    () => {
      log(`serving on port ${port}`);
      initCleanupJobs();
    },
  );

  // Graceful shutdown — cerrar conexiones limpiamente en SIGTERM/SIGINT
  function gracefulShutdown(signal: string) {
    logger.info({ signal }, "Graceful shutdown initiated");
    httpServer.close(async () => {
      logger.info("HTTP server closed");
      try {
        await pool.end();
        logger.info("Database pool closed");
      } catch (err) {
        logger.error({ err }, "Error closing database pool");
      }
      process.exit(0);
    });
    // Force exit after 30s if graceful shutdown fails
    setTimeout(() => {
      logger.fatal("Forced shutdown after 30s timeout");
      process.exit(1);
    }, 30000);
  }
  process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
  process.on("SIGINT", () => gracefulShutdown("SIGINT"));
})();
