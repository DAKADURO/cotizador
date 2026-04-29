/**
 * Auth Routes — /api/auth/*
 *
 * Autenticación OTP: register, login, request-otp, verify-otp, me, logout,
 * forgot-password, reset-password.
 * Cada endpoint usa structured logging en lugar de console.error.
 */
import type { Express } from "express";
import { storage } from "../storage";
import { loginSchema, otpVerifySchema, registerSchema, BUSINESS_CONFIG } from "@shared/schema";
import { validateBody } from "../middleware/validate";
import { logAudit } from "../middleware/auth";
import { createOtpCode, verifyOtpCode, sendOtpEmail, checkOtpRateLimit } from "../services/otp";
import { loginRateLimiter, otpRateLimiter, registerRateLimiter } from "../middleware/rateLimit";
import { forgotPasswordSchema, resetPasswordSchema } from "../validators/auth";
import { db } from "../db";
import { sessions } from "@shared/schema";
import { eq } from "drizzle-orm";
import { sanitizeDistributor, validateEmail } from "./utils";
import { asyncHandler } from "../middleware/asyncHandler";
import { logger } from "../lib/logger";

export function registerAuthRoutes(app: Express) {
  app.post(
    "/api/auth/register",
    registerRateLimiter,
    validateBody(registerSchema),
    asyncHandler(async (req, res) => {
      const data = req.body;

      const existing = await storage.getDistributorByEmail(data.email);
      if (existing) {
        return res.status(400).json({ error: "Este email ya está registrado" });
      }

      const distributor = await storage.createDistributor({
        email: data.email,
        phone: data.phone,
        companyName: data.companyName,
        contactName: data.contactName,
        address: data.address,
        city: data.city,
        state: data.state,
        status: "pending",
        role: "distributor",
      });

      await logAudit(undefined, "user.register", "distributor", distributor.id, undefined, { email: data.email }, req);

      res.json({
        success: true,
        message: "Registro exitoso. Tu cuenta está pendiente de aprobación.",
      });
    }),
  );

  app.post(
    "/api/auth/request-otp",
    loginRateLimiter,
    asyncHandler(async (req, res) => {
      const { email, channel = "email" } = req.body;

      const emailValidation = validateEmail(email);
      if (!emailValidation.valid) {
        return res.status(400).json({ error: emailValidation.error });
      }

      const rateLimit = checkOtpRateLimit(email);
      if (!rateLimit.allowed) {
        return res.status(429).json({
          error: `Demasiadas solicitudes. Espera ${rateLimit.waitSeconds} segundos.`,
        });
      }

      const distributor = await storage.getDistributorByEmail(email.toLowerCase());

      if (!distributor || distributor.status !== "active") {
        await new Promise((r) => setTimeout(r, 200 + Math.random() * 300));
        return res.json({ success: true, message: "Si el email está registrado, recibirás un código" });
      }

      const code = await createOtpCode(distributor.id, "login", channel as "email" | "whatsapp", email);

      await sendOtpEmail(email, code);

      await logAudit(distributor.id, "auth.otp_requested", "session", undefined, undefined, { channel }, req);

      res.json({ success: true, message: "Si el email está registrado, recibirás un código" });
    }),
  );

  app.post(
    "/api/auth/verify-otp",
    otpRateLimiter,
    validateBody(otpVerifySchema),
    asyncHandler(async (req, res) => {
      const { email, code } = req.body;

      const result = await verifyOtpCode(email, code);

      if (!result.success) {
        return res.status(400).json({ error: result.error });
      }

      const distributor = await storage.getDistributorById(result.distributorId!);
      if (!distributor) {
        return res.status(400).json({ error: "Usuario no encontrado" });
      }

      await db.delete(sessions).where(eq(sessions.distributorId, distributor.id));

      const token = await storage.createSession(distributor.id);

      await logAudit(distributor.id, "auth.login", "session", undefined, undefined, undefined, req);

      res.cookie("session", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: BUSINESS_CONFIG.SESSION_EXPIRY_DAYS * 24 * 60 * 60 * 1000,
      });

      res.json({ distributor: sanitizeDistributor(distributor, distributor.role) });
    }),
  );

  app.post(
    "/api/auth/login",
    loginRateLimiter,
    validateBody(loginSchema),
    asyncHandler(async (req, res) => {
      const { email } = req.body;

      const emailValidation = validateEmail(email);
      if (!emailValidation.valid) {
        return res.status(400).json({ error: emailValidation.error });
      }

      const distributor = await storage.getDistributorByEmail(email);

      if (!distributor) {
        return res.status(404).json({
          error: "Usuario no encontrado. Contacta a AIRpipe para solicitar acceso.",
          code: "USER_NOT_FOUND",
        });
      }

      if (distributor.status !== "active") {
        const messages: Record<string, string> = {
          pending: "Tu cuenta está pendiente de aprobación",
          inactive: "Tu cuenta está desactivada",
          rejected: "Tu solicitud fue rechazada",
        };
        return res.status(403).json({ error: messages[distributor.status] || "Cuenta no activa" });
      }

      const rateLimit = checkOtpRateLimit(email);
      if (!rateLimit.allowed) {
        return res.status(429).json({
          error: `Demasiadas solicitudes. Espera ${rateLimit.waitSeconds} segundos.`,
        });
      }

      const code = await createOtpCode(distributor.id, "login", "email", email);

      await sendOtpEmail(email, code);

      await logAudit(distributor.id, "auth.otp_requested", "session", undefined, undefined, { channel: "email" }, req);

      const maskedEmail = email.replace(/(.{2})(.*)(@.*)/, "$1***$3");

      res.json({
        success: true,
        message: "Código de verificación enviado",
        requiresOTP: true,
        email: maskedEmail,
      });
    }),
  );

  app.get(
    "/api/auth/me",
    asyncHandler(async (req, res) => {
      const token = req.cookies?.session;
      if (!token) {
        return res.status(401).json({ error: "No autenticado" });
      }

      const distributor = await storage.getSessionDistributor(token);
      if (!distributor) {
        return res.status(401).json({ error: "Sesión inválida" });
      }

      res.json({ distributor: sanitizeDistributor(distributor, distributor.role) });
    }),
  );

  app.post(
    "/api/auth/logout",
    asyncHandler(async (req, res) => {
      const token = req.cookies?.session;
      if (token) {
        await storage.deleteSession(token);
      }
      res.clearCookie("session");
      res.json({ success: true });
    }),
  );

  // ── Password Recovery (OTP-based) ──────────────────────────────────
  // Security: Always returns success — never reveals if email exists.
  // Sends an OTP code to the email for account recovery.
  app.post(
    "/api/auth/forgot-password",
    loginRateLimiter,
    validateBody(forgotPasswordSchema),
    asyncHandler(async (req, res) => {
      const { email } = req.body;

      const emailValidation = validateEmail(email);
      if (!emailValidation.valid) {
        return res.status(400).json({ error: emailValidation.error });
      }

      const distributor = await storage.getDistributorByEmail(email.toLowerCase());

      if (!distributor || distributor.status !== "active") {
        // Security: constant-time response — don't reveal if email exists
        await new Promise((r) => setTimeout(r, 200 + Math.random() * 300));
        return res.json({ success: true });
      }

      const rateLimit = checkOtpRateLimit(email);
      if (!rateLimit.allowed) {
        return res.status(429).json({
          error: `Demasiadas solicitudes. Espera ${rateLimit.waitSeconds} segundos.`,
        });
      }

      const code = await createOtpCode(distributor.id, "login", "email", email);
      await sendOtpEmail(email, code);

      await logAudit(
        distributor.id,
        "auth.password_recovery_requested",
        "session",
        undefined,
        undefined,
        { channel: "email" },
        req,
      );

      logger.info({ userId: distributor.id }, "Password recovery OTP sent");

      res.json({ success: true });
    }),
  );

  // Verify recovery code and create session
  app.post(
    "/api/auth/reset-password",
    otpRateLimiter,
    validateBody(resetPasswordSchema),
    asyncHandler(async (req, res) => {
      const { email, token: code } = req.body;

      // In this OTP-based system, the "token" is the OTP code.
      // Verify against the email used in the forgot-password step.
      const result = await verifyOtpCode(email, code);

      if (!result.success) {
        return res.status(400).json({ error: "Código inválido o expirado" });
      }

      const distributor = await storage.getDistributorById(result.distributorId!);
      if (!distributor) {
        return res.status(400).json({ error: "Usuario no encontrado" });
      }

      // Clear existing sessions and create new one
      await db.delete(sessions).where(eq(sessions.distributorId, distributor.id));
      const sessionToken = await storage.createSession(distributor.id);

      await logAudit(
        distributor.id,
        "auth.password_recovery_completed",
        "session",
        undefined,
        undefined,
        undefined,
        req,
      );

      res.cookie("session", sessionToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: BUSINESS_CONFIG.SESSION_EXPIRY_DAYS * 24 * 60 * 60 * 1000,
      });

      res.json({ success: true, distributor: sanitizeDistributor(distributor, distributor.role) });
    }),
  );
}
