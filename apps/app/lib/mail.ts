import nodemailer from "nodemailer";
import { log } from "@/lib/log";

export type Mail = { to: string; subject: string; text: string };

function smtpConfigured(): boolean {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASSWORD);
}

export async function sendMail(message: Mail): Promise<void> {
  const from = process.env.MAIL_FROM || "NerdCard <noreply@getnerdcard.com>";
  if (!smtpConfigured()) {
    if (process.env.NODE_ENV !== "production") {
      console.log(
        ["----- nerdcard-email -----", `to: ${message.to}`, `subject: ${message.subject}`, message.text, "----- end-nerdcard-email -----"].join(
          "\n",
        ),
      );
      return;
    }
    log("error", "SMTP is not configured; email was not sent", { to: message.to, subject: message.subject });
    throw new Error("Email is not configured");
  }
  const port = Number(process.env.SMTP_PORT || 465);
  const secure = (process.env.SMTP_SECURE ?? "true") !== "false";
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD },
  });
  await transport.sendMail({ from, to: message.to, subject: message.subject, text: message.text });
  log("info", "email sent", { subject: message.subject });
}
