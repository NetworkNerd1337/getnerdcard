import Stripe from "stripe";
import { eq, sql } from "drizzle-orm";
import { reconcileUserCards, subscriptionRow } from "@/lib/cards";
import { getDb } from "@/lib/db";
import { PRICE_FALLBACK, priceEnv, stripeConfigured, type PlanId } from "@/lib/plan";
import { subscriptions, type UserRow } from "@/lib/schema";
import { isStripeResourceMissing, logStripeError } from "@/lib/stripe-error";
import { appUrl } from "@/lib/time";

let stripeClient: Stripe | null = null;

export function stripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  if (!key) return null;
  if (!stripeClient) stripeClient = new Stripe(key);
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

/**
 * If the stored customer or subscription does not exist for the current secret key,
 * clear it and return true. Other Stripe errors are logged and left in place.
 */
export async function dropStaleStripeLink(userId: string): Promise<boolean> {
  const client = stripe();
  const row = await subscriptionRow(userId);
  if (!client || !row || (!row.stripeCustomerId && !row.stripeSubscriptionId)) return false;
  try {
    if (row.stripeCustomerId) {
      const customer = await client.customers.retrieve(row.stripeCustomerId);
      if ("deleted" in customer && customer.deleted) {
        await clearStaleStripe(userId);
        return true;
      }
    }
    if (row.stripeSubscriptionId) await client.subscriptions.retrieve(row.stripeSubscriptionId);
    return false;
  } catch (error) {
    if (!isStripeResourceMissing(error)) {
      logStripeError(error, "stripe-link");
      return false;
    }
    logStripeError(error, "stale-stripe-id");
    await clearStaleStripe(userId);
    return true;
  }
}

function clientSecretOf(subscription: Stripe.Subscription): string | null {
  const invoice = subscription.latest_invoice;
  if (!invoice || typeof invoice === "string") return null;
  return invoice.confirmation_secret?.client_secret ?? null;
}

async function rememberCustomer(userId: string, customerId: string): Promise<void> {
  const db = await getDb();
  const now = sql`UTC_TIMESTAMP(3)`;
  await db.insert(subscriptions).values({
    userId,
    stripePlan: "free",
    status: "none",
    stripeCustomerId: customerId,
    updatedAt: now,
  }).onDuplicateKeyUpdate({ set: { stripeCustomerId: customerId, updatedAt: now } });
}

export async function beginCheckout(
  user: UserRow,
  plan: Exclude<PlanId, "free">,
  interval: "month" | "year",
): Promise<{ clientSecret: string | null } | { error: string }> {
  const client = stripe();
  const price = priceEnv(plan, interval);
  if (!client || !stripeConfigured() || !price) return { error: "Coming soon" };
  await dropStaleStripeLink(user.id);
  let existing = await subscriptionRow(user.id);
  let customerId = existing?.stripeCustomerId ?? null;
  if (!customerId) {
    const customer = await client.customers.create({ email: user.email, metadata: { userId: user.id } });
    customerId = customer.id;
    await rememberCustomer(user.id, customerId);
    existing = await subscriptionRow(user.id);
  }
  if (existing?.stripeSubscriptionId && existing.status !== "canceled" && existing.status !== "incomplete_expired") {
    try {
      const current = await client.subscriptions.retrieve(existing.stripeSubscriptionId);
      const item = current.items.data[0];
      if (!item) return { error: "Billing is not available yet." };
      const updated = await client.subscriptions.update(current.id, {
        items: [{ id: item.id, price }],
        payment_behavior: "default_incomplete",
        proration_behavior: "create_prorations",
        expand: ["latest_invoice.confirmation_secret"],
        metadata: { userId: user.id, plan },
      });
      return { clientSecret: clientSecretOf(updated) };
    } catch (error) {
      if (!isStripeResourceMissing(error)) throw error;
      logStripeError(error, "subscription");
      await clearStaleStripe(user.id);
      const customer = await client.customers.create({ email: user.email, metadata: { userId: user.id } });
      customerId = customer.id;
      await rememberCustomer(user.id, customerId);
    }
  }
  const created = await client.subscriptions.create(
    {
      customer: customerId,
      items: [{ price }],
      payment_behavior: "default_incomplete",
      payment_settings: { save_default_payment_method: "on_subscription" },
      expand: ["latest_invoice.confirmation_secret"],
      metadata: { userId: user.id, plan },
    },
    { idempotencyKey: `nerdcard-sub-${user.id}-${plan}-${interval}` },
  );
  return { clientSecret: clientSecretOf(created) };
}

export async function portalUrl(userId: string): Promise<string | null> {
  const client = stripe();
  if (!client) return null;
  await dropStaleStripeLink(userId);
  const row = await subscriptionRow(userId);
  if (!row?.stripeCustomerId) return null;
  try {
    const session = await client.billingPortal.sessions.create({
      customer: row.stripeCustomerId,
      return_url: `${appUrl()}/dashboard/billing`,
    });
    return session.url;
  } catch (error) {
    if (!isStripeResourceMissing(error)) throw error;
    logStripeError(error, "portal");
    await clearStaleStripe(userId);
    return null;
  }
}
