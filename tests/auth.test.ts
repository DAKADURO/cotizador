import { describe, it, expect, vi, beforeEach } from "vitest";
import { z } from "zod";
import {
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
  twoFactorTokenSchema,
  twoFactorVerifySchema,
} from "../server/validators/auth";

describe("Auth Validators", () => {
  describe("forgotPasswordSchema", () => {
    it("accepts valid email", () => {
      const result = forgotPasswordSchema.safeParse({ email: "user@example.com" });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.email).toBe("user@example.com");
      }
    });

    it("lowercases email", () => {
      const result = forgotPasswordSchema.safeParse({ email: "USER@Example.COM" });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.email).toBe("user@example.com");
      }
    });

    it("rejects invalid email", () => {
      const result = forgotPasswordSchema.safeParse({ email: "not-an-email" });
      expect(result.success).toBe(false);
    });

    it("rejects empty email", () => {
      const result = forgotPasswordSchema.safeParse({ email: "" });
      expect(result.success).toBe(false);
    });

    it("rejects missing email field", () => {
      const result = forgotPasswordSchema.safeParse({});
      expect(result.success).toBe(false);
    });

    it("rejects email exceeding 255 characters", () => {
      const longEmail = "a".repeat(250) + "@b.com";
      const result = forgotPasswordSchema.safeParse({ email: longEmail });
      expect(result.success).toBe(false);
    });
  });

  describe("resetPasswordSchema", () => {
    it("accepts valid token and password", () => {
      const result = resetPasswordSchema.safeParse({
        token: "abc123",
        newPassword: "securepass",
      });
      expect(result.success).toBe(true);
    });

    it("rejects empty token", () => {
      const result = resetPasswordSchema.safeParse({
        token: "",
        newPassword: "securepass",
      });
      expect(result.success).toBe(false);
    });

    it("rejects password shorter than 8 characters", () => {
      const result = resetPasswordSchema.safeParse({
        token: "abc123",
        newPassword: "short",
      });
      expect(result.success).toBe(false);
    });

    it("rejects password exceeding 128 characters", () => {
      const result = resetPasswordSchema.safeParse({
        token: "abc123",
        newPassword: "x".repeat(129),
      });
      expect(result.success).toBe(false);
    });

    it("accepts password exactly 8 characters", () => {
      const result = resetPasswordSchema.safeParse({
        token: "abc123",
        newPassword: "12345678",
      });
      expect(result.success).toBe(true);
    });
  });

  describe("changePasswordSchema", () => {
    it("accepts valid current and new passwords", () => {
      const result = changePasswordSchema.safeParse({
        currentPassword: "oldpass123",
        newPassword: "newpass123",
      });
      expect(result.success).toBe(true);
    });

    it("rejects empty current password", () => {
      const result = changePasswordSchema.safeParse({
        currentPassword: "",
        newPassword: "newpass123",
      });
      expect(result.success).toBe(false);
    });

    it("rejects short new password", () => {
      const result = changePasswordSchema.safeParse({
        currentPassword: "oldpass123",
        newPassword: "short",
      });
      expect(result.success).toBe(false);
    });
  });

  describe("twoFactorTokenSchema", () => {
    it("accepts valid token", () => {
      const result = twoFactorTokenSchema.safeParse({ token: "123456" });
      expect(result.success).toBe(true);
    });

    it("rejects empty token", () => {
      const result = twoFactorTokenSchema.safeParse({ token: "" });
      expect(result.success).toBe(false);
    });

    it("rejects token exceeding 20 characters", () => {
      const result = twoFactorTokenSchema.safeParse({ token: "a".repeat(21) });
      expect(result.success).toBe(false);
    });
  });

  describe("twoFactorVerifySchema", () => {
    it("accepts valid verify payload", () => {
      const result = twoFactorVerifySchema.safeParse({
        email: "user@example.com",
        token: "123456",
        rememberMe: true,
      });
      expect(result.success).toBe(true);
    });

    it("accepts payload without rememberMe", () => {
      const result = twoFactorVerifySchema.safeParse({
        email: "user@example.com",
        token: "123456",
      });
      expect(result.success).toBe(true);
    });

    it("rejects invalid email", () => {
      const result = twoFactorVerifySchema.safeParse({
        email: "bad-email",
        token: "123456",
      });
      expect(result.success).toBe(false);
    });

    it("rejects empty token", () => {
      const result = twoFactorVerifySchema.safeParse({
        email: "user@example.com",
        token: "",
      });
      expect(result.success).toBe(false);
    });
  });
});

describe("Session & Auth Middleware Mock", () => {
  it("validates session cookie structure", () => {
    const sessionSchema = z.object({
      id: z.string(),
      distributorId: z.string(),
      expiresAt: z.string().datetime(),
    });

    const validSession = {
      id: "session-123",
      distributorId: "dist-456",
      expiresAt: new Date().toISOString(),
    };

    expect(sessionSchema.safeParse(validSession).success).toBe(true);
  });

  it("rejects session with missing fields", () => {
    const sessionSchema = z.object({
      id: z.string(),
      distributorId: z.string(),
      expiresAt: z.string().datetime(),
    });

    expect(sessionSchema.safeParse({ id: "abc" }).success).toBe(false);
  });
});
