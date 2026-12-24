"use server";

import { redirect } from "next/navigation";
import { eq, sql } from "drizzle-orm";
import type { ActionState } from "@/lib/action-state";
import { countActiveAdmins, duplicateKey, findUserById, findUserByUsername, keepingAnAdmin, usernameAvailable } from "@/lib/accounts";
import { audit } from "@/lib/audit";
import { cancelAllSubscriptions, stopPayments, updateCustomerEmail } from "@/lib/billing";
import { personasToDelete } from "@/lib/card-policy";
import { ensureDefaultCard, listCards, personaLabel, reconcileUserCards, saveAccountEdit, setCardBlocked, storedPlan } from "@/lib/cards";
import { isRole, INVITE_HOURS } from "@/lib/constants";
import { getDb } from "@/lib/db";
import { normalizeEmail } from "@/lib/email-address";
import { assertSameOrigin, requestMeta } from "@/lib/http";
import { SUPPORT_EMAIL } from "@/lib/legal";
import { trySendMail } from "@/lib/mail";
import { withNotice, type NoticeText } from "@/lib/notices";
import { notify } from "@/lib/notify";
import { cardLimit, isPlanId } from "@/lib/plan";
import { backupCodes, reservedUsernames, subscriptions, users } from "@/lib/schema";
import { getSession, revokeAllSessions } from "@/lib/session";
import { issueToken, resetLink } from "@/lib/tokens";
import { appUrl } from "@/lib/time";
import { usernameMessage, validateUsernameFormat } from "@/lib/username";

const LAST_ADMIN = "The directory needs at least one active admin.";

const NOT_STOPPED: NoticeText = "Disabled, but Stripe did not confirm that the subscription was canceled. Press Cancel subscription to try again.";

async function admin() {
  const blocked = await assertSameOrigin();
  if (blocked) return { error: blocked, session: null };
  const session = await getSession();
  if (!session) redirect("/login?next=/admin");
  if (session.user.role !== "admin") redirect("/dashboard");
  return { error: null, session };
}

function takenMessage(error: unknown): string | null {
  const key = duplicateKey(error);
  if (key === "email") return "Another account already uses that email.";
  return key === "username" ? usernameMessage("taken") : null;
}

async function sendInvite(userId: string, email: string, username: string): Promise<boolean> {
  const raw = await issueToken({ userId, purpose: "password_reset", hours: INVITE_HOURS });
  return trySendMail("invite", {
    to: email,
    subject: "Set your NerdCard password",
    text: `An administrator set up the NerdCard account ${username} for this address. Set a password:\n\n${resetLink(raw)}\n\nThis link expires in ${INVITE_HOURS} hours.`,
  });
}

export async function createUserAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await admin();
  if (gate.error || !gate.session) return { error: gate.error || "Forbidden." };
  const email = normalizeEmail(String(formData.get("email") || ""));
  const username = await usernameAvailable(String(formData.get("username") || ""));
  const role = String(formData.get("role") || "user");
  if (!email) return { error: "Enter a valid email address." };
  if (!username.ok) return { error: usernameMessage(username.reason) };
  if (!isRole(role)) return { error: "Choose a valid role." };
  const id = crypto.randomUUID();
  const meta = await requestMeta();
  try {
    await (await getDb()).insert(users).values({
      id,
      email,
      emailVerifiedAt: sql`UTC_TIMESTAMP(3)`,
      username: username.value,
      role,
      status: "active",
      publicProfile: true,
      mfaRequired: false,
      createdAt: sql`UTC_TIMESTAMP(3)`,
      updatedAt: sql`UTC_TIMESTAMP(3)`,
    });
  } catch (error) {
    const taken = takenMessage(error);
    if (taken) return { error: taken };
    throw error;
  }
  const created = await findUserById(id);
  if (created) await ensureDefaultCard(created);
  const invited = await sendInvite(id, email, username.value);
  await audit({
    action: "admin_user_create",
    userId: id,
    actorId: gate.session.user.id,
    ip: meta.ip,
    userAgent: meta.userAgent,
    metadata: { role, username: username.value },
  });
  redirect(withNotice(`/admin/users/${id}`, invited ? "Invite sent" : "Account created, but the invite email failed. Use Force password reset to send another."));
}

export async function updateUserAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await admin();
  if (gate.error || !gate.session) return { error: gate.error || "Forbidden." };
  const id = String(formData.get("id") || "");
  const target = await findUserById(id);
  if (!target) return { error: "User not found." };
  const email = normalizeEmail(String(formData.get("email") || ""));
  const username = await usernameAvailable(String(formData.get("username") || ""), id);
  const role = String(formData.get("role") || "");
  const status = String(formData.get("status") || "");
  if (!email) return { error: "Enter a valid email address." };
  if (!username.ok) return { error: usernameMessage(username.reason) };
  if (!isRole(role) || (status !== "active" && status !== "disabled")) return { error: "Check the form and try again." };
  const choice = String(formData.get("plan_override") || "standard");
  if (choice !== "standard" && choice !== "pro" && choice !== "ultra") return { error: "Choose a subscription." };
  const current = await storedPlan(id);
  const nextOverride = choice === "standard" ? null : choice;
  const allowance = cardLimit(nextOverride ?? current.legitimate);
  const changing = nextOverride !== current.override;
  const owned = await listCards(id);
  const extras = changing ? personasToDelete(
    owned.map((card) => ({
      id: card.id,
      name: personaLabel(card, target.username),
      isDefault: card.isDefault,
      createdAt: card.createdAt,
    })),
    allowance,
  ) : [];
  if (extras.length && formData.get("confirm_delete") !== "yes") {
    return { error: "Confirm deleting the extra personas before saving this subscription." };
  }
  const emailChanged = email !== target.email;
  let deleted: { id: string; name: string }[] | null;
  try {
    deleted = await saveAccountEdit(target, {
      account: { email, username: username.value, role, status, planOverride: nextOverride },
      names: {
        firstName: String(formData.get("first_name") || "").trim().slice(0, 80),
        lastName: String(formData.get("last_name") || "").trim().slice(0, 80),
        displayName: String(formData.get("display_name") || "").trim().slice(0, 120),
      },
      emailChanged,
      allowance: changing ? allowance : null,
    });
  } catch (error) {
    const taken = takenMessage(error);
    if (taken) return { error: taken };
    throw error;
  }
  if (!deleted) return { error: LAST_ADMIN };
  const meta = await requestMeta();
  if (role !== target.role || status !== target.status || emailChanged) {
    await revokeAllSessions(id);
  }
  let saved: NoticeText = "User saved";
  if (emailChanged) {
    await updateCustomerEmail(id, email);
    // The old address may be a stranger's, after a typing mistake. It does not learn the new one.
    await notify(target, "The email of your NerdCard account changed", ["An administrator changed the sign-in email of your account. This address does not open it anymore.", `If you did not ask for this, write to ${SUPPORT_EMAIL}.`]);
    if (target.passwordHash) {
      await notify({ email }, "This is now your NerdCard sign-in email", [`An administrator changed the sign-in email of the account ${username.value} to this address. Your password stays the same.`, `If you do not know this account, write to ${SUPPORT_EMAIL}.`]);
    } else if (status === "active") {
      saved = (await sendInvite(id, email, username.value))
        ? "User saved. A link to set a password went to the new address."
        : "User saved, but the email to the new address failed. Use Force password reset to send another.";
    }
  }
  const stopped = status === "disabled" && target.status !== "disabled" ? await stopPayments(id) : true;
  await audit({
    action: "admin_user_update",
    userId: id,
    actorId: gate.session.user.id,
    ip: meta.ip,
    userAgent: meta.userAgent,
    metadata: { role, status, username: username.value, ...(username.value === target.username ? {} : { previousUsername: target.username }), ...(emailChanged ? { emailChanged: true } : {}), planOverride: nextOverride ?? "standard", deletedPersonas: deleted.map((persona) => persona.name), ...(stopped ? {} : { subscriptionStillRunning: true }) },
  });
  redirect(withNotice(`/admin/users/${id}`, stopped ? saved : NOT_STOPPED));
}

async function loadTarget(id: string) {
  const gate = await admin();
  if (gate.error || !gate.session) return { error: gate.error || "Forbidden.", session: null, target: null };
  const target = await findUserById(id);
  if (!target) return { error: "User not found.", session: gate.session, target: null };
  return { error: null, session: gate.session, target };
}

export async function disableUserAction(formData: FormData): Promise<void> {
  const id = String(formData.get("id") || "");
  const { error, session, target } = await loadTarget(id);
  if (error || !session || !target) redirect(withNotice(`/admin/users/${id}`, "Could not update"));
  // The button says which state it wants. Switching to the other one would undo a double click.
  const next = formData.get("status") === "active" ? "active" : "disabled";
  if (target.status === next) redirect(withNotice(`/admin/users/${id}`, "Status updated"));
  const values = { status: next, updatedAt: sql`UTC_TIMESTAMP(3)` };
  if (next === "active") await (await getDb()).update(users).set(values).where(eq(users.id, id));
  else if (!(await keepingAnAdmin(id, (tx) => tx.update(users).set(values).where(eq(users.id, id)))).ok) {
    redirect(withNotice(`/admin/users/${id}`, "Keep one active admin"));
  }
  if (next === "disabled") await revokeAllSessions(id);
  // The account is disabled first. Stripe being down must not keep someone in who has to be out.
  const stopped = next === "disabled" ? await stopPayments(id) : true;
  const meta = await requestMeta();
  await audit({ action: "admin_user_update", userId: id, actorId: session.user.id, ip: meta.ip, userAgent: meta.userAgent, metadata: { status: next, ...(stopped ? {} : { subscriptionStillRunning: true }) } });
  redirect(withNotice(`/admin/users/${id}`, stopped ? "Status updated" : NOT_STOPPED));
}

/** Turns off one card and leaves the account alone. Its link, QR code, and photo stop working until an admin enables it. */
export async function blockCardAction(formData: FormData): Promise<void> {
  const id = String(formData.get("id") || "");
  const block = formData.get("blocked") === "1";
  const { error, session, target } = await loadTarget(id);
  if (error || !session || !target) redirect(withNotice(`/admin/users/${id}`, "Could not update"));
  const card = await setCardBlocked(id, String(formData.get("card") || ""), block);
  if (card) {
    const name = personaLabel(card, target.username);
    const meta = await requestMeta();
    await audit({ action: block ? "admin_card_disable" : "admin_card_enable", userId: id, actorId: session.user.id, ip: meta.ip, userAgent: meta.userAgent, metadata: { card: card.slug } });
    await notify(target, block ? "Your NerdCard card was turned off" : "Your NerdCard card is on again", block
      ? [
          `NerdCard turned off your card "${name}". Its link and QR code do not open.`,
          `This happens when a card breaks the Acceptable Use rules: ${appUrl()}/acceptable-use`,
          `You can still sign in and edit it. When it is fixed, or if this is a mistake, write to ${SUPPORT_EMAIL}.`,
        ]
      : [`Your card "${name}" is on again, and its link and QR code work.`]);
  }
  redirect(withNotice(`/admin/users/${id}`, block ? "Card disabled" : "Card enabled"));
}

/** For a disabled account that still has a subscription, because Stripe did not answer or because it was disabled before this existed. */
export async function stopPaymentsAction(formData: FormData): Promise<void> {
  const id = String(formData.get("id") || "");
  const { error, session, target } = await loadTarget(id);
  if (error || !session || !target || target.status !== "disabled") redirect(withNotice(`/admin/users/${id}`, "Could not update"));
  if (!(await stopPayments(id))) redirect(withNotice(`/admin/users/${id}`, NOT_STOPPED));
  const meta = await requestMeta();
  await audit({ action: "admin_user_update", userId: id, actorId: session.user.id, ip: meta.ip, userAgent: meta.userAgent, metadata: { subscriptionCanceled: true } });
  redirect(withNotice(`/admin/users/${id}`, "Subscription canceled"));
}

export async function forceResetAction(formData: FormData): Promise<void> {
  const id = String(formData.get("id") || "");
  const { error, session, target } = await loadTarget(id);
  if (error || !session || !target) redirect("/admin/users");
  await (await getDb()).update(users).set({ passwordHash: null, updatedAt: sql`UTC_TIMESTAMP(3)` }).where(eq(users.id, id));
  await revokeAllSessions(id);
  const raw = await issueToken({ userId: id, purpose: "password_reset", hours: INVITE_HOURS });
  const mailed = await trySendMail("forced-reset", {
    to: target.email,
    subject: "Reset your NerdCard password",
    text: `An administrator reset your password. Choose a new one:\n\n${resetLink(raw)}\n\nThis link expires in 72 hours.`,
  });
  const meta = await requestMeta();
  await audit({ action: "admin_user_update", userId: id, actorId: session.user.id, ip: meta.ip, userAgent: meta.userAgent, metadata: { forceReset: true } });
  redirect(withNotice(`/admin/users/${id}`, mailed ? "Reset email sent" : "Password cleared, but the email failed. Try again."));
}

export async function clearMfaAction(formData: FormData): Promise<void> {
  const id = String(formData.get("id") || "");
  const { error, session, target } = await loadTarget(id);
  if (error || !session || !target) redirect("/admin/users");
  if (target.mfaRequired) redirect(withNotice(`/admin/users/${id}`, "Email MFA is required"));
  await (await getDb()).update(users).set({
    mfaMethod: null,
    totpSecretEnc: null,
    totpPendingEnc: null,
    totpLastStep: null,
    updatedAt: sql`UTC_TIMESTAMP(3)`,
  }).where(eq(users.id, id));
  await (await getDb()).delete(backupCodes).where(eq(backupCodes.userId, id));
  await revokeAllSessions(id);
  const meta = await requestMeta();
  await audit({ action: "admin_mfa_reset", userId: id, actorId: session.user.id, ip: meta.ip, userAgent: meta.userAgent });
  redirect(withNotice(`/admin/users/${id}`, "MFA cleared"));
}

export async function verifyUserAction(formData: FormData): Promise<void> {
  const id = String(formData.get("id") || "");
  const { session, target } = await loadTarget(id);
  if (!session || !target) redirect("/admin/users");
  await (await getDb()).update(users).set({ emailVerifiedAt: sql`UTC_TIMESTAMP(3)`, updatedAt: sql`UTC_TIMESTAMP(3)` }).where(eq(users.id, id));
  const meta = await requestMeta();
  await audit({ action: "admin_user_update", userId: id, actorId: session.user.id, ip: meta.ip, userAgent: meta.userAgent, metadata: { emailVerified: true } });
  redirect(withNotice(`/admin/users/${id}`, "Email marked verified"));
}

export async function revokeUserSessionsAction(formData: FormData): Promise<void> {
  const id = String(formData.get("id") || "");
  const { session, target } = await loadTarget(id);
  if (!session || !target) redirect("/admin/users");
  await revokeAllSessions(id);
  const meta = await requestMeta();
  await audit({ action: "admin_sessions_revoked", userId: id, actorId: session.user.id, ip: meta.ip, userAgent: meta.userAgent });
  redirect(withNotice(`/admin/users/${id}`, "Sessions revoked"));
}

export async function deleteUserAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await admin();
  if (gate.error || !gate.session) return { error: gate.error || "Forbidden." };
  const id = String(formData.get("id") || "");
  const target = await findUserById(id);
  if (!target) return { error: "User not found." };
  if (target.id === gate.session.user.id) return { error: "You can't delete your own account here." };
  if (String(formData.get("confirm") || "") !== target.username) return { error: "Type the username to confirm." };
  if (target.role === "admin" && target.status === "active" && (await countActiveAdmins(target.id)) < 1) return { error: LAST_ADMIN };
  if (!(await cancelAllSubscriptions(id))) {
    return { error: "Stripe did not confirm that the subscription was canceled, so the user was not deleted. Try again in a few minutes." };
  }
  if (!(await keepingAnAdmin(id, (tx) => tx.delete(users).where(eq(users.id, id)))).ok) return { error: LAST_ADMIN };
  const meta = await requestMeta();
  await audit({ action: "admin_user_delete", userId: id, actorId: gate.session.user.id, ip: meta.ip, userAgent: meta.userAgent, metadata: { username: target.username } });
  redirect(withNotice("/admin/users", "User deleted"));
}

export async function addReservedAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await admin();
  if (gate.error || !gate.session) return { error: gate.error || "Forbidden." };
  const format = validateUsernameFormat(String(formData.get("name") || ""));
  if (!format.ok && format.reason === "invalid") return { error: "That name is not a valid username." };
  const name = String(formData.get("name") || "").trim().toLowerCase();
  if (!/^[a-z0-9](?:[a-z0-9-]{1,28}[a-z0-9])$/.test(name) || name.includes("--")) {
    return { error: "That name is not a valid username." };
  }
  await (await getDb()).insert(reservedUsernames).values({
    name,
    reason: String(formData.get("reason") || "Reserved by an admin").slice(0, 255),
    isSystem: 0,
    // Reserving someone's earlier username also stops them from taking it back.
  }).onDuplicateKeyUpdate({ set: { reason: String(formData.get("reason") || "Reserved by an admin").slice(0, 255), userId: null } });
  const meta = await requestMeta();
  await audit({ action: "admin_reserved_add", actorId: gate.session.user.id, ip: meta.ip, userAgent: meta.userAgent, metadata: { name } });
  const inUse = Boolean(await findUserByUsername(name));
  redirect(withNotice("/admin/reserved", inUse ? "Name reserved. A user already has it and keeps it until they change it." : "Name reserved"));
}

export async function removeReservedAction(formData: FormData): Promise<void> {
  const gate = await admin();
  if (!gate.session) return;
  const name = String(formData.get("name") || "");
  const [row] = await (await getDb()).select().from(reservedUsernames).where(eq(reservedUsernames.name, name)).limit(1);
  if (!row || row.isSystem) redirect(withNotice("/admin/reserved", "Built-in names stay reserved"));
  await (await getDb()).delete(reservedUsernames).where(eq(reservedUsernames.name, name));
  const meta = await requestMeta();
  await audit({ action: "admin_reserved_remove", actorId: gate.session.user.id, ip: meta.ip, userAgent: meta.userAgent, metadata: { name } });
  redirect(withNotice("/admin/reserved", "Name released"));
}

export async function grantPlanAction(formData: FormData): Promise<void> {
  const gate = await admin();
  if (!gate.session) return;
  const id = String(formData.get("id") || "");
  const plan = String(formData.get("plan") || "");
  const target = await findUserById(id);
  if (!target) redirect("/admin/users");
  const compPlan = isPlanId(plan) && plan !== "free" ? plan : null;
  if (plan !== "none" && !isPlanId(plan)) redirect(withNotice(`/admin/users/${id}`, "Choose a plan"));
  const now = sql`UTC_TIMESTAMP(3)`;
  await (await getDb()).insert(subscriptions).values({
    userId: id,
    compPlan,
    stripePlan: "free",
    status: "none",
    updatedAt: now,
  }).onDuplicateKeyUpdate({ set: { compPlan, updatedAt: now } });
  await reconcileUserCards(id);
  const meta = await requestMeta();
  await audit({
    action: "admin_user_update",
    userId: id,
    actorId: gate.session.user.id,
    ip: meta.ip,
    userAgent: meta.userAgent,
    metadata: { compPlan: compPlan ?? "none" },
  });
  redirect(withNotice(`/admin/users/${id}`, "Plan updated"));
}
