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

export function slugifyCard(input: string): string | null {
  const slug = input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  if (!/^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/.test(slug)) return null;
  if (slug.includes("--")) return null;
  return slug;
}

export function nextSlug(base: string, taken: Set<string>): string | null {
  const root = slugifyCard(base) ?? "card";
  if (!taken.has(root)) return root;
  for (let n = 2; n < 100; n += 1) {
    const candidate = slugifyCard(`${root}-${n}`);
    if (candidate && !taken.has(candidate)) return candidate;
  }
  return null;
}

export type BillingEvent = {
  id: string;
  type: string;
  userId: string | null;
  customerId: string | null;
  subscriptionId: string | null;
  priceId: string | null;
  status: string | null;
  cancelAtPeriodEnd: boolean;
  periodEnd: number | null;
};

export type BillingStore = {
  seen(id: string): Promise<boolean>;
  mark(id: string, type: string): Promise<void>;
  findUser(input: { userId: string | null; customerId: string | null; subscriptionId: string | null }): Promise<string | null>;
  save(userId: string, patch: {
    stripePlan?: "free" | "pro" | "ultra";
    status?: string;
    customerId?: string | null;
    subscriptionId?: string | null;
    priceId?: string | null;
    periodEnd?: number | null;
    cancelAtPeriodEnd?: boolean;
  }): Promise<void>;
  reconcile(userId: string): Promise<void>;
  notifyStarted?(userId: string, plan: "free" | "pro" | "ultra"): Promise<void>;
};

function planFromPrice(priceId: string | null, lookup: (id: string) => "pro" | "ultra" | null): "free" | "pro" | "ultra" {
  if (!priceId) return "free";
  return lookup(priceId) ?? "free";
}

export async function handleBillingEvent(
  event: BillingEvent,
  store: BillingStore,
  lookup: (priceId: string) => "pro" | "ultra" | null,
): Promise<"duplicate" | "ignored" | "ok"> {
  if (await store.seen(event.id)) return "duplicate";
  const interesting = new Set([
    "customer.subscription.created",
    "customer.subscription.updated",
    "customer.subscription.deleted",
    "invoice.paid",
    "invoice.payment_failed",
  ]);
  if (!interesting.has(event.type)) {
    await store.mark(event.id, event.type);
    return "ignored";
  }
  const userId = await store.findUser(event);
  if (!userId) {
    await store.mark(event.id, event.type);
    return "ignored";
  }
  if (event.type === "invoice.payment_failed") {
    await store.save(userId, { status: "past_due" });
  } else if (event.type === "invoice.paid") {
    await store.save(userId, { status: "active" });
  } else {
    const deleted = event.type === "customer.subscription.deleted";
    const stripePlan = deleted ? "free" : planFromPrice(event.priceId, lookup);
    await store.save(userId, {
      stripePlan,
      status: deleted ? "canceled" : event.status || "active",
      customerId: event.customerId,
      subscriptionId: event.subscriptionId,
      priceId: event.priceId,
      periodEnd: event.periodEnd,
      cancelAtPeriodEnd: event.cancelAtPeriodEnd,
    });
    if (event.type === "customer.subscription.created" && stripePlan !== "free") {
      await store.notifyStarted?.(userId, stripePlan);
    }
  }
  await store.reconcile(userId);
  await store.mark(event.id, event.type);
  return "ok";
}
