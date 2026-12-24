import Link from "next/link";
import { and, eq, isNull, notInArray, sql } from "drizzle-orm";
import { adminPage } from "@/lib/admin-page";
import { getDb } from "@/lib/db";
import { subscriptions, users } from "@/lib/schema";
import { getPool } from "@/lib/db";
import type { RowDataPacket } from "mysql2";

export const metadata = { title: "Admin overview" };

export default async function AdminHome() {
  if (!(await adminPage())) return null;
  const db = (await getDb());
  const [counts] = await db.select({
    users: sql<number>`count(*)`,
    admins: sql<number>`sum(role = 'admin')`,
    disabled: sql<number>`sum(status = 'disabled')`,
    mfa: sql<number>`sum(mfa_method is not null)`,
  }).from(users);
  const [views] = await (await getPool()).query<RowDataPacket[]>(
    "SELECT COUNT(*) AS n FROM analytics_events WHERE event_type = 'view' AND created_at > UTC_TIMESTAMP(3) - INTERVAL 1 DAY",
  );
  const paying = await db
    .select({ id: users.id, username: users.username })
    .from(users)
    .innerJoin(subscriptions, eq(subscriptions.userId, users.id))
    .where(and(eq(users.status, "disabled"), notInArray(subscriptions.status, ["none", "canceled", "incomplete_expired"])))
    .orderBy(users.username);
  const unprotected = await db
    .select({ id: users.id, username: users.username })
    .from(users)
    .where(and(eq(users.role, "admin"), eq(users.status, "active"), isNull(users.mfaMethod), eq(users.mfaRequired, false)))
    .orderBy(users.username);
  return (
    <div>
      <h1 className="font-display text-3xl font-semibold">System</h1>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Users", value: counts?.users, href: "/admin/users" },
          { label: "Admins", value: counts?.admins, href: "/admin/users?role=admin" },
          { label: "Disabled", value: counts?.disabled, href: "/admin/users?status=disabled" },
          { label: "MFA on", value: counts?.mfa, href: null },
        ].map(({ label, value, href }) => {
          const body = <><span className="block text-sm text-nc-muted">{label}</span><span className="block text-3xl">{Number(value || 0)}</span></>;
          return href ? <Link key={label} className="panel block p-4 hover:border-nc-cyan" href={href}>{body}</Link> : <div key={label} className="panel p-4">{body}</div>;
        })}
      </div>
      {paying.length ? (
        <div className="panel mt-4 space-y-2 p-4 text-sm">
          <p className="text-nc-danger">Disabled accounts that Stripe may still charge. Open each one and press Cancel subscription.</p>
          <ul className="space-y-1">
            {paying.map((user) => <li key={user.id}><Link className="text-nc-cyan" href={`/admin/users/${user.id}`}>{user.username}</Link></li>)}
          </ul>
        </div>
      ) : null}
      {unprotected.length ? (
        <div className="panel mt-4 space-y-2 p-4 text-sm">
          <p>Administrators without two-factor authentication. Each one can turn it on under Security in their own dashboard.</p>
          <ul className="space-y-1">
            {unprotected.map((user) => <li key={user.id}><Link className="text-nc-cyan" href={`/admin/users/${user.id}`}>{user.username}</Link></li>)}
          </ul>
        </div>
      ) : null}
      <p className="mt-4 text-sm text-nc-muted">Card views in the last day: {Number(views[0]?.n || 0)}</p>
    </div>
  );
}
