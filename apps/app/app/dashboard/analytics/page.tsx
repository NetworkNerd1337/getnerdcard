import { statsFor } from "@/lib/analytics";
import { getSession } from "@/lib/session";

export const metadata = { title: "Analytics" };

export default async function AnalyticsPage() {
  const session = await getSession();
  if (!session) return null;
  const stats = await statsFor(session.user.id);
  return (
    <div>
      <h1 className="font-display text-3xl font-semibold">Analytics</h1>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <article className="panel p-4"><p className="text-sm text-nc-muted">Views</p><p className="text-3xl">{stats.views}</p></article>
        <article className="panel p-4"><p className="text-sm text-nc-muted">Saves</p><p className="text-3xl">{stats.saves}</p></article>
        <article className="panel p-4"><p className="text-sm text-nc-muted">Link taps</p><p className="text-3xl">{stats.taps}</p></article>
      </div>
      {stats.recent.length ? (
        <ul className="panel mt-4 space-y-2 p-4 text-sm">{stats.recent.map((event, i) => <li key={i}>{event.createdAt} · {event.type} {event.target || ""}</li>)}</ul>
      ) : <p className="mt-4 text-nc-muted">No events yet. Share your card to start.</p>}
    </div>
  );
}
