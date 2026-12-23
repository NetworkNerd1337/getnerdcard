import { isPlanId, maxPlan, stripeGrantsPlan, type PlanId } from "@/lib/plan";

export type CardSlot = {
  id: string;
  isDefault: boolean;
  updatedAt: string;
  status: "active" | "inactive";
};

/** Cards that must be paused so only `limit` active personas remain. The default stays public. */
export function idsToDeactivate(cards: CardSlot[], limit: number): string[] {
  const cap = Math.max(1, limit);
  const active = cards.filter((card) => card.status === "active");
  if (active.length <= cap) return [];
  const fallback = cards.find((card) => card.isDefault);
  const keep = new Set<string>();
  if (fallback) keep.add(fallback.id);
  const others = active
    .filter((card) => !keep.has(card.id))
    .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : a.updatedAt > b.updatedAt ? -1 : 0));
  for (const card of others) {
    if (keep.size >= cap) break;
    keep.add(card.id);
  }
  return active.filter((card) => !keep.has(card.id)).map((card) => card.id);
}

/** Paused cards that fit again under `limit`, most recently edited first. The default always comes back first. */
export function idsToReactivate(cards: CardSlot[], limit: number): string[] {
  const room = Math.max(1, limit) - cards.filter((card) => card.status === "active").length;
  if (room <= 0) return [];
  return cards
    .filter((card) => card.status === "inactive")
    .sort((a, b) => Number(b.isDefault) - Number(a.isDefault) || (a.updatedAt < b.updatedAt ? 1 : a.updatedAt > b.updatedAt ? -1 : 0))
    .slice(0, room)
    .map((card) => card.id);
}

export type PersonaRecord = {
  id: string;
  name: string;
  isDefault: boolean;
  createdAt: string;
};

/**
 * Personas that must be removed so only `allowance` remain.
 * The default is always kept. Remaining slots go to the oldest others. Newest extras are listed first.
 */
export function personasToDelete(personas: PersonaRecord[], allowance: number): PersonaRecord[] {
  const cap = Math.max(1, allowance);
  if (personas.length <= cap) return [];
  const fallback = personas.find((persona) => persona.isDefault) ?? [...personas].sort(byCreated)[0];
  const keep = new Set<string>();
  if (fallback) keep.add(fallback.id);
  const others = personas.filter((persona) => !keep.has(persona.id)).sort(byCreated);
  for (const persona of others) {
    if (keep.size >= cap) break;
    keep.add(persona.id);
  }
  return personas.filter((persona) => !keep.has(persona.id)).sort((a, b) => -byCreated(a, b));
}

function byCreated(a: PersonaRecord, b: PersonaRecord): number {
  if (a.createdAt < b.createdAt) return -1;
  if (a.createdAt > b.createdAt) return 1;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

const SLUG_MAX = 40;

export function slugifyCard(input: string): string | null {
  const slug = input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+/, "")
    .slice(0, SLUG_MAX)
    .replace(/-+$/, "");
  if (!/^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/.test(slug)) return null;
  if (slug.includes("--")) return null;
  return slug;
}

export function nextSlug(base: string, taken: Set<string>): string | null {
  const root = slugifyCard(base) ?? "card";
  if (!taken.has(root)) return root;
  for (let n = 2; n < 100; n += 1) {
    const suffix = `-${n}`;
    const candidate = `${root.slice(0, SLUG_MAX - suffix.length).replace(/-+$/, "")}${suffix}`;
    if (!taken.has(candidate)) return candidate;
  }
  return null;
}

export type BillingEvent = {
  id: string;
  type: string;
  userId: string | null;
  customerId: string | null;
  subscriptionId: string | null;
};

/** One subscription as Stripe reports it right now. */
export type SubscriptionSnapshot = {
  subscriptionId: string;
  customerId: string | null;
  priceId: string | null;
  /** Plan name saved on the subscription at checkout. Used when a price id has since been replaced. */
  planHint: string | null;
  status: string;
  cancelAtPeriodEnd: boolean;
  periodEnd: number | null;
  created: number;
};

/** What the database holds. `version` changes on every write, so a stale read cannot overwrite a newer one. */
export type StoredSubscription = {
  customerId: string | null;
  subscriptionId: string | null;
  stripePlan: PlanId;
  status: string;
  version: string;
};

export type SubscriptionPatch = {
  stripePlan: PlanId;
  status: string;
  customerId: string | null;
  subscriptionId: string | null;
  priceId: string | null;
  periodEnd: number | null;
  cancelAtPeriodEnd: boolean;
};

export type SyncStore = {
  stored(userId: string): Promise<StoredSubscription>;
  /** Every subscription of these customers, ended ones included. */
  liveSubscriptions(customerIds: string[]): Promise<SubscriptionSnapshot[]>;
  /** False when the row changed since `version` was read. */
  save(userId: string, patch: SubscriptionPatch, version: string): Promise<boolean>;
  reconcile(userId: string): Promise<void>;
  notifyStarted?(userId: string, plan: PlanId): Promise<void>;
};

export type BillingStore = SyncStore & {
  seen(id: string): Promise<boolean>;
  mark(id: string, type: string): Promise<void>;
  findUser(input: { userId: string | null; customerId: string | null; subscriptionId: string | null }): Promise<string | null>;
  /** Runs once the plan is saved. When it throws, the event counts as not handled, and Stripe sends it again. */
  afterSync?(userId: string): Promise<void>;
};

export type PriceLookup = (priceId: string) => "pro" | "ultra" | null;

export function subscriptionEnded(status: string): boolean {
  return status === "canceled" || status === "incomplete_expired";
}

/** True for a stored status behind which Stripe still has a subscription, paid or not. */
export function subscriptionRunning(status: string): boolean {
  return status !== "none" && !subscriptionEnded(status);
}

export function snapshotPlan(snapshot: SubscriptionSnapshot, lookup: PriceLookup): PlanId {
  const known = snapshot.priceId ? lookup(snapshot.priceId) : null;
  if (known) return known;
  return snapshot.planHint && isPlanId(snapshot.planHint) ? snapshot.planHint : "free";
}

/**
 * The subscription that decides the plan: the best one that grants access, then the newest one
 * still in progress, then the newest one that ended. An abandoned checkout never beats a paid plan.
 */
export function chooseSubscription(all: SubscriptionSnapshot[], lookup: PriceLookup): SubscriptionSnapshot | null {
  const score = (item: SubscriptionSnapshot): number => {
    const plan = snapshotPlan(item, lookup);
    if (stripeGrantsPlan(item.status) && plan !== "free") return (maxPlan(plan, "pro") === "ultra" ? 20 : 10) + (item.status === "past_due" ? 0 : 1);
    return subscriptionEnded(item.status) ? 0 : 1;
  };
  return [...all].sort((a, b) => score(b) - score(a) || b.created - a.created)[0] ?? null;
}

export function subscriptionPatch(stored: StoredSubscription, chosen: SubscriptionSnapshot | null, lookup: PriceLookup): SubscriptionPatch {
  if (!chosen) {
    return {
      stripePlan: "free",
      status: stored.subscriptionId ? "canceled" : "none",
      customerId: stored.customerId,
      subscriptionId: null,
      priceId: null,
      periodEnd: null,
      cancelAtPeriodEnd: false,
    };
  }
  return {
    stripePlan: subscriptionEnded(chosen.status) ? "free" : snapshotPlan(chosen, lookup),
    status: chosen.status,
    customerId: chosen.customerId ?? stored.customerId,
    subscriptionId: chosen.subscriptionId,
    priceId: chosen.priceId,
    periodEnd: chosen.periodEnd,
    cancelAtPeriodEnd: chosen.cancelAtPeriodEnd,
  };
}

/** The plan that just became paid for, or null. An unpaid first invoice is not a start. */
export function startedPlan(stored: StoredSubscription, patch: SubscriptionPatch): PlanId | null {
  if (patch.stripePlan === "free" || (patch.status !== "active" && patch.status !== "trialing")) return null;
  const known = stored.subscriptionId === patch.subscriptionId && stored.status !== "none" && stored.status !== "incomplete";
  return known ? null : patch.stripePlan;
}

/**
 * Copies Stripe's current state into the database. Webhooks can arrive late, twice, or out of order,
 * so an event only says which customer to look at. It is never applied as the state itself.
 */
export async function syncSubscription(userId: string, store: SyncStore, lookup: PriceLookup, eventCustomerId: string | null = null): Promise<void> {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const stored = await store.stored(userId);
    const customers = [...new Set([stored.customerId, eventCustomerId].filter((id): id is string => Boolean(id)))];
    if (!customers.length) return;
    const patch = subscriptionPatch(stored, chooseSubscription(await store.liveSubscriptions(customers), lookup), lookup);
    if (!(await store.save(userId, patch, stored.version))) continue;
    const started = startedPlan(stored, patch);
    if (started) await store.notifyStarted?.(userId, started);
    await store.reconcile(userId);
    return;
  }
  throw Object.assign(new Error("subscription changed while it was being saved"), { code: "subscription-busy" });
}

const BILLING_EVENTS = new Set([
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
  "invoice.paid",
  "invoice.payment_failed",
]);

export async function handleBillingEvent(event: BillingEvent, store: BillingStore, lookup: PriceLookup): Promise<"duplicate" | "ignored" | "ok"> {
  if (await store.seen(event.id)) return "duplicate";
  const userId = BILLING_EVENTS.has(event.type) ? await store.findUser(event) : null;
  if (userId) {
    await syncSubscription(userId, store, lookup, event.customerId);
    await store.afterSync?.(userId);
  }
  await store.mark(event.id, event.type);
  return userId ? "ok" : "ignored";
}
