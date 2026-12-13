import Link from "next/link";
import { SecurityPanel } from "@/components/security-panel";
import { revokeSession } from "@/lib/session";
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
      <h1 className="font-display text-3xl font-semibold">Security</h1>
      <SecurityPanel username={session.user.username} email={session.user.email} method={session.user.mfaMethod} required={Boolean(session.user.mfaRequired)} />
      <section className="panel p-5">
        <h2 className="font-semibold">Active sessions</h2>
        <ul className="mt-3 space-y-3 text-sm">
          {active.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-nc-line pb-2">
              <span>{item.userAgent || "Unknown device"} · {item.ip || "unknown IP"} · {item.id === session.session.id ? "This device" : item.lastSeenAt}</span>
              {item.id === session.session.id ? null : (
                <form action={async () => {
                  "use server";
                  await revokeSession(item.id);
                }}>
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
            {events.map((event) => <li key={event.id}>{event.createdAt} · {event.action}</li>)}
          </ul>
        ) : <p className="mt-2 text-sm text-nc-muted">No security events yet.</p>}
        <Link className="mt-3 inline-block text-sm text-nc-cyan" href="/dashboard/privacy">Privacy & data</Link>
      </section>
    </div>
  );
}
