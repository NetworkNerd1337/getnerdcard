import { and, eq, or, sql } from "drizzle-orm";
import type Stripe from "stripe";
import type { BillingStore, SubscriptionSnapshot } from "@/lib/card-policy";
import { reconcileUserCards, subscriptionRow } from "@/lib/cards";
import { findUserById } from "@/lib/accounts";
import { getDb } from "@/lib/db";
import { logMailError, sendMail } from "@/lib/mail";
import { isPlanId, planCatalog } from "@/lib/plan";
import { stripeEvents, subscriptions } from "@/lib/schema";
import { isStripeResourceMissing } from "@/lib/stripe-error";
import { appUrl } from "@/lib/time";

function unixToSql(seconds: number | null | undefined): string | null {
  if (!seconds) return null;
  return new Date(seconds * 1000).toISOString().slice(0, 23).replace("T", " ");
}

/** The customer portal schedules an end with `cancel_at` and leaves `cancel_at_period_end` false. */
export function isCanceling(subscription: Stripe.Subscription): boolean {
  return subscription.cancel_at_period_end || Boolean(subscription.cancel_at);
}

/** A pause set on Stripe's page, in Unix seconds. Stripe starts charging again by itself on `until`. */
export type PlanPause = { from: number; until: number | null };

/** The scheduled or running pause. Needs `schedule` expanded. */
export function pauseOf(subscription: Stripe.Subscription): PlanPause | null {
  const schedule = subscription.schedule;
  const entry = schedule && typeof schedule !== "string" ? schedule.pause_schedules?.[0] : null;
  return entry ? { from: entry.pause.pause_at, until: entry.resume?.resume_at ?? null } : null;
}

/** What Stripe charges next: the subscription's own payment method, else the customer's default. Needs both expanded. */
export function chargedMethod(subscription: Stripe.Subscription | null, customer: Stripe.Customer): Stripe.PaymentMethod | null {
  for (const method of [subscription?.default_payment_method, customer.invoice_settings.default_payment_method]) {
    if (method && typeof method !== "string") return method;
  }
  return null;
}

/** True while the period that is running has not been paid for. Needs `latest_invoice` expanded. */
export function paymentOwed(subscription: Stripe.Subscription): boolean {
  const invoice = subscription.latest_invoice;
  return subscription.status === "past_due" || Boolean(invoice && typeof invoice !== "string" && invoice.status === "open");
}

export function snapshotOf(subscription: Stripe.Subscription): SubscriptionSnapshot {
  const item = subscription.items.data[0];
  return {
    subscriptionId: subscription.id,
    customerId: typeof subscription.customer === "string" ? subscription.customer : subscription.customer.id,
    priceId: item?.price.id ?? null,
    planHint: subscription.metadata?.plan ?? null,
    status: subscription.status,
    cancelAtPeriodEnd: isCanceling(subscription),
    periodEnd: subscription.cancel_at ?? item?.current_period_end ?? null,
    created: subscription.created,
  };
}

/** `options` lets page loads give up on a slow Stripe sooner than webhooks and checkout do. */
export function dbBillingStore(client: Stripe, options: Stripe.RequestOptions = {}): BillingStore {
  return {
    async seen(id) {
      const [row] = await (await getDb()).select({ id: stripeEvents.id }).from(stripeEvents).where(eq(stripeEvents.id, id)).limit(1);
      return Boolean(row);
    },
    async mark(id, type) {
      await (await getDb())
        .insert(stripeEvents)
        .values({ id, eventType: type.slice(0, 64), processedAt: sql`UTC_TIMESTAMP(3)` })
        .onDuplicateKeyUpdate({ set: { eventType: type.slice(0, 64) } });
    },
    async findUser(input) {
      if (input.userId) {
        const user = await findUserById(input.userId);
        if (user) return user.id;
      }
      const filters = [];
      if (input.customerId) filters.push(eq(subscriptions.stripeCustomerId, input.customerId));
      if (input.subscriptionId) filters.push(eq(subscriptions.stripeSubscriptionId, input.subscriptionId));
      if (!filters.length) return null;
      const where = filters.length === 1 ? filters[0] : or(...filters);
      const [row] = await (await getDb()).select({ userId: subscriptions.userId }).from(subscriptions).where(where).limit(1);
      return row?.userId ?? null;
    },
    async stored(userId) {
      let row = await subscriptionRow(userId);
      if (!row) {
        await (await getDb())
          .insert(subscriptions)
          .values({ userId, updatedAt: sql`UTC_TIMESTAMP(3)` })
          .onDuplicateKeyUpdate({ set: { userId } });
        row = await subscriptionRow(userId);
      }
      if (!row) throw new Error("subscription row was not created");
      return {
        customerId: row.stripeCustomerId,
        subscriptionId: row.stripeSubscriptionId,
        stripePlan: isPlanId(row.stripePlan) ? row.stripePlan : "free",
        status: row.status,
        version: row.updatedAt,
      };
    },
    async liveSubscriptions(customerIds) {
      const found: SubscriptionSnapshot[] = [];
      for (const customer of customerIds) {
        try {
          const list = await client.subscriptions.list({ customer, status: "all", limit: 100 }, options);
          found.push(...list.data.map(snapshotOf));
        } catch (error) {
          // A customer that was deleted, or that belongs to the other Stripe mode, has nothing to grant.
          if (!isStripeResourceMissing(error)) throw error;
        }
      }
      return found;
    },
    async save(userId, patch, version) {
      const [result] = await (await getDb())
        .update(subscriptions)
        .set({
          stripePlan: patch.stripePlan,
          status: patch.status,
          stripeCustomerId: patch.customerId,
          stripeSubscriptionId: patch.subscriptionId,
          stripePriceId: patch.priceId,
          currentPeriodEnd: unixToSql(patch.periodEnd),
          cancelAtPeriodEnd: patch.cancelAtPeriodEnd,
          // Always moves forward, so `version` differs even for two writes in one millisecond.
          updatedAt: sql`GREATEST(UTC_TIMESTAMP(3), ${subscriptions.updatedAt} + INTERVAL 1000 MICROSECOND)`,
        })
        .where(and(eq(subscriptions.userId, userId), eq(subscriptions.updatedAt, version)));
      return result.affectedRows === 1;
    },
    reconcile: reconcileUserCards,
    async notifyStarted(userId, plan) {
      const user = await findUserById(userId);
      if (!user) return;
      const origin = appUrl();
      try {
        await sendMail({
          to: user.email,
          subject: `Your NerdCard ${planCatalog()[plan].name} subscription`,
          text: [
            `Your ${planCatalog()[plan].name} subscription has started.`,
            "It renews automatically at the price shown when you subscribed, until you cancel.",
            `Cancel anytime at ${origin}/dashboard/billing or in the Stripe customer portal. Cancellation takes effect at the end of the period you already paid for.`,
            `Terms: ${origin}/terms`,
          ].join("\n\n"),
        });
      } catch (error) {
        logMailError("subscription", error);
      }
    },
  };
}
