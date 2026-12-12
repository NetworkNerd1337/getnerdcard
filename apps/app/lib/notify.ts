import { sendMail } from "@/lib/mail";
import { log } from "@/lib/log";
import { appUrl } from "@/lib/time";
import type { UserRow } from "@/lib/schema";

export async function notify(user: Pick<UserRow, "email">, subject: string, lines: string[]): Promise<void> {
  try {
    await sendMail({ to: user.email, subject, text: lines.join("\n\n") });
  } catch (error) {
    log("error", "notification failed", { subject, error: error instanceof Error ? error.message : "error" });
  }
}

export function signInNotice(meta: { ip: string; userAgent: string }): string[] {
  return [
    "A new sign-in to your NerdCard account just succeeded.",
    `When: ${new Date().toISOString()}`,
    `IP: ${meta.ip || "unknown"}`,
    `Device: ${meta.userAgent || "unknown"}`,
    `If this was not you, reset your password: ${appUrl()}/forgot-password`,
  ];
}
