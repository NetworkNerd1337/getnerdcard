import Link from "next/link";
import { LocalTime } from "@/components/local-time";
import { SecurityPanel } from "@/components/security-panel";
import { revokeSessionAction } from "@/lib/actions/auth";
import { actionLabel, deviceLabel } from "@/lib/labels";
import { getSession, listSessions } from "@/lib/session";
import { auditEvents } from "@/lib/schema";
import { getDb } from "@/lib/db";
import { desc, eq } from "drizzle-orm";

export const metadata = { title: "Security" };

export default async function SecurityPage() {
  const session = await getSession();
  if (!session) return null;
  const active = await listSessions(session.user.id);
  const events = await (await getDb()).select().from(auditEvents).where(eq(auditEvents.userId, session.user.id)).orderBy(desc(auditEvents.createdAt)).limit(20);
  return (
    <div className="space-y-6">
      <h1 className="page-title">Security</h1>
      <SecurityPanel username={session.user.username} email={session.user.email} method={session.user.mfaMethod} required={Boolean(session.user.mfaRequired)} />
      <section className="panel p-5">
        <h2 className="font-semibold">Active sessions</h2>
        <ul className="mt-3 space-y-3 text-sm">
          {active.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-nc-line pb-2">
              <span className="min-w-0 break-words"><span title={item.userAgent || undefined}>{deviceLabel(item.userAgent)}</span> · {item.ip || "unknown IP"} · {item.id === session.session.id ? "This device" : <>last used <LocalTime value={item.lastSeenAt} /></>}</span>
              {item.id === session.session.id ? null : (
                <form action={revokeSessionAction}>
                  <input type="hidden" name="session" value={item.id} />
                  <button className="btn btn-ghost">Revoke</button>
                </form>
              )}
            </li>
          ))}
        </ul>
      </section>
      <section className="panel p-5">
        <h2 className="font-semibold">Security log</h2>
        {events.length ? (
          <ul className="mt-3 space-y-2 text-sm text-nc-muted">
            {events.map((event) => <li key={event.id}><LocalTime value={event.createdAt} /> · {actionLabel(event.action)}{event.userAgent ? ` · ${deviceLabel(event.userAgent)}` : ""}</li>)}
          </ul>
        ) : <p className="mt-2 text-sm text-nc-muted">No security events yet.</p>}
        <Link className="mt-3 inline-block py-1 text-sm text-nc-cyan" href="/dashboard/privacy">Privacy & data</Link>
      </section>
    </div>
  );
}
