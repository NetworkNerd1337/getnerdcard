import { desc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { auditEvents } from "@/lib/schema";

export const metadata = { title: "Audit log" };

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ action?: string }> }) {
  const action = (await searchParams).action || "";
  const rows = await (await getDb())
    .select()
    .from(auditEvents)
    .where(action ? eq(auditEvents.action, action) : undefined)
    .orderBy(desc(auditEvents.createdAt))
    .limit(100);
  return (
    <div>
      <h1 className="font-display text-3xl font-semibold">Audit log</h1>
      <form className="mt-4 flex gap-2">
        <input className="field max-w-xs" name="action" defaultValue={action} placeholder="Filter by action" />
        <button className="btn btn-ghost">Filter</button>
      </form>
      {rows.length ? (
        <ul className="mt-4 space-y-2 text-sm">
          {rows.map((row) => (
            <li key={row.id} className="panel p-3">
              <p>{row.createdAt} · {row.action}</p>
              <p className="text-nc-muted">user {row.userId || "—"} · actor {row.actorId || "—"} · {row.ip || ""}</p>
              {row.metadataJson ? <p className="mt-1 break-all font-mono text-xs text-nc-muted">{JSON.stringify(row.metadataJson)}</p> : null}
            </li>
          ))}
        </ul>
      ) : <p className="mt-4 text-nc-muted">No audit events yet.</p>}
    </div>
  );
}
