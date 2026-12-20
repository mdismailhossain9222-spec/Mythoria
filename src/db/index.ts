import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  console.warn("DATABASE_URL is not set - DB calls will fail at runtime");
}

const isSupabaseUrl =
    typeof databaseUrl === "string"
      ? databaseUrl.includes("supabase.co") || databaseUrl.includes("pooler.supabase.com")
      : false;

const sslConfig = isSupabaseUrl || databaseUrl?.includes("sslmode=require")
  ? { rejectUnauthorized: false }
  : undefined;

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
};

export const pool =
  globalForDb.__arenaNextJsPostgresqlPool ??
  new Pool({
    connectionString: databaseUrl,
    ssl: sslConfig,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.__arenaNextJsPostgresqlPool = pool;
}

export const db = drizzle(pool);