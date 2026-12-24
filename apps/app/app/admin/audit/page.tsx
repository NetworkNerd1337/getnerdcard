import Link from "next/link";
import { and, desc, eq, inArray, like, or } from "drizzle-orm";
import { LocalTime } from "@/components/local-time";
import { adminPage } from "@/lib/admin-page";
import { getDb } from "@/lib/db";
import { findUserById } from "@/lib/accounts";
import { actionLabel } from "@/lib/labels";
import { likeTerm } from "@/lib/like";
import { auditEvents, users } from "@/lib/schema";

export const metadata = { title: "Audit log" };

const PAGE = 50;

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ action?: string; user?: string; page?: string }> }) {
  if (!(await adminPage())) return null;
  const sp = await searchParams;
  const action = (sp.action || "").trim().slice(0, 64);
  const page = Math.max(1, Math.trunc(Number(sp.page || 1)) || 1);
  // Codes are written with underscores. Typing "login failure" should find login_failure.
  const code = action.toLowerCase().replace(/\s+/g, "_");
  const user = (sp.user || "").trim().slice(0, 36);
  const about = user ? await findUserById(user) : null;
  const db = await getDb();
  const found = await db
    .select()
    .from(auditEvents)
    .where(and(
      code ? like(auditEvents.action, likeTerm(code)) : undefined,
      user ? or(eq(auditEvents.userId, user), eq(auditEvents.actorId, user)) : undefined,
    ))
    .orderBy(desc(auditEvents.createdAt), desc(auditEvents.id))
    .limit(PAGE + 1)
    .offset((page - 1) * PAGE);
  const rows = found.slice(0, PAGE);
  const ids = [...new Set(rows.flatMap((row) => [row.userId, row.actorId]).filter((id) => id !== null))];
  const people = ids.length ? await db.select({ id: users.id, username: users.username }).from(users).where(inArray(users.id, ids)) : [];
  const names = new Map(people.map((user) => [user.id, user.username]));
  const person = (id: string) => {
    const name = names.get(id);
    return name ? <Link className="text-nc-cyan" href={`/admin/users/${id}`}>{name}</Link> : <span title={id}>deleted user</span>;
  };
  const pageHref = (to: number) => `?${new URLSearchParams({ ...(action ? { action } : {}), ...(user ? { user } : {}), page: String(to) })}`;
  return (
    <div>
      <h1 className="font-display text-3xl font-semibold">Audit log</h1>
      {user ? <p className="mt-2 text-sm text-nc-muted">Only {about ? <Link className="text-nc-cyan" href={`/admin/users/${about.id}`}>{about.username}</Link> : "a deleted user"}. <Link className="text-nc-cyan" href="/admin/audit">Show everyone</Link></p> : null}
      <form className="mt-4 flex flex-wrap items-end gap-2">
        {user ? <input type="hidden" name="user" value={user} /> : null}
        <label className="text-sm">Event code
          <input className="field mt-1 max-w-xs" name="action" defaultValue={action} placeholder="login" autoComplete="off" autoCapitalize="none" spellCheck={false} />
        </label>
        <button className="btn btn-ghost">Filter</button>
        <p className="basis-full text-sm text-nc-muted">Part of a code is enough: login, mfa, password, admin.</p>
      </form>
      {rows.length ? (
        <ul className="mt-4 space-y-2 text-sm">
          {rows.map((row) => (
            <li key={row.id} className="panel p-3">
              <p><LocalTime value={row.createdAt} /> · {actionLabel(row.action)} <span className="font-mono text-xs text-nc-muted">{row.action}</span></p>
              <p className="text-nc-muted">
                {row.userId ? <>Account: {person(row.userId)}</> : "No account"}
                {row.actorId && row.actorId !== row.userId ? <> · by {person(row.actorId)}</> : null}
                {row.ip ? ` · ${row.ip}` : ""}
              </p>
              {row.metadataJson ? <p className="mt-1 break-all font-mono text-xs text-nc-muted">{JSON.stringify(row.metadataJson)}</p> : null}
            </li>
          ))}
        </ul>
      ) : <p className="mt-4 text-nc-muted">{action || user || page > 1 ? "No events match." : "No audit events yet."}</p>}
      <div className="mt-4 flex gap-3 text-sm">
        {page > 1 ? <Link className="py-1" href={pageHref(page - 1)}>Newer</Link> : null}
        {found.length > PAGE ? <Link className="py-1" href={pageHref(page + 1)}>Older</Link> : null}
      </div>
    </div>
  );
}
