import { portalAction } from "@/lib/actions/billing";
import { cardOnFile, displayPrice, publishableKey } from "@/lib/billing";
import { accountPlan } from "@/lib/cards";
import { PlanCheckout } from "@/components/plan-checkout";
import { planCatalog, stripeConfigured } from "@/lib/plan";
import { getSession } from "@/lib/session";

export const metadata = { title: "Plans & billing" };

export default async function BillingPage({ searchParams }: { searchParams: Promise<{ paid?: string; notice?: string }> }) {
  const session = await getSession();
  if (!session) return null;
  const query = await searchParams;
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
          {plan.cancelAtPeriodEnd && plan.currentPeriodEnd ? ` Access continues until ${plan.currentPeriodEnd}.` : ""}
          {plan.status === "past_due" ? " A payment is past due. Your personas stay available while Stripe retries it." : ""}
        </p>
      </div>
      {query.paid ? <p className="panel p-4 text-sm" role="status">Payment received. Your plan updates as soon as Stripe confirms it.</p> : null}
      {query.notice ? <p className="panel p-4 text-sm" role="status">{query.notice}</p> : null}
      <article className="panel p-5">
        <h2 className="font-display text-2xl">Free</h2>
        <p className="mt-2 text-sm text-nc-muted">One public card at your username. Always included.</p>
      </article>
      {overridden ? (
        <p className="panel p-4 text-sm" role="status">Plan set by an administrator. Purchases and cancellation stay off until that override is cleared. Your Stripe subscription, if you have one, is unchanged.</p>
      ) : (
        <>
          {card ? <p className="text-sm text-nc-muted">Card on file from Stripe: {card.brand} ···· {card.last4}, expires {card.expMonth}/{card.expYear}. NerdCard does not store this.</p> : null}
          <PlanCheckout ready={ready} publishableKey={ready ? publishableKey() : ""} prices={{ proMonth, proYear, ultraMonth, ultraYear }} />
          <form action={portalAction}>
            <button className="btn btn-ghost" disabled={!plan.stripeCustomerId}>Manage payment method</button>
          </form>
        </>
      )}
    </div>
  );
}
