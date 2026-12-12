import Link from "next/link";
import { CardView } from "@/components/card-view";
import { statsFor } from "@/lib/analytics";
import { completeness, toPublicCard } from "@/lib/profile";
import { getSession } from "@/lib/session";
import { appUrl } from "@/lib/time";

export const metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const session = await getSession();
  if (!session) return null;
  const user = session.user;
  const stats = await statsFor(user.id);
  const card = toPublicCard({ ...user, publicProfile: true, status: "active" });
  const score = completeness(user);
  return (
    <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
      <section className="space-y-4">
        <div className="panel p-5">
          <h1 className="font-display text-2xl font-semibold">Your card</h1>
          <p className="mt-1 break-all text-sm text-nc-cyan">{appUrl()}/{user.username}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link className="btn btn-primary" href="/dashboard/share">Copy link & QR</Link>
            <Link className="btn btn-ghost" href={`/${user.username}`}>Open public page</Link>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            ["Views", stats.views, stats.week.views],
            ["Saves", stats.saves, stats.week.saves],
            ["Link taps", stats.taps, stats.week.taps],
          ].map(([label, total, week]) => (
            <article key={String(label)} className="panel p-4">
              <p className="text-sm text-nc-muted">{label}</p>
              <p className="font-display text-3xl">{total}</p>
              <p className="text-xs text-nc-muted">{week} in 7 days</p>
            </article>
          ))}
        </div>
        <article className="panel p-5">
          <h2 className="font-semibold">Profile completeness</h2>
          <div className="mt-3 h-2 rounded-full bg-nc-bg-3"><div className="h-full rounded-full bg-nc-cyan" style={{ width: `${score}%` }} /></div>
          <p className="mt-2 text-sm text-nc-muted">{score}% · <Link className="text-nc-cyan" href="/dashboard/profile">Finish your profile</Link></p>
        </article>
        <article className="panel p-5">
          <h2 className="font-semibold">Security</h2>
          <p className="mt-2 text-sm text-nc-muted">
            {user.mfaMethod ? `MFA is on (${user.mfaMethod === "totp" ? "authenticator" : "email codes"}).` : "MFA is off. Turn on email codes or an authenticator."}
          </p>
          <Link className="btn btn-ghost mt-3" href="/dashboard/security">Security settings</Link>
        </article>
        <article className="panel p-5">
          <h2 className="font-semibold">Recent activity</h2>
          {stats.recent.length ? (
            <ul className="mt-3 space-y-2 text-sm text-nc-muted">
              {stats.recent.map((event, index) => (
                <li key={`${event.createdAt}-${index}`}>{event.type}{event.target ? ` · ${event.target}` : ""} · {event.createdAt}</li>
              ))}
            </ul>
          ) : <p className="mt-2 text-sm text-nc-muted">No card activity yet.</p>}
        </article>
      </section>
      <section>{card ? <CardView card={card} /> : <p>Publish your profile to preview the public card.</p>}</section>
    </div>
  );
}
