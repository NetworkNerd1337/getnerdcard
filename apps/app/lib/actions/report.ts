"use server";

import type { ActionState } from "@/lib/action-state";
import { audit } from "@/lib/audit";
import { normalizeEmail } from "@/lib/email-address";
import { assertSameOrigin, requestMeta } from "@/lib/http";
import { SUPPORT_EMAIL } from "@/lib/legal";
import { trySendMail } from "@/lib/mail";
import { resolvePublic } from "@/lib/public-card";
import { rateLimit } from "@/lib/rate-limit";
import { isReportReason, REPORT_REASONS } from "@/lib/report";
import { appUrl } from "@/lib/time";

const THANKS = "Thank you. We will look at this card.";

export async function reportCardAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const blocked = await assertSameOrigin();
  if (blocked) return { error: blocked };
  if (String(formData.get("company_website") || "").trim()) return { ok: THANKS };
  const reason = String(formData.get("reason") || "");
  const details = String(formData.get("details") || "").trim().slice(0, 2000);
  const typed = String(formData.get("email") || "").trim();
  const email = typed ? normalizeEmail(typed) : null;
  if (!isReportReason(reason)) return { error: "Choose what is wrong with the card." };
  if (typed && !email) return { error: "Enter a valid email address, or leave it empty." };
  if (reason === "other" && details.length < 10) return { error: "Say what is wrong, in a sentence or two." };
  const meta = await requestMeta();
  const limited = await rateLimit(`report:ip:${meta.ip || "unknown"}`, "contact");
  if (!limited.ok) return { error: limited.message };
  const resolved = await resolvePublic(String(formData.get("username") || ""), String(formData.get("slug") || ""));
  if (!resolved) return { error: "That card is not public anymore." };
  // The visitor chooses the IP address header, so the mail about one card is limited as well. Past that
  // limit the card is already in the inbox several times, and one more report adds nothing.
  const perCard = await rateLimit(`report:card:${resolved.card.id}`, "contact");
  if (!perCard.ok) return { ok: THANKS };
  // No account on this entry: the owner's security log must not show that the card was reported.
  await audit({ action: "card_reported", metadata: { card: `${resolved.user.username}/${resolved.card.slug}`, reason } });
  const sent = await trySendMail("card-report", {
    to: process.env.ADMIN_EMAIL || SUPPORT_EMAIL,
    ...(email ? { replyTo: email } : {}),
    subject: `NerdCard report: ${resolved.user.username}`,
    text: [
      `Card: ${resolved.view.url}`,
      `Reason: ${REPORT_REASONS[reason]}`,
      `Reported by: ${email ?? "no email address given"}`,
      details || "No details given.",
      `To disable the card or the account, open ${appUrl()}/admin/users/${resolved.user.id}`,
    ].join("\n\n"),
  });
  if (!sent) return { error: `We could not send the report. Write to ${SUPPORT_EMAIL} instead.` };
  return { ok: THANKS };
}
