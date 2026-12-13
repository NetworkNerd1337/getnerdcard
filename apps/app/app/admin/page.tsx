import { sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { users } from "@/lib/schema";
import { getPool } from "@/lib/db";
import type { RowDataPacket } from "mysql2";

export const metadata = { title: "Admin overview" };

export default async function AdminHome() {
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
  return (
    <div>
      <h1 className="font-display text-3xl font-semibold">System</h1>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Users", counts?.users],
          ["Admins", counts?.admins],
          ["Disabled", counts?.disabled],
          ["MFA on", counts?.mfa],
        ].map(([label, value]) => (
          <article key={String(label)} className="panel p-4"><p className="text-sm text-nc-muted">{label}</p><p className="text-3xl">{Number(value || 0)}</p></article>
        ))}
      </div>
      <p className="mt-4 text-sm text-nc-muted">Card views in the last day: {Number(views[0]?.n || 0)}</p>
    </div>
  );
}
