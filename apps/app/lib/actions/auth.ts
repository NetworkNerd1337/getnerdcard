"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { and, eq, isNull, lt, sql } from "drizzle-orm";
import type { ActionState } from "@/lib/action-state";
import { duplicateKey, findUserByEmail, findUserById, usernameAvailable } from "@/lib/accounts";
import { audit } from "@/lib/audit";
import { MFA_COOKIE, MFA_MAX_ATTEMPTS, MFA_MINUTES, VERIFY_HOURS, RESET_HOURS } from "@/lib/constants";
import { randomNumericCode, randomToken, sha256Hex, timingSafeEqualHex, tokenHash } from "@/lib/crypto";
import { getDb } from "@/lib/db";
import { normalizeEmail } from "@/lib/email-address";
import { assertSameOrigin, requestMeta } from "@/lib/http";
import { TERMS_VERSION } from "@/lib/legal";
import { trySendMail } from "@/lib/mail";
import { withNotice } from "@/lib/notices";
import { notify, signInNotice } from "@/lib/notify";
import { assessPassword } from "@/lib/password-policy";
import { hashPassword, verifyPassword } from "@/lib/password";
import { clearRateLimit, isLocked, rateLimit } from "@/lib/rate-limit";
import { loginChallenges, users } from "@/lib/schema";
import { mfaKey, spendBackupCode, spendTotp } from "@/lib/second-factor";
import { getAuthSecret } from "@/lib/secrets";
import { clearSessionCookie, createSession, getSession, revokeAllSessions, revokeOwnSession, revokeSession } from "@/lib/session";
import { appUrl, safeNext } from "@/lib/time";
import { consumeToken, issueToken, resetLink, revokeTokens, verifyLink } from "@/lib/tokens";
import { usernameMessage } from "@/lib/username";

async function finishLogin(userId: string, meta: { ip: string; userAgent: string }, next: string): Promise<never> {
  await createSession(userId, meta);
  const [dbUser] = await (await getDb()).select().from(users).where(eq(users.id, userId)).limit(1);
  if (dbUser) {
    await audit({ action: "login_success", userId, ip: meta.ip, userAgent: meta.userAgent });
    after(() => notify(dbUser, "New sign-in to NerdCard", signInNotice(meta)));
  }
  redirect(safeNext(next));
}

const CODE_NOT_SENT = "We could not send your sign-in code. Try again in a few minutes.";

function sendCode(to: string, code: string): Promise<boolean> {
  return trySendMail("sign-in-code", {
    to,
    subject: "Your NerdCard sign-in code",
    text: `Your sign-in code is ${code}. It expires in ${MFA_MINUTES} minutes.`,
  });
}

function loginKey(email: string): string {
  return `login:email:${sha256Hex(email)}`;
}

export async function loginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const blocked = await assertSameOrigin();
  if (blocked) return { error: blocked };
  const email = normalizeEmail(String(formData.get("email") || ""));
  const password = String(formData.get("password") || "");
  const next = safeNext(String(formData.get("next") || ""));
  if (!email || !password) return { error: "Email or password is incorrect." };
  const meta = await requestMeta();
  const emailKey = loginKey(email);
  const ipKey = `login:ip:${meta.ip || "unknown"}`;
  // The attempt is counted before the password is checked. Counting afterwards let a burst of
  // parallel guesses all pass the lock. A correct password clears the count. The attempt that starts a
  // lock is still checked, or the owner's right password would only lengthen a lock someone else caused.
  if (await isLocked(ipKey)) return { error: "Too many attempts. Try again later." };
  const attempt = await rateLimit(emailKey, "login");
  if (!attempt.ok && attempt.wasLocked) return { error: attempt.message };

  const user = await findUserByEmail(email);
  const valid = await verifyPassword(password, user?.passwordHash ?? null);
  if (!user || !valid) {
    await rateLimit(ipKey, "login");
    await audit({ action: "login_failure", userId: user?.id, ip: meta.ip, userAgent: meta.userAgent });
    return { error: "Email or password is incorrect." };
  }
  await clearRateLimit(emailKey);
  if (user.status !== "active") {
    await audit({ action: "login_failure", userId: user.id, ip: meta.ip, userAgent: meta.userAgent, metadata: { reason: "disabled" } });
    return { error: "Email or password is incorrect." };
  }
  if (!user.emailVerifiedAt) {
    return { error: "Confirm your email before signing in.", unverified: true };
  }

  const method = user.mfaMethod === "totp" || user.mfaMethod === "email" ? user.mfaMethod : user.mfaRequired ? "email" : null;
  if (user.mfaRequired && user.mfaMethod !== "email") {
    await (await getDb()).update(users).set({ mfaMethod: "email", updatedAt: sql`UTC_TIMESTAMP(3)` }).where(eq(users.id, user.id));
  }
  if (!method && !user.mfaRequired) {
    await finishLogin(user.id, meta, next);
  }

  // A new sign-in starts a new challenge, so the limit has to follow the account.
  if (await isLocked(mfaKey(user.id))) return { error: "Too many attempts. Try again later." };
  const raw = randomToken();
  const secret = await getAuthSecret();
  let codeHash: string | null = null;
  if (method === "email" || user.mfaRequired) {
    const code = randomNumericCode(6);
    codeHash = tokenHash(secret, code);
    if (!(await sendCode(user.email, code))) return { error: CODE_NOT_SENT };
  }
  const db = (await getDb());
  await db.delete(loginChallenges).where(eq(loginChallenges.userId, user.id));
  await db.insert(loginChallenges).values({
    id: crypto.randomUUID(),
    userId: user.id,
    tokenHash: tokenHash(secret, raw),
    codeHash,
    expiresAt: sql`UTC_TIMESTAMP(3) + INTERVAL ${sql.raw(String(MFA_MINUTES))} MINUTE`,
    createdAt: sql`UTC_TIMESTAMP(3)`,
    attempts: 0,
  });
  const jar = await cookies();
  jar.set(MFA_COOKIE, raw, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MFA_MINUTES * 60,
  });
  redirect(`/login?next=${encodeURIComponent(next)}`);
}

function clearMfaCookie(jar: Awaited<ReturnType<typeof cookies>>): void {
  jar.set(MFA_COOKIE, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 0 });
}

export async function mfaAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const blocked = await assertSameOrigin();
  if (blocked) return { error: blocked };
  const meta = await requestMeta();
  const ipKey = `mfa:ip:${meta.ip || "unknown"}`;
  if (await isLocked(ipKey)) return { error: "Too many attempts. Try again later." };
  const jar = await cookies();
  const raw = jar.get(MFA_COOKIE)?.value;
  if (!raw) return { error: "That sign-in challenge expired. Start again." };
  const secret = await getAuthSecret();
  const db = (await getDb());
  const [row] = await db
    .select({ challenge: loginChallenges, user: users })
    .from(loginChallenges)
    .innerJoin(users, eq(users.id, loginChallenges.userId))
    .where(and(eq(loginChallenges.tokenHash, tokenHash(secret, raw)), sql`${loginChallenges.expiresAt} > UTC_TIMESTAMP(3)`))
    .limit(1);
  if (!row) return { error: "That sign-in challenge expired. Start again." };
  if (await isLocked(mfaKey(row.user.id))) return { error: "Too many attempts. Try again later." };
  // Counted before the code is checked, so parallel guesses cannot share one attempt.
  const [claim] = await db
    .update(loginChallenges)
    .set({ attempts: sql`${loginChallenges.attempts} + 1` })
    .where(and(eq(loginChallenges.id, row.challenge.id), lt(loginChallenges.attempts, MFA_MAX_ATTEMPTS)));
  if (claim.affectedRows !== 1) {
    await db.delete(loginChallenges).where(eq(loginChallenges.id, row.challenge.id));
    clearMfaCookie(jar);
    return { error: "Too many incorrect codes. Sign in again." };
  }
  const code = String(formData.get("code") || "");
  const backup = String(formData.get("backup") || "");
  let passed = false;
  if (row.user.mfaMethod === "totp" && !row.user.mfaRequired) {
    passed = backup.trim() ? await spendBackupCode(row.user.id, backup) : await spendTotp(row.user, code);
  } else if (row.challenge.codeHash && timingSafeEqualHex(row.challenge.codeHash, tokenHash(secret, code.replace(/\s/g, "")))) {
    passed = true;
  }
  if (!passed) {
    await rateLimit(mfaKey(row.user.id), "mfa");
    await rateLimit(ipKey, "mfa");
    await audit({ action: "mfa_failure", userId: row.user.id, ip: meta.ip, userAgent: meta.userAgent });
    return { error: "That code is incorrect." };
  }
  await db.delete(loginChallenges).where(eq(loginChallenges.id, row.challenge.id));
  await clearRateLimit(mfaKey(row.user.id));
  clearMfaCookie(jar);
  await audit({ action: "mfa_success", userId: row.user.id, ip: meta.ip, userAgent: meta.userAgent });
  const next = safeNext(String(formData.get("next") || ""));
  await finishLogin(row.user.id, meta, next);
  return { error: "Sign-in could not finish." };
}

export async function resendMfaAction(): Promise<ActionState> {
  const blocked = await assertSameOrigin();
  if (blocked) return { error: blocked };
  const meta = await requestMeta();
  const limited = await rateLimit(`resend:mfa:${meta.ip || "unknown"}`, "resend");
  if (!limited.ok) return { error: limited.message };
  const jar = await cookies();
  const raw = jar.get(MFA_COOKIE)?.value;
  if (!raw) return { error: "Start the sign-in again." };
  const secret = await getAuthSecret();
  const db = (await getDb());
  const [row] = await db
    .select({ challenge: loginChallenges, user: users })
    .from(loginChallenges)
    .innerJoin(users, eq(users.id, loginChallenges.userId))
    .where(and(eq(loginChallenges.tokenHash, tokenHash(secret, raw)), sql`${loginChallenges.expiresAt} > UTC_TIMESTAMP(3)`))
    .limit(1);
  if (!row || !row.challenge.codeHash) return { error: "Start the sign-in again." };
  const code = randomNumericCode(6);
  await db.update(loginChallenges).set({
    codeHash: tokenHash(secret, code),
    expiresAt: sql`UTC_TIMESTAMP(3) + INTERVAL ${sql.raw(String(MFA_MINUTES))} MINUTE`,
  }).where(eq(loginChallenges.id, row.challenge.id));
  if (!(await sendCode(row.user.email, code))) return { error: CODE_NOT_SENT };
  return { ok: "A new code is on its way." };
}

export async function signupAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const blocked = await assertSameOrigin();
  if (blocked) return { error: blocked };
  if (String(formData.get("company_website") || "").trim()) return { ok: "Check your email for a confirmation link." };
  const email = normalizeEmail(String(formData.get("email") || ""));
  const password = String(formData.get("password") || "");
  const confirm = String(formData.get("confirm") || "");
  if (!email) return { error: "Enter a valid email address." };
  const meta = await requestMeta();
  const limited = await rateLimit(`register:ip:${meta.ip || "unknown"}`, "register");
  if (!limited.ok) return { error: limited.message };
  if (formData.get("accept_terms") !== "on") return { error: "Agree to the Terms and Privacy Policy to create an account." };
  // Every check below runs whether or not the address has an account. An error that only a new
  // address could trigger would tell a stranger which addresses are registered.
  const existing = await findUserByEmail(email);
  const pending = existing && !existing.emailVerifiedAt ? existing : null;
  const username = await usernameAvailable(String(formData.get("username") || ""), pending?.id);
  const assessment = assessPassword(password, { username: username.ok ? username.value : String(formData.get("username") || ""), email });
  if (!assessment.ok) return { error: assessment.reasons[0] };
  if (password !== confirm) return { error: "Those passwords don't match." };
  if (!username.ok) return { error: usernameMessage(username.reason) };
  const passwordHash = await hashPassword(password);
  const sent = { ok: "Check your email for a confirmation link." };
  const unsent = { error: "We could not send the confirmation email. Try again in a few minutes." };

  if (existing && !pending) {
    const mailed = await trySendMail("account-exists", {
      to: email,
      subject: "NerdCard account",
      text: `An account already uses this email. Sign in at ${appUrl()}/login or reset the password.`,
    });
    return mailed ? sent : unsent;
  }

  const now = sql`UTC_TIMESTAMP(3)`;
  if (pending) {
    // Two people may have typed this address, and nobody has proved the inbox is theirs. Keeping either
    // password would let one of them into the account the other confirms. Whoever opens the link sets it.
    await (await getDb())
      .update(users)
      .set({ passwordHash: null, updatedAt: now })
      .where(and(eq(users.id, pending.id), isNull(users.emailVerifiedAt)));
    await revokeTokens(pending.id, "email_verify");
    await audit({ action: "register_again", userId: pending.id, ip: meta.ip, userAgent: meta.userAgent });
    return (await sendFinishSignup(pending.id, email)) ? sent : unsent;
  }

  const id = crypto.randomUUID();
  try {
    await (await getDb()).insert(users).values({
      id,
      email,
      username: username.value,
      passwordHash,
      role: "user",
      status: "active",
      displayName: "",
      publicProfile: true,
      mfaRequired: false,
      termsAcceptedAt: now,
      termsVersion: TERMS_VERSION,
      createdAt: now,
      updatedAt: now,
    });
  } catch (error) {
    const key = duplicateKey(error);
    if (key === "username") return { error: usernameMessage("taken") };
    if (key === "email") return sent;
    throw error;
  }
  const { ensureDefaultCard } = await import("@/lib/cards");
  const created = await findUserById(id);
  if (created) await ensureDefaultCard(created);
  await audit({ action: "register", userId: id, ip: meta.ip, userAgent: meta.userAgent });
  return (await sendVerification(id, email, "Welcome to NerdCard. Confirm your email:")) ? sent : unsent;
}

async function sendVerification(userId: string, email: string, intro: string): Promise<boolean> {
  const raw = await issueToken({ userId, purpose: "email_verify", hours: VERIFY_HOURS });
  return trySendMail("verify-email", {
    to: email,
    subject: "Confirm your NerdCard email",
    text: `${intro}\n\n${verifyLink(raw)}\n\nThis link expires in 24 hours. If you did not sign up, ignore this email.`,
  });
}

/** Confirms the address and sets the password in one step, for an account that has no password yet. */
async function sendFinishSignup(userId: string, email: string): Promise<boolean> {
  const raw = await issueToken({ userId, purpose: "password_reset", hours: VERIFY_HOURS });
  return trySendMail("finish-signup", {
    to: email,
    subject: "Finish creating your NerdCard",
    text: `This email was used to sign up more than once. Choose your password to finish:\n\n${resetLink(raw)}\n\nThis link expires in 24 hours. If you did not sign up, ignore this email.`,
  });
}

export async function resendVerificationAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const blocked = await assertSameOrigin();
  if (blocked) return { error: blocked };
  const email = normalizeEmail(String(formData.get("email") || ""));
  const meta = await requestMeta();
  const limited = await rateLimit(`resend:verify:${meta.ip || email || "unknown"}`, "resend");
  if (!limited.ok) return { error: limited.message };
  const generic = { ok: "If an unverified account exists, a new link is on its way." };
  if (!email) return generic;
  const user = await findUserByEmail(email);
  if (!user || user.emailVerifiedAt) return generic;
  if (user.passwordHash) await sendVerification(user.id, email, "Confirm your email:");
  else await sendFinishSignup(user.id, email);
  return generic;
}

export async function verifyEmailAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const blocked = await assertSameOrigin();
  if (blocked) return { error: blocked };
  const consumed = await consumeToken(String(formData.get("token") || ""), "email_verify");
  if (!consumed) return { error: "That confirmation link is invalid or expired." };
  await (await getDb()).update(users).set({ emailVerifiedAt: sql`UTC_TIMESTAMP(3)`, updatedAt: sql`UTC_TIMESTAMP(3)` }).where(eq(users.id, consumed.userId));
  await audit({ action: "email_verified", userId: consumed.userId });
  return { ok: "Email confirmed. You can sign in." };
}

export async function forgotPasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const blocked = await assertSameOrigin();
  if (blocked) return { error: blocked };
  const email = normalizeEmail(String(formData.get("email") || ""));
  const meta = await requestMeta();
  const limited = await rateLimit(`reset:ip:${meta.ip || "unknown"}`, "reset");
  if (!limited.ok) return { error: limited.message };
  const generic = { ok: "If an account exists, a reset link is on its way." };
  if (!email) return generic;
  const user = await findUserByEmail(email);
  if (!user || user.status !== "active") return generic;
  const raw = await issueToken({ userId: user.id, purpose: "password_reset", hours: RESET_HOURS });
  await trySendMail("password-reset", {
    to: email,
    subject: "Reset your NerdCard password",
    text: `Reset your password:\n\n${resetLink(raw)}\n\nThis link expires in 1 hour.`,
  });
  await audit({ action: "password_reset_request", userId: user.id, ip: meta.ip, userAgent: meta.userAgent });
  return generic;
}

export async function resetPasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const blocked = await assertSameOrigin();
  if (blocked) return { error: blocked };
  const password = String(formData.get("password") || "");
  const confirm = String(formData.get("confirm") || "");
  const token = String(formData.get("token") || "");
  const assessment = assessPassword(password);
  if (!assessment.ok) return { error: assessment.reasons[0] };
  if (password !== confirm) return { error: "Those passwords don't match." };
  const consumed = await consumeToken(token, "password_reset");
  if (!consumed) return { error: "That reset link is invalid or expired." };
  const meta = await requestMeta();
  await (await getDb()).update(users).set({
    passwordHash: await hashPassword(password),
    // The link was opened from this inbox, which is the same proof a confirmation link gives.
    emailVerifiedAt: sql`COALESCE(${users.emailVerifiedAt}, UTC_TIMESTAMP(3))`,
    updatedAt: sql`UTC_TIMESTAMP(3)`,
  }).where(eq(users.id, consumed.userId));
  await revokeAllSessions(consumed.userId);
  const [user] = await (await getDb()).select().from(users).where(eq(users.id, consumed.userId)).limit(1);
  if (user) await clearRateLimit(loginKey(user.email));
  if (user) await notify(user, "Your NerdCard password changed", ["Your password was just set. If this was not you, contact support."]);
  await audit({ action: "password_reset_complete", userId: consumed.userId, ip: meta.ip, userAgent: meta.userAgent });
  return { ok: "Password saved. You can sign in." };
}

export async function logoutAction(): Promise<void> {
  const blocked = await assertSameOrigin();
  if (blocked) redirect("/login");
  const session = await getSession();
  if (session) {
    await revokeSession(session.session.id);
    const meta = await requestMeta();
    await audit({ action: "logout", userId: session.user.id, ip: meta.ip, userAgent: meta.userAgent });
  }
  await clearSessionCookie();
  redirect("/");
}

export async function logoutOthersAction(): Promise<ActionState> {
  const blocked = await assertSameOrigin();
  if (blocked) return { error: blocked };
  const session = await getSession();
  if (!session) redirect("/login?next=/dashboard/security");
  await revokeAllSessions(session.user.id, session.session.id);
  const meta = await requestMeta();
  await audit({ action: "session_revoked", userId: session.user.id, actorId: session.user.id, ip: meta.ip, userAgent: meta.userAgent, metadata: { scope: "others" } });
  return { ok: "Other sessions are signed out." };
}

export async function revokeSessionAction(formData: FormData): Promise<void> {
  const blocked = await assertSameOrigin();
  const session = await getSession();
  if (blocked || !session) redirect("/login?next=/dashboard/security");
  const id = String(formData.get("session") || "");
  const revoked = await revokeOwnSession(session.user.id, id);
  if (revoked) {
    const meta = await requestMeta();
    await audit({ action: "session_revoked", userId: session.user.id, actorId: session.user.id, ip: meta.ip, userAgent: meta.userAgent, metadata: { scope: "one" } });
  }
  redirect(withNotice("/dashboard/security", revoked ? "Session signed out" : "That session was already signed out"));
}
