import Link from "next/link";
import { LocalTime } from "@/components/local-time";
import { statsFor } from "@/lib/analytics";
import { listCards, personaLabel } from "@/lib/cards";
import { eventLabel } from "@/lib/labels";
import { getSession } from "@/lib/session";

export const metadata = { title: "Analytics" };

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ card?: string }> }) {
  const session = await getSession();
  if (!session) return null;
  const { username, id } = session.user;
  const cards = await listCards(id);
  const wanted = (await searchParams).card;
  const only = cards.length > 1 ? cards.find((card) => card.id === wanted) : undefined;
  const stats = await statsFor(id, only?.id);
  const names = new Map(cards.map((card) => [card.id, personaLabel(card, username)]));
  const totals = [["Views", stats.views, stats.week.views], ["Saves", stats.saves, stats.week.saves], ["Link taps", stats.taps, stats.week.taps]] as const;
  const filters = [{ href: "/dashboard/analytics", label: "All personas", on: !only }, ...cards.map((card) => ({ href: `/dashboard/analytics?card=${card.id}`, label: names.get(card.id) ?? "", on: card.id === only?.id }))];
  return (
    <div>
      <h1 className="page-title">Analytics</h1>
      <p className="mt-2 text-sm text-nc-muted">
        {only ? `Totals for ${names.get(only.id)}.` : cards.length > 1 ? "Totals for all your personas together." : "Totals for your card."} One visitor counts as one view a day. Your own visits are not counted while you are signed in.
      </p>
      {cards.length > 1 ? (
        <nav className="mt-4 flex flex-wrap gap-2" aria-label="Personas">
          {filters.map((item) => <Link key={item.href} className={`btn max-w-full text-sm ${item.on ? "btn-primary" : "btn-ghost"}`} aria-current={item.on ? "page" : undefined} href={item.href}><span className="truncate">{item.label}</span></Link>)}
        </nav>
      ) : null}
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {totals.map(([label, total, week]) => (
          <article key={label} className="panel p-4">
            <p className="text-sm text-nc-muted">{label}</p>
            <p className="text-3xl">{total}</p>
            <p className="text-xs text-nc-muted">{week} in 7 days</p>
          </article>
        ))}
      </div>
      {stats.recent.length ? (
        <section className="panel mt-4 p-4">
          <h2 className="font-semibold">Latest activity</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {stats.recent.map((event, i) => (
              <li key={i}>
                <LocalTime value={event.createdAt} /> · {eventLabel(event.type, event.target)}
                {!only && cards.length > 1 && event.cardId && names.has(event.cardId) ? ` · ${names.get(event.cardId)}` : ""}
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <div className="empty-state mt-4">
          <p className="font-display text-lg font-semibold text-nc-ink">No events yet</p>
          <p className="mt-2 text-sm">Share your card to start seeing views, saves, and link taps.</p>
        </div>
      )}
    </div>
  );
}
