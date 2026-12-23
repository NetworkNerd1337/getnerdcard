import { and, eq, isNull, lt, or, sql } from "drizzle-orm";
import { decryptString } from "@/lib/crypto";
import { getDb } from "@/lib/db";
import { clearRateLimit, isLocked, rateLimit } from "@/lib/rate-limit";
import { backupCodes, users, type UserRow } from "@/lib/schema";
import { getDataKey } from "@/lib/secrets";
import { hashBackupCode, normalizeBackupCode, totpStep } from "@/lib/totp";

/** Per account, not per IP. An address in a forwarded header is not proof of who is asking. */
export function mfaKey(userId: string): string {
  return `mfa:user:${userId}`;
}

/** Marks a backup code used. False when it is wrong or already spent, even by a request a moment ago. */
export async function spendBackupCode(userId: string, code: string): Promise<boolean> {
  if (!normalizeBackupCode(code)) return false;
  const [result] = await (await getDb())
    .update(backupCodes)
    .set({ usedAt: sql`UTC_TIMESTAMP(3)` })
    .where(and(eq(backupCodes.userId, userId), eq(backupCodes.codeHash, hashBackupCode(code)), isNull(backupCodes.usedAt)));
  return result.affectedRows === 1;
}

async function matchTotp(user: UserRow, code: string): Promise<number | null> {
  return user.totpSecretEnc ? totpStep(code, decryptString(user.totpSecretEnc, await getDataKey())) : null;
}

/** Accepts an authenticator code for sign-in, once. */
export async function spendTotp(user: UserRow, code: string): Promise<boolean> {
  const step = await matchTotp(user, code);
  if (step === null) return false;
  const [result] = await (await getDb())
    .update(users)
    .set({ totpLastStep: step })
    .where(and(eq(users.id, user.id), or(isNull(users.totpLastStep), lt(users.totpLastStep, step))));
  return result.affectedRows === 1;
}

/**
 * Confirms a change to two-factor settings with an authenticator code or a backup code, so a lost
 * phone does not lock someone out of turning it off. Returns the message to show, or null when it passed.
 */
export async function checkSecondFactor(user: UserRow, code: string): Promise<string | null> {
  if (await isLocked(mfaKey(user.id))) return "Too many attempts. Try again later.";
  if ((await matchTotp(user, code)) !== null || (await spendBackupCode(user.id, code))) {
    await clearRateLimit(mfaKey(user.id));
    return null;
  }
  await rateLimit(mfaKey(user.id), "mfa");
  return "Enter a current authenticator code or an unused backup code.";
}
