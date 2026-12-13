import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import type { Pool } from "mysql2/promise";
import { getPool } from "@/lib/db";

const cache = new Map<string, string>();

type Queryable = { query: Pool["query"] };

export async function loadSecret(queryable: Queryable, name: string, envValue: string | undefined): Promise<string> {
  if (envValue && envValue.length >= 32) return envValue;
  const dir = process.env.NERDCARD_DATA_DIR;
  if (dir) {
    const file = join(dir, name);
    if (existsSync(file)) return readFileSync(file, "utf8").trim();
    const value = randomBytes(32).toString("base64url");
    mkdirSync(dir, { recursive: true });
    writeFileSync(file, value, { mode: 0o600 });
    return value;
  }
  const [rows] = await queryable.query("SELECT value FROM app_secrets WHERE name = ?", [name]);
  const found = rows as { value: string }[];
  if (found.length && found[0]?.value) return found[0].value;
  const value = randomBytes(32).toString("base64url");
  await queryable.query(
    "INSERT IGNORE INTO app_secrets (name, value, created_at) VALUES (?, ?, UTC_TIMESTAMP(3))",
    [name, value],
  );
  const [again] = await queryable.query("SELECT value FROM app_secrets WHERE name = ?", [name]);
  const stored = again as { value: string }[];
  if (!stored[0]?.value) throw new Error(`Could not persist ${name}`);
  return stored[0].value;
}

async function cached(name: "AUTH_SECRET" | "DATA_ENCRYPTION_KEY"): Promise<string> {
  const hit = cache.get(name);
  if (hit) return hit;
  const value = await loadSecret((await getPool()), name, process.env[name]);
  cache.set(name, value);
  return value;
}

export function getAuthSecret(): Promise<string> {
  return cached("AUTH_SECRET");
}

export function getDataKey(): Promise<string> {
  return cached("DATA_ENCRYPTION_KEY");
}
