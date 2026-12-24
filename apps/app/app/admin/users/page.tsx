import Link from "next/link";
import { and, desc, eq, inArray, like, or, sql } from "drizzle-orm";
import { LocalTime } from "@/components/local-time";
import { adminPage } from "@/lib/admin-page";
import { getDb } from "@/lib/db";
import { likeTerm } from "@/lib/like";
import { isPlanId, planCatalog, planWithOverride } from "@/lib/plan";
import { cards, subscriptions, users } from "@/lib/schema";

export const metadata = { title: "Users" };

const PAGE = 20;

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ q?: string; role?: string; status?: string; page?: string }> }) {
  if (!(await adminPage())) return null;
  const sp = await searchParams;
  const q = (sp.q || "").trim().slice(0, 80);
  const page = Math.max(1, Math.trunc(Number(sp.page || 1)) || 1);
  const filters = [];
  if (sp.role === "admin" || sp.role === "user") filters.push(eq(users.role, sp.role));
  if (sp.status === "active" || sp.status === "disabled") filters.push(eq(users.status, sp.status));
  if (q) {
    const term = likeTerm(q);
    filters.push(or(like(users.email, term), like(users.username, term), like(users.displayName, term)));
  }
  const where = filters.length ? and(...filters) : undefined;
  const db = await getDb();
  const rows = await db.select().from(users).where(where).orderBy(desc(users.createdAt), desc(users.id)).limit(PAGE).offset((page - 1) * PAGE);
  const [{ total }] = await db.select({ total: sql<number>`count(*)` }).from(users).where(where);
  const ids = rows.map((user) => user.id);
  const subs = ids.length ? await db.select().from(subscriptions).where(inArray(subscriptions.userId, ids)) : [];
  const counts = ids.length
    ? await db.select({ userId: cards.userId, n: sql<number>`count(*)` }).from(cards).where(inArray(cards.userId, ids)).groupBy(cards.userId)
    : [];
  const catalog = planCatalog();
  const pageHref = (to: number) => {
    const params = new URLSearchParams({ page: String(to) });
    if (q) params.set("q", q);
    if (sp.role) params.set("role", sp.role);
    if (sp.status) params.set("status", sp.status);
    return `?${params}`;
  };
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-semibold">Users</h1>
        <Link className="btn btn-primary" href="/admin/users/new">Create user</Link>
      </div>
      <form className="mt-4 flex flex-wrap gap-2">
        <input className="field max-w-xs" name="q" defaultValue={q} aria-label="Search by username, email, or display name" placeholder="Username, email, or name" />
        <select className="field max-w-40" name="role" aria-label="Role" defaultValue={sp.role || ""}>
          <option value="">Any role</option>
          <option value="user">User</option>
          <option value="admin">Admin</option>
        </select>
        <select className="field max-w-40" name="status" aria-label="Status" defaultValue={sp.status || ""}>
          <option value="">Any status</option>
          <option value="active">Active</option>
          <option value="disabled">Disabled</option>
        </select>
        <button className="btn btn-ghost">Filter</button>
      </form>
      <p className="mt-4 text-sm text-nc-muted">{Number(total)} {Number(total) === 1 ? "person" : "people"}{filters.length ? " found" : ""}, newest first</p>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full min-w-[52rem] text-left text-sm [&_td]:pr-4 [&_th]:pr-4">
          <thead className="text-nc-muted"><tr><th className="py-2">Username</th><th>Email</th><th>Role</th><th>Status</th><th>Plan</th><th>Cards</th><th>Joined</th><th>Bootstrap</th></tr></thead>
          <tbody>
            {rows.length ? rows.map((user) => {
              const sub = subs.find((row) => row.userId === user.id);
              const entitled = planWithOverride({
                override: user.planOverride,
                compPlan: sub?.compPlan && isPlanId(sub.compPlan) ? sub.compPlan : null,
                stripePlan: sub?.stripePlan && isPlanId(sub.stripePlan) ? sub.stripePlan : "free",
                status: sub?.status ?? "none",
              }).plan;
              const count = Number(counts.find((row) => row.userId === user.id)?.n ?? 0);
              return (
              <tr key={user.id} className="border-t border-nc-line">
                <td className="py-2"><Link className="inline-block whitespace-nowrap py-1 text-nc-cyan" href={`/admin/users/${user.id}`}>{user.username}</Link></td>
                <td>{user.email}</td>
                <td>{user.role}</td>
                <td>{user.status}</td>
                <td>{catalog[entitled].name}{sub?.status && sub.status !== "none" ? ` · ${sub.status}` : ""}</td>
                <td>{count}</td>
                <td className="whitespace-nowrap"><LocalTime value={user.createdAt} /></td>
                <td>{user.bootstrapKind || ""}</td>
              </tr>
              );
            }) : <tr><td className="py-6 text-nc-muted" colSpan={8}>No users match.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="mt-4 flex gap-3 text-sm">
        {page > 1 ? <Link className="py-1" href={pageHref(page - 1)}>Previous</Link> : null}
        {page * PAGE < Number(total) ? <Link className="py-1" href={pageHref(page + 1)}>Next</Link> : null}
      </div>
    </div>
  );
}
