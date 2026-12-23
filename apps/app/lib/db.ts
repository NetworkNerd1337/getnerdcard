import { drizzle, type MySql2Database } from "drizzle-orm/mysql2";
import mysql, { type Pool } from "mysql2/promise";
import * as schema from "@/lib/schema";

export type Database = MySql2Database<typeof schema>;

export type DbConfig = {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
};

export function dbConfigFromEnv(env: NodeJS.ProcessEnv = process.env): DbConfig | null {
  if (env.DATABASE_URL) {
    const url = new URL(env.DATABASE_URL);
    return {
      host: url.hostname,
      port: Number(url.port || 3306),
      user: decodeURIComponent(url.username),
      password: decodeURIComponent(url.password),
      database: decodeURIComponent(url.pathname.replace(/^\//, "")),
    };
  }
  if (!env.DB_HOST || !env.DB_USER || !env.DB_NAME) return null;
  return {
    host: env.DB_HOST,
    port: Number(env.DB_PORT || 3306),
    user: env.DB_USER,
    password: env.DB_PASSWORD ?? "",
    database: env.DB_NAME,
  };
}

// Next compiles this module into more than one bundle, and again on every edit in development. A pool
// in a module variable would open ten more connections for each copy until MySQL refuses new ones.
const shared = globalThis as typeof globalThis & { nerdcardPool?: Pool };
let database: Database | undefined;

async function ensureReady(): Promise<void> {
  const { ensureStartup } = await import("@/lib/startup-node");
  await ensureStartup();
}

export async function getPool(): Promise<Pool> {
  await ensureReady();
  if (!shared.nerdcardPool) {
    const cfg = dbConfigFromEnv();
    if (!cfg) {
      throw new Error("Database is not configured. Set DB_HOST, DB_NAME, DB_USER, and DB_PASSWORD, or DATABASE_URL.");
    }
    shared.nerdcardPool = mysql.createPool({
      ...cfg,
      waitForConnections: true,
      connectionLimit: 10,
      timezone: "Z",
      charset: "utf8mb4",
      enableKeepAlive: true,
      dateStrings: true,
    });
  }
  return shared.nerdcardPool;
}

export async function getDb(): Promise<Database> {
  await ensureReady();
  if (!database) database = drizzle(await getPool(), { schema, mode: "default" });
  return database;
}
