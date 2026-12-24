import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { RowDataPacket } from "mysql2";
import type Stripe from "stripe";
import type { UserRow } from "../lib/schema";

/**
 * Locking and one-time use only show up against a real MySQL or MariaDB. These run when
 * TEST_DATABASE_URL names a throwaway database, whose name must contain "test". The app's own
 * startup creates the tables in it. On CI a missing database is a failure, not a skip.
 */
const url = process.env.TEST_DATABASE_URL ?? "";
const skip = url || process.env.CI ? false : "set TEST_DATABASE_URL to run";

describe("database behavior", { skip }, () => {
  let db: typeof import("../lib/db");
  let cards: typeof import("../lib/cards");
  const made: string[] = [];

  before(async () => {
    assert.ok(url, "TEST_DATABASE_URL is not set");
    assert.match(new URL(url).pathname, /test/, "TEST_DATABASE_URL must name a test database");
    process.env.DATABASE_URL = url;
    for (const name of ["ASSISTANT_EMAIL", "STRIPE_SECRET_KEY", "SMTP_HOST"]) delete process.env[name];
    process.env.ADMIN_USERNAME = `a${crypto.randomUUID().replace(/-/g, "").slice(0, 20)}`;
    process.env.ADMIN_EMAIL = `${process.env.ADMIN_USERNAME}@example.test`;
    db = await import("../lib/db");
    cards = await import("../lib/cards");
  });

  after(async () => {
    const pool = await db.getPool();
    if (made.length) await pool.query("DELETE FROM users WHERE id IN (?)", [made]);
    await pool.query("DELETE FROM rate_limits WHERE bucket_key LIKE 'dbtest:%'");
    await pool.end();
  });

  async function makeUser(plan: "pro" | "ultra" | null = null): Promise<UserRow> {
    const { findUserById } = await import("../lib/accounts");
    const id = crypto.randomUUID();
    const name = `t${id.replace(/-/g, "").slice(0, 20)}`;
    const pool = await db.getPool();
    await pool.query("INSERT INTO users (id, email, username, created_at, updated_at) VALUES (?, ?, ?, UTC_TIMESTAMP(3), UTC_TIMESTAMP(3))", [id, `${name}@example.test`, name]);
    made.push(id);
    await setPlan(id, plan);
    const user = await findUserById(id);
    assert.ok(user);
    await cards.ensureDefaultCard(user);
    return user;
  }

  async function setPlan(id: string, plan: "pro" | "ultra" | null): Promise<void> {
    await (await db.getPool()).query(
      "INSERT INTO subscriptions (user_id, comp_plan, updated_at) VALUES (?, ?, UTC_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE comp_plan = VALUES(comp_plan)",
      [id, plan],
    );
  }

  it("creates the first admin without SMTP, and does not record the invite as sent", async () => {
    const pool = await db.getPool();
    const [admins] = await pool.query<RowDataPacket[]>("SELECT id, role, password_hash FROM users WHERE username = ?", [process.env.ADMIN_USERNAME]);
    assert.equal(admins.length, 1);
    made.push(admins[0].id);
    assert.equal(admins[0].role, "admin");
    assert.equal(admins[0].password_hash, null);
    const [sent] = await pool.query<RowDataPacket[]>("SELECT value FROM app_meta WHERE name = 'bootstrap_sent:admin'");
    assert.notEqual(sent[0]?.value, admins[0].id);
    const [links] = await pool.query<RowDataPacket[]>("SELECT id FROM email_tokens WHERE user_id = ?", [admins[0].id]);
    assert.equal(links.length, 0, "a link nobody receives must not be made");
  });

  it("deletes a persona with its analytics, never the default or someone else's, and fills the free place", async () => {
    const user = await makeUser("pro");
    const stranger = await makeUser();
    for (const label of ["One", "Two", "Three", "Four"]) await cards.createCard(user.id, label);
    const [main, one, , , four] = await cards.listCards(user.id);
    const pool = await db.getPool();
    await pool.query("UPDATE cards SET status = 'inactive' WHERE id = ?", [four.id]);
    await pool.query("INSERT INTO analytics_events (user_id, card_id, event_type, created_at) VALUES (?, ?, 'view', UTC_TIMESTAMP(3)), (?, ?, 'view', UTC_TIMESTAMP(3))", [user.id, one.id, user.id, main.id]);
    assert.deepEqual(await cards.deleteCard(user.id, main.id), { ok: false, reason: "default" });
    assert.deepEqual(await cards.deleteCard(stranger.id, one.id), { ok: false, reason: "missing" });
    assert.deepEqual(await cards.deleteCard(user.id, one.id), { ok: true, name: "One" });
    assert.deepEqual(await cards.deleteCard(user.id, one.id), { ok: false, reason: "missing" });
    const left = await cards.listCards(user.id);
    assert.deepEqual(left.map((card) => card.label), ["Card", "Two", "Three", "Four"]);
    assert.ok(left.every((card) => card.status === "active"));
    const [events] = await pool.query<RowDataPacket[]>("SELECT card_id FROM analytics_events WHERE user_id = ?", [user.id]);
    assert.deepEqual(events.map((event) => event.card_id), [main.id]);
  });

  it("renames a persona and keeps its link", async () => {
    const user = await makeUser("pro");
    const created = await cards.createCard(user.id, "Speeker");
    assert.ok(created.ok);
    assert.equal(await cards.renameCard(created.card, "  Speaker  "), true);
    assert.equal(await cards.renameCard(created.card, "   "), false);
    const card = await cards.cardBySlug(user.id, "speeker");
    assert.equal(card?.label, "Speaker");
  });

  it("counts a complimentary Free plan as none", async () => {
    const user = await makeUser();
    await (await db.getPool()).query("UPDATE subscriptions SET comp_plan = 'free' WHERE user_id = ?", [user.id]);
    const plan = await cards.storedPlan(user.id);
    assert.equal(plan.compPlan, null);
    assert.equal(plan.plan, "free");
  });

  it("counts concurrent first attempts without a deadlock", async () => {
    const { isLocked, rateLimit } = await import("../lib/rate-limit");
    const key = `dbtest:${crypto.randomUUID()}`;
    const results = await Promise.all(Array.from({ length: 40 }, () => rateLimit(key, "login")));
    assert.equal(results.filter((result) => result.ok).length, 8);
    // Sign-in still checks the attempt that starts the lock, so exactly one may say so.
    assert.equal(results.filter((result) => !result.ok && !result.wasLocked).length, 1);
    assert.equal(await isLocked(key), true);
  });

  it("never creates more personas than the plan allows", async () => {
    const user = await makeUser("pro");
    const results = await Promise.all(Array.from({ length: 10 }, (_, i) => cards.createCard(user.id, `Persona ${i}`)));
    assert.equal(results.filter((result) => result.ok).length, 4);
    assert.equal((await cards.listCards(user.id)).length, 5);
  });

  it("pauses personas when a plan ends and brings the same ones back when it returns", async () => {
    const user = await makeUser("pro");
    for (const label of ["One", "Two", "Three"]) await cards.createCard(user.id, label);
    const active = async () => (await cards.listCards(user.id)).filter((card) => card.status === "active").map((card) => card.slug);
    await setPlan(user.id, null);
    await cards.reconcileUserCards(user.id);
    assert.deepEqual(await active(), ["card"]);
    await setPlan(user.id, "pro");
    await cards.reconcileUserCards(user.id);
    assert.equal((await active()).length, 4);
  });

  it("leaves personas alone when an administrator's edit fails", async () => {
    const other = await makeUser();
    const user = await makeUser("pro");
    await cards.createCard(user.id, "Second");
    await assert.rejects(
      cards.saveAccountEdit(user, {
        account: { email: other.email, username: user.username, role: "user", status: "active", planOverride: null },
        names: { firstName: "", lastName: "", displayName: "" },
        emailChanged: true,
        allowance: 1,
      }),
    );
    assert.equal((await cards.listCards(user.id)).length, 2);
  });

  it("never lets two admins remove each other in the same moment", async () => {
    const { countActiveAdmins, keepingAnAdmin } = await import("../lib/accounts");
    const { users } = await import("../lib/schema");
    const database = await db.getDb();
    const { eq } = await import("drizzle-orm");
    for (let round = 0; round < 5; round += 1) {
      await database.update(users).set({ role: "user" }).where(eq(users.role, "admin"));
      const pair = [await makeUser(), await makeUser()];
      for (const user of pair) await database.update(users).set({ role: "admin" }).where(eq(users.id, user.id));
      const demote = (user: { id: string }) => keepingAnAdmin(user.id, (tx) => tx.update(users).set({ role: "user" }).where(eq(users.id, user.id)));
      const results = await Promise.all(pair.map(demote));
      assert.deepEqual(results.map((result) => result.ok).sort(), [false, true]);
      assert.equal(await countActiveAdmins(), 1);
    }
  });

  it("withdraws every emailed link when an administrator changes the address", async () => {
    const { consumeToken, issueToken } = await import("../lib/tokens");
    const { findUserById } = await import("../lib/accounts");
    const user = await makeUser();
    const edit = (email: string) => cards.saveAccountEdit(user, {
      account: { email, username: user.username, role: "user", status: "active", planOverride: null },
      names: { firstName: "", lastName: "", displayName: "" },
      emailChanged: email !== user.email,
      allowance: null,
    });
    const kept = await issueToken({ userId: user.id, purpose: "password_reset", hours: 1 });
    await edit(user.email);
    assert.equal((await consumeToken(kept, "password_reset"))?.userId, user.id);
    const invite = await issueToken({ userId: user.id, purpose: "password_reset", hours: 1 });
    const change = await issueToken({ userId: user.id, purpose: "email_change", hours: 1, payload: "waiting@example.test" });
    await edit(`new-${user.email}`);
    assert.equal(await consumeToken(invite, "password_reset"), null);
    assert.equal(await consumeToken(change, "email_change"), null);
    assert.equal((await findUserById(user.id))?.pendingEmail, null);
  });

  it("keeps an earlier username for its owner, up to the limit, and frees it with the account", async () => {
    const { formerUsernames, swapUsername, usernameAvailable } = await import("../lib/accounts");
    const { FORMER_USERNAMES_MAX } = await import("../lib/constants");
    const user = await makeUser();
    const other = await makeUser();
    const swap = async (next: string, by: "owner" | "admin" = "owner") => (await db.getDb()).transaction((tx) => swapUsername(tx, user.id, next, by));
    const name = (n: number) => `${user.username.slice(0, 20)}-${n}`;
    assert.equal(await swap(name(1)), "ok");
    assert.deepEqual(await formerUsernames(user.id), [user.username]);
    assert.deepEqual(await usernameAvailable(user.username, other.id), { ok: false, reason: "reserved" });
    assert.deepEqual(await usernameAvailable(user.username), { ok: false, reason: "reserved" });
    assert.equal((await usernameAvailable(user.username, user.id)).ok, true);
    // Going back gives up nothing: the name in between is reserved instead.
    assert.equal(await swap(user.username), "ok");
    assert.deepEqual(await formerUsernames(user.id), [name(1)]);
    for (let n = 2; n <= FORMER_USERNAMES_MAX; n += 1) assert.equal(await swap(name(n)), "ok");
    assert.equal((await formerUsernames(user.id)).length, FORMER_USERNAMES_MAX);
    assert.equal(await swap(name(99)), "limit");
    assert.equal((await usernameAvailable(name(99))).ok, true);
    assert.equal(await swap(user.username), "ok");
    assert.equal((await formerUsernames(user.id)).length, FORMER_USERNAMES_MAX);
    // After an administrator's change, not even the person who had the name can take it.
    assert.equal(await swap(name(50), "admin"), "ok");
    assert.deepEqual(await usernameAvailable(user.username, user.id), { ok: false, reason: "reserved" });
    const pool = await db.getPool();
    await pool.query("DELETE FROM users WHERE id = ?", [user.id]);
    assert.equal((await usernameAvailable(name(1))).ok, true);
    await pool.query("DELETE FROM reserved_usernames WHERE name = ?", [user.username]);
  });

  it("keeps a card that an administrator disabled off, whatever its owner or the plan does", async () => {
    const { toPublicCard } = await import("../lib/profile");
    const user = await makeUser("pro");
    const made = await cards.createCard(user.id, "Second");
    assert.ok(made.ok);
    const find = async () => (await cards.listCards(user.id)).find((card) => card.id === made.card.id)!;
    const other = await makeUser();
    assert.equal(await cards.setCardBlocked(other.id, made.card.id, true), null);
    assert.ok(await cards.setCardBlocked(user.id, made.card.id, true));
    assert.equal(await cards.setCardBlocked(user.id, made.card.id, true), null);
    assert.equal(toPublicCard(user, await find()), null);
    await cards.saveCardProfile(await find(), { publicProfile: true, bio: "Fixed" });
    await cards.setDefaultCard(user.id, made.card.id);
    await setPlan(user.id, null);
    await cards.reconcileUserCards(user.id);
    await setPlan(user.id, "ultra");
    await cards.reconcileUserCards(user.id);
    assert.equal(toPublicCard(user, await find()), null);
    // The owner still sees it in the dashboard.
    assert.equal(toPublicCard(user, await find(), true)?.bio, "Fixed");
    assert.ok(await cards.setCardBlocked(user.id, made.card.id, false));
    assert.equal(toPublicCard(user, await find())?.bio, "Fixed");
  });

  it("stores a logo with its card, hides it with the company, and removes both together", async () => {
    const { toPublicCard, visibilityOf } = await import("../lib/profile");
    const user = await makeUser("pro");
    const made = await cards.createCard(user.id, "Logo");
    assert.ok(made.ok);
    const find = async () => (await cards.listCards(user.id)).find((card) => card.id === made.card.id)!;
    const count = async () => {
      const [rows] = await (await db.getPool()).query<RowDataPacket[]>("SELECT COUNT(*) AS n FROM card_logos WHERE card_id = ?", [made.card.id]);
      return Number(rows[0].n);
    };
    await cards.saveCardLogo(made.card, "image/png", Buffer.from("one"));
    await cards.saveCardLogo(made.card, "image/png", Buffer.from("two"));
    assert.equal(await count(), 1);
    assert.ok(toPublicCard(user, await find())?.logoVersion);
    await cards.saveCardProfile(await find(), { visibilityJson: { ...visibilityOf(null), company: false } });
    assert.equal(toPublicCard(user, await find())?.logoVersion, undefined);
    await cards.removeCardLogo(await find());
    assert.equal(await count(), 0);
    assert.equal((await find()).logoUpdatedAt, null);
    await cards.saveCardLogo(await find(), "image/png", Buffer.from("three"));
    await cards.deleteCard(user.id, made.card.id);
    assert.equal(await count(), 0);
  });

  it("accepts an email link once and a backup code once, even at the same moment", async () => {
    const { consumeToken, issueToken } = await import("../lib/tokens");
    const { spendBackupCode } = await import("../lib/second-factor");
    const { hashBackupCode } = await import("../lib/totp");
    const user = await makeUser();
    const raw = await issueToken({ userId: user.id, purpose: "password_reset", hours: 1 });
    const links = await Promise.all(Array.from({ length: 8 }, () => consumeToken(raw, "password_reset")));
    assert.equal(links.filter(Boolean).length, 1);
    await (await db.getPool()).query("INSERT INTO backup_codes (id, user_id, code_hash, created_at) VALUES (?, ?, ?, UTC_TIMESTAMP(3))", [
      crypto.randomUUID(),
      user.id,
      hashBackupCode("abcd-ef01-2345-6789"),
    ]);
    const codes = await Promise.all(Array.from({ length: 8 }, () => spendBackupCode(user.id, "ABCD-EF01-2345-6789")));
    assert.equal(codes.filter(Boolean).length, 1);
    assert.equal(await spendBackupCode(user.id, ""), false);
  });

  it("stores what Stripe reports when webhooks for one customer run together", async () => {
    const { dbBillingStore } = await import("../lib/billing-store");
    const { syncSubscription } = await import("../lib/card-policy");
    const user = await makeUser();
    const customer = `cus_${user.id.slice(0, 8)}`;
    await (await db.getPool()).query("UPDATE subscriptions SET stripe_customer_id = ? WHERE user_id = ?", [customer, user.id]);
    let status = "incomplete";
    const client = {
      subscriptions: {
        list: async () => {
          const seen = status;
          // A slow answer describes an older state than a fast one that was asked for later.
          await new Promise((resolve) => setTimeout(resolve, Math.random() * 40));
          return {
            data: [
              {
                id: `sub_${user.id.slice(0, 8)}`,
                customer,
                created: 1,
                status: seen,
                metadata: {},
                cancel_at_period_end: false,
                items: { data: [{ price: { id: "price_pro" }, current_period_end: 1_800_000_000 }] },
              },
            ],
          };
        },
      },
    } as unknown as Stripe;
    const sync = () => syncSubscription(user.id, dbBillingStore(client), (id) => (id === "price_pro" ? "pro" : null));
    const first = [sync(), sync()];
    await new Promise((resolve) => setTimeout(resolve, 5));
    status = "active";
    await Promise.all([...first, sync()]);
    const plan = await cards.storedPlan(user.id);
    assert.equal(plan.status, "active");
    assert.equal(plan.plan, "pro");
    assert.equal(plan.currentPeriodEnd?.slice(0, 10), "2027-01-15");
  });
});
