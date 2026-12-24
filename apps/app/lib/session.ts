import { cookies } from "next/headers";
import { and, eq, isNull, ne, sql } from "drizzle-orm";
import { ABSOLUTE_DAYS, IDLE_HOURS, SESSION_COOKIE } from "@/lib/constants";
import { randomToken, tokenHash } from "@/lib/crypto";
import { getDb } from "@/lib/db";
import { sessions, users, type SessionRow, type UserRow } from "@/lib/schema";
import { getAuthSecret } from "@/lib/secrets";

const active = and(
  isNull(sessions.revokedAt),
  sql`${sessions.expiresAt} > UTC_TIMESTAMP(3)`,
  sql`${sessions.lastSeenAt} > UTC_TIMESTAMP(3) - INTERVAL ${sql.raw(String(IDLE_HOURS))} HOUR`,
);

export type SessionContext = { session: SessionRow; user: UserRow };

export async function createSession(userId: string, meta: { ip: string; userAgent: string }): Promise<void> {
  const token = randomToken();
  const secret = await getAuthSecret();
  const id = crypto.randomUUID();
  await (await getDb()).insert(sessions).values({
    id,
    userId,
    tokenHash: tokenHash(secret, token),
    createdAt: sql`UTC_TIMESTAMP(3)`,
    lastSeenAt: sql`UTC_TIMESTAMP(3)`,
    expiresAt: sql`UTC_TIMESTAMP(3) + INTERVAL ${sql.raw(String(ABSOLUTE_DAYS))} DAY`,
    ip: meta.ip || null,
    userAgent: meta.userAgent || null,
  });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: ABSOLUTE_DAYS * 24 * 60 * 60,
  });
}

export async function getSession(): Promise<SessionContext | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const secret = await getAuthSecret();
  const hash = tokenHash(secret, token);
  const db = (await getDb());
  const [row] = await db
    .select({ session: sessions, user: users })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.tokenHash, hash), active))
    .limit(1);
  if (!row || row.user.status !== "active") return null;
  await db
    .update(sessions)
    .set({ lastSeenAt: sql`UTC_TIMESTAMP(3)` })
    .where(and(eq(sessions.id, row.session.id), sql`${sessions.lastSeenAt} < UTC_TIMESTAMP(3) - INTERVAL 1 MINUTE`));
  return row;
}

export async function revokeSession(sessionId: string): Promise<void> {
  await (await getDb()).update(sessions).set({ revokedAt: sql`UTC_TIMESTAMP(3)` }).where(eq(sessions.id, sessionId));
}

export async function revokeOwnSession(userId: string, sessionId: string): Promise<boolean> {
  const [result] = await (await getDb())
    .update(sessions)
    .set({ revokedAt: sql`UTC_TIMESTAMP(3)` })
    .where(and(eq(sessions.id, sessionId), eq(sessions.userId, userId), isNull(sessions.revokedAt)));
  return result.affectedRows === 1;
}

export async function revokeAllSessions(userId: string, exceptId?: string): Promise<void> {
  const db = (await getDb());
  if (exceptId) {
    await db
      .update(sessions)
      .set({ revokedAt: sql`UTC_TIMESTAMP(3)` })
      .where(and(eq(sessions.userId, userId), isNull(sessions.revokedAt), ne(sessions.id, exceptId)));
    return;
  }
  await db
    .update(sessions)
    .set({ revokedAt: sql`UTC_TIMESTAMP(3)` })
    .where(and(eq(sessions.userId, userId), isNull(sessions.revokedAt)));
}

export async function listSessions(userId: string): Promise<SessionRow[]> {
  return (await getDb())
    .select()
    .from(sessions)
    .where(and(eq(sessions.userId, userId), active))
    .orderBy(sql`${sessions.lastSeenAt} DESC`);
}

/** When the person last used the app, or null when they never signed in. */
export async function lastSeen(userId: string): Promise<string | null> {
  const [row] = await (await getDb()).select({ at: sessions.lastSeenAt }).from(sessions).where(eq(sessions.userId, userId)).orderBy(sql`${sessions.lastSeenAt} DESC`).limit(1);
  return row?.at ?? null;
}

export async function clearSessionCookie(): Promise<void> {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}
