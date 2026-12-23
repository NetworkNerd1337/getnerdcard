import { portalAction } from "@/lib/actions/billing";
import { cardOnFile, displayPrice, publishableKey, refreshSubscription } from "@/lib/billing";
import { accountPlan } from "@/lib/cards";
import { PlanCheckout } from "@/components/plan-checkout";
import { planCatalog, stripeConfigured, stripeGrantsPlan } from "@/lib/plan";
import { getSession } from "@/lib/session";

export const metadata = { title: "Plans & billing" };

/** Stripe appends redirect_status when a bank or wallet step sent the person away and back. */
function paymentMessage(status: string | undefined, planName: string | null): string {
  if (status === "failed") return "That payment did not go through. You were not charged. Choose a plan to try again.";
  if (planName) return `Payment received. You are on ${planName}.`;
  return "Your payment is being confirmed. Your plan updates as soon as Stripe finishes.";
}

function dayOf(utc: string): string {
  return new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${utc.replace(" ", "T")}Z`));
}

export default async function BillingPage({ searchParams }: { searchParams: Promise<{ paid?: string; refresh?: string; redirect_status?: string }> }) {
  const session = await getSession();
  if (!session) return null;
  const query = await searchParams;
  // Coming back from a payment or the portal, so the webhook may still be on its way.
  if (query.paid || query.refresh) await refreshSubscription(session.user.id, true);
  const plan = await accountPlan(session.user.id);
  const catalog = planCatalog();
  const ready = stripeConfigured();
  const overridden = Boolean(plan.override);
  const [proMonth, proYear, ultraMonth, ultraYear, card] = overridden
    ? ["", "", "", "", null]
    : await Promise.all([
        displayPrice("pro", "month"),
        displayPrice("pro", "year"),
        displayPrice("ultra", "month"),
        displayPrice("ultra", "year"),
        plan.stripeCustomerId ? cardOnFile(plan.stripeCustomerId, session.user.id) : Promise.resolve(null),
      ]);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">Plans & billing</h1>
        <p className="mt-2 text-nc-muted">
          You are on {catalog[plan.plan].name}. {catalog[plan.plan].cards === 1 ? "One persona is included." : `Up to ${catalog[plan.plan].cards} personas.`}
          {overridden ? " Plan set by an administrator." : plan.compPlan ? " A complimentary plan is applied." : ""}
          {plan.cancelAtPeriodEnd && plan.currentPeriodEnd ? ` It is canceled. Access continues until ${dayOf(plan.currentPeriodEnd)}.` : ""}
          {plan.status === "past_due" ? " A payment is past due. Your personas stay available while Stripe retries it." : ""}
        </p>
      </div>
      {query.paid ? <p className="panel p-4 text-sm" role="status">{paymentMessage(query.redirect_status, plan.plan === "free" ? null : catalog[plan.plan].name)}</p> : null}
      <article className="panel p-5">
        <h2 className="font-display text-2xl">Free</h2>
        <p className="mt-2 text-sm text-nc-muted">One public card at your username. Always included.</p>
      </article>
      {overridden ? (
        <p className="panel p-4 text-sm" role="status">Plan set by an administrator. Purchases and cancellation stay off until that override is cleared. Your Stripe subscription, if you have one, is unchanged.</p>
      ) : (
        <>
          {card ? <p className="text-sm text-nc-muted">Card on file from Stripe: {card.brand} ···· {card.last4}, expires {card.expMonth}/{card.expYear}. NerdCard does not store this.</p> : null}
          <PlanCheckout ready={ready} publishableKey={ready ? publishableKey() : ""} prices={{ proMonth, proYear, ultraMonth, ultraYear }} subscribed={stripeGrantsPlan(plan.status)} />
          <form action={portalAction}>
            <button className="btn btn-ghost" disabled={!plan.stripeCustomerId}>Manage payment method</button>
          </form>
        </>
      )}
    </div>
  );
}
