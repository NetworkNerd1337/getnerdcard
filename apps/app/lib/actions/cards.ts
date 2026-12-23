"use server";

import { redirect } from "next/navigation";
import { assertSameOrigin, requestMeta } from "@/lib/http";
import { audit } from "@/lib/audit";
import { createCard, deleteCard, editableCard, renameCard, selectCard, setDefaultCard } from "@/lib/cards";
import { withNotice } from "@/lib/notices";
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
  if (!created.ok && created.reason === "limit") redirect(withNotice("/dashboard/billing", "Upgrade to add another card"));
  if (!created.ok) redirect(withNotice("/dashboard", "Could not create that persona. Try another name."));
  await selectCard(gate.session.user.id, created.card.id);
  redirect(withNotice("/dashboard/profile", "Persona created"));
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
  const id = String(formData.get("card") || "");
  const ok = await setDefaultCard(gate.session.user.id, id);
  if (ok) await selectCard(gate.session.user.id, id);
  redirect(ok ? withNotice("/dashboard", "Public card updated") : withNotice("/dashboard", "That persona was not found"));
}

export async function renameCardAction(formData: FormData): Promise<void> {
  const gate = await owner();
  if (!gate.session) return;
  const owned = await editableCard(gate.session.user, String(formData.get("card") || ""));
  if (!owned.ok) redirect(withNotice("/dashboard/profile", owned.error));
  const saved = await renameCard(owned.card, String(formData.get("label") || ""));
  await selectCard(gate.session.user.id, owned.card.id);
  redirect(withNotice("/dashboard/profile", saved ? "Persona name saved" : "Type a name for the persona."));
}

export async function deleteCardAction(formData: FormData): Promise<void> {
  const gate = await owner();
  if (!gate.session) return;
  const userId = gate.session.user.id;
  const result = await deleteCard(userId, String(formData.get("card") || ""));
  if (!result.ok) {
    redirect(withNotice("/dashboard", result.reason === "default" ? "Set another persona as the default before you delete this one." : "That persona was not found"));
  }
  const meta = await requestMeta();
  await audit({ action: "persona_deleted", userId, actorId: userId, ip: meta.ip, userAgent: meta.userAgent, metadata: { persona: result.name } });
  redirect(withNotice("/dashboard", "Persona deleted"));
}
