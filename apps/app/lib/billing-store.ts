import { eq, or, sql } from "drizzle-orm";
import type { BillingStore } from "@/lib/card-policy";
import { reconcileUserCards, subscriptionRow } from "@/lib/cards";
import { findUserById } from "@/lib/accounts";
import { getDb } from "@/lib/db";
import { sendMail } from "@/lib/mail";
import { isPlanId, planCatalog } from "@/lib/plan";
import { stripeEvents, subscriptions } from "@/lib/schema";
import { appUrl } from "@/lib/time";

function unixToSql(seconds: number | null | undefined): string | null {
  if (!seconds) return null;
  return new Date(seconds * 1000).toISOString().slice(0, 23).replace("T", " ");
}

export function dbBillingStore(): BillingStore {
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
    async save(userId, patch) {
      const current = await subscriptionRow(userId);
      const stripePlan = patch.stripePlan ?? (current?.stripePlan && isPlanId(current.stripePlan) ? current.stripePlan : "free");
      const status = patch.status ?? current?.status ?? "none";
      const now = sql`UTC_TIMESTAMP(3)`;
      const values = {
        userId,
        compPlan: current?.compPlan ?? null,
        stripePlan,
        status,
        stripeCustomerId: patch.customerId === undefined ? current?.stripeCustomerId ?? null : patch.customerId,
        stripeSubscriptionId: patch.subscriptionId === undefined ? current?.stripeSubscriptionId ?? null : patch.subscriptionId,
        stripePriceId: patch.priceId === undefined ? current?.stripePriceId ?? null : patch.priceId,
        currentPeriodEnd: patch.periodEnd === undefined ? current?.currentPeriodEnd ?? null : unixToSql(patch.periodEnd),
        cancelAtPeriodEnd: patch.cancelAtPeriodEnd === undefined ? Boolean(current?.cancelAtPeriodEnd) : patch.cancelAtPeriodEnd,
        updatedAt: now,
      };
      await (await getDb()).insert(subscriptions).values(values).onDuplicateKeyUpdate({
        set: {
          stripePlan: values.stripePlan,
          status: values.status,
          stripeCustomerId: values.stripeCustomerId,
          stripeSubscriptionId: values.stripeSubscriptionId,
          stripePriceId: values.stripePriceId,
          currentPeriodEnd: values.currentPeriodEnd,
          cancelAtPeriodEnd: values.cancelAtPeriodEnd,
          updatedAt: now,
        },
      });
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
        const code = error && typeof error === "object" && "code" in error && error.code ? String(error.code) : "unknown";
        console.error(JSON.stringify({ level: "error", message: "subscription email failed", code }));
      }
    },
  };
}
