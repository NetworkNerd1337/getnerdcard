import Stripe from "stripe";
import { and, eq, isNull, sql } from "drizzle-orm";
import { chargedMethod, dbBillingStore, isCanceling, paymentOwed, pauseOf, type PlanPause } from "@/lib/billing-store";
import { findUserById } from "@/lib/accounts";
import { subscriptionEnded, subscriptionRunning, syncSubscription } from "@/lib/card-policy";
import { reconcileUserCards, subscriptionRow } from "@/lib/cards";
import { getDb } from "@/lib/db";
import { PRICE_FALLBACK, planForPrice, priceEnv, stripeConfigured, stripeGrantsPlan, type PlanId } from "@/lib/plan";
import { subscriptions, type UserRow } from "@/lib/schema";
import { isLiveObject, isPaymentRefused, isStripeResourceMissing, logStripeError } from "@/lib/stripe-error";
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

export type SavedCard = { brand: string; last4: string; expMonth: number; expYear: number };
export type BillingDetails = { card: SavedCard | null; pause: PlanPause | null };

/** What the billing page shows beyond the stored plan. Empty when Stripe does not answer in time. */
export async function billingDetails(userId: string, customerId: string, subscriptionId: string | null): Promise<BillingDetails> {
  const client = stripe();
  if (!client) return { card: null, pause: null };
  const options: Stripe.RequestOptions = { timeout: 5000, maxNetworkRetries: 0 };
  try {
    const [customer, subscription] = await Promise.all([
      client.customers.retrieve(customerId, { expand: ["invoice_settings.default_payment_method"] }, options),
      subscriptionId ? subscriptionDetails(client, subscriptionId, options) : null,
    ]);
    if ("deleted" in customer && customer.deleted) {
      await clearStaleStripe(userId);
      return { card: null, pause: null };
    }
    const method = chargedMethod(subscription, customer as Stripe.Customer)
      ?? (await client.paymentMethods.list({ customer: customerId, type: "card", limit: 1 }, options)).data[0];
    const card = method?.card;
    return {
      card: card ? { brand: card.brand, last4: card.last4, expMonth: card.exp_month, expYear: card.exp_year } : null,
      pause: subscription && !subscriptionEnded(subscription.status) ? pauseOf(subscription) : null,
    };
  } catch (error) {
    logStripeError(error, "billing-details");
    if (isStripeResourceMissing(error)) await clearStaleStripe(userId);
    return { card: null, pause: null };
  }
}

async function subscriptionDetails(client: Stripe, id: string, options: Stripe.RequestOptions): Promise<Stripe.Subscription | null> {
  try {
    return await client.subscriptions.retrieve(id, { expand: ["default_payment_method", "schedule"] }, options);
  } catch (error) {
    if (!isStripeResourceMissing(error)) throw error;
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
  try {
    if (row?.stripeCustomerId) await syncFromStripe(userId, { timeout: 5000, maxNetworkRetries: 0 });
    // No Stripe customer means a free, complimentary, or admin-set plan. Its paused personas still need checking.
    else await reconcileUserCards(userId);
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

/** Stripe sends receipts and failed-payment mail to its own copy of the address. A failure here never undoes the change. */
export async function updateCustomerEmail(userId: string, email: string): Promise<void> {
  try {
    const client = stripe();
    const row = client ? await subscriptionRow(userId) : null;
    if (client && row?.stripeCustomerId) await client.customers.update(row.stripeCustomerId, { email }, { timeout: 5_000, maxNetworkRetries: 1 });
  } catch (error) {
    logStripeError(error, "customer-email");
  }
}

/**
 * Ends every subscription of an account that is being deleted or disabled. Without this, Stripe keeps
 * charging someone who can no longer sign in to cancel. False means that Stripe did not confirm.
 */
export async function cancelAllSubscriptions(userId: string): Promise<boolean> {
  const row = await subscriptionRow(userId);
  if (!row?.stripeCustomerId) return true;
  const client = stripe();
  if (!client) return !stripeGrantsPlan(row.status) || row.stripePlan === "free";
  try {
    const list = await client.subscriptions.list({ customer: row.stripeCustomerId, status: "all", limit: 100 });
    for (const subscription of list.data) {
      if (!subscriptionEnded(subscription.status)) await cancelNow(client, subscription.id);
    }
    await voidOverdue(client, row.stripeCustomerId);
    return true;
  } catch (error) {
    // A test key cannot see a live customer. That customer may still be paying.
    if (isStripeResourceMissing(error) && !isLiveObject(error)) return true;
    logStripeError(error, "cancel-all");
    return false;
  }
}

/**
 * Canceling leaves an overdue renewal open. Nobody should pay for a plan that is gone, so it is voided.
 * The subscription has already ended here, and Stripe does not charge for it again even when this fails.
 */
async function voidOverdue(client: Stripe, customer: string): Promise<void> {
  try {
    const open = await client.invoices.list({ customer, status: "open", limit: 100 });
    for (const invoice of open.data) {
      if (invoice.id && invoice.parent?.type === "subscription_details") await client.invoices.voidInvoice(invoice.id);
    }
  } catch (error) {
    logStripeError(error, "void-overdue");
  }
}

/** Ends the paid plan of a disabled account. False means that Stripe did not confirm, and it may still charge. */
export async function stopPayments(userId: string): Promise<boolean> {
  if (!(await cancelAllSubscriptions(userId))) return false;
  try {
    // The webhook brings the same news a moment later. The page that opens next should have it already.
    if ((await subscriptionRow(userId))?.stripeCustomerId) await syncFromStripe(userId);
  } catch (error) {
    logStripeError(error, "sync-after-cancel");
  }
  return true;
}

/**
 * Runs after every webhook. A payment that was already on its way, or a cancellation that Stripe did not
 * confirm, must not leave a disabled account paying. When it fails, Stripe sends the event again.
 */
export async function stopIfDisabled(userId: string): Promise<void> {
  const [user, row] = await Promise.all([findUserById(userId), subscriptionRow(userId)]);
  if (user?.status !== "disabled" || !row || !subscriptionRunning(row.status)) return;
  if (!(await stopPayments(userId))) throw new Error("the subscription of a disabled account was not canceled");
}

/** Cancels at once. A subscription that ended a moment ago, on its own or in another tab, counts as done. */
async function cancelNow(client: Stripe, id: string): Promise<void> {
  try {
    await client.subscriptions.cancel(id);
  } catch (error) {
    if (!isStripeResourceMissing(error)) throw error;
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

/**
 * Ends a first payment that was never finished. The invoice is voided first, so an old tab can no longer
 * pay it. False means the payment went through in the meantime, and the subscription must stay.
 */
async function abandon(client: Stripe, subscription: Stripe.Subscription): Promise<boolean> {
  const invoice = subscription.latest_invoice;
  if (invoice && typeof invoice !== "string" && invoice.id && invoice.status === "open") {
    try {
      await client.invoices.voidInvoice(invoice.id);
    } catch (error) {
      logStripeError(error, "void-abandoned-invoice");
    }
  }
  const latest = await client.subscriptions.retrieve(subscription.id);
  if (stripeGrantsPlan(latest.status)) return false;
  if (!subscriptionEnded(latest.status)) await cancelNow(client, latest.id);
  return true;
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
      // Stripe's own page has the same rule. A change settles the running period, so that has to be paid for first.
      if (!samePrice && paymentOwed(current)) return { error: "Your last payment has not gone through. Pay it under Cancel or manage, then change your plan." };
      const result = samePrice ? await keepPlan(client, current) : await switchPlan(client, current, item, price, interval, plan, user.id);
      await syncFromStripe(user.id);
      return result;
    }
    const secret = clientSecretOf(current);
    if (samePrice && secret) return { clientSecret: secret };
    if (!(await abandon(client, current))) {
      await syncFromStripe(user.id);
      return { message: "Your earlier payment just went through. Refresh the page to see your plan." };
    }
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

/** Removes a scheduled end, in the form it was set. Empty when none is scheduled. */
function renewAgain(current: Stripe.Subscription): Pick<Stripe.SubscriptionUpdateParams, "cancel_at" | "cancel_at_period_end"> {
  if (current.cancel_at_period_end) return { cancel_at_period_end: false };
  return current.cancel_at ? { cancel_at: "" } : {};
}

async function keepPlan(client: Stripe, current: Stripe.Subscription): Promise<CheckoutResult> {
  if (isCanceling(current)) {
    await client.subscriptions.update(current.id, renewAgain(current));
    return { message: "Your plan will renew. The cancellation was removed." };
  }
  const secret = current.status === "past_due" ? clientSecretOf(current) : null;
  return secret ? { clientSecret: secret } : { message: "You are already on this plan." };
}

/**
 * Moves a paying customer to another price, paid for now. Left to the next invoice, a yearly plan could
 * run for a year before the difference is due, or end without it. Everything is one request that Stripe
 * refuses as a whole when the card is declined, so the old plan stays exactly as it was.
 */
async function switchPlan(
  client: Stripe,
  current: Stripe.Subscription,
  item: Stripe.SubscriptionItem,
  price: string,
  interval: "month" | "year",
  plan: Exclude<PlanId, "free">,
  userId: string,
): Promise<CheckoutResult> {
  let updated: Stripe.Subscription;
  try {
    updated = await client.subscriptions.update(current.id, {
      ...renewAgain(current),
      items: [{ id: item.id, price }],
      payment_behavior: "error_if_incomplete",
      proration_behavior: "always_invoice",
      // A new period length starts today. Stripe does not reset the date by itself.
      ...(item.price.recurring?.interval === interval ? {} : { billing_cycle_anchor: { type: "now" as const } }),
      expand: ["latest_invoice"],
      metadata: { userId, plan },
    });
  } catch (error) {
    if (!isPaymentRefused(error)) throw error;
    logStripeError(error, "switch-plan");
    return { error: "Your saved payment method was declined or needs approval, so your plan did not change. Update it under Cancel or manage, then try again." };
  }
  const invoice = updated.latest_invoice;
  const charged = invoice && typeof invoice !== "string" && invoice.amount_paid > 0;
  const message = charged ? "Your plan was changed. The difference was charged to your saved payment method." : "Your plan was changed. Time you already paid for is a credit on your next invoice.";
  if (!current.schedule) return { message };
  const released = await releaseSchedule(client, typeof current.schedule === "string" ? current.schedule : current.schedule.id);
  return { message: `${message} ${released ? "The pause you had scheduled was removed." : "The pause you had scheduled is still on. Remove it under Cancel or manage."}` };
}

/** A pause set on Stripe's page would still stop the new plan on the old date, like a cancellation would. */
async function releaseSchedule(client: Stripe, id: string): Promise<boolean> {
  try {
    await client.subscriptionSchedules.release(id);
    return true;
  } catch (error) {
    logStripeError(error, "release-schedule");
    return false;
  }
}

export async function portalUrl(userId: string): Promise<string | null> {
  const client = stripe();
  if (!client) return null;
  const customer = await currentCustomer(client, userId);
  if (!customer) return null;
  const session = await client.billingPortal.sessions.create({ customer, return_url: `${appUrl()}/dashboard/billing?refresh=1` });
  return session.url;
}
