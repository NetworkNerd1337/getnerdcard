"use server";

import { z } from "zod";
import type { ActionState } from "@/lib/action-state";
import { assertSameOrigin, requestMeta } from "@/lib/http";
import { trySendMail } from "@/lib/mail";
import { normalizeEmail } from "@/lib/email-address";
import { rateLimit } from "@/lib/rate-limit";

const schema = z.object({
  name: z.string().trim().min(1).max(80),
  email: z.string().trim().max(255),
  message: z.string().trim().min(10).max(2000),
});

export async function contactAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const blocked = await assertSameOrigin();
  if (blocked) return { error: blocked };
  if (String(formData.get("company_website") || "").trim()) return { ok: "Message received." };
  const parsed = schema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    message: formData.get("message"),
  });
  const email = parsed.success ? normalizeEmail(parsed.data.email) : null;
  if (!parsed.success || !email) return { error: "Check the form and try again." };
  const meta = await requestMeta();
  const limited = await rateLimit(`contact:ip:${meta.ip || "unknown"}`, "contact");
  if (!limited.ok) return { error: limited.message };
  const to = process.env.ADMIN_EMAIL || "ryan@networknerd1337.com";
  const sent = await trySendMail("contact", {
    to,
    replyTo: email,
    subject: `NerdCard contact from ${parsed.data.name}`,
    text: `From: ${parsed.data.name} <${email}>\n\n${parsed.data.message}`,
  });
  if (!sent) return { error: "We could not send that message. Try again in a few minutes." };
  return { ok: "Message received. We'll reply by email." };
}
