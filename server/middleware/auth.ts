import { Request, Response, NextFunction } from "express";
import { db } from "../db";
import { sessions, distributors, auditLogs, type Distributor, hasPermission, isAdminRole, UserRole } from "@shared/schema";
import { eq, and, gt } from "drizzle-orm";
import { logger } from "../lib/logger";

export interface AuthenticatedRequest extends Request {
  user?: Distributor;
  sessionId?: string;
}

export async function authMiddleware(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  const token = req.cookies?.session;
  
  if (!token) {
    return res.status(401).json({ error: "No autenticado" });
  }

  try {
    const [session] = await db
      .select()
      .from(sessions)
      .where(
        and(
          eq(sessions.token, token),
          gt(sessions.expiresAt, new Date())
        )
      )
      .limit(1);

    if (!session) {
      res.clearCookie("session");
      return res.status(401).json({ error: "Sesión expirada" });
    }

    const [user] = await db
      .select()
      .from(distributors)
      .where(eq(distributors.id, session.distributorId!))
      .limit(1);

    if (!user) {
      return res.status(401).json({ error: "Usuario no encontrado" });
    }

    if (user.status !== "active") {
      const messages: Record<string, string> = {
        pending: "Tu cuenta está pendiente de aprobación",
        inactive: "Tu cuenta está desactivada",
        rejected: "Tu solicitud fue rechazada",
      };
      return res.status(403).json({ error: messages[user.status] || "Cuenta no activa" });
    }

    req.user = user;
    req.sessionId = session.id;
    next();
  } catch (error) {
    logger.error({ err: error, requestId: req.requestId }, "Auth middleware error");
    return res.status(500).json({ error: "Error de autenticación" });
  }
}

export function requirePermission(...permissions: string[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: "No autenticado" });
    }

    const userRole = req.user.role as UserRole;
    const hasAnyPermission = permissions.some((permission) =>
      hasPermission(userRole, permission)
    );

    if (!hasAnyPermission) {
      return res.status(403).json({ error: "No tienes permiso para esta acción" });
    }

    next();
  };
}

export function requireRole(...roles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: "No autenticado" });
    }

    const userRole = req.user.role as UserRole;
    if (!roles.includes(userRole)) {
      return res.status(403).json({ error: "No tienes permiso para esta acción" });
    }

    next();
  };
}

export function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ error: "No autenticado" });
  }

  if (!isAdminRole(req.user.role as UserRole)) {
    return res.status(403).json({ error: "Solo administradores pueden realizar esta acción" });
  }

  next();
}

export async function logAudit(
  userId: string | undefined,
  action: string,
  entityType?: string,
  entityId?: string,
  oldValues?: any,
  newValues?: any,
  req?: Request
) {
  try {
    await db.insert(auditLogs).values({
      userId: userId || null,
      action,
      entityType: entityType || null,
      entityId: entityId || null,
      oldValues: oldValues ? JSON.stringify(oldValues) : null,
      newValues: newValues ? JSON.stringify(newValues) : null,
      ipAddress: req?.ip || req?.socket?.remoteAddress || null,
      userAgent: req?.get("user-agent") || null,
    });
  } catch (error) {
    logger.error({ err: error, action, entityType, entityId }, "Error logging audit");
  }
}
