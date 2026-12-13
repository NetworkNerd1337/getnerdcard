import { cookies } from "next/headers";
import { and, asc, eq, sql } from "drizzle-orm";
import { CARD_COOKIE } from "@/lib/constants";
import { idsToDeactivate, nextSlug, slugifyCard, type CardSlot } from "@/lib/card-policy";
import { getDb } from "@/lib/db";
import { personasToDelete } from "@/lib/card-policy";
import { displayNameOf } from "@/lib/profile";
import { cardLimit, isPlanId, planWithOverride, type PlanId } from "@/lib/plan";
import {
  analyticsEvents,
  cardImages,
  cards,
  profileImages,
  subscriptions,
  users,
  type CardRow,
  type SubscriptionRow,
  type UserRow,
} from "@/lib/schema";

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
};

function slot(card: CardRow): CardSlot {
  return {
    id: card.id,
    isDefault: card.isDefault,
    updatedAt: card.updatedAt,
    status: card.status === "inactive" ? "inactive" : "active",
  };
}

export async function listCards(userId: string): Promise<CardRow[]> {
  return (await getDb())
    .select()
    .from(cards)
    .where(eq(cards.userId, userId))
    .orderBy(sql`${cards.isDefault} DESC`, asc(cards.createdAt));
}

export async function subscriptionRow(userId: string): Promise<SubscriptionRow | null> {
  const [row] = await (await getDb()).select().from(subscriptions).where(eq(subscriptions.userId, userId)).limit(1);
  return row ?? null;
}

export async function accountPlan(userId: string): Promise<AccountPlan> {
  const db = await getDb();
  const [owner] = await db.select({ planOverride: users.planOverride }).from(users).where(eq(users.id, userId)).limit(1);
  const override = owner?.planOverride && isPlanId(owner.planOverride) && owner.planOverride !== "free" ? owner.planOverride : null;
  if (!override) {
    const { dropStaleStripeLink } = await import("@/lib/billing");
    await dropStaleStripeLink(userId);
  }
  const row = await subscriptionRow(userId);
  const compPlan = row?.compPlan && isPlanId(row.compPlan) ? row.compPlan : null;
  const stripePlan = row?.stripePlan && isPlanId(row.stripePlan) ? row.stripePlan : "free";
  const resolved = planWithOverride({ override, compPlan, stripePlan, status: row?.status ?? "none" });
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
  };
}

async function mirrorDefault(userId: string, card: CardRow): Promise<void> {
  const db = await getDb();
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

/** Deletes newest non-default personas until `allowance` remain. The default card is never deleted. */
export async function deletePersonasBeyond(userId: string, allowance: number, username: string): Promise<{ id: string; name: string }[]> {
  const rows = await listCards(userId);
  const doomed = personasToDelete(
    rows.map((card) => ({
      id: card.id,
      name: personaLabel(card, username),
      isDefault: card.isDefault,
      createdAt: card.createdAt,
    })),
    allowance,
  );
  if (!doomed.length) return [];
  const db = await getDb();
  await db.transaction(async (tx) => {
    for (const persona of doomed) {
      await tx.delete(analyticsEvents).where(eq(analyticsEvents.cardId, persona.id));
      await tx.delete(cardImages).where(eq(cardImages.cardId, persona.id));
      await tx.delete(cards).where(and(eq(cards.id, persona.id), eq(cards.userId, userId), eq(cards.isDefault, false)));
    }
  });
  return doomed.map((persona) => ({ id: persona.id, name: persona.name }));
}

export async function reconcileUserCards(userId: string): Promise<void> {
  const plan = await accountPlan(userId);
  const rows = await listCards(userId);
  const drop = idsToDeactivate(rows.map(slot), plan.limit);
  if (!drop.length) return;
  const db = await getDb();
  for (const id of drop) {
    await db.update(cards).set({ status: "inactive", updatedAt: sql`UTC_TIMESTAMP(3)` }).where(and(eq(cards.id, id), eq(cards.userId, userId)));
  }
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

export async function createCard(userId: string, label: string): Promise<{ ok: true; card: CardRow } | { ok: false; error: string }> {
  const plan = await accountPlan(userId);
  const rows = await listCards(userId);
  if (rows.length >= plan.limit) return { ok: false, error: "limit" };
  const slug = nextSlug(label || "card", new Set(rows.map((card) => card.slug)));
  if (!slug) return { ok: false, error: "Choose a simpler name for this persona." };
  const db = await getDb();
  const id = crypto.randomUUID();
  await db.insert(cards).values({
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
  const [card] = await db.select().from(cards).where(eq(cards.id, id)).limit(1);
  if (!card) return { ok: false, error: "Could not create that persona." };
  await selectCard(userId, card.id);
  return { ok: true, card };
}

export async function setDefaultCard(userId: string, cardId: string): Promise<boolean> {
  const db = await getDb();
  const [card] = await db.select().from(cards).where(and(eq(cards.id, cardId), eq(cards.userId, userId))).limit(1);
  if (!card) return false;
  await db.update(cards).set({ isDefault: false, updatedAt: sql`UTC_TIMESTAMP(3)` }).where(eq(cards.userId, userId));
  await db.update(cards).set({ isDefault: true, status: "active", updatedAt: sql`UTC_TIMESTAMP(3)` }).where(eq(cards.id, cardId));
  await reconcileUserCards(userId);
  const [next] = await db.select().from(cards).where(eq(cards.id, cardId)).limit(1);
  if (next) await mirrorDefault(userId, next);
  await selectCard(userId, cardId);
  return true;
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

export async function saveCardProfile(user: UserRow, input: CardProfileInput): Promise<{ ok: true } | { ok: false; error: string }> {
  const card = await selectedCard(user);
  if (card.status === "inactive") return { ok: false, error: "This persona is paused. Set it as your public card, or upgrade, to edit it." };
  const db = await getDb();
  await db.update(cards).set({ ...input, updatedAt: sql`UTC_TIMESTAMP(3)` }).where(and(eq(cards.id, card.id), eq(cards.userId, user.id)));
  if (card.isDefault) {
    const [next] = await db.select().from(cards).where(eq(cards.id, card.id)).limit(1);
    if (next) await mirrorDefault(user.id, next);
  }
  return { ok: true };
}

export async function saveCardImage(user: UserRow, mime: string, bytes: Buffer): Promise<{ ok: true } | { ok: false; error: string }> {
  const card = await selectedCard(user);
  if (card.status === "inactive") return { ok: false, error: "This persona is paused. Set it as your public card, or upgrade, to edit it." };
  const db = await getDb();
  const now = sql`UTC_TIMESTAMP(3)`;
  await db.insert(cardImages).values({ cardId: card.id, mime, bytes, updatedAt: now }).onDuplicateKeyUpdate({ set: { mime, bytes, updatedAt: now } });
  await db.update(cards).set({ avatarUpdatedAt: now, updatedAt: now }).where(eq(cards.id, card.id));
  if (card.isDefault) {
    await db.insert(profileImages).values({ userId: user.id, mime, bytes, updatedAt: now }).onDuplicateKeyUpdate({ set: { mime, bytes, updatedAt: now } });
    await db.update(users).set({ avatarUpdatedAt: now, updatedAt: now }).where(eq(users.id, user.id));
  }
  return { ok: true };
}

export async function removeCardImage(user: UserRow): Promise<void> {
  const card = await selectedCard(user);
  if (card.status === "inactive") return;
  const db = await getDb();
  await db.delete(cardImages).where(eq(cardImages.cardId, card.id));
  await db.update(cards).set({ avatarUpdatedAt: null, updatedAt: sql`UTC_TIMESTAMP(3)` }).where(eq(cards.id, card.id));
  if (card.isDefault) {
    await db.delete(profileImages).where(eq(profileImages.userId, user.id));
    await db.update(users).set({ avatarUpdatedAt: null, updatedAt: sql`UTC_TIMESTAMP(3)` }).where(eq(users.id, user.id));
  }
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
