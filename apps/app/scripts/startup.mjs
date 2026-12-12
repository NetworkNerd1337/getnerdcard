import { createHash, randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import mysql from "mysql2/promise";
import nodemailer from "nodemailer";
import rules from "../data/username.json" with { type: "json" };

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const usernamePattern = new RegExp(rules.pattern);
const reserved = new Set(rules.reserved);
const EMAIL_RE =
  /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;

const STARTUP_LOCK = "nerdcard_startup";

function dbConfig() {
  if (process.env.DATABASE_URL) {
    const url = new URL(process.env.DATABASE_URL);
    return {
      host: url.hostname,
      port: Number(url.port || 3306),
      user: decodeURIComponent(url.username),
      password: decodeURIComponent(url.password),
      database: decodeURIComponent(url.pathname.replace(/^\//, "")),
    };
  }
  if (!process.env.DB_HOST || !process.env.DB_USER || !process.env.DB_NAME) return null;
  return {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD ?? "",
    database: process.env.DB_NAME,
  };
}

function tokenHash(secret, token) {
  return createHash("sha256").update(secret).update(":").update(token).digest("hex");
}

async function loadSecret(conn, name, envValue) {
  if (envValue && envValue.length >= 32) return envValue;
  const dir = process.env.NERDCARD_DATA_DIR;
  if (dir) {
    const file = join(dir, name);
    if (existsSync(file)) return readFileSync(file, "utf8").trim();
    const value = randomBytes(32).toString("base64url");
    mkdirSync(dir, { recursive: true });
    writeFileSync(file, value, { mode: 0o600 });
    return value;
  }
  const [rows] = await conn.query("SELECT value FROM app_secrets WHERE name = ?", [name]);
  if (rows.length && rows[0].value) return rows[0].value;
  const value = randomBytes(32).toString("base64url");
  await conn.query("INSERT IGNORE INTO app_secrets (name, value, created_at) VALUES (?, ?, UTC_TIMESTAMP(3))", [name, value]);
  const [again] = await conn.query("SELECT value FROM app_secrets WHERE name = ?", [name]);
  if (!again[0]?.value) throw new Error(`Could not persist ${name}`);
  return again[0].value;
}

async function migrate(conn) {
  await conn.query(
    `CREATE TABLE IF NOT EXISTS schema_migrations (
      id VARCHAR(64) NOT NULL,
      applied_at DATETIME(3) NOT NULL,
      PRIMARY KEY (id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  );
  const dir = join(root, "migrations");
  const files = readdirSync(dir).filter((name) => name.endsWith(".sql")).sort();
  for (const file of files) {
    const id = file.replace(/\.sql$/, "");
    const [done] = await conn.query("SELECT id FROM schema_migrations WHERE id = ?", [id]);
    if (done.length) continue;
    const sqlText = readFileSync(join(dir, file), "utf8").replace(/^\s*--.*$/gm, "");
    const statements = sqlText.split(/;\s*(?:\n|$)/).map((part) => part.trim()).filter(Boolean);
    for (const statement of statements) await conn.query(statement);
    await conn.query("INSERT INTO schema_migrations (id, applied_at) VALUES (?, UTC_TIMESTAMP(3))", [id]);
    console.log(JSON.stringify({ t: new Date().toISOString(), level: "info", message: "migration applied", id }));
  }
}

async function seedReserved(conn) {
  for (const name of rules.reserved) {
    await conn.query(
      "INSERT IGNORE INTO reserved_usernames (name, reason, is_system) VALUES (?, ?, 1)",
      [name, "Built-in route or reserved name"],
    );
  }
}

function validUsername(value) {
  const name = String(value ?? "").trim().toLowerCase();
  if (!usernamePattern.test(name) || rules.rejectIncludes.some((part) => name.includes(part)) || reserved.has(name)) {
    return null;
  }
  return name;
}

function validEmail(value) {
  const email = String(value ?? "").trim().toLowerCase();
  if (email.length < 6 || email.length > 255 || !EMAIL_RE.test(email)) return null;
  return email;
}

function logBootstrap(kind, assistantMessage, adminMessage) {
  const message = kind === "assistant" ? assistantMessage : adminMessage;
  console.log(JSON.stringify({ level: "info", message }));
}

async function sendMail(message) {
  const from = process.env.MAIL_FROM || "NerdCard <noreply@getnerdcard.com>";
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASSWORD) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("SMTP is not configured");
    }
    console.log(JSON.stringify({ level: "info", message: "email not sent; SMTP is not configured" }));
    return;
  }
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 465),
    secure: (process.env.SMTP_SECURE ?? "true") !== "false",
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD },
  });
  await transport.sendMail({ from, to: message.to, subject: message.subject, text: message.text });
}

async function metaGet(conn, name) {
  const [rows] = await conn.query("SELECT value FROM app_meta WHERE name = ?", [name]);
  return rows[0]?.value ?? "";
}

async function metaSet(conn, name, value) {
  await conn.query(
    `INSERT INTO app_meta (name, value, updated_at) VALUES (?, ?, UTC_TIMESTAMP(3))
     ON DUPLICATE KEY UPDATE value = VALUES(value), updated_at = UTC_TIMESTAMP(3)`,
    [name, value],
  );
}

async function bootstrapAccount(conn, secret, spec) {
  const email = validEmail(spec.email);
  const username = validUsername(spec.username);
  if (!email || !username) {
    logBootstrap(spec.kind, "assistant bootstrap skipped: invalid email or username", "admin bootstrap skipped: invalid email or username");
    return;
  }
  const [byEmail] = await conn.query("SELECT id, email, username, password_hash FROM users WHERE email = ?", [email]);
  const [byName] = await conn.query("SELECT id, email, username, password_hash FROM users WHERE username = ?", [username]);
  const emailRow = byEmail[0];
  const nameRow = byName[0];
  if (emailRow && nameRow && emailRow.id !== nameRow.id) {
    logBootstrap(
      spec.kind,
      "assistant bootstrap skipped: email and username belong to different accounts",
      "admin bootstrap skipped: email and username belong to different accounts",
    );
    return;
  }
  if (nameRow && nameRow.email !== email) {
    logBootstrap(spec.kind, "assistant bootstrap skipped: username is already in use", "admin bootstrap skipped: username is already in use");
    return;
  }
  const existing = emailRow || nameRow;
  const sentKey = `bootstrap_sent:${spec.kind}`;
  const sentFor = await metaGet(conn, sentKey);
  if (existing) {
    if (!existing.password_hash && sentFor !== existing.id) {
      await sendInvite(conn, secret, existing.id, email, username, spec.kind);
      await metaSet(conn, sentKey, existing.id);
    }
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
  await sendInvite(conn, secret, id, email, username, spec.kind);
  await metaSet(conn, sentKey, id);
  logBootstrap(spec.kind, "assistant bootstrap email sent", "admin bootstrap email sent");
}

async function sendInvite(conn, secret, userId, email, username, kind) {
  const raw = randomBytes(32).toString("base64url");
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

async function runStartupLocked() {
  const cfg = dbConfig();
  if (!cfg) {
    console.error(JSON.stringify({ level: "error", message: "startup failed", code: "database-not-configured" }));
    throw Object.assign(new Error("startup failed"), { code: "database-not-configured" });
  }
  const conn = await mysql.createConnection({ ...cfg, timezone: "Z", charset: "utf8mb4", multipleStatements: false });
  let locked = false;
  try {
    const [lockRows] = await conn.query("SELECT GET_LOCK(?, 60) AS locked", [STARTUP_LOCK]);
    locked = Number(lockRows[0]?.locked) === 1;
    if (!locked) {
      console.error(JSON.stringify({ level: "error", message: "startup failed", code: "lock-not-acquired" }));
      throw Object.assign(new Error("startup failed"), { code: "lock-not-acquired" });
    }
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

let startupPromise = null;

export function runStartup() {
  if (!startupPromise) {
    startupPromise = runStartupLocked().catch((error) => {
      startupPromise = null;
      const code = error && typeof error === "object" && "code" in error && error.code ? String(error.code) : "unknown";
      if (!(error instanceof Error && error.message === "startup failed")) {
        console.error(JSON.stringify({ level: "error", message: "startup failed", code }));
      }
      throw Object.assign(new Error("startup failed"), { code });
    });
  }
  return startupPromise;
}
