import { db } from "../db";
import { distributors } from "@shared/schema";
import { eq } from "drizzle-orm";

// Pasos de onboarding
export const ONBOARDING_STEPS = [
  { step: 0, name: "welcome", title: "Bienvenida", description: "Conoce AIRpipe" },
  { step: 1, name: "profile", title: "Completa tu perfil", description: "Agrega información de tu empresa" },
  { step: 2, name: "security", title: "Seguridad", description: "Configura 2FA (opcional)" },
  { step: 3, name: "first_quote", title: "Primera cotización", description: "Crea tu primera cotización" },
  { step: 4, name: "completed", title: "¡Listo!", description: "Onboarding completado" },
];

export async function getOnboardingStatus(userId: string) {
  const [user] = await db
    .select({
      onboardingCompleted: distributors.onboardingCompleted,
      onboardingStep: distributors.onboardingStep,
      contactName: distributors.contactName,
      companyName: distributors.companyName,
      phone: distributors.phone,
      address: distributors.address,
      twoFactorEnabled: distributors.twoFactorEnabled,
    })
    .from(distributors)
    .where(eq(distributors.id, userId))
    .limit(1);

  if (!user) {
    return null;
  }

  const currentStep = user.onboardingStep || 0;
  const stepInfo = ONBOARDING_STEPS[currentStep] || ONBOARDING_STEPS[0];

  // Calcular progreso del perfil
  const profileFields = [user.contactName, user.companyName, user.phone, user.address];
  const profileComplete = profileFields.filter(Boolean).length;
  const profileProgress = Math.round((profileComplete / profileFields.length) * 100);

  return {
    completed: user.onboardingCompleted,
    currentStep,
    stepInfo,
    steps: ONBOARDING_STEPS,
    progress: {
      profile: profileProgress,
      security: user.twoFactorEnabled ? 100 : 0,
      overall: user.onboardingCompleted ? 100 : Math.round((currentStep / (ONBOARDING_STEPS.length - 1)) * 100),
    },
  };
}

export async function advanceOnboardingStep(userId: string) {
  const [user] = await db
    .select()
    .from(distributors)
    .where(eq(distributors.id, userId))
    .limit(1);

  if (!user) {
    return { success: false, error: "Usuario no encontrado" };
  }

  const currentStep = user.onboardingStep || 0;
  const nextStep = Math.min(currentStep + 1, ONBOARDING_STEPS.length - 1);
  const isCompleted = nextStep >= ONBOARDING_STEPS.length - 1;

  await db
    .update(distributors)
    .set({
      onboardingStep: nextStep,
      onboardingCompleted: isCompleted,
      updatedAt: new Date(),
    })
    .where(eq(distributors.id, userId));

  return {
    success: true,
    currentStep: nextStep,
    completed: isCompleted,
    stepInfo: ONBOARDING_STEPS[nextStep],
  };
}

export async function setOnboardingStep(userId: string, step: number) {
  if (step < 0 || step >= ONBOARDING_STEPS.length) {
    return { success: false, error: "Paso inválido" };
  }

  const isCompleted = step >= ONBOARDING_STEPS.length - 1;

  await db
    .update(distributors)
    .set({
      onboardingStep: step,
      onboardingCompleted: isCompleted,
      updatedAt: new Date(),
    })
    .where(eq(distributors.id, userId));

  return {
    success: true,
    currentStep: step,
    completed: isCompleted,
    stepInfo: ONBOARDING_STEPS[step],
  };
}

export async function completeOnboarding(userId: string) {
  await db
    .update(distributors)
    .set({
      onboardingCompleted: true,
      onboardingStep: ONBOARDING_STEPS.length - 1,
      updatedAt: new Date(),
    })
    .where(eq(distributors.id, userId));

  return { success: true };
}

export async function skipOnboarding(userId: string) {
  await db
    .update(distributors)
    .set({
      onboardingCompleted: true,
      updatedAt: new Date(),
    })
    .where(eq(distributors.id, userId));

  return { success: true };
}
