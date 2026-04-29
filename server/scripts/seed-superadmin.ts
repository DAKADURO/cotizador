import bcrypt from "bcrypt";
import { db } from "../db";
import { distributors } from "@shared/schema";
import { eq } from "drizzle-orm";
import logger from '../utils/logger';

const log = logger.child({ module: 'seed-superadmin' });

const SUPERADMINS = [
  {
    email: "jmq73@icloud.com",
    password: "Admin123!",
    companyName: "Proair JM",
    contactName: "Jesus",
    phone: "6622335436",
    city: "Hermosillo",
    state: "Sonora",
  },
  {
    email: "almacen@airpipe.com.mx",
    password: "AirPipe2026!",
    companyName: "AirPipe Almacén",
    contactName: "Almacén",
    phone: "",
    city: "Ciudad",
    state: "Estado",
  },
];

async function ensureUserExists(userData: typeof SUPERADMINS[0]): Promise<void> {
  const [existing] = await db
    .select({ id: distributors.id, email: distributors.email })
    .from(distributors)
    .where(eq(distributors.email, userData.email))
    .limit(1);

  const passwordHash = await bcrypt.hash(userData.password, 12);

  if (existing) {
    log.info('Superadmin already exists, updating');
    await db
      .update(distributors)
      .set({
        passwordHash,
        role: "superadmin",
        status: "active",
        isActive: true,
      })
      .where(eq(distributors.email, userData.email));
    log.info('Superadmin credentials updated');
    return;
  }

  await db.insert(distributors).values({
    email: userData.email,
    passwordHash,
    role: "superadmin",
    status: "active",
    isActive: true,
    companyName: userData.companyName,
    contactName: userData.contactName,
    phone: userData.phone,
    city: userData.city,
    state: userData.state,
    country: "México",
  });

  log.info('Superadmin created successfully');
}

export async function ensureSuperadminExists(): Promise<void> {
  try {
    for (const userData of SUPERADMINS) {
      await ensureUserExists(userData);
    }
  } catch (error) {
    log.error({ err: error }, 'Error ensuring superadmins');
  }
}
