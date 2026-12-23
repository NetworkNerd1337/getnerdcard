"use client";

import { useActionState, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { loadStripe, type Appearance } from "@stripe/stripe-js";
import { checkoutAction } from "@/lib/actions/billing";
import type { PlanChoice } from "@/lib/plan";

const stripes = new Map<string, ReturnType<typeof loadStripe>>();

function stripeFor(key: string) {
  let hit = stripes.get(key);
  if (!hit) {
    hit = loadStripe(key);
    stripes.set(key, hit);
  }
  return hit;
}

function appearance(): Appearance {
  const light = typeof document !== "undefined" && document.documentElement.dataset.theme === "light";
  return light
    ? { theme: "stripe", variables: { colorPrimary: "#0e7490", colorBackground: "#ffffff", colorText: "#0c1b33", colorDanger: "#be123c", borderRadius: "16px", fontFamily: "Source Sans 3, sans-serif" } }
    : { theme: "night", variables: { colorPrimary: "#22d3ee", colorBackground: "#07182e", colorText: "#e7f2fb", colorDanger: "#fb7185", borderRadius: "16px", fontFamily: "Source Sans 3, sans-serif" } };
}

function PayBox({ summary }: { summary: string }) {
  const router = useRouter();
  const stripe = useStripe();
  const elements = useElements();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  return (
    <form
      className="mt-4 grid gap-3"
      onSubmit={async (event) => {
        event.preventDefault();
        if (!stripe || !elements) return;
        setPending(true);
        const result = await stripe.confirmPayment({
          elements,
          confirmParams: { return_url: `${window.location.origin}/dashboard/billing?paid=1` },
          redirect: "if_required",
        });
        setPending(false);
        if (result.error) setError(result.error.message || "Payment could not be confirmed.");
        else router.push("/dashboard/billing?paid=1");
      }}
    >
      <p className="text-sm text-nc-muted">{summary} <Link className="text-nc-cyan" href="/terms">Terms</Link>. <Link className="text-nc-cyan" href="/privacy">Privacy Policy</Link>.</p>
      <PaymentElement />
      {error ? <p className="text-sm text-nc-danger" role="alert">{error}</p> : null}
      <button className="btn btn-primary" disabled={pending || !stripe} aria-busy={pending}>{pending ? "Working…" : "Confirm payment"}</button>
    </form>
  );
}

export function PlanCheckout({
  ready,
  publishableKey,
  prices,
  limits,
  subscribed = false,
  current = null,
  canceling = false,
  complimentary = [],
}: {
  ready: boolean;
  publishableKey: string;
  prices: { proMonth: string; proYear: string; ultraMonth: string; ultraYear: string };
  /** How many personas each plan includes. The host can change them. */
  limits: { pro: number; ultra: number };
  subscribed?: boolean;
  /** What Stripe charges for now. */
  current?: PlanChoice | null;
  canceling?: boolean;
  /** Plans that an administrator already gives this account for free. */
  complimentary?: ("pro" | "ultra")[];
}) {
  const [interval, setInterval] = useState<"month" | "year">("month");
  const [choice, setChoice] = useState<{ name: string; price: string; cadence: string } | null>(null);
  const [state, action, pending] = useActionState(checkoutAction, { error: "" });
  const secret = "clientSecret" in state ? state.clientSecret : undefined;
  const stripePromise = useMemo(() => (publishableKey ? stripeFor(publishableKey) : null), [publishableKey]);
  const plans = [
    ["pro", "Pro", interval === "month" ? prices.proMonth : prices.proYear],
    ["ultra", "Pro Ultra", interval === "month" ? prices.ultraMonth : prices.ultraYear],
  ] as const;
  return (
    <div className="grid gap-4">
      <div className="flex gap-2" role="group" aria-label="Billing period">
        <button type="button" aria-pressed={interval === "month"} className={interval === "month" ? "btn btn-primary" : "btn btn-ghost"} onClick={() => setInterval("month")}>Monthly</button>
        <button type="button" aria-pressed={interval === "year"} className={interval === "year" ? "btn btn-primary" : "btn btn-ghost"} onClick={() => setInterval("year")}>Yearly</button>
      </div>
      {subscribed ? <p className="text-sm text-nc-muted">Choosing another plan changes it now. The difference for the rest of the period is charged to your saved payment method. Time you already paid for becomes a credit.</p> : null}
      <div className="grid gap-3 md:grid-cols-2">
        {plans.map(([id, name, price]) => (
          <article key={id} className="panel p-5">
            <h2 className="font-display text-2xl">{name}</h2>
            <p className="mt-2 text-sm">Up to {limits[id]} personas, each with its own link and QR code.</p>
            <p className="mt-2 text-nc-cyan">{price} / {interval === "month" ? "month" : "year"}</p>
            {subscribed && !canceling && current === `${id}:${interval}` ? (
              <p className="mt-4 text-sm font-semibold">This is your plan.</p>
            ) : !subscribed && complimentary.includes(id) ? (
              <p className="mt-4 text-sm font-semibold">Included in your complimentary plan.</p>
            ) : ready ? (
              <form action={action} className="mt-4" onSubmit={() => setChoice({ name, price, cadence: interval === "month" ? "every month" : "every year" })}>
                <input type="hidden" name="plan" value={id} />
                <input type="hidden" name="interval" value={interval} />
                <button className="btn btn-primary" disabled={pending} aria-busy={pending}>{pending ? "Working…" : `${!subscribed ? "Subscribe to" : canceling && current === `${id}:${interval}` ? "Keep" : "Choose"} ${name}`}</button>
              </form>
            ) : (
              <button className="btn btn-ghost mt-4" type="button" disabled>Coming soon</button>
            )}
          </article>
        ))}
      </div>
      {state.error ? <p className="text-sm text-nc-danger" role="alert">{state.error}</p> : null}
      {state.ok ? <p className="text-sm text-nc-ok" role="status">{state.ok}</p> : null}
      {secret && stripePromise ? (
        <div className="panel p-5">
          <h2 className="font-display text-xl">Payment</h2>
          <Elements key={secret} stripe={stripePromise} options={{ clientSecret: secret, appearance: appearance() }}>
            <PayBox
              summary={choice ? `${choice.name} renews at ${choice.price} ${choice.cadence} until you cancel. Cancel anytime in Plans & billing or the customer portal. Cancellation takes effect at the end of the period you already paid for.` : "This subscription renews until you cancel. Cancel anytime in Plans & billing. Cancellation takes effect at the end of the current period."}
            />
          </Elements>
        </div>
      ) : null}
    </div>
  );
}
