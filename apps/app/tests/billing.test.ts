import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { handleBillingEvent, idsToDeactivate, nextSlug, personasToDelete, slugifyCard, type BillingStore, type CardSlot, type PersonaRecord } from "../lib/card-policy";
import { contentSecurityPolicy } from "../lib/csp";
import { PRICE_FALLBACK, cardLimit, entitledPlan, planCatalog, planForPrice, planWithOverride, stripeConfigured, stripeGrantsPlan } from "../lib/plan";
import { isStripeResourceMissing } from "../lib/stripe-error";

function slots(partial: Array<Partial<CardSlot> & Pick<CardSlot, "id">>): CardSlot[] {
  return partial.map((card) => ({
    isDefault: false,
    updatedAt: "2026-01-01 00:00:00.000",
    status: "active",
    ...card,
  }));
}

describe("plan limits", () => {
  it("uses Free = 1, Pro = 5, Pro Ultra = 10 unless the env overrides the paid plans", () => {
    assert.equal(cardLimit("free", {}), 1);
    assert.equal(cardLimit("pro", {}), 5);
    assert.equal(cardLimit("ultra", {}), 10);
    const env = { PLAN_PRO_CARD_LIMIT: "6", PLAN_ULTRA_CARD_LIMIT: "8" };
    assert.deepEqual(
      [planCatalog(env).free.cards, planCatalog(env).pro.cards, planCatalog(env).ultra.cards],
      [1, 6, 8],
    );
    assert.equal(cardLimit("pro", { PLAN_PRO_CARD_LIMIT: "0" }), 5);
    assert.equal(PRICE_FALLBACK.pro.month, "$4.99");
    assert.equal(PRICE_FALLBACK.pro.year, "$49");
    assert.equal(PRICE_FALLBACK.ultra.month, "$8.99");
    assert.equal(PRICE_FALLBACK.ultra.year, "$89");
  });

  it("keeps paid access during past_due and honors a complimentary plan", () => {
    assert.equal(stripeGrantsPlan("past_due"), true);
    assert.equal(stripeGrantsPlan("canceled"), false);
    assert.equal(entitledPlan({ compPlan: null, stripePlan: "pro", status: "past_due" }), "pro");
    assert.equal(entitledPlan({ compPlan: null, stripePlan: "pro", status: "canceled" }), "free");
    assert.equal(entitledPlan({ compPlan: "ultra", stripePlan: "free", status: "none" }), "ultra");
    assert.equal(entitledPlan({ compPlan: "pro", stripePlan: "ultra", status: "active" }), "ultra");
  });

  it("lets an admin override replace the Stripe plan and clears back to the legitimate plan", () => {
    const base = { compPlan: null, stripePlan: "pro" as const, status: "active" };
    assert.equal(planWithOverride({ ...base, override: "ultra" }).plan, "ultra");
    assert.equal(planWithOverride({ ...base, override: null }).plan, "pro");
    assert.equal(planWithOverride({ ...base, override: null }).legitimate, "pro");
    assert.equal(planWithOverride({ override: null, compPlan: null, stripePlan: "free", status: "none" }).plan, "free");
    assert.equal(planWithOverride({ override: "free", compPlan: null, stripePlan: "pro", status: "active" }).plan, "pro");
    assert.equal(cardLimit(planWithOverride({ ...base, override: "ultra" }).plan), 10);
    assert.equal(cardLimit(planWithOverride({ ...base, override: null }).legitimate), 5);
  });

  it("maps price ids from the environment and stays off when Stripe is not configured", () => {
    const env = {
      STRIPE_PRICE_PRO_MONTHLY: "price_pro_m",
      STRIPE_PRICE_PRO_YEARLY: "price_pro_y",
      STRIPE_PRICE_ULTRA_MONTHLY: "price_ultra_m",
      STRIPE_PRICE_ULTRA_YEARLY: "price_ultra_y",
    };
    assert.equal(planForPrice("price_ultra_y", env), "ultra");
    assert.equal(planForPrice("price_unknown", env), null);
    assert.equal(stripeConfigured({}), false);
    assert.equal(stripeConfigured({ ...env, STRIPE_SECRET_KEY: "sk_test", STRIPE_PUBLISHABLE_KEY: "pk_test" }), true);
  });
});

describe("card personas", () => {
  it("keeps the default card public and pauses the extras that no longer fit", () => {
    const cards = slots([
      { id: "default", isDefault: true, updatedAt: "2026-01-01" },
      { id: "new", updatedAt: "2026-03-01" },
      { id: "old", updatedAt: "2026-02-01" },
    ]);
    assert.deepEqual(idsToDeactivate(cards, 1), ["new", "old"]);
    assert.deepEqual(idsToDeactivate(cards, 2), ["old"]);
    assert.deepEqual(idsToDeactivate(cards, 5), []);
  });

  it("deletes newest extras first and always keeps the default within the legitimate allowance", () => {
    const personas: PersonaRecord[] = [
      { id: "default", name: "Main", isDefault: true, createdAt: "2026-01-01" },
      { id: "oldest", name: "Oldest", isDefault: false, createdAt: "2026-02-01" },
      { id: "middle", name: "Middle", isDefault: false, createdAt: "2026-03-01" },
      { id: "newest", name: "Newest", isDefault: false, createdAt: "2026-04-01" },
    ];
    assert.deepEqual(personasToDelete(personas, 1).map((persona) => persona.id), ["newest", "middle", "oldest"]);
    assert.deepEqual(personasToDelete(personas, 5).map((persona) => persona.id), []);
    assert.deepEqual(personasToDelete(personas, 2).map((persona) => persona.name), ["Newest", "Middle"]);
    const kept = new Set(personas.map((persona) => persona.id));
    for (const removed of personasToDelete(personas, 2)) kept.delete(removed.id);
    assert.equal(kept.has("default"), true);
    assert.equal(kept.has("oldest"), true);
  });

  it("builds a DNS-safe slug that is unique for the user", () => {
    assert.equal(slugifyCard("  Work Card!! "), "work-card");
    assert.equal(slugifyCard("---"), null);
    assert.equal(nextSlug("card", new Set(["card"])), "card-2");
    assert.equal(nextSlug("card", new Set(["card", "card-2"])), "card-3");
  });
});

describe("card data stays in Stripe", () => {
  it("allows Stripe's hosted script and frames and does not widen script-src to arbitrary hosts", () => {
    const policy = contentSecurityPolicy(false);
    assert.match(policy, /script-src[^;]*https:\/\/js\.stripe\.com/);
    assert.match(policy, /frame-src[^;]*https:\/\/hooks\.stripe\.com/);
    assert.match(policy, /connect-src[^;]*https:\/\/api\.stripe\.com/);
    assert.doesNotMatch(policy, /script-src[^;]*https:\/\/\* /);
  });
});

describe("stripe mode mismatch", () => {
  it("treats a missing customer or subscription as a stale id", () => {
    assert.equal(isStripeResourceMissing({ code: "resource_missing", message: "No such subscription: 'sub_test'" }), true);
    assert.equal(
      isStripeResourceMissing(new Error("No such customer: 'cus_test'; a similar object exists in test mode, but a live mode key was used to make this request.")),
      true,
    );
    assert.equal(isStripeResourceMissing(new Error("No such subscription: 'sub_123'")), true);
    assert.equal(isStripeResourceMissing(new Error("Rate limit")), false);
    assert.equal(isStripeResourceMissing(null), false);
  });
});

describe("stripe webhooks", () => {
  it("applies a subscription once and ignores the duplicate event", async () => {
    const seen = new Set<string>();
    const saved: { userId: string; status?: string; stripePlan?: string }[] = [];
    let reconciled = 0;
    const store: BillingStore = {
      seen: async (id) => seen.has(id),
      mark: async (id) => {
        seen.add(id);
      },
      findUser: async () => "user-1",
      save: async (userId, patch) => {
        saved.push({ userId, status: patch.status, stripePlan: patch.stripePlan });
      },
      reconcile: async () => {
        reconciled += 1;
      },
    };
    const event = {
      id: "evt_1",
      type: "customer.subscription.updated",
      userId: "user-1",
      customerId: "cus_1",
      subscriptionId: "sub_1",
      priceId: "price_pro",
      status: "active",
      cancelAtPeriodEnd: false,
      periodEnd: 1_800_000_000,
    };
    const first = await handleBillingEvent(event, store, (id) => (id === "price_pro" ? "pro" : null));
    const second = await handleBillingEvent(event, store, () => "pro");
    assert.equal(first, "ok");
    assert.equal(second, "duplicate");
    assert.equal(saved.length, 1);
    assert.equal(saved[0]?.stripePlan, "pro");
    assert.equal(reconciled, 1);
  });

  it("does not drop the paid plan when a payment fails", async () => {
    const seen = new Set<string>();
    const saved: { status?: string; stripePlan?: string }[] = [];
    const store: BillingStore = {
      seen: async (id) => seen.has(id),
      mark: async (id) => {
        seen.add(id);
      },
      findUser: async () => "user-1",
      save: async (_userId, patch) => {
        saved.push({ status: patch.status, stripePlan: patch.stripePlan });
      },
      reconcile: async () => undefined,
    };
    const result = await handleBillingEvent(
      {
        id: "evt_fail",
        type: "invoice.payment_failed",
        userId: "user-1",
        customerId: "cus_1",
        subscriptionId: "sub_1",
        priceId: null,
        status: null,
        cancelAtPeriodEnd: false,
        periodEnd: null,
      },
      store,
      () => null,
    );
    assert.equal(result, "ok");
    assert.equal(saved[0]?.status, "past_due");
    assert.equal(saved[0]?.stripePlan, undefined);
  });
});
