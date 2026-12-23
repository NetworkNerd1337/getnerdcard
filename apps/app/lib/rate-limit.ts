import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { getPool } from "@/lib/db";

const RULES = {
  login: { max: 8, windowMs: 15 * 60 * 1000, baseLockMs: 60_000 },
  mfa: { max: 8, windowMs: 15 * 60 * 1000, baseLockMs: 60_000 },
  register: { max: 5, windowMs: 60 * 60 * 1000, baseLockMs: 15 * 60 * 1000 },
  reset: { max: 5, windowMs: 60 * 60 * 1000, baseLockMs: 15 * 60 * 1000 },
  resend: { max: 3, windowMs: 60 * 60 * 1000, baseLockMs: 15 * 60 * 1000 },
  username: { max: 30, windowMs: 60 * 1000, baseLockMs: 60_000 },
  contact: { max: 5, windowMs: 60 * 60 * 1000, baseLockMs: 15 * 60 * 1000 },
} as const;

export type RateKind = keyof typeof RULES;

/** `wasLocked` is false for the one attempt that starts a lock. */
export type Attempt = { ok: true } | { ok: false; wasLocked: boolean; message: string };

type Bucket = RowDataPacket & {
  hits: number;
  window_start: string | Date;
  locked_until: string | Date | null;
};

function ms(value: string | Date | null): number {
  if (!value) return 0;
  if (value instanceof Date) return value.getTime();
  return Date.parse(value.includes("T") ? value : `${value.replace(" ", "T")}Z`);
}

export async function isLocked(key: string): Promise<boolean> {
  const [rows] = await (await getPool()).query<Bucket[]>("SELECT hits, window_start, locked_until FROM rate_limits WHERE bucket_key = ?", [key]);
  return ms(rows[0]?.locked_until ?? null) > Date.now();
}

/**
 * Counts one attempt. The row is created before the transaction, so concurrent first attempts wait on
 * one row lock instead of deadlocking on the gap. A deadlock that still happens is retried.
 */
export async function rateLimit(key: string, kind: RateKind): Promise<Attempt> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await countAttempt(key, kind);
    } catch (error) {
      if (attempt >= 4 || !isDeadlock(error)) throw error;
    }
  }
}

function isDeadlock(error: unknown): boolean {
  const code = error && typeof error === "object" && "code" in error ? error.code : "";
  return code === "ER_LOCK_DEADLOCK" || code === "ER_LOCK_WAIT_TIMEOUT";
}

async function countAttempt(key: string, kind: RateKind): Promise<Attempt> {
  const rule = RULES[kind];
  const pool = (await getPool());
  await pool.query("INSERT IGNORE INTO rate_limits (bucket_key, hits, window_start) VALUES (?, 0, UTC_TIMESTAMP(3))", [key]);
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [rows] = await conn.query<Bucket[]>(
      "SELECT hits, window_start, locked_until FROM rate_limits WHERE bucket_key = ? FOR UPDATE",
      [key],
    );
    const now = Date.now();
    const current = rows[0];
    if (current && ms(current.locked_until) > now) {
      await conn.commit();
      return { ok: false, wasLocked: true, message: "Too many attempts. Try again later." };
    }
    let hits = current ? Number(current.hits) : 0;
    const windowStart = current ? ms(current.window_start) : now;
    if (!current || now - windowStart > rule.windowMs) hits = 0;
    hits += 1;
    let lockedUntil: Date | null = null;
    if (hits > rule.max) {
      const steps = Math.min(hits - rule.max, 6);
      const lockMs = Math.min(rule.baseLockMs * 2 ** (steps - 1), 60 * 60 * 1000);
      lockedUntil = new Date(now + lockMs);
    }
    const start = hits === 1 || !current || now - windowStart > rule.windowMs ? new Date(now) : new Date(windowStart);
    await conn.query<ResultSetHeader>(
      `INSERT INTO rate_limits (bucket_key, hits, window_start, locked_until)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE hits = VALUES(hits), window_start = VALUES(window_start), locked_until = VALUES(locked_until)`,
      [key, hits, start, lockedUntil],
    );
    await conn.commit();
    if (lockedUntil) return { ok: false, wasLocked: false, message: "Too many attempts. Try again later." };
    return { ok: true };
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

export async function clearRateLimit(key: string): Promise<void> {
  await (await getPool()).query("DELETE FROM rate_limits WHERE bucket_key = ?", [key]);
}
