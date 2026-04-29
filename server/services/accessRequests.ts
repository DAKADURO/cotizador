import { db } from "../db";
import { accessRequests, distributors } from "@shared/schema";
import { eq, desc } from "drizzle-orm";
import { generateResetToken } from "./auth";
import { hashPassword } from "./auth";
import { sendRegistrationEmail } from "./otp";
import logger from '../utils/logger';
const log = logger.child({ module: 'accessRequests' });

export async function createAccessRequest(data: {
  email: string;
  companyName: string;
  contactName: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  rfc?: string;
  website?: string;
  businessDescription?: string;
  referredBy?: string;
}) {
  // Verificar si ya existe una solicitud pendiente con este email
  const [existing] = await db
    .select()
    .from(accessRequests)
    .where(eq(accessRequests.email, data.email.toLowerCase().trim()))
    .limit(1);

  if (existing && existing.status === "pending") {
    return { success: false, error: "Ya existe una solicitud pendiente con este email" };
  }

  // Verificar si ya existe un usuario con este email
  const [existingUser] = await db
    .select()
    .from(distributors)
    .where(eq(distributors.email, data.email.toLowerCase().trim()))
    .limit(1);

  if (existingUser) {
    return { success: false, error: "Ya existe una cuenta con este email" };
  }

  const [request] = await db
    .insert(accessRequests)
    .values({
      ...data,
      email: data.email.toLowerCase().trim(),
      status: "pending",
    })
    .returning();

  return { success: true, request };
}

export async function getAccessRequests(status?: string) {
  let query = db.select().from(accessRequests).orderBy(desc(accessRequests.createdAt));
  
  if (status) {
    return db
      .select()
      .from(accessRequests)
      .where(eq(accessRequests.status, status))
      .orderBy(desc(accessRequests.createdAt));
  }
  
  return query;
}

export async function getAccessRequestById(id: string) {
  const [request] = await db
    .select()
    .from(accessRequests)
    .where(eq(accessRequests.id, id))
    .limit(1);
  return request;
}

export async function approveAccessRequest(
  requestId: string,
  reviewerId: string,
  assignedRole: string = "distributor",
  assignedLevel: string = "bronce"
) {
  const request = await getAccessRequestById(requestId);
  
  if (!request) {
    return { success: false, error: "Solicitud no encontrada" };
  }

  if (request.status !== "pending") {
    return { success: false, error: "Esta solicitud ya fue procesada" };
  }

  // Generar token para crear contraseña
  const registrationToken = generateResetToken();
  const tokenExpires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 días

  // Crear el usuario
  const [newUser] = await db
    .insert(distributors)
    .values({
      email: request.email,
      companyName: request.companyName,
      contactName: request.contactName,
      phone: request.phone,
      address: request.address,
      city: request.city,
      state: request.state,
      country: request.country || "México",
      role: assignedRole,
      status: "pending", // Pendiente hasta que cree su contraseña
      distributorLevel: assignedLevel,
      passwordResetToken: registrationToken,
      passwordResetExpires: tokenExpires,
      isActive: true,
    })
    .returning();

  // Actualizar la solicitud
  await db
    .update(accessRequests)
    .set({
      status: "approved",
      reviewedBy: reviewerId,
      reviewedAt: new Date(),
      assignedRole,
      assignedLevel,
      registrationToken,
      registrationTokenExpires: tokenExpires,
      updatedAt: new Date(),
    })
    .where(eq(accessRequests.id, requestId));

  // Enviar email de registro al usuario aprobado
  try {
    const appUrl = process.env.APP_URL || 'https://airpipe.com.mx';
    const emailSent = await sendRegistrationEmail(
      newUser.email,
      registrationToken,
      {
        companyName: newUser.companyName || undefined,
        contactName: newUser.contactName || 'Usuario'
      },
      appUrl
    );

    if (emailSent) {
      log.info('Registration email sent for access request');
    } else {
      log.warn('Could not send registration email for access request');
    }
  } catch (emailError) {
    log.error({ err: emailError }, 'Error sending registration email');
  }

  return { 
    success: true, 
    user: newUser, 
    registrationToken,
    registrationUrl: `/complete-registration?token=${registrationToken}`
  };
}

export async function rejectAccessRequest(
  requestId: string,
  reviewerId: string,
  rejectionReason: string
) {
  const request = await getAccessRequestById(requestId);
  
  if (!request) {
    return { success: false, error: "Solicitud no encontrada" };
  }

  if (request.status !== "pending") {
    return { success: false, error: "Esta solicitud ya fue procesada" };
  }

  await db
    .update(accessRequests)
    .set({
      status: "rejected",
      reviewedBy: reviewerId,
      reviewedAt: new Date(),
      rejectionReason,
      updatedAt: new Date(),
    })
    .where(eq(accessRequests.id, requestId));

  return { success: true };
}

export async function completeRegistration(token: string, password: string) {
  // Buscar usuario con este token
  const [user] = await db
    .select()
    .from(distributors)
    .where(eq(distributors.passwordResetToken, token))
    .limit(1);

  if (!user) {
    return { success: false, error: "Token inválido o expirado" };
  }

  if (user.passwordResetExpires && new Date(user.passwordResetExpires) < new Date()) {
    return { success: false, error: "El token ha expirado" };
  }

  const passwordHash = await hashPassword(password);

  await db
    .update(distributors)
    .set({
      passwordHash,
      passwordChangedAt: new Date(),
      passwordResetToken: null,
      passwordResetExpires: null,
      status: "active",
      emailVerified: true,
      updatedAt: new Date(),
    })
    .where(eq(distributors.id, user.id));

  return { success: true, userId: user.id };
}
