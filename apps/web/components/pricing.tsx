"use client";

import { useState } from "react";
import { PLANS, SIGNUP_URL } from "@/lib/site";

export function Pricing({ heading = "Plans", level = "h2" }: { heading?: string; level?: "h1" | "h2" }) {
  const [yearly, setYearly] = useState(false);
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          {level === "h1" ? <h1 className="page-title">{heading}</h1> : <h2 className="page-title">{heading}</h2>}
          <p className="mt-2 max-w-2xl text-nc-muted">One card is free. Pro is $4.99/mo or $49/yr. Pro Ultra is $8.99/mo or $89/yr.</p>
        </div>
        <div className="flex gap-2" role="group" aria-label="Billing period">
          <button type="button" className={yearly ? "btn btn-ghost" : "btn btn-primary"} aria-pressed={!yearly} onClick={() => setYearly(false)}>Monthly</button>
          <button type="button" className={yearly ? "btn btn-primary" : "btn btn-ghost"} aria-pressed={yearly} onClick={() => setYearly(true)}>Yearly</button>
        </div>
      </div>
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {PLANS.map((plan) => {
          const price = plan.id === "free" ? "$0" : yearly ? plan.year : plan.month;
          const cadence = plan.id === "free" ? "forever" : yearly ? "per year" : "per month";
          return (
            <article key={plan.id} className={`panel flex flex-col p-5 ${plan.id === "pro" ? "ring-1 ring-nc-cyan" : ""}`}>
              <h3 className="font-display text-2xl">{plan.name}</h3>
              <p className="mt-2 font-semibold">{plan.cards === 1 ? "1 card" : `Up to ${plan.cards} cards`}</p>
              <p className="mt-3 font-display text-3xl text-nc-cyan">{price}</p>
              <p className="text-sm text-nc-muted">{cadence}</p>
              <p className="mt-3 flex-1 text-sm leading-6 text-nc-muted">{plan.detail}</p>
              <a className="btn btn-primary mt-5 w-full" href={SIGNUP_URL}>{plan.cta}</a>
            </article>
          );
        })}
      </div>
      <p className="mt-4 text-sm text-nc-muted">You sign up free, then choose a paid plan in the app if you want one. Cancel anytime. The paid plan lasts through the period you already paid for. Extra cards pause instead of being deleted.</p>
    </div>
  );
}
