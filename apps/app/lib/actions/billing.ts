"use server";

import { redirect } from "next/navigation";
import type { ActionState } from "@/lib/action-state";
import { beginCheckout, portalUrl } from "@/lib/billing";
import { storedPlan } from "@/lib/cards";
import { assertSameOrigin } from "@/lib/http";
import { withNotice } from "@/lib/notices";
import { stripeConfigured } from "@/lib/plan";
import { getSession } from "@/lib/session";
import { logStripeError } from "@/lib/stripe-error";

async function owner() {
  const blocked = await assertSameOrigin();
  if (blocked) return { error: blocked, session: null };
  const session = await getSession();
  if (!session) redirect("/login?next=/dashboard/billing");
  return { error: null, session };
}

export async function checkoutAction(_prev: ActionState & { clientSecret?: string }, formData: FormData): Promise<ActionState & { clientSecret?: string }> {
  const gate = await owner();
  if (gate.error || !gate.session) return { error: gate.error || "Sign in required." };
  if (!stripeConfigured()) return { error: "Coming soon" };
  const plan = String(formData.get("plan") || "");
  const interval = String(formData.get("interval") || "");
  if ((plan !== "pro" && plan !== "ultra") || (interval !== "month" && interval !== "year")) {
    return { error: "Choose a plan." };
  }
  if ((await storedPlan(gate.session.user.id)).override) return { error: "An administrator set this plan. Purchases are off until that is cleared." };
  try {
    const result = await beginCheckout(gate.session.user, plan, interval);
    if ("error" in result) return { error: result.error };
    if ("message" in result) return { ok: result.message };
    return { ok: "", clientSecret: result.clientSecret };
  } catch (error) {
    logStripeError(error, "checkout");
    return { error: "Billing is not available yet." };
  }
}

export async function portalAction(): Promise<void> {
  const gate = await owner();
  if (!gate.session) return;
  let url: string | null = null;
  try {
    url = await portalUrl(gate.session.user.id);
  } catch (error) {
    logStripeError(error, "portal");
    redirect(withNotice("/dashboard/billing", "Billing is not available yet"));
  }
  if (!url) redirect(withNotice("/dashboard/billing", "Coming soon"));
  redirect(url);
}
