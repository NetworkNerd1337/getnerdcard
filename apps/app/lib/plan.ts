export const PLAN_IDS = ["free", "pro", "ultra"] as const;
export type PlanId = (typeof PLAN_IDS)[number];

const RANK: Record<PlanId, number> = { free: 0, pro: 1, ultra: 2 };

/** Shown only when Stripe has not returned an amount. Checkout still charges the Stripe Price. */
export const PRICE_FALLBACK = {
  pro: { month: "$4.99", year: "$49" },
  ultra: { month: "$8.99", year: "$89" },
} as const;

export function isPlanId(value: string): value is PlanId {
  return (PLAN_IDS as readonly string[]).includes(value);
}

function positiveInt(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 1 || value > 100) return fallback;
  return value;
}

export type PlanConfig = { id: PlanId; name: string; cards: number };

export function planCatalog(env: Record<string, string | undefined> = process.env): Record<PlanId, PlanConfig> {
  return {
    free: { id: "free", name: "Free", cards: 1 },
    pro: { id: "pro", name: "Pro", cards: positiveInt(env.PLAN_PRO_CARD_LIMIT, 5) },
    ultra: { id: "ultra", name: "Pro Ultra", cards: positiveInt(env.PLAN_ULTRA_CARD_LIMIT, 10) },
  };
}

export function cardLimit(plan: PlanId, env: Record<string, string | undefined> = process.env): number {
  return planCatalog(env)[plan].cards;
}

export function maxPlan(a: PlanId, b: PlanId): PlanId {
  return RANK[a] >= RANK[b] ? a : b;
}

/** Paid access continues through past_due. Canceled and unpaid fall back to Free. */
export function stripeGrantsPlan(status: string): boolean {
  return status === "active" || status === "trialing" || status === "past_due";
}

export function entitledPlan(input: { compPlan: PlanId | null; stripePlan: PlanId; status: string }): PlanId {
  const paid = stripeGrantsPlan(input.status) ? input.stripePlan : "free";
  return maxPlan(input.compPlan ?? "free", paid);
}

/** An admin override replaces the Stripe and complimentary result. Null means Standard. */
export function planWithOverride(input: {
  override: string | null | undefined;
  compPlan: PlanId | null;
  stripePlan: PlanId;
  status: string;
}): { plan: PlanId; legitimate: PlanId; override: PlanId | null } {
  const legitimate = entitledPlan({ compPlan: input.compPlan, stripePlan: input.stripePlan, status: input.status });
  const override = input.override && isPlanId(input.override) && input.override !== "free" ? input.override : null;
  return { plan: override ?? legitimate, legitimate, override };
}

export function priceEnv(plan: "pro" | "ultra", interval: "month" | "year", env: Record<string, string | undefined> = process.env): string {
  const key =
    plan === "pro"
      ? interval === "month"
        ? "STRIPE_PRICE_PRO_MONTHLY"
        : "STRIPE_PRICE_PRO_YEARLY"
      : interval === "month"
        ? "STRIPE_PRICE_ULTRA_MONTHLY"
        : "STRIPE_PRICE_ULTRA_YEARLY";
  return (env[key] || "").trim();
}

export function planForPrice(priceId: string, env: Record<string, string | undefined> = process.env): "pro" | "ultra" | null {
  if (!priceId) return null;
  if (priceId === priceEnv("pro", "month", env) || priceId === priceEnv("pro", "year", env)) return "pro";
  if (priceId === priceEnv("ultra", "month", env) || priceId === priceEnv("ultra", "year", env)) return "ultra";
  return null;
}

export type PlanChoice = `${"pro" | "ultra"}:${"month" | "year"}`;

/** Which plan and interval a Stripe price stands for, or null for a price that is no longer on sale. */
export function choiceForPrice(priceId: string | null, env: Record<string, string | undefined> = process.env): PlanChoice | null {
  if (!priceId) return null;
  for (const plan of ["pro", "ultra"] as const) {
    for (const interval of ["month", "year"] as const) if (priceEnv(plan, interval, env) === priceId) return `${plan}:${interval}`;
  }
  return null;
}

export function stripeConfigured(env: Record<string, string | undefined> = process.env): boolean {
  const secret = (env.STRIPE_SECRET_KEY || "").trim();
  const publishable = (env.STRIPE_PUBLISHABLE_KEY || env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || "").trim();
  const prices = [
    priceEnv("pro", "month", env),
    priceEnv("pro", "year", env),
    priceEnv("ultra", "month", env),
    priceEnv("ultra", "year", env),
  ];
  return Boolean(secret && publishable && prices.every(Boolean));
}
