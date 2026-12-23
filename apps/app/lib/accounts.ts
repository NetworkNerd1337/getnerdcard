import { and, eq, ne, sql } from "drizzle-orm";
import { FORMER_USERNAMES_MAX } from "@/lib/constants";
import { getDb, type Database } from "@/lib/db";
import { reservedUsernames, users, type UserRow } from "@/lib/schema";
import { validateUsernameFormat } from "@/lib/username";

export async function findUserByEmail(email: string): Promise<UserRow | null> {
  const [row] = await (await getDb()).select().from(users).where(eq(users.email, email)).limit(1);
  return row ?? null;
}

export async function findUserByUsername(username: string): Promise<UserRow | null> {
  const [row] = await (await getDb()).select().from(users).where(eq(users.username, username)).limit(1);
  return row ?? null;
}

export async function findUserById(id: string): Promise<UserRow | null> {
  const [row] = await (await getDb()).select().from(users).where(eq(users.id, id)).limit(1);
  return row ?? null;
}

export async function countActiveAdmins(exceptId?: string): Promise<number> {
  const where = exceptId
    ? and(eq(users.role, "admin"), eq(users.status, "active"), ne(users.id, exceptId))
    : and(eq(users.role, "admin"), eq(users.status, "active"));
  const [row] = await (await getDb()).select({ n: sql<number>`count(*)` }).from(users).where(where);
  return Number(row?.n ?? 0);
}

export async function usernameAvailable(name: string, exceptUserId?: string): Promise<
  { ok: true; value: string } | { ok: false; reason: "invalid" | "reserved" | "taken" }
> {
  // A name that was reserved after someone took it must not block the rest of their form.
  const own = exceptUserId ? await findUserById(exceptUserId) : null;
  if (own && own.username === name.trim().toLowerCase()) return { ok: true, value: own.username };
  const format = validateUsernameFormat(name);
  if (!format.ok) return format;
  const [reserved] = await (await getDb())
    .select({ userId: reservedUsernames.userId })
    .from(reservedUsernames)
    .where(eq(reservedUsernames.name, format.value))
    .limit(1);
  // People can take back a name they had before.
  if (reserved && !(exceptUserId && reserved.userId === exceptUserId)) return { ok: false, reason: "reserved" };
  const existing = await findUserByUsername(format.value);
  if (existing && existing.id !== exceptUserId) return { ok: false, reason: "taken" };
  return { ok: true, value: format.value };
}

type Tx = Parameters<Parameters<Database["transaction"]>[0]>[0];

/** Names this person used before. Nobody else can take them. */
export async function formerUsernames(userId: string): Promise<string[]> {
  const rows = await (await getDb()).select({ name: reservedUsernames.name }).from(reservedUsernames).where(eq(reservedUsernames.userId, userId));
  return rows.map((row) => row.name).sort();
}

/**
 * Changes a username and reserves the old one in the same transaction, so links and QR codes that are
 * already out never open a stranger's card. The person can take the name back. After an administrator's
 * change they cannot, because the name itself may have been the problem.
 */
export async function swapUsername(tx: Tx, userId: string, next: string, by: "owner" | "admin"): Promise<"ok" | "limit"> {
  const [row] = await tx.select({ username: users.username }).from(users).where(eq(users.id, userId)).for("update");
  if (!row || row.username === next) return "ok";
  await tx.delete(reservedUsernames).where(and(eq(reservedUsernames.name, next), eq(reservedUsernames.userId, userId)));
  if (by === "owner") {
    const held = await tx.select({ name: reservedUsernames.name }).from(reservedUsernames).where(eq(reservedUsernames.userId, userId));
    if (held.length >= FORMER_USERNAMES_MAX) return "limit";
  }
  await tx.update(users).set({ username: next, updatedAt: sql`UTC_TIMESTAMP(3)` }).where(eq(users.id, userId));
  await tx.insert(reservedUsernames).values({
    name: row.username,
    reason: by === "owner" ? "Earlier username" : "Username changed by an admin",
    userId: by === "owner" ? userId : null,
    // A name an administrator reserved while it was in use stays theirs to release.
  }).onDuplicateKeyUpdate({ set: { name: sql`${reservedUsernames.name}` } });
  return "ok";
}

/** Which unique key a failed write collided with, or null when the failure was something else. */
export function duplicateKey(error: unknown): "email" | "username" | "other" | null {
  const seen = new Set<unknown>();
  let current: unknown = error;
  while (current && typeof current === "object" && !seen.has(current)) {
    seen.add(current);
    if ("errno" in current && (current as { errno?: number }).errno === 1062) {
      const key = /for key '([^']+)'/.exec(String((current as { sqlMessage?: unknown }).sqlMessage ?? ""))?.[1] ?? "";
      return key.endsWith("users_email") ? "email" : key.endsWith("users_username") ? "username" : "other";
    }
    current = "cause" in current ? (current as { cause?: unknown }).cause : undefined;
  }
  return null;
}
