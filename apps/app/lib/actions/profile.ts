"use server";

import { redirect } from "next/navigation";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import type { ActionState } from "@/lib/action-state";
import { countActiveAdmins, duplicateKey, keepingAnAdmin, swapUsername, usernameAvailable } from "@/lib/accounts";
import { audit } from "@/lib/audit";
import { accentOf, VERIFY_HOURS } from "@/lib/constants";
import { updateCustomerEmail } from "@/lib/billing";
import { getDb } from "@/lib/db";
import { normalizeEmail } from "@/lib/email-address";
import { assertSameOrigin, requestMeta } from "@/lib/http";
import { imageKind } from "@/lib/images";
import { SUPPORT_EMAIL } from "@/lib/legal";
import { trySendMail } from "@/lib/mail";
import { notify } from "@/lib/notify";
import { assessPassword } from "@/lib/password-policy";
import { hashPassword, verifyPassword } from "@/lib/password";
import { rateLimit } from "@/lib/rate-limit";
import { editableCard, removeCardImage, removeCardLogo, saveCardImage, saveCardLogo, saveCardProfile, selectCard } from "@/lib/cards";
import { withNotice } from "@/lib/notices";
import { users, type AddressValue, type PhoneValue, type WebsiteValue } from "@/lib/schema";
import { getSession, revokeAllSessions } from "@/lib/session";
import { SOCIALS, validHttpUrl } from "@/lib/socials";
import { consumeToken, issueToken, revokeTokens } from "@/lib/tokens";
import { usernameMessage } from "@/lib/username";

async function authed() {
  const blocked = await assertSameOrigin();
  if (blocked) return { error: blocked as string, session: null };
  const session = await getSession();
  if (!session) redirect("/login?next=/dashboard/profile");
  return { error: null, session };
}

const phoneSchema = z.object({
  label: z.string().trim().max(40).optional().default(""),
  number: z.string().trim().max(40),
});
const siteSchema = z.object({
  label: z.string().trim().max(40).optional().default(""),
  url: z.string().trim().max(300),
});

function readJson<T>(raw: FormDataEntryValue | null, schema: z.ZodType<T[]>): T[] | null {
  if (typeof raw !== "string" || !raw.trim()) return [];
  try {
    const parsed = schema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export async function updateProfileAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await authed();
  if (gate.error || !gate.session) return { error: gate.error || "Sign in required." };
  const user = gate.session.user;
  const owned = await editableCard(user, String(formData.get("card") || ""));
  if (!owned.ok) return { error: owned.error };
  const username = await usernameAvailable(String(formData.get("username") || ""), user.id);
  if (!username.ok) return { error: usernameMessage(username.reason) };
  const phones = readJson(formData.get("phones_json"), z.array(phoneSchema).max(6));
  const websites = readJson(formData.get("websites_json"), z.array(siteSchema).max(6));
  if (!phones || !websites) return { error: "Check the phone numbers and websites." };
  const cleanPhones: PhoneValue[] = [];
  const phoneRows = phones.length
    ? phones
    : [1, 2, 3].map((i) => ({ label: String(formData.get(`phone_label_${i}`) || ""), number: String(formData.get(`phone_${i}`) || "") }));
  for (const phone of phoneRows) {
    if (!phone.number.trim()) continue;
    if (!/^[0-9+().\-\s]{7,40}$/.test(phone.number.trim())) return { error: "Enter a valid phone number." };
    cleanPhones.push({ label: phone.label.trim() || "Mobile", number: phone.number.trim() });
  }
  const cleanSites: WebsiteValue[] = [];
  const siteRows = websites.length
    ? websites
    : [1, 2, 3].map((i) => ({ label: String(formData.get(`site_label_${i}`) || ""), url: String(formData.get(`site_${i}`) || "") }));
  for (const site of siteRows) {
    if (!site.url.trim()) continue;
    if (!validHttpUrl(site.url.trim())) return { error: "Websites need an http or https link." };
    cleanSites.push({ label: site.label.trim() || "Website", url: site.url.trim() });
  }
  const socials: Record<string, string> = {};
  for (const social of SOCIALS) {
    const value = String(formData.get(`social_${social.id}`) || "").trim();
    if (!value) continue;
    if (!validHttpUrl(value, social.hosts)) return { error: `${social.label} needs a valid link.` };
    socials[social.id] = value;
  }
  const address: AddressValue = {
    street: String(formData.get("street") || "").trim().slice(0, 120),
    city: String(formData.get("city") || "").trim().slice(0, 80),
    region: String(formData.get("region") || "").trim().slice(0, 80),
    postalCode: String(formData.get("postal") || "").trim().slice(0, 20),
    country: String(formData.get("country") || "").trim().slice(0, 80),
  };
  const accent = String(formData.get("accent") || "cyan");
  // The username can fail on a name someone took a moment ago, so it is saved before the card.
  try {
    const renamed = await (await getDb()).transaction(async (tx) => {
      const result = await swapUsername(tx, user.id, username.value, "owner");
      if (result === "ok") {
        await tx.update(users).set({
          preferencesJson: { productEmail: formData.get("product_email") === "on" },
          updatedAt: sql`UTC_TIMESTAMP(3)`,
        }).where(eq(users.id, user.id));
      }
      return result;
    });
    if (renamed === "limit") return { error: usernameMessage("limit") };
  } catch (error) {
    if (duplicateKey(error) === "username") return { error: usernameMessage("taken") };
    throw error;
  }
  await saveCardProfile(owned.card, {
    firstName: String(formData.get("first_name") || "").trim().slice(0, 80),
    lastName: String(formData.get("last_name") || "").trim().slice(0, 80),
    displayName: String(formData.get("display_name") || "").trim().slice(0, 120),
    pronouns: String(formData.get("pronouns") || "").trim().slice(0, 40),
    jobTitle: String(formData.get("job_title") || "").trim().slice(0, 120),
    company: String(formData.get("company") || "").trim().slice(0, 120),
    bio: String(formData.get("bio") || "").trim().slice(0, 600),
    location: String(formData.get("location") || "").trim().slice(0, 255),
    addressJson: address,
    phonesJson: cleanPhones,
    websitesJson: cleanSites,
    socialsJson: socials,
    cardThemeJson: { accent: accentOf(accent) },
    publicProfile: formData.get("public_profile") === "on",
    visibilityJson: {
      email: formData.get("vis_email") === "on",
      phone: formData.get("vis_phone") === "on",
      website: formData.get("vis_website") === "on",
      location: formData.get("vis_location") === "on",
      address: formData.get("vis_address") === "on",
      company: formData.get("vis_company") === "on",
      title: formData.get("vis_title") === "on",
      bio: formData.get("vis_bio") === "on",
      socials: formData.get("vis_socials") === "on",
      pronouns: formData.get("vis_pronouns") === "on",
    },
  });
  await selectCard(user.id, owned.card.id);
  const meta = await requestMeta();
  await audit({ action: "profile_update", userId: user.id, actorId: user.id, ip: meta.ip, userAgent: meta.userAgent });
  redirect(withNotice("/dashboard/profile", "Profile saved"));
}

export async function uploadAvatarAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await authed();
  if (gate.error || !gate.session) return { error: gate.error || "Sign in required." };
  const file = formData.get("avatar");
  if (!(file instanceof File)) return { error: "Choose an image." };
  const bytes = Buffer.from(await file.arrayBuffer());
  const mime = imageKind(bytes);
  if (!mime) return { error: "Use a JPEG, PNG, or WebP under 2 MB." };
  const owned = await editableCard(gate.session.user, String(formData.get("card") || ""));
  if (!owned.ok) return { error: owned.error };
  await saveCardImage(owned.card, mime, bytes);
  await selectCard(gate.session.user.id, owned.card.id);
  redirect(withNotice("/dashboard/profile", "Photo saved"));
}

export async function removeAvatarAction(formData: FormData): Promise<void> {
  const gate = await authed();
  if (!gate.session) return;
  const owned = await editableCard(gate.session.user, String(formData.get("card") || ""));
  if (!owned.ok) redirect(withNotice("/dashboard/profile", owned.error));
  await removeCardImage(owned.card);
  await selectCard(gate.session.user.id, owned.card.id);
  redirect(withNotice("/dashboard/profile", "Photo removed"));
}

export async function uploadLogoAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await authed();
  if (gate.error || !gate.session) return { error: gate.error || "Sign in required." };
  const file = formData.get("logo");
  if (!(file instanceof File)) return { error: "Choose an image." };
  const bytes = Buffer.from(await file.arrayBuffer());
  const mime = imageKind(bytes);
  if (!mime) return { error: "Use a JPEG, PNG, or WebP under 2 MB." };
  const owned = await editableCard(gate.session.user, String(formData.get("card") || ""));
  if (!owned.ok) return { error: owned.error };
  await saveCardLogo(owned.card, mime, bytes);
  await selectCard(gate.session.user.id, owned.card.id);
  redirect(withNotice("/dashboard/profile", "Logo saved"));
}

export async function removeLogoAction(formData: FormData): Promise<void> {
  const gate = await authed();
  if (!gate.session) return;
  const owned = await editableCard(gate.session.user, String(formData.get("card") || ""));
  if (!owned.ok) redirect(withNotice("/dashboard/profile", owned.error));
  await removeCardLogo(owned.card);
  await selectCard(gate.session.user.id, owned.card.id);
  redirect(withNotice("/dashboard/profile", "Logo removed"));
}

export async function changePasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await authed();
  if (gate.error || !gate.session) return { error: gate.error || "Sign in required." };
  const current = String(formData.get("current") || "");
  const password = String(formData.get("password") || "");
  const confirm = String(formData.get("confirm") || "");
  const user = gate.session.user;
  if (!(await verifyPassword(current, user.passwordHash))) return { error: "Current password is incorrect." };
  const assessment = assessPassword(password, { username: user.username, email: user.email });
  if (!assessment.ok) return { error: assessment.reasons[0] };
  if (password !== confirm) return { error: "Those passwords don't match." };
  await (await getDb()).update(users).set({ passwordHash: await hashPassword(password), updatedAt: sql`UTC_TIMESTAMP(3)` }).where(eq(users.id, user.id));
  await revokeAllSessions(user.id, gate.session.session.id);
  await notify(user, "Your NerdCard password changed", ["Your password was just changed. If this was not you, reset it immediately."]);
  const meta = await requestMeta();
  await audit({ action: "password_change", userId: user.id, actorId: user.id, ip: meta.ip, userAgent: meta.userAgent });
  return { ok: "Password updated. Other sessions were signed out." };
}

export async function changeEmailAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await authed();
  if (gate.error || !gate.session) return { error: gate.error || "Sign in required." };
  const user = gate.session.user;
  const email = normalizeEmail(String(formData.get("email") || ""));
  if (!email) return { error: "Enter a valid email address." };
  if (email === user.email) return { error: "That is already your email." };
  // Per account. It limits both password guesses and mail to addresses that are not the account's.
  const limited = await rateLimit(`email-change:${user.id}`, "reset");
  if (!limited.ok) return { error: limited.message };
  if (!(await verifyPassword(String(formData.get("current") || ""), user.passwordHash))) return { error: "Current password is incorrect." };
  const sent = { ok: `Check ${email} for a confirmation link. Your email stays the same until you open it.` };
  const taken = await (await getDb()).select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (taken.length) return sent;
  await (await getDb()).update(users).set({ pendingEmail: email, updatedAt: sql`UTC_TIMESTAMP(3)` }).where(eq(users.id, user.id));
  const raw = await issueToken({ userId: user.id, purpose: "email_change", hours: VERIFY_HOURS, payload: email });
  const link = `${(process.env.APP_URL || "http://127.0.0.1:3001").replace(/\/$/, "")}/dashboard/profile?emailToken=${encodeURIComponent(raw)}`;
  const mailed = await trySendMail("email-change", {
    to: email,
    subject: "Confirm your new NerdCard email",
    text: `Sign in and open this link to confirm ${email} for ${user.username}:\n\n${link}\n\nThis link expires in 24 hours.`,
  });
  if (!mailed) return { error: "We could not send the confirmation email. Try again in a few minutes." };
  const meta = await requestMeta();
  await audit({ action: "email_change_request", userId: user.id, ip: meta.ip, userAgent: meta.userAgent });
  return sent;
}

export async function confirmEmailChangeAction(formData: FormData): Promise<void> {
  const gate = await authed();
  if (gate.error || !gate.session) redirect("/login?next=/dashboard/profile");
  const consumed = await consumeToken(String(formData.get("token") || ""), "email_change");
  if (!consumed || consumed.userId !== gate.session.user.id || !consumed.payload) {
    redirect(withNotice("/dashboard/profile", "Link invalid or expired"));
  }
  const email = normalizeEmail(consumed.payload || "");
  if (!email) redirect(withNotice("/dashboard/profile", "Link invalid or expired"));
  const previous = gate.session.user.email;
  let taken = false;
  try {
    await (await getDb()).update(users).set({
      email,
      pendingEmail: null,
      emailVerifiedAt: sql`UTC_TIMESTAMP(3)`,
      updatedAt: sql`UTC_TIMESTAMP(3)`,
    }).where(eq(users.id, gate.session.user.id));
  } catch (error) {
    if (duplicateKey(error) !== "email") throw error;
    taken = true;
  }
  if (taken) redirect(withNotice("/dashboard/profile", "Another account now uses that email"));
  // A reset link that went to the old inbox must not open the account anymore.
  await revokeTokens(gate.session.user.id, "password_reset");
  await updateCustomerEmail(gate.session.user.id, email);
  await notify({ email: previous }, "Your NerdCard email changed", [`Your sign-in email is now ${email}.`, `If this was not you, contact support: ${SUPPORT_EMAIL}`]);
  await audit({ action: "email_change_complete", userId: gate.session.user.id });
  redirect(withNotice("/dashboard/profile", "Email updated"));
}

export async function deleteAccountAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await authed();
  if (gate.error || !gate.session) return { error: gate.error || "Sign in required." };
  const user = gate.session.user;
  if (String(formData.get("confirm") || "") !== user.username) return { error: "Type your username to confirm." };
  if (!(await verifyPassword(String(formData.get("current") || ""), user.passwordHash))) return { error: "Current password is incorrect." };
  if (user.role === "admin") {
    if ((await countActiveAdmins(user.id)) < 1) return { error: "Add another admin before deleting this account." };
  }
  const { cancelAllSubscriptions } = await import("@/lib/billing");
  if (!(await cancelAllSubscriptions(user.id))) {
    return { error: "We could not cancel your subscription with Stripe, so the account was not deleted. Try again in a few minutes." };
  }
  if (!(await keepingAnAdmin(user.id, (tx) => tx.delete(users).where(eq(users.id, user.id)))).ok) return { error: "Add another admin before deleting this account." };
  const meta = await requestMeta();
  await audit({ action: "account_deleted", userId: user.id, actorId: user.id, ip: meta.ip, userAgent: meta.userAgent });
  const { clearSessionCookie } = await import("@/lib/session");
  await clearSessionCookie();
  redirect(withNotice("/", "Account deleted"));
}
