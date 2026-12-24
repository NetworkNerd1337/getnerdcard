import { cookies } from "next/headers";
import { and, asc, eq, isNull, sql } from "drizzle-orm";
import { keepingAnAdmin, swapUsername } from "@/lib/accounts";
import { CARD_COOKIE } from "@/lib/constants";
import { idsToDeactivate, idsToReactivate, nextSlug, personasToDelete, slugifyCard, type CardSlot } from "@/lib/card-policy";
import { getDb, type Database } from "@/lib/db";
import type { NoticeText } from "@/lib/notices";
import { displayNameOf } from "@/lib/profile";
import { cardLimit, isPlanId, planWithOverride, type PlanId } from "@/lib/plan";
import {
  analyticsEvents,
  cardImages,
  cardLogos,
  cards,
  profileImages,
  emailTokens,
  subscriptions,
  users,
  type CardRow,
  type SubscriptionRow,
  type UserRow,
} from "@/lib/schema";

type Tx = Parameters<Parameters<Database["transaction"]>[0]>[0];
type Executor = Database | Tx;

export type AccountPlan = {
  plan: PlanId;
  legitimate: PlanId;
  override: PlanId | null;
  status: string;
  compPlan: PlanId | null;
  limit: number;
  cancelAtPeriodEnd: boolean;
  currentPeriodEnd: string | null;
  stripeCustomerId: string | null;
  stripeSubscriptionId: string | null;
  stripePriceId: string | null;
};

function slot(card: CardRow): CardSlot {
  return {
    id: card.id,
    isDefault: card.isDefault,
    updatedAt: card.updatedAt,
    status: card.status === "inactive" ? "inactive" : "active",
  };
}

function cardsOf(db: Executor, userId: string): Promise<CardRow[]> {
  return db
    .select()
    .from(cards)
    .where(eq(cards.userId, userId))
    .orderBy(sql`${cards.isDefault} DESC`, asc(cards.createdAt), asc(cards.id));
}

export async function listCards(userId: string): Promise<CardRow[]> {
  return cardsOf(await getDb(), userId);
}

/**
 * Serializes everything that counts a user's cards or changes which are active. Must be the first
 * statement in the transaction, so that later reads see what the previous holder committed.
 */
async function lockOwner(tx: Tx, userId: string): Promise<void> {
  await tx.select({ id: users.id }).from(users).where(eq(users.id, userId)).for("update");
}

export async function subscriptionRow(userId: string): Promise<SubscriptionRow | null> {
  const [row] = await (await getDb()).select().from(subscriptions).where(eq(subscriptions.userId, userId)).limit(1);
  return row ?? null;
}

async function planOf(db: Executor, userId: string): Promise<AccountPlan> {
  const [owner] = await db.select({ planOverride: users.planOverride }).from(users).where(eq(users.id, userId)).limit(1);
  const [row] = await db.select().from(subscriptions).where(eq(subscriptions.userId, userId)).limit(1);
  // A complimentary Free plan gives nothing. It counts as none.
  const compPlan = row?.compPlan && isPlanId(row.compPlan) && row.compPlan !== "free" ? row.compPlan : null;
  const stripePlan = row?.stripePlan && isPlanId(row.stripePlan) ? row.stripePlan : "free";
  const resolved = planWithOverride({ override: owner?.planOverride, compPlan, stripePlan, status: row?.status ?? "none" });
  return {
    plan: resolved.plan,
    legitimate: resolved.legitimate,
    override: resolved.override,
    status: row?.status ?? "none",
    compPlan,
    limit: cardLimit(resolved.plan),
    cancelAtPeriodEnd: Boolean(row?.cancelAtPeriodEnd),
    currentPeriodEnd: row?.currentPeriodEnd ?? null,
    stripeCustomerId: row?.stripeCustomerId ?? null,
    stripeSubscriptionId: row?.stripeSubscriptionId ?? null,
    stripePriceId: row?.stripePriceId ?? null,
  };
}

/** The plan as the database has it. Never calls Stripe. */
export async function storedPlan(userId: string): Promise<AccountPlan> {
  return planOf(await getDb(), userId);
}

/** The plan for a page view. Checks Stripe at most once every few minutes per user. */
export async function accountPlan(userId: string): Promise<AccountPlan> {
  const { refreshSubscription } = await import("@/lib/billing");
  await refreshSubscription(userId);
  return storedPlan(userId);
}

async function mirrorDefault(db: Executor, userId: string, card: CardRow): Promise<void> {
  await db.update(users).set({
    firstName: card.firstName,
    lastName: card.lastName,
    displayName: card.displayName,
    pronouns: card.pronouns,
    jobTitle: card.jobTitle,
    company: card.company,
    bio: card.bio,
    location: card.location,
    addressJson: card.addressJson,
    phonesJson: card.phonesJson,
    websitesJson: card.websitesJson,
    socialsJson: card.socialsJson,
    visibilityJson: card.visibilityJson,
    cardThemeJson: card.cardThemeJson,
    publicProfile: card.publicProfile,
    avatarUpdatedAt: card.avatarUpdatedAt,
    updatedAt: sql`UTC_TIMESTAMP(3)`,
  }).where(eq(users.id, userId));
  const [image] = await db.select().from(cardImages).where(eq(cardImages.cardId, card.id)).limit(1);
  if (!image) {
    await db.delete(profileImages).where(eq(profileImages.userId, userId));
    return;
  }
  await db.insert(profileImages).values({
    userId,
    mime: image.mime,
    bytes: image.bytes,
    updatedAt: image.updatedAt,
  }).onDuplicateKeyUpdate({ set: { mime: image.mime, bytes: image.bytes, updatedAt: image.updatedAt } });
}

export function personaLabel(card: CardRow, username: string): string {
  return card.label.trim() || displayNameOf({ ...card, username });
}

async function deletePersonasBeyond(tx: Tx, userId: string, allowance: number, username: string): Promise<{ id: string; name: string }[]> {
  const doomed = personasToDelete(
    (await cardsOf(tx, userId)).map((card) => ({
      id: card.id,
      name: personaLabel(card, username),
      isDefault: card.isDefault,
      createdAt: card.createdAt,
    })),
    allowance,
  );
  for (const persona of doomed) {
    await tx.delete(analyticsEvents).where(eq(analyticsEvents.cardId, persona.id));
    await tx.delete(cards).where(and(eq(cards.id, persona.id), eq(cards.userId, userId), eq(cards.isDefault, false)));
  }
  return doomed.map((persona) => ({ id: persona.id, name: persona.name }));
}

export type AccountEdit = {
  account: Pick<UserRow, "email" | "username" | "role" | "status" | "planOverride">;
  names: Pick<UserRow, "firstName" | "lastName" | "displayName">;
  emailChanged: boolean;
  /** Set when the plan changes: personas beyond this many are deleted. Null keeps them all. */
  allowance: number | null;
};

/**
 * An administrator's edit, all or nothing. Personas are deleted in the same transaction as the account
 * change, so an email that is already taken cannot leave someone without their cards. Returns the deleted
 * personas, or null when the edit would leave no active admin.
 */
export async function saveAccountEdit(user: UserRow, edit: AccountEdit): Promise<{ id: string; name: string }[] | null> {
  const save = async (tx: Tx) => {
    await lockOwner(tx, user.id);
    await swapUsername(tx, user.id, edit.account.username, "admin");
    await tx.update(users).set({
      ...edit.account,
      ...edit.names,
      ...(edit.emailChanged ? { emailVerifiedAt: sql`UTC_TIMESTAMP(3)`, pendingEmail: null } : {}),
      updatedAt: sql`UTC_TIMESTAMP(3)`,
    }).where(eq(users.id, user.id));
    // Links that went to the old inbox must not open the account anymore.
    if (edit.emailChanged) await tx.update(emailTokens).set({ usedAt: sql`UTC_TIMESTAMP(3)` }).where(and(eq(emailTokens.userId, user.id), isNull(emailTokens.usedAt)));
    // The public card reads its own row. The columns on `users` are only a copy of the default card.
    await tx.update(cards).set({ ...edit.names, updatedAt: sql`UTC_TIMESTAMP(3)` }).where(and(eq(cards.userId, user.id), eq(cards.isDefault, true)));
    const deleted = edit.allowance === null ? [] : await deletePersonasBeyond(tx, user.id, edit.allowance, user.username);
    await applyLimit(tx, user.id);
    return deleted;
  };
  if (edit.account.role === "admin" && edit.account.status === "active") return (await getDb()).transaction(save);
  const saved = await keepingAnAdmin(user.id, save);
  return saved.ok ? saved.value : null;
}

async function applyLimit(tx: Tx, userId: string): Promise<void> {
  const { limit } = await planOf(tx, userId);
  const slots = (await cardsOf(tx, userId)).map(slot);
  const changes = [
    ...idsToDeactivate(slots, limit).map((id) => ({ id, status: "inactive" })),
    ...idsToReactivate(slots, limit).map((id) => ({ id, status: "active" })),
  ];
  // updated_at stays as it was. It orders which cards are paused first and which come back first.
  for (const { id, status } of changes) await tx.update(cards).set({ status }).where(and(eq(cards.id, id), eq(cards.userId, userId)));
}

/** Pauses cards over the plan limit, and brings paused cards back when the limit has room again. */
export async function reconcileUserCards(userId: string): Promise<void> {
  await (await getDb()).transaction(async (tx) => {
    await lockOwner(tx, userId);
    await applyLimit(tx, userId);
  });
}

export async function ensureDefaultCard(user: UserRow): Promise<CardRow> {
  const existing = await listCards(user.id);
  const current = existing.find((card) => card.isDefault) ?? existing[0];
  if (current) return current;
  const db = await getDb();
  const id = crypto.randomUUID();
  await db.insert(cards).values({
    id,
    userId: user.id,
    slug: "card",
    label: "Card",
    isDefault: true,
    status: "active",
    firstName: user.firstName,
    lastName: user.lastName,
    displayName: user.displayName,
    pronouns: user.pronouns,
    jobTitle: user.jobTitle,
    company: user.company,
    bio: user.bio,
    location: user.location,
    addressJson: user.addressJson,
    phonesJson: user.phonesJson,
    websitesJson: user.websitesJson,
    socialsJson: user.socialsJson,
    visibilityJson: user.visibilityJson,
    cardThemeJson: user.cardThemeJson,
    publicProfile: user.publicProfile,
    avatarUpdatedAt: user.avatarUpdatedAt,
    createdAt: sql`UTC_TIMESTAMP(3)`,
    updatedAt: sql`UTC_TIMESTAMP(3)`,
  });
  const [legacy] = await db.select().from(profileImages).where(eq(profileImages.userId, user.id)).limit(1);
  if (legacy) {
    await db.insert(cardImages).values({
      cardId: id,
      mime: legacy.mime,
      bytes: legacy.bytes,
      updatedAt: legacy.updatedAt,
    });
  }
  const [created] = await db.select().from(cards).where(eq(cards.id, id)).limit(1);
  if (!created) throw new Error("card was not created");
  return created;
}

export async function selectedCard(user: UserRow): Promise<CardRow> {
  const rows = await listCards(user.id);
  const fallback = rows.find((card) => card.isDefault) ?? (await ensureDefaultCard(user));
  const jar = await cookies();
  const picked = jar.get(CARD_COOKIE)?.value;
  return rows.find((card) => card.id === picked) ?? fallback;
}

export async function selectCard(userId: string, cardId: string): Promise<boolean> {
  const [card] = await (await getDb()).select().from(cards).where(and(eq(cards.id, cardId), eq(cards.userId, userId))).limit(1);
  if (!card) return false;
  const jar = await cookies();
  jar.set(CARD_COOKIE, card.id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 400,
  });
  return true;
}

export async function createCard(userId: string, label: string): Promise<{ ok: true; card: CardRow } | { ok: false; reason: "limit" | "failed" }> {
  await accountPlan(userId);
  const db = await getDb();
  const id = crypto.randomUUID();
  const created = await db.transaction(async (tx) => {
    await lockOwner(tx, userId);
    const plan = await planOf(tx, userId);
    const rows = await cardsOf(tx, userId);
    if (rows.length >= plan.limit) return "limit" as const;
    const slug = nextSlug(label || "card", new Set(rows.map((card) => card.slug)));
    if (!slug) return "failed" as const;
    await tx.insert(cards).values({
      id,
      userId,
      slug,
      label: label.trim().slice(0, 80) || "Card",
      isDefault: rows.length === 0,
      status: "active",
      publicProfile: true,
      createdAt: sql`UTC_TIMESTAMP(3)`,
      updatedAt: sql`UTC_TIMESTAMP(3)`,
    });
    return "ok" as const;
  });
  if (created !== "ok") return { ok: false, reason: created };
  const [card] = await db.select().from(cards).where(eq(cards.id, id)).limit(1);
  return card ? { ok: true, card } : { ok: false, reason: "failed" };
}

export async function setDefaultCard(userId: string, cardId: string): Promise<boolean> {
  return (await getDb()).transaction(async (tx) => {
    await lockOwner(tx, userId);
    const [card] = await tx.select().from(cards).where(and(eq(cards.id, cardId), eq(cards.userId, userId))).limit(1);
    if (!card) return false;
    await tx.update(cards).set({ isDefault: false }).where(and(eq(cards.userId, userId), eq(cards.isDefault, true)));
    await tx.update(cards).set({ isDefault: true, status: "active" }).where(eq(cards.id, cardId));
    await applyLimit(tx, userId);
    await mirrorDefault(tx, userId, card);
    return true;
  });
}

/** Changes the name in the owner's list. The slug stays, so links and QR codes that are already out keep working. */
export async function renameCard(card: CardRow, label: string): Promise<boolean> {
  const clean = label.trim().slice(0, 80);
  if (!clean) return false;
  await (await getDb()).update(cards).set({ label: clean, updatedAt: sql`UTC_TIMESTAMP(3)` }).where(eq(cards.id, card.id));
  return true;
}

/** Removes a persona with its photo and analytics. The default stays, because the username always needs a card. */
export async function deleteCard(userId: string, cardId: string): Promise<{ ok: true; name: string } | { ok: false; reason: "missing" | "default" }> {
  return (await getDb()).transaction(async (tx) => {
    await lockOwner(tx, userId);
    const card = (await cardsOf(tx, userId)).find((row) => row.id === cardId);
    if (!card) return { ok: false, reason: "missing" } as const;
    if (card.isDefault) return { ok: false, reason: "default" } as const;
    await tx.delete(analyticsEvents).where(eq(analyticsEvents.cardId, card.id));
    await tx.delete(cards).where(and(eq(cards.id, card.id), eq(cards.userId, userId)));
    await applyLimit(tx, userId);
    return { ok: true, name: card.label } as const;
  });
}

export type CardProfileInput = {
  firstName: string;
  lastName: string;
  displayName: string;
  pronouns: string;
  jobTitle: string;
  company: string;
  bio: string;
  location: string;
  addressJson: CardRow["addressJson"];
  phonesJson: CardRow["phonesJson"];
  websitesJson: CardRow["websitesJson"];
  socialsJson: CardRow["socialsJson"];
  visibilityJson: CardRow["visibilityJson"];
  cardThemeJson: CardRow["cardThemeJson"];
  publicProfile: boolean;
};

/**
 * The card a form was opened for. The selected-card cookie can change in another tab while a form is
 * open, so forms send the card id. A form without one falls back to the selected card.
 */
export async function editableCard(user: UserRow, cardId: string): Promise<{ ok: true; card: CardRow } | { ok: false; error: NoticeText }> {
  const card = cardId ? (await listCards(user.id)).find((row) => row.id === cardId) : await selectedCard(user);
  if (!card) return { ok: false, error: "That persona no longer exists. Refresh the page." };
  if (card.status === "inactive") return { ok: false, error: "This persona is paused. Set it as your public card, or upgrade, to edit it." };
  return { ok: true, card };
}

export async function saveCardProfile(card: CardRow, input: Partial<CardProfileInput>): Promise<void> {
  await (await getDb()).transaction(async (tx) => {
    await lockOwner(tx, card.userId);
    await tx.update(cards).set({ ...input, updatedAt: sql`UTC_TIMESTAMP(3)` }).where(eq(cards.id, card.id));
    await mirrorIfDefault(tx, card.id);
  });
}

export async function saveCardImage(card: CardRow, mime: string, bytes: Buffer): Promise<void> {
  const now = sql`UTC_TIMESTAMP(3)`;
  await (await getDb()).transaction(async (tx) => {
    await lockOwner(tx, card.userId);
    await tx.insert(cardImages).values({ cardId: card.id, mime, bytes, updatedAt: now }).onDuplicateKeyUpdate({ set: { mime, bytes, updatedAt: now } });
    await tx.update(cards).set({ avatarUpdatedAt: now, updatedAt: now }).where(eq(cards.id, card.id));
    await mirrorIfDefault(tx, card.id);
  });
}

export async function removeCardImage(card: CardRow): Promise<void> {
  await (await getDb()).transaction(async (tx) => {
    await lockOwner(tx, card.userId);
    await tx.delete(cardImages).where(eq(cardImages.cardId, card.id));
    await tx.update(cards).set({ avatarUpdatedAt: null, updatedAt: sql`UTC_TIMESTAMP(3)` }).where(eq(cards.id, card.id));
    await mirrorIfDefault(tx, card.id);
  });
}

export async function saveCardLogo(card: CardRow, mime: string, bytes: Buffer): Promise<void> {
  const now = sql`UTC_TIMESTAMP(3)`;
  await (await getDb()).transaction(async (tx) => {
    await lockOwner(tx, card.userId);
    await tx.insert(cardLogos).values({ cardId: card.id, mime, bytes, updatedAt: now }).onDuplicateKeyUpdate({ set: { mime, bytes, updatedAt: now } });
    await tx.update(cards).set({ logoUpdatedAt: now, updatedAt: now }).where(eq(cards.id, card.id));
  });
}

export async function removeCardLogo(card: CardRow): Promise<void> {
  await (await getDb()).transaction(async (tx) => {
    await lockOwner(tx, card.userId);
    await tx.delete(cardLogos).where(eq(cardLogos.cardId, card.id));
    await tx.update(cards).set({ logoUpdatedAt: null, updatedAt: sql`UTC_TIMESTAMP(3)` }).where(eq(cards.id, card.id));
  });
}

/**
 * An administrator turns one card off or on. It keeps its place in the plan, and its owner can still edit it.
 * Null when the card is gone or already in that state.
 */
export async function setCardBlocked(userId: string, cardId: string, blocked: boolean): Promise<CardRow | null> {
  return (await getDb()).transaction(async (tx) => {
    await lockOwner(tx, userId);
    const card = (await cardsOf(tx, userId)).find((row) => row.id === cardId);
    if (!card || Boolean(card.blockedAt) === blocked) return null;
    // updated_at stays as it was, because it orders which cards a smaller plan pauses first.
    await tx.update(cards).set({ blockedAt: blocked ? sql`UTC_TIMESTAMP(3)` : null }).where(eq(cards.id, card.id));
    return card;
  });
}

/** Re-reads the card, because another tab may have made a different card the default. */
async function mirrorIfDefault(tx: Tx, cardId: string): Promise<void> {
  const [card] = await tx.select().from(cards).where(eq(cards.id, cardId)).limit(1);
  if (card?.isDefault) await mirrorDefault(tx, card.userId, card);
}

export async function cardBySlug(userId: string, slug: string): Promise<CardRow | null> {
  const clean = slugifyCard(slug);
  if (!clean) return null;
  const [card] = await (await getDb()).select().from(cards).where(and(eq(cards.userId, userId), eq(cards.slug, clean))).limit(1);
  return card ?? null;
}

export async function defaultCard(user: UserRow): Promise<CardRow> {
  const rows = await listCards(user.id);
  return rows.find((card) => card.isDefault) ?? ensureDefaultCard(user);
}
