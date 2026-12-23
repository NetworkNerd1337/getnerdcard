import { and, eq, isNull, sql } from "drizzle-orm";
import { randomToken, tokenHash } from "@/lib/crypto";
import { getDb } from "@/lib/db";
import { emailTokens } from "@/lib/schema";
import { getAuthSecret } from "@/lib/secrets";
import { appUrl } from "@/lib/time";

export async function issueToken(input: {
  userId: string;
  purpose: string;
  hours: number;
  payload?: string | null;
}): Promise<string> {
  const raw = randomToken();
  const secret = await getAuthSecret();
  await revokeTokens(input.userId, input.purpose);
  await (await getDb()).insert(emailTokens).values({
    id: crypto.randomUUID(),
    userId: input.userId,
    purpose: input.purpose,
    tokenHash: tokenHash(secret, raw),
    payload: input.payload ?? null,
    expiresAt: sql`UTC_TIMESTAMP(3) + INTERVAL ${sql.raw(String(input.hours))} HOUR`,
    createdAt: sql`UTC_TIMESTAMP(3)`,
  });
  return raw;
}

export async function revokeTokens(userId: string, purpose: string): Promise<void> {
  await (await getDb())
    .update(emailTokens)
    .set({ usedAt: sql`UTC_TIMESTAMP(3)` })
    .where(and(eq(emailTokens.userId, userId), eq(emailTokens.purpose, purpose), isNull(emailTokens.usedAt)));
}

export async function consumeToken(raw: string, purpose: string): Promise<{ userId: string; payload: string | null } | null> {
  if (!raw || raw.length < 20) return null;
  const secret = await getAuthSecret();
  const hash = tokenHash(secret, raw);
  const db = (await getDb());
  const [row] = await db
    .select()
    .from(emailTokens)
    .where(
      and(
        eq(emailTokens.tokenHash, hash),
        eq(emailTokens.purpose, purpose),
        isNull(emailTokens.usedAt),
        sql`${emailTokens.expiresAt} > UTC_TIMESTAMP(3)`,
      ),
    )
    .limit(1);
  if (!row) return null;
  // The update decides who used the link. Two requests can both read it as unused.
  const [claim] = await db.update(emailTokens).set({ usedAt: sql`UTC_TIMESTAMP(3)` }).where(and(eq(emailTokens.id, row.id), isNull(emailTokens.usedAt)));
  if (claim.affectedRows !== 1) return null;
  return { userId: row.userId, payload: row.payload };
}

export function resetLink(raw: string): string {
  return `${appUrl()}/reset-password?token=${encodeURIComponent(raw)}`;
}

export function verifyLink(raw: string): string {
  return `${appUrl()}/verify-email?token=${encodeURIComponent(raw)}`;
}
