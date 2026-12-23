import nodemailer from "nodemailer";
import { log } from "@/lib/log";

/** `replyTo` is for mail about someone else's message. Without it a reply goes to the no-reply sender. */
export type Mail = { to: string; subject: string; text: string; replyTo?: string };

/** Sign-in waits for its email. The nodemailer defaults are up to ten minutes. */
export const SMTP_TIMEOUTS = { connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 20_000 };

function smtpConfigured(): boolean {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASSWORD);
}

export async function sendMail(message: Mail): Promise<void> {
  const from = process.env.MAIL_FROM || "NerdCard <noreply@getnerdcard.com>";
  if (!smtpConfigured()) {
    if (process.env.NODE_ENV !== "production") {
      console.log(
        ["----- nerdcard-email -----", `to: ${message.to}`, `subject: ${message.subject}`, ...(message.replyTo ? [`reply-to: ${message.replyTo}`] : []), message.text, "----- end-nerdcard-email -----"].join(
          "\n",
        ),
      );
      return;
    }
    log("error", "SMTP is not configured; email was not sent");
    throw new Error("Email is not configured");
  }
  const port = Number(process.env.SMTP_PORT || 465);
  const secure = (process.env.SMTP_SECURE ?? "true") !== "false";
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD },
    ...SMTP_TIMEOUTS,
  });
  await transport.sendMail({ from, to: message.to, replyTo: message.replyTo, subject: message.subject, text: message.text });
  log("info", "email sent", { subject: message.subject });
}

/** Logs why an email failed, without the address or the message text. */
export function logMailError(scope: string, error: unknown): void {
  const reason = error && typeof error === "object" && "code" in error && error.code ? String(error.code) : "unknown";
  log("error", "email was not sent", { scope, reason });
}

/** For emails that must not break the action that triggers them. False when the email was not sent. */
export async function trySendMail(scope: string, message: Mail): Promise<boolean> {
  try {
    await sendMail(message);
    return true;
  } catch (error) {
    logMailError(scope, error);
    return false;
  }
}
