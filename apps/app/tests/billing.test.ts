import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  handleBillingEvent,
  idsToDeactivate,
  idsToReactivate,
  nextSlug,
  personasToDelete,
  slugifyCard,
  subscriptionRunning,
  type BillingStore,
  type CardSlot,
  type PersonaRecord,
  type StoredSubscription,
  type SubscriptionPatch,
  type SubscriptionSnapshot,
} from "../lib/card-policy";
import { contentSecurityPolicy } from "../lib/csp";
import { PRICE_FALLBACK, cardLimit, choiceForPrice, entitledPlan, planCatalog, planForPrice, planWithOverride, stripeConfigured, stripeGrantsPlan } from "../lib/plan";
import { isLiveObject, isPaymentRefused, isStripeResourceMissing } from "../lib/stripe-error";
import { chargedMethod, pauseOf, paymentOwed, snapshotOf } from "../lib/billing-store";
import type Stripe from "stripe";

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

describe("the plan someone has now", () => {
  it("knows the plan and interval behind a price, and no other price", () => {
    const env = { STRIPE_PRICE_PRO_MONTHLY: "price_pm", STRIPE_PRICE_PRO_YEARLY: "price_py", STRIPE_PRICE_ULTRA_MONTHLY: "price_um", STRIPE_PRICE_ULTRA_YEARLY: "price_uy" };
    assert.equal(choiceForPrice("price_py", env), "pro:year");
    assert.equal(choiceForPrice("price_um", env), "ultra:month");
    for (const other of ["price_old", "", null]) assert.equal(choiceForPrice(other, env), null);
    assert.equal(choiceForPrice("", {}), null, "an unset price is not a plan");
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

  it("still finds a free slug when the name already fills the whole length", () => {
    const long = "a".repeat(40);
    const next = nextSlug(long, new Set([long]));
    assert.equal(next, `${"a".repeat(38)}-2`);
    assert.equal(slugifyCard(next ?? ""), next);
    // Cut in the middle of a word break, the slug must not end in a hyphen.
    assert.equal(slugifyCard(`${"a".repeat(39)} tail`), "a".repeat(39));
  });

  it("brings paused cards back when the plan has room for them again", () => {
    const cards = slots([
      { id: "default", isDefault: true },
      { id: "old", status: "inactive", updatedAt: "2026-02-01" },
      { id: "new", status: "inactive", updatedAt: "2026-03-01" },
    ]);
    assert.deepEqual(idsToReactivate(cards, 1), []);
    assert.deepEqual(idsToReactivate(cards, 2), ["new"]);
    assert.deepEqual(idsToReactivate(cards, 5), ["new", "old"]);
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

  it("knows when a missing customer is a live one that may still be charged", () => {
    assert.equal(isLiveObject(new Error("No such customer: 'cus_1'; a similar object exists in live mode, but a test mode key was used to make this request.")), true);
    assert.equal(isLiveObject(new Error("No such customer: 'cus_1'; a similar object exists in test mode, but a live mode key was used to make this request.")), false);
    assert.equal(isLiveObject(new Error("No such customer: 'cus_1'")), false);
  });

  it("tells a refused payment from any other failure", () => {
    assert.equal(isPaymentRefused({ statusCode: 402, code: "card_declined" }), true);
    assert.equal(isPaymentRefused({ statusCode: 500 }), false);
    assert.equal(isPaymentRefused(null), false);
  });
});

describe("cancellations", () => {
  const stripeSub = (fields: object) =>
    snapshotOf({
      id: "sub_1",
      customer: "cus_1",
      created: 1,
      status: "active",
      metadata: {},
      cancel_at: null,
      cancel_at_period_end: false,
      items: { data: [{ price: { id: "price_pro" }, current_period_end: 1_800_000_000 }] },
      ...fields,
    } as unknown as Stripe.Subscription);

  it("sees a cancellation from the portal, which sets only cancel_at", () => {
    const canceled = stripeSub({ cancel_at: 1_790_000_000 });
    assert.equal(canceled.cancelAtPeriodEnd, true);
    assert.equal(canceled.periodEnd, 1_790_000_000);
    assert.equal(stripeSub({ cancel_at_period_end: true }).cancelAtPeriodEnd, true);
    assert.deepEqual([stripeSub({}).cancelAtPeriodEnd, stripeSub({}).periodEnd], [false, 1_800_000_000]);
  });
});

describe("what the billing page and a plan change read from Stripe", () => {
  const sub = (fields: object) => ({ status: "active", latest_invoice: null, schedule: null, default_payment_method: null, ...fields }) as unknown as Stripe.Subscription;
  const customer = (method: unknown) => ({ invoice_settings: { default_payment_method: method } }) as unknown as Stripe.Customer;

  it("holds a plan change back until the running period is paid for", () => {
    assert.equal(paymentOwed(sub({ status: "past_due", latest_invoice: { status: "open" } })), true);
    assert.equal(paymentOwed(sub({ status: "past_due", latest_invoice: "in_1" })), true);
    assert.equal(paymentOwed(sub({ latest_invoice: { status: "open" } })), true);
    assert.equal(paymentOwed(sub({ latest_invoice: { status: "paid" } })), false);
    // Stripe leaves a renewal as a draft for about an hour. A credit is applied to it before it is charged.
    assert.equal(paymentOwed(sub({ latest_invoice: { status: "draft" } })), false);
  });

  it("finds a pause the customer set on Stripe's page", () => {
    const schedule = (entries: object[]) => sub({ schedule: { id: "sub_sched_1", pause_schedules: entries } });
    assert.deepEqual(pauseOf(schedule([{ pause: { pause_at: 100 }, resume: { resume_at: 200 } }])), { from: 100, until: 200 });
    assert.deepEqual(pauseOf(schedule([{ pause: { pause_at: 100 }, resume: null }])), { from: 100, until: null });
    assert.equal(pauseOf(schedule([])), null);
    assert.equal(pauseOf(sub({ schedule: "sub_sched_1" })), null);
    assert.equal(pauseOf(sub({})), null);
  });

  it("names the payment method that is charged, not the one added last", () => {
    const own = { id: "pm_own" };
    const fallback = { id: "pm_customer" };
    assert.equal(chargedMethod(sub({ default_payment_method: own }), customer(fallback))?.id, "pm_own");
    assert.equal(chargedMethod(sub({}), customer(fallback))?.id, "pm_customer");
    assert.equal(chargedMethod(null, customer(fallback))?.id, "pm_customer");
    assert.equal(chargedMethod(sub({}), customer(null)), null);
  });
});

/** Stripe and the database in memory. `live` is what Stripe would answer right now. */
function billing(live: SubscriptionSnapshot[] = [], stored: Partial<StoredSubscription> = {}) {
  const seen = new Set<string>();
  const state = {
    live,
    row: { customerId: "cus_1", subscriptionId: null, stripePlan: "free", status: "none", version: "0", ...stored } as StoredSubscription,
    saves: 0,
    reconciled: 0,
    started: [] as string[],
    beforeSave: undefined as (() => void) | undefined,
    afterSync: undefined as (() => Promise<void>) | undefined,
  };
  const store: BillingStore = {
    seen: async (id) => seen.has(id),
    mark: async (id) => void seen.add(id),
    findUser: async () => "user-1",
    stored: async () => ({ ...state.row }),
    liveSubscriptions: async () => state.live.map((item) => ({ ...item })),
    save: async (_userId, patch: SubscriptionPatch, version) => {
      state.beforeSave?.();
      if (version !== state.row.version) return false;
      state.saves += 1;
      state.row = { customerId: patch.customerId, subscriptionId: patch.subscriptionId, stripePlan: patch.stripePlan, status: patch.status, version: String(Number(version) + 1) };
      return true;
    },
    reconcile: async () => void (state.reconciled += 1),
    notifyStarted: async (_userId, plan) => void state.started.push(plan),
    afterSync: async () => state.afterSync?.(),
  };
  const lookup = (id: string) => (id === "price_pro" ? "pro" : id === "price_ultra" ? "ultra" : null);
  let n = 0;
  const send = (type: string, id = `evt_${(n += 1)}`) =>
    handleBillingEvent({ id, type, userId: "user-1", customerId: "cus_1", subscriptionId: "sub_1" }, store, lookup);
  const plan = () => entitledPlan({ compPlan: null, stripePlan: state.row.stripePlan, status: state.row.status });
  return { state, send, plan };
}

function sub(id: string, status: string, priceId = "price_pro", created = 1): SubscriptionSnapshot {
  return { subscriptionId: id, customerId: "cus_1", priceId, planHint: null, status, cancelAtPeriodEnd: false, periodEnd: 1_800_000_000, created };
}

describe("stripe webhooks", () => {
  it("applies a subscription once and ignores the duplicate event", async () => {
    const { state, send, plan } = billing([sub("sub_1", "active")]);
    assert.equal(await send("customer.subscription.updated", "evt_1"), "ok");
    assert.equal(await send("customer.subscription.updated", "evt_1"), "duplicate");
    assert.equal(plan(), "pro");
    assert.equal(state.saves, 1);
    assert.equal(state.reconciled, 1);
  });

  it("asks Stripe to send the event again when a disabled account could not be canceled", async () => {
    const { state, send } = billing([sub("sub_1", "active")]);
    let tries = 0;
    state.afterSync = async () => {
      tries += 1;
      if (tries === 1) throw new Error("Stripe is down");
    };
    await assert.rejects(send("invoice.paid", "evt_9"));
    assert.equal(await send("invoice.paid", "evt_9"), "ok");
    assert.equal(await send("invoice.paid", "evt_9"), "duplicate");
    assert.equal(tries, 2);
  });

  it("knows which stored states still have a subscription behind them", () => {
    for (const status of ["active", "trialing", "past_due", "unpaid", "incomplete", "paused"]) assert.equal(subscriptionRunning(status), true, status);
    for (const status of ["none", "canceled", "incomplete_expired"]) assert.equal(subscriptionRunning(status), false, status);
  });

  it("does not drop the paid plan when a renewal payment fails", async () => {
    const { send, plan, state } = billing([sub("sub_1", "past_due")], { subscriptionId: "sub_1", stripePlan: "pro", status: "active" });
    assert.equal(await send("invoice.payment_failed"), "ok");
    assert.equal(state.row.status, "past_due");
    assert.equal(plan(), "pro");
  });

  it("does not give a plan to a first payment that was declined", async () => {
    const { send, plan, state } = billing([sub("sub_1", "incomplete")]);
    await send("customer.subscription.created");
    await send("invoice.payment_failed");
    assert.equal(plan(), "free");
    assert.deepEqual(state.started, []);
  });

  it("keeps the paid plan when an abandoned checkout expires", async () => {
    const { send, plan, state } = billing([sub("sub_new", "active", "price_ultra", 2), sub("sub_old", "incomplete_expired", "price_pro", 1)], {
      subscriptionId: "sub_new",
      stripePlan: "ultra",
      status: "active",
    });
    await send("customer.subscription.updated");
    assert.equal(plan(), "ultra");
    assert.equal(state.row.subscriptionId, "sub_new");
  });

  it("ends on the current state when events arrive out of order", async () => {
    const { send, plan, state } = billing([sub("sub_1", "active")]);
    await send("invoice.paid");
    await send("customer.subscription.updated");
    await send("customer.subscription.created");
    assert.equal(plan(), "pro");
    assert.deepEqual(state.started, ["pro"], "the welcome email goes out once");
  });

  it("falls back to a second subscription that is still paid when the first one ends", async () => {
    const { send, plan } = billing([sub("sub_1", "canceled", "price_ultra", 1), sub("sub_2", "active", "price_pro", 2)], {
      subscriptionId: "sub_1",
      stripePlan: "ultra",
      status: "active",
    });
    await send("customer.subscription.deleted");
    assert.equal(plan(), "pro");
  });

  it("reads Stripe again when the row changed while it was asking", async () => {
    const { state, send, plan } = billing([sub("sub_1", "active")]);
    state.beforeSave = () => {
      state.beforeSave = undefined;
      state.row.version = "9";
      state.live = [sub("sub_1", "canceled")];
    };
    await send("customer.subscription.updated");
    assert.equal(plan(), "free");
    assert.equal(state.row.status, "canceled");
  });

  it("keeps a subscriber's plan after the price ids in the environment are replaced", async () => {
    const { send, plan } = billing([{ ...sub("sub_1", "active", "price_retired"), planHint: "ultra" }]);
    await send("customer.subscription.updated");
    assert.equal(plan(), "ultra");
  });
});
