import { portalAction } from "@/lib/actions/billing";
import { billingDetails, displayPrice, publishableKey, refreshSubscription } from "@/lib/billing";
import { accountPlan } from "@/lib/cards";
import { PlanCheckout } from "@/components/plan-checkout";
import type { PlanPause } from "@/lib/billing-store";
import { choiceForPrice, maxPlan, planCatalog, stripeConfigured, stripeGrantsPlan } from "@/lib/plan";
import { getSession } from "@/lib/session";

export const metadata = { title: "Plans & billing" };

/** Stripe appends redirect_status when a bank or wallet step sent the person away and back. */
function paymentMessage(status: string | undefined, planName: string | null): string {
  if (status === "failed") return "That payment did not go through. You were not charged. Choose a plan to try again.";
  if (planName) return `Payment received. You are on ${planName}.`;
  return "Your payment is being confirmed. Your plan updates as soon as Stripe finishes.";
}

/** Takes a database time or Stripe's Unix seconds. */
function dayOf(time: string | number): string {
  const date = typeof time === "number" ? new Date(time * 1000) : new Date(`${time.replace(" ", "T")}Z`);
  return new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" }).format(date);
}

/** Stripe resumes a paused subscription, and charges for it, without asking again. */
function pauseMessage(paused: boolean, pause: PlanPause | null): string {
  const until = pause?.until ? dayOf(pause.until) : null;
  if (paused) return ` Your subscription is paused.${until ? ` It resumes on ${until}, and Stripe charges you again then.` : ""} Resume or cancel it below. Subscribing here starts a new one in its place.`;
  if (!pause) return "";
  return ` It pauses on ${dayOf(pause.from)}${until ? ` and resumes on ${until}. The paid plan is off in between, and Stripe charges you again when it resumes.` : "."}`;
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
  const subscribed = stripeGrantsPlan(plan.status);
  const paused = plan.status === "paused";
  // A paused subscription starts charging again by itself, so it needs the same way out.
  const managed = subscribed || paused;
  const { compPlan } = plan;
  const none = { card: null, pause: null };
  const [proMonth, proYear, ultraMonth, ultraYear, { card, pause }] = overridden
    ? ["", "", "", "", none]
    : await Promise.all([
        displayPrice("pro", "month"),
        displayPrice("pro", "year"),
        displayPrice("ultra", "month"),
        displayPrice("ultra", "year"),
        plan.stripeCustomerId ? billingDetails(session.user.id, plan.stripeCustomerId, plan.stripeSubscriptionId) : none,
      ]);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">Plans & billing</h1>
        <p className="mt-2 text-nc-muted">
          You are on {catalog[plan.plan].name}. {catalog[plan.plan].cards === 1 ? "One persona is included." : `Up to ${catalog[plan.plan].cards} personas.`}
          {overridden ? " Plan set by an administrator." : plan.compPlan ? " A complimentary plan is applied." : ""}
          {subscribed && plan.cancelAtPeriodEnd && plan.currentPeriodEnd ? ` It is canceled. Access continues until ${dayOf(plan.currentPeriodEnd)}.` : ""}
          {plan.status === "past_due" ? " A payment is past due. Pay it, or change your card, under Cancel or manage below. Your personas stay available while Stripe retries it." : ""}
          {managed ? pauseMessage(paused, pause) : ""}
        </p>
      </div>
      {query.paid ? <p className="panel p-4 text-sm" role="status">{paymentMessage(query.redirect_status, plan.plan === "free" ? null : catalog[plan.plan].name)}</p> : null}
      <article className="panel p-5">
        <h2 className="font-display text-2xl">Free</h2>
        <p className="mt-2 text-sm text-nc-muted">One public card at your username. Always included.</p>
      </article>
      {overridden ? (
        <p className="panel p-4 text-sm" role="status">Plan set by an administrator. You cannot buy or change a plan while it is set.{subscribed ? " You also have a paid subscription. It keeps renewing until you cancel it below." : ""}</p>
      ) : (
        <>
          {card ? <p className="text-sm text-nc-muted">Card on file from Stripe: {card.brand} ···· {card.last4}, expires {card.expMonth}/{card.expYear}. NerdCard does not store this.</p> : null}
          <PlanCheckout
            ready={ready}
            publishableKey={ready ? publishableKey() : ""}
            prices={{ proMonth, proYear, ultraMonth, ultraYear }}
            limits={{ pro: catalog.pro.cards, ultra: catalog.ultra.cards }}
            subscribed={subscribed}
            current={choiceForPrice(plan.stripePriceId)}
            canceling={plan.cancelAtPeriodEnd}
            complimentary={(["pro", "ultra"] as const).filter((id) => compPlan !== null && maxPlan(compPlan, id) === compPlan)}
          />
        </>
      )}
      {plan.stripeCustomerId ? (
        <section className="panel space-y-3 p-5">
          <h2 className="font-display text-xl">{managed ? "Cancel or manage your subscription" : "Payment methods and invoices"}</h2>
          <p className="text-sm text-nc-muted">
            {paused
              ? "Stripe's page opens. Resume or cancel there, change your card, or get your invoices."
              : subscribed
              ? "Stripe's page opens. Cancel there, change your card, or get your invoices. After you cancel, you keep the plan until the end of the period you paid for."
              : "Stripe's page opens with your saved cards and past invoices."}
          </p>
          <form action={portalAction}>
            <button className="btn btn-ghost">{managed ? "Cancel or manage" : "Open Stripe"}</button>
          </form>
        </section>
      ) : null}
    </div>
  );
}
