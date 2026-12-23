import type { RowDataPacket } from "mysql2";
import mysql from "mysql2/promise";
import nodemailer from "nodemailer";
import rules from "@/data/username.json";
import { randomToken, tokenHash } from "@/lib/crypto";
import { dbConfigFromEnv } from "@/lib/db";
import { normalizeEmail } from "@/lib/email-address";
import { EMBEDDED_MIGRATIONS } from "@/lib/embedded-migrations";
import { SMTP_TIMEOUTS } from "@/lib/mail";
import { loadSecret } from "@/lib/secrets";
import { validateUsernameFormat } from "@/lib/username";

const STARTUP_LOCK = "nerdcard_startup";

type LockRow = RowDataPacket & { locked: number | string | null };
type IdRow = RowDataPacket & { id: string };
type MetaRow = RowDataPacket & { value: string };
type UserHit = RowDataPacket & {
  id: string;
  email: string;
  username: string;
  password_hash: string | null;
};

type BootstrapKind = "admin" | "assistant";

const SCHEMA_MIGRATIONS = `CREATE TABLE IF NOT EXISTS schema_migrations (
  id VARCHAR(64) NOT NULL,
  applied_at DATETIME(3) NOT NULL,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`;

function startupFailure(code: string): Error {
  console.error(JSON.stringify({ level: "error", message: "startup failed", code }));
  return Object.assign(new Error("startup failed"), { code });
}

function statementsOf(sql: string): string[] {
  return sql
    .replace(/^\s*--.*$/gm, "")
    .split(/;\s*(?:\n|$)/)
    .map((part) => part.trim())
    .filter(Boolean);
}

async function migrate(conn: mysql.Connection): Promise<void> {
  await conn.query(SCHEMA_MIGRATIONS);
  for (const migration of EMBEDDED_MIGRATIONS) {
    const [done] = await conn.query<IdRow[]>("SELECT id FROM schema_migrations WHERE id = ?", [migration.id]);
    if (done.length) continue;
    for (const statement of statementsOf(migration.sql)) await conn.query(statement);
    await conn.query("INSERT INTO schema_migrations (id, applied_at) VALUES (?, UTC_TIMESTAMP(3))", [migration.id]);
    console.log(JSON.stringify({ level: "info", message: "migration applied", id: migration.id }));
  }
}

async function backfillCards(conn: mysql.Connection): Promise<void> {
  const [missing] = await conn.query<IdRow[]>("SELECT id FROM users u WHERE NOT EXISTS (SELECT 1 FROM cards c WHERE c.user_id = u.id)");
  for (const row of missing) {
    const id = crypto.randomUUID();
    await conn.query(
      `INSERT INTO cards (
        id, user_id, slug, label, is_default, status, first_name, last_name, display_name, pronouns,
        job_title, company, bio, location, address_json, phones_json, websites_json, socials_json,
        visibility_json, card_theme_json, public_profile, avatar_updated_at, created_at, updated_at
      )
      SELECT ?, id, 'card', 'Card', 1, 'active', first_name, last_name, display_name, pronouns,
        job_title, company, bio, location, address_json, phones_json, websites_json, socials_json,
        visibility_json, card_theme_json, public_profile, avatar_updated_at, UTC_TIMESTAMP(3), UTC_TIMESTAMP(3)
      FROM users WHERE id = ?`,
      [id, row.id],
    );
    await conn.query(
      "INSERT INTO card_images (card_id, mime, bytes, updated_at) SELECT ?, mime, bytes, updated_at FROM profile_images WHERE user_id = ?",
      [id, row.id],
    );
    await conn.query("UPDATE analytics_events SET card_id = ? WHERE user_id = ? AND card_id IS NULL", [id, row.id]);
  }
}

async function seedReserved(conn: mysql.Connection): Promise<void> {
  for (const name of rules.reserved) {
    await conn.query(
      "INSERT IGNORE INTO reserved_usernames (name, reason, is_system) VALUES (?, ?, 1)",
      [name, "Built-in route or reserved name"],
    );
  }
}

function validUsername(value: string | undefined): string | null {
  const checked = validateUsernameFormat(String(value ?? ""));
  return checked.ok ? checked.value : null;
}

/** Sends the invite, or leaves it for the next start. A mail outage must not keep the whole app down. */
async function inviteOnce(conn: mysql.Connection, secret: string, userId: string, email: string, username: string, kind: BootstrapKind): Promise<void> {
  // Checked before the link is made, because a new link ends the one a person may have just asked for.
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASSWORD) {
    console.log(JSON.stringify({ level: process.env.NODE_ENV === "production" ? "error" : "info", message: `${kind} bootstrap email not sent; SMTP is not configured` }));
    return;
  }
  try {
    await sendInvite(conn, secret, userId, email, username, kind);
  } catch (error) {
    const reason = error && typeof error === "object" && "code" in error && error.code ? String(error.code) : "unknown";
    console.error(JSON.stringify({ level: "error", message: `${kind} bootstrap email failed`, reason }));
    return;
  }
  await metaSet(conn, `bootstrap_sent:${kind}`, userId);
  logBootstrap(kind, "sent");
}

function logBootstrap(kind: BootstrapKind, event: "invalid" | "conflict" | "taken" | "sent"): void {
  const message =
    kind === "assistant"
      ? event === "sent"
        ? "assistant bootstrap email sent"
        : event === "conflict"
          ? "assistant bootstrap skipped: email and username belong to different accounts"
          : event === "taken"
            ? "assistant bootstrap skipped: username is already in use"
            : "assistant bootstrap skipped: invalid email or username"
      : event === "sent"
        ? "admin bootstrap email sent"
        : event === "conflict"
          ? "admin bootstrap skipped: email and username belong to different accounts"
          : event === "taken"
            ? "admin bootstrap skipped: username is already in use"
            : "admin bootstrap skipped: invalid email or username";
  console.log(JSON.stringify({ level: "info", message }));
}

async function sendMail(message: { to: string; subject: string; text: string }): Promise<void> {
  const from = process.env.MAIL_FROM || "NerdCard <noreply@getnerdcard.com>";
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 465),
    secure: (process.env.SMTP_SECURE ?? "true") !== "false",
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD },
    ...SMTP_TIMEOUTS,
  });
  await transport.sendMail({ from, to: message.to, subject: message.subject, text: message.text });
}

async function metaGet(conn: mysql.Connection, name: string): Promise<string> {
  const [rows] = await conn.query<MetaRow[]>("SELECT value FROM app_meta WHERE name = ?", [name]);
  return rows[0]?.value ?? "";
}

async function metaSet(conn: mysql.Connection, name: string, value: string): Promise<void> {
  await conn.query(
    `INSERT INTO app_meta (name, value, updated_at) VALUES (?, ?, UTC_TIMESTAMP(3))
     ON DUPLICATE KEY UPDATE value = VALUES(value), updated_at = UTC_TIMESTAMP(3)`,
    [name, value],
  );
}

async function sendInvite(
  conn: mysql.Connection,
  secret: string,
  userId: string,
  email: string,
  username: string,
  kind: BootstrapKind,
): Promise<void> {
  const raw = randomToken();
  const appUrl = (process.env.APP_URL || "http://127.0.0.1:3001").replace(/\/$/, "");
  await conn.query(
    "UPDATE email_tokens SET used_at = UTC_TIMESTAMP(3) WHERE user_id = ? AND purpose = 'password_reset' AND used_at IS NULL",
    [userId],
  );
  await conn.query(
    `INSERT INTO email_tokens (id, user_id, purpose, token_hash, expires_at, created_at)
     VALUES (?, ?, 'password_reset', ?, UTC_TIMESTAMP(3) + INTERVAL 72 HOUR, UTC_TIMESTAMP(3))`,
    [crypto.randomUUID(), userId, tokenHash(secret, raw)],
  );
  const link = `${appUrl}/reset-password?token=${encodeURIComponent(raw)}`;
  await sendMail({
    to: email,
    subject: kind === "assistant" ? "Set your NerdCard assistant password" : "Set your NerdCard admin password",
    text: [
      `The ${kind} account (${username}) is ready on NerdCard.`,
      "No password was set for you. This link expires in 72 hours and works once:",
      link,
      "If you did not expect this, you can ignore it.",
    ].join("\n\n"),
  });
}

async function bootstrapAccount(
  conn: mysql.Connection,
  secret: string,
  spec: {
    kind: BootstrapKind;
    email: string | undefined;
    username: string | undefined;
    role: "admin" | "user";
    mfaRequired: boolean;
    mfaMethod: "email" | null;
  },
): Promise<void> {
  const email = normalizeEmail(String(spec.email ?? ""));
  const username = validUsername(spec.username);
  if (!email || !username) {
    logBootstrap(spec.kind, "invalid");
    return;
  }
  const [byEmail] = await conn.query<UserHit[]>("SELECT id, email, username, password_hash FROM users WHERE email = ?", [email]);
  const [byName] = await conn.query<UserHit[]>("SELECT id, email, username, password_hash FROM users WHERE username = ?", [username]);
  const emailRow = byEmail[0];
  const nameRow = byName[0];
  if (emailRow && nameRow && emailRow.id !== nameRow.id) {
    logBootstrap(spec.kind, "conflict");
    return;
  }
  if (nameRow && nameRow.email !== email) {
    logBootstrap(spec.kind, "taken");
    return;
  }
  const existing = emailRow || nameRow;
  if (existing) {
    const sentFor = await metaGet(conn, `bootstrap_sent:${spec.kind}`);
    if (!existing.password_hash && sentFor !== existing.id) await inviteOnce(conn, secret, existing.id, email, username, spec.kind);
    return;
  }
  const id = crypto.randomUUID();
  await conn.query(
    `INSERT INTO users (
      id, email, email_verified_at, username, password_hash, role, status, bootstrap_kind, mfa_required,
      mfa_method, public_profile, created_at, updated_at
    ) VALUES (?, ?, UTC_TIMESTAMP(3), ?, NULL, ?, 'active', ?, ?, ?, 1, UTC_TIMESTAMP(3), UTC_TIMESTAMP(3))`,
    [id, email, username, spec.role, spec.kind, spec.mfaRequired ? 1 : 0, spec.mfaMethod],
  );
  await conn.query(
    `INSERT INTO audit_events (user_id, actor_id, action, metadata_json, created_at)
     VALUES (?, ?, 'bootstrap_account', ?, UTC_TIMESTAMP(3))`,
    [id, id, JSON.stringify({ bootstrap: true, kind: spec.kind, username, role: spec.role, mfa: spec.mfaMethod || "none" })],
  );
  await inviteOnce(conn, secret, id, email, username, spec.kind);
}

async function runStartupLocked(): Promise<void> {
  const cfg = dbConfigFromEnv();
  if (!cfg) throw startupFailure("database-not-configured");
  const conn = await mysql.createConnection({ ...cfg, timezone: "Z", charset: "utf8mb4", multipleStatements: false });
  let locked = false;
  try {
    const [lockRows] = await conn.query<LockRow[]>("SELECT GET_LOCK(?, 60) AS locked", [STARTUP_LOCK]);
    locked = Number(lockRows[0]?.locked) === 1;
    if (!locked) throw startupFailure("lock-not-acquired");
    await migrate(conn);
    await seedReserved(conn);
    const secret = await loadSecret(conn, "AUTH_SECRET", process.env.AUTH_SECRET);
    await loadSecret(conn, "DATA_ENCRYPTION_KEY", process.env.DATA_ENCRYPTION_KEY);
    if (process.env.ADMIN_EMAIL && process.env.ADMIN_USERNAME) {
      await bootstrapAccount(conn, secret, {
        kind: "admin",
        email: process.env.ADMIN_EMAIL,
        username: process.env.ADMIN_USERNAME,
        role: "admin",
        mfaRequired: false,
        mfaMethod: null,
      });
    }
    if (process.env.ASSISTANT_EMAIL) {
      await bootstrapAccount(conn, secret, {
        kind: "assistant",
        email: process.env.ASSISTANT_EMAIL,
        username: process.env.ASSISTANT_USERNAME || "grokbot",
        role: process.env.ASSISTANT_ROLE === "admin" ? "admin" : "user",
        mfaRequired: true,
        mfaMethod: "email",
      });
    }
    await backfillCards(conn);
    console.log(JSON.stringify({ level: "info", message: "startup complete" }));
  } finally {
    if (locked) {
      try {
        await conn.query("SELECT RELEASE_LOCK(?)", [STARTUP_LOCK]);
      } catch {
        // The connection is closing. MySQL releases the advisory lock with it.
      }
    }
    await conn.end();
  }
}

let startupPromise: Promise<void> | null = null;

export function ensureStartup(): Promise<void> {
  if (!startupPromise) {
    startupPromise = runStartupLocked().catch((error: unknown) => {
      startupPromise = null;
      if (error instanceof Error && error.message === "startup failed") throw error;
      const code =
        error && typeof error === "object" && "code" in error && error.code ? String(error.code) : "unknown";
      console.error(JSON.stringify({ level: "error", message: "startup failed", code }));
      throw Object.assign(new Error("startup failed"), { code });
    });
  }
  return startupPromise;
}

export function runStartup(): Promise<void> {
  return ensureStartup();
}
