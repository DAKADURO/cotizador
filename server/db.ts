import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "@shared/schema";
import logger from "./utils/logger";

const log = logger.child({ module: "db" });

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL environment variable is not set");
}

const poolMax = parseInt(process.env.DB_POOL_MAX || "20", 10);

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: poolMax,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
  maxUses: 7500,
});

pool.on("error", (err) => {
  log.error({ err }, "Unexpected error in database pool");
});

export const db = drizzle(pool, { schema });

// Enterprise: Pool dedicado para rate-limiting — aislado del pool principal
// para que un spike de rate-limit no agote conexiones de la app
export const rateLimitPool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 3,
  idleTimeoutMillis: 60000,
  connectionTimeoutMillis: 5000,
});
