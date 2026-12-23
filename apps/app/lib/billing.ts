import Stripe from "stripe";
import { and, eq, isNull, sql } from "drizzle-orm";
import { dbBillingStore } from "@/lib/billing-store";
import { subscriptionEnded, syncSubscription } from "@/lib/card-policy";
import { reconcileUserCards, subscriptionRow } from "@/lib/cards";
import { getDb } from "@/lib/db";
import { PRICE_FALLBACK, planForPrice, priceEnv, stripeConfigured, stripeGrantsPlan, type PlanId } from "@/lib/plan";
import { subscriptions, type UserRow } from "@/lib/schema";
import { isStripeResourceMissing, logStripeError } from "@/lib/stripe-error";
import { appUrl } from "@/lib/time";

let stripeClient: Stripe | null = null;

export function stripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  if (!key) return null;
  if (!stripeClient) stripeClient = new Stripe(key, { timeout: 20_000, maxNetworkRetries: 2 });
  return stripeClient;
}

export function publishableKey(): string {
  return (process.env.STRIPE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || "").trim();
}

type CachedPrice = { amount: number; currency: string };
const priceCache = new Map<string, { at: number; price: CachedPrice | null }>();

function money(price: CachedPrice): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: price.currency.toUpperCase() }).format(price.amount / 100);
}

export async function displayPrice(plan: "pro" | "ultra", interval: "month" | "year"): Promise<string> {
  const fallback = interval === "month" ? PRICE_FALLBACK[plan].month : PRICE_FALLBACK[plan].year;
  if (!stripeConfigured()) return fallback;
  const id = priceEnv(plan, interval);
  const hit = priceCache.get(id);
  if (hit && Date.now() - hit.at < 10 * 60 * 1000) return hit.price ? money(hit.price) : fallback;
  const client = stripe();
  if (!client || !id) return fallback;
  try {
    const price = await client.prices.retrieve(id);
    const shown = price.unit_amount == null ? null : { amount: price.unit_amount, currency: price.currency };
    priceCache.set(id, { at: Date.now(), price: shown });
    return shown ? money(shown) : fallback;
  } catch {
    priceCache.set(id, { at: Date.now(), price: null });
    return fallback;
  }
}

export async function cardOnFile(customerId: string, userId?: string): Promise<{ brand: string; last4: string; expMonth: number; expYear: number } | null> {
  const client = stripe();
  if (!client || !customerId) return null;
  try {
    const list = await client.paymentMethods.list({ customer: customerId, type: "card", limit: 1 });
    const card = list.data[0]?.card;
    if (!card?.last4 || !card.brand || !card.exp_month || !card.exp_year) return null;
    return { brand: card.brand, last4: card.last4, expMonth: card.exp_month, expYear: card.exp_year };
  } catch (error) {
    if (userId && isStripeResourceMissing(error)) {
      logStripeError(error, "card-on-file");
      await clearStaleStripe(userId);
    }
    return null;
  }
}

/** Drop test-mode (or deleted) Stripe ids and treat the paid plan as ended. Keeps a complimentary plan. */
export async function clearStaleStripe(userId: string): Promise<void> {
  const db = await getDb();
  await db.update(subscriptions).set({
    stripePlan: "free",
    status: "canceled",
    stripeCustomerId: null,
    stripeSubscriptionId: null,
    stripePriceId: null,
    currentPeriodEnd: null,
    cancelAtPeriodEnd: false,
    updatedAt: sql`UTC_TIMESTAMP(3)`,
  }).where(eq(subscriptions.userId, userId));
  await reconcileUserCards(userId);
}

/** Copies the customer's current subscription from Stripe into the database. */
export async function syncFromStripe(userId: string, options: Stripe.RequestOptions = {}): Promise<void> {
  const client = stripe();
  if (client) await syncSubscription(userId, dbBillingStore(client, options), (priceId) => planForPrice(priceId));
}

const REFRESH_MS = 15 * 60 * 1000;
const refreshedAt = new Map<string, number>();

/**
 * Catches a missed webhook without calling Stripe on every page view. `force` skips the wait.
 * A Stripe outage is logged, and the page renders from the stored plan.
 */
export async function refreshSubscription(userId: string, force = false): Promise<void> {
  const last = refreshedAt.get(userId) ?? 0;
  if (!force && Date.now() - last < REFRESH_MS) return;
  if (refreshedAt.size > 5000) refreshedAt.clear();
  refreshedAt.set(userId, Date.now());
  const row = await subscriptionRow(userId);
  if (!row?.stripeCustomerId) return;
  try {
    await syncFromStripe(userId, { timeout: 5000, maxNetworkRetries: 0 });
  } catch (error) {
    logStripeError(error, "refresh");
  }
}

/** Clears a customer id that does not exist for the current secret key. Returns the id that is still good. */
async function currentCustomer(client: Stripe, userId: string): Promise<string | null> {
  const row = await subscriptionRow(userId);
  if (!row?.stripeCustomerId) return null;
  try {
    const customer = await client.customers.retrieve(row.stripeCustomerId);
    if (!("deleted" in customer && customer.deleted)) return customer.id;
  } catch (error) {
    if (!isStripeResourceMissing(error)) throw error;
    logStripeError(error, "stale-stripe-id");
  }
  await clearStaleStripe(userId);
  return null;
}

/**
 * Ends every subscription before an account is deleted. Without this, Stripe keeps charging someone who
 * can no longer sign in to cancel. False means Stripe did not confirm, and the account must stay.
 */
export async function cancelAllSubscriptions(userId: string): Promise<boolean> {
  const row = await subscriptionRow(userId);
  if (!row?.stripeCustomerId) return true;
  const client = stripe();
  if (!client) return !stripeGrantsPlan(row.status) || row.stripePlan === "free";
  try {
    const list = await client.subscriptions.list({ customer: row.stripeCustomerId, status: "all", limit: 100 });
    for (const subscription of list.data) {
      if (!subscriptionEnded(subscription.status)) await client.subscriptions.cancel(subscription.id);
    }
    return true;
  } catch (error) {
    if (isStripeResourceMissing(error)) return true;
    logStripeError(error, "cancel-for-deletion");
    return false;
  }
}

const EXPAND_SECRET = ["latest_invoice.confirmation_secret"];

/** Only an open invoice can be paid. A paid invoice still carries its old secret. */
function clientSecretOf(subscription: Stripe.Subscription): string | null {
  const invoice = subscription.latest_invoice;
  if (!invoice || typeof invoice === "string" || invoice.status !== "open") return null;
  return invoice.confirmation_secret?.client_secret ?? null;
}

async function createCustomer(client: Stripe, user: UserRow): Promise<string> {
  const customer = await client.customers.create({ email: user.email, metadata: { userId: user.id } });
  const db = await getDb();
  const now = sql`UTC_TIMESTAMP(3)`;
  await db.insert(subscriptions).values({ userId: user.id, updatedAt: now }).onDuplicateKeyUpdate({ set: { userId: user.id } });
  // Two tabs can get here together. The first customer saved wins, so both tabs pay into the same one.
  await db
    .update(subscriptions)
    .set({ stripeCustomerId: customer.id, updatedAt: now })
    .where(and(eq(subscriptions.userId, user.id), isNull(subscriptions.stripeCustomerId)));
  return (await subscriptionRow(user.id))?.stripeCustomerId ?? customer.id;
}

/** Ends a first payment that was never finished, and voids its invoice so an old tab cannot pay it. */
async function abandon(client: Stripe, subscription: Stripe.Subscription): Promise<void> {
  await client.subscriptions.cancel(subscription.id);
  const invoice = subscription.latest_invoice;
  if (!invoice || typeof invoice === "string" || !invoice.id || invoice.status !== "open") return;
  try {
    await client.invoices.voidInvoice(invoice.id);
  } catch (error) {
    // Stripe may have closed the invoice with the subscription. There is nothing left to pay either way.
    logStripeError(error, "void-abandoned-invoice");
  }
}

export type CheckoutResult = { clientSecret: string } | { message: string } | { error: string };

export async function beginCheckout(user: UserRow, plan: Exclude<PlanId, "free">, interval: "month" | "year"): Promise<CheckoutResult> {
  const client = stripe();
  const price = priceEnv(plan, interval);
  if (!client || !stripeConfigured() || !price) return { error: "Coming soon" };
  const customer = (await currentCustomer(client, user.id)) ?? (await createCustomer(client, user));
  await syncFromStripe(user.id);
  const row = await subscriptionRow(user.id);

  if (row?.stripeSubscriptionId && !subscriptionEnded(row.status)) {
    const current = await client.subscriptions.retrieve(row.stripeSubscriptionId, { expand: EXPAND_SECRET });
    const item = current.items.data[0];
    const samePrice = item?.price.id === price;
    if (stripeGrantsPlan(current.status) && item) {
      const result = samePrice ? await keepPlan(client, current) : await switchPlan(client, current, item.id, price, plan, user.id);
      await syncFromStripe(user.id);
      return result;
    }
    const secret = clientSecretOf(current);
    if (samePrice && secret) return { clientSecret: secret };
    await abandon(client, current);
  }

  const created = await client.subscriptions.create(
    {
      customer,
      items: [{ price }],
      payment_behavior: "default_incomplete",
      payment_settings: { save_default_payment_method: "on_subscription" },
      expand: EXPAND_SECRET,
      metadata: { userId: user.id, plan },
    },
    // One new subscription per generation: a double click gets the same one back, and the next purchase
    // after a cancellation gets a new key instead of a replay of the old subscription.
    { idempotencyKey: `nerdcard-sub-${customer}-${row?.stripeSubscriptionId ?? "first"}` },
  );
  await syncFromStripe(user.id);
  const secret = clientSecretOf(created);
  return secret ? { clientSecret: secret } : { message: "Your plan is updating." };
}

async function keepPlan(client: Stripe, current: Stripe.Subscription): Promise<CheckoutResult> {
  if (current.cancel_at_period_end) {
    await client.subscriptions.update(current.id, { cancel_at_period_end: false });
    return { message: "Your plan will renew. The cancellation was removed." };
  }
  const secret = current.status === "past_due" ? clientSecretOf(current) : null;
  return secret ? { clientSecret: secret } : { message: "You are already on this plan." };
}

async function switchPlan(
  client: Stripe,
  current: Stripe.Subscription,
  itemId: string,
  price: string,
  plan: Exclude<PlanId, "free">,
  userId: string,
): Promise<CheckoutResult> {
  if (current.cancel_at_period_end) await client.subscriptions.update(current.id, { cancel_at_period_end: false });
  const updated = await client.subscriptions.update(current.id, {
    items: [{ id: itemId, price }],
    payment_behavior: "default_incomplete",
    proration_behavior: "create_prorations",
    expand: EXPAND_SECRET,
    metadata: { userId, plan },
  });
  const secret = clientSecretOf(updated);
  return secret ? { clientSecret: secret } : { message: "Your plan was changed. Any price difference is on your next invoice." };
}

export async function portalUrl(userId: string): Promise<string | null> {
  const client = stripe();
  if (!client) return null;
  const customer = await currentCustomer(client, userId);
  if (!customer) return null;
  const session = await client.billingPortal.sessions.create({ customer, return_url: `${appUrl()}/dashboard/billing?refresh=1` });
  return session.url;
}
