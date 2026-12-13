"use server";

import { redirect } from "next/navigation";
import { eq, sql } from "drizzle-orm";
import QRCode from "qrcode";
import type { ActionState } from "@/lib/action-state";
import { audit } from "@/lib/audit";
import { decryptString, encryptString } from "@/lib/crypto";
import { getDb } from "@/lib/db";
import { assertSameOrigin, requestMeta } from "@/lib/http";
import { notify } from "@/lib/notify";
import { verifyPassword } from "@/lib/password";
import { backupCodes, users } from "@/lib/schema";
import { getDataKey } from "@/lib/secrets";
import { getSession, revokeAllSessions } from "@/lib/session";
import { createTotp, generateBackupCodes, hashBackupCode, totpStep } from "@/lib/totp";

async function gate() {
  const blocked = await assertSameOrigin();
  if (blocked) return { error: blocked, session: null };
  const session = await getSession();
  if (!session) redirect("/login?next=/dashboard/security");
  return { error: null, session };
}

export async function enableEmailMfaAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const check = await gate();
  if (check.error || !check.session) return { error: check.error || "Sign in required." };
  const user = check.session.user;
  if (user.mfaRequired) return { error: "Email codes are required on this account." };
  if (!(await verifyPassword(String(formData.get("current") || ""), user.passwordHash))) return { error: "Current password is incorrect." };
  if (user.mfaMethod === "totp") {
    const dataKey = await getDataKey();
    const step = user.totpSecretEnc ? totpStep(String(formData.get("code") || ""), decryptString(user.totpSecretEnc, dataKey)) : null;
    if (step === null) return { error: "Enter a current authenticator code to switch." };
  }
  await (await getDb()).update(users).set({
    mfaMethod: "email",
    totpSecretEnc: null,
    totpPendingEnc: null,
    totpLastStep: null,
    updatedAt: sql`UTC_TIMESTAMP(3)`,
  }).where(eq(users.id, user.id));
  await (await getDb()).delete(backupCodes).where(eq(backupCodes.userId, user.id));
  const meta = await requestMeta();
  await audit({ action: "mfa_enabled", userId: user.id, actorId: user.id, ip: meta.ip, userAgent: meta.userAgent, metadata: { method: "email" } });
  await notify(user, "NerdCard email codes are on", ["Email sign-in codes are now required after your password."]);
  return { ok: "Email codes are on." };
}

export async function startTotpAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const check = await gate();
  if (check.error || !check.session) return { error: check.error || "Sign in required." };
  if (check.session.user.mfaRequired) return { error: "This account uses email codes." };
  if (!(await verifyPassword(String(formData.get("current") || ""), check.session.user.passwordHash))) {
    return { error: "Current password is incorrect." };
  }
  const created = createTotp(check.session.user.email);
  const dataKey = await getDataKey();
  await (await getDb()).update(users).set({
    totpPendingEnc: encryptString(created.base32, dataKey),
    updatedAt: sql`UTC_TIMESTAMP(3)`,
  }).where(eq(users.id, check.session.user.id));
  const qr = await QRCode.toDataURL(created.uri, { margin: 1, width: 280 });
  return { totp: { secret: created.base32, qr } };
}

export async function confirmTotpAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const check = await gate();
  if (check.error || !check.session) return { error: check.error || "Sign in required." };
  const user = check.session.user;
  if (user.mfaRequired) return { error: "This account uses email codes." };
  if (!user.totpPendingEnc) return { error: "Start authenticator setup again." };
  const dataKey = await getDataKey();
  const secret = decryptString(user.totpPendingEnc, dataKey);
  const step = totpStep(String(formData.get("code") || ""), secret);
  if (step === null) return { error: "That authenticator code is incorrect." };
  const codes = generateBackupCodes();
  const db = (await getDb());
  await db.update(users).set({
    mfaMethod: "totp",
    totpSecretEnc: user.totpPendingEnc,
    totpPendingEnc: null,
    totpLastStep: step,
    updatedAt: sql`UTC_TIMESTAMP(3)`,
  }).where(eq(users.id, user.id));
  await db.delete(backupCodes).where(eq(backupCodes.userId, user.id));
  await db.insert(backupCodes).values(codes.map((code) => ({
    id: crypto.randomUUID(),
    userId: user.id,
    codeHash: hashBackupCode(code),
    createdAt: sql`UTC_TIMESTAMP(3)`,
  })));
  const meta = await requestMeta();
  await audit({ action: "mfa_enabled", userId: user.id, actorId: user.id, ip: meta.ip, userAgent: meta.userAgent, metadata: { method: "totp" } });
  await notify(user, "NerdCard authenticator is on", ["An authenticator app is now required after your password. Backup codes were shown once in your account."]);
  return { ok: "Authenticator is on. Save these backup codes. They will not be shown again.", codes };
}

export async function disableMfaAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const check = await gate();
  if (check.error || !check.session) return { error: check.error || "Sign in required." };
  const user = check.session.user;
  if (user.mfaRequired) return { error: "Email codes are required on this account." };
  if (!(await verifyPassword(String(formData.get("current") || ""), user.passwordHash))) return { error: "Current password is incorrect." };
  if (user.mfaMethod === "totp") {
    const dataKey = await getDataKey();
    const step = user.totpSecretEnc ? totpStep(String(formData.get("code") || ""), decryptString(user.totpSecretEnc, dataKey)) : null;
    if (step === null) return { error: "Enter a current authenticator code." };
  }
  await (await getDb()).update(users).set({
    mfaMethod: null,
    totpSecretEnc: null,
    totpPendingEnc: null,
    totpLastStep: null,
    updatedAt: sql`UTC_TIMESTAMP(3)`,
  }).where(eq(users.id, user.id));
  await (await getDb()).delete(backupCodes).where(eq(backupCodes.userId, user.id));
  await revokeAllSessions(user.id, check.session.session.id);
  const meta = await requestMeta();
  await audit({ action: "mfa_disabled", userId: user.id, actorId: user.id, ip: meta.ip, userAgent: meta.userAgent });
  await notify(user, "NerdCard two-factor authentication is off", ["Two-factor authentication was turned off."]);
  return { ok: "Two-factor authentication is off." };
}

export async function regenerateBackupCodesAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const check = await gate();
  if (check.error || !check.session) return { error: check.error || "Sign in required." };
  const user = check.session.user;
  if (user.mfaMethod !== "totp" || !user.totpSecretEnc) return { error: "Backup codes belong to authenticator setup." };
  if (!(await verifyPassword(String(formData.get("current") || ""), user.passwordHash))) return { error: "Current password is incorrect." };
  const dataKey = await getDataKey();
  const step = totpStep(String(formData.get("code") || ""), decryptString(user.totpSecretEnc, dataKey));
  if (step === null) return { error: "Enter a current authenticator code." };
  const codes = generateBackupCodes();
  const db = (await getDb());
  await db.delete(backupCodes).where(eq(backupCodes.userId, user.id));
  await db.insert(backupCodes).values(codes.map((code) => ({
    id: crypto.randomUUID(),
    userId: user.id,
    codeHash: hashBackupCode(code),
    createdAt: sql`UTC_TIMESTAMP(3)`,
  })));
  const meta = await requestMeta();
  await audit({ action: "backup_codes_regenerated", userId: user.id, actorId: user.id, ip: meta.ip, userAgent: meta.userAgent });
  return { ok: "New backup codes are ready. Save them now.", codes };
}
