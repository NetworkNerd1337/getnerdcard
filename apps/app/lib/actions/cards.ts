"use server";

import { redirect } from "next/navigation";
import { assertSameOrigin } from "@/lib/http";
import { accountPlan, createCard, listCards, selectCard, setDefaultCard } from "@/lib/cards";
import { getSession } from "@/lib/session";

async function owner() {
  const blocked = await assertSameOrigin();
  if (blocked) return { error: blocked, session: null };
  const session = await getSession();
  if (!session) redirect("/login?next=/dashboard");
  return { error: null, session };
}

export async function createCardAction(formData: FormData): Promise<void> {
  const gate = await owner();
  if (!gate.session) return;
  const label = String(formData.get("label") || "Card");
  const created = await createCard(gate.session.user.id, label);
  if (!created.ok) redirect("/dashboard/billing?notice=Upgrade+to+add+another+card");
  redirect("/dashboard/profile?notice=Persona+created");
}

export async function selectCardAction(formData: FormData): Promise<void> {
  const gate = await owner();
  if (!gate.session) return;
  await selectCard(gate.session.user.id, String(formData.get("card") || ""));
  redirect("/dashboard");
}

export async function setDefaultCardAction(formData: FormData): Promise<void> {
  const gate = await owner();
  if (!gate.session) return;
  const ok = await setDefaultCard(gate.session.user.id, String(formData.get("card") || ""));
  redirect(ok ? "/dashboard?notice=Public+card+updated" : "/dashboard?notice=That+persona+was+not+found");
}

export async function cardLimitState(userId: string): Promise<{ count: number; limit: number; atLimit: boolean }> {
  const [plan, rows] = await Promise.all([accountPlan(userId), listCards(userId)]);
  return { count: rows.length, limit: plan.limit, atLimit: rows.length >= plan.limit };
}
