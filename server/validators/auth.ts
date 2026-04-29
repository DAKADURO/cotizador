import { z } from "zod";

export const forgotPasswordSchema = z.object({
  email: z.string().email("Correo electrónico inválido").max(255).trim().toLowerCase(),
});

export const resetPasswordSchema = z.object({
  email: z.string().email("Correo electrónico inválido").max(255).trim().toLowerCase(),
  token: z.string().min(1, "Token requerido"),
  newPassword: z.string().min(8, "La contraseña debe tener al menos 8 caracteres").max(128),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Contraseña actual requerida").max(128),
  newPassword: z.string().min(8, "La nueva contraseña debe tener al menos 8 caracteres").max(128),
});

export const twoFactorTokenSchema = z.object({
  token: z.string().min(1, "Código requerido").max(20),
});

export const twoFactorVerifySchema = z.object({
  email: z.string().email("Correo electrónico inválido").max(255).trim().toLowerCase(),
  token: z.string().min(1, "Código requerido").max(20),
  rememberMe: z.boolean().optional(),
});
