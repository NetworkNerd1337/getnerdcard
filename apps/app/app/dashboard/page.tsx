import Link from "next/link";
import { CardView } from "@/components/card-view";
import { createCardAction, selectCardAction, setDefaultCardAction } from "@/lib/actions/cards";
import { statsFor } from "@/lib/analytics";
import { accountPlan, listCards, selectedCard } from "@/lib/cards";
import { planCatalog } from "@/lib/plan";
import { cardState, completeness, displayNameOf, toPublicCard } from "@/lib/profile";
import { getSession } from "@/lib/session";
import { appUrl } from "@/lib/time";

export const metadata = { title: "My cards" };

export default async function DashboardPage() {
  const session = await getSession();
  if (!session) return null;
  const user = session.user;
  const [rows, current, plan] = await Promise.all([listCards(user.id), selectedCard(user), accountPlan(user.id)]);
  const stats = await statsFor(user.id, current.id);
  const preview = toPublicCard(user, current, true);
  const live = toPublicCard(user, current) !== null;
  const main = rows.find((card) => card.isDefault);
  const open = main ? toPublicCard(user, main) !== null : false;
  const score = completeness(current, user.email, user.username);
  const atLimit = rows.length >= plan.limit;
  const catalog = planCatalog();
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.1fr_0.9fr]">
      <section className="space-y-4">
        <div className="panel p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-widest text-nc-cyan">{catalog[plan.plan].name}</p>
              <h1 className="page-title">My cards</h1>
            </div>
            <p className="text-sm text-nc-muted">{rows.length} of {plan.limit} personas</p>
          </div>
          <ul className="mt-4 grid grid-cols-1 gap-2">
            {rows.map((card) => (
              <li key={card.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-nc-line px-3 py-3">
                <div className="min-w-0 flex-1 basis-48">
                  <p className="truncate font-semibold">{card.label || displayNameOf({ ...card, username: user.username })}</p>
                  <p className="truncate text-xs text-nc-muted">
                    {card.isDefault ? `${cardState(card) === "public" ? "Public at " : ""}${appUrl()}/${user.username}` : `${appUrl()}/${user.username}/${card.slug}`}
                    {{ public: "", blocked: " · turned off", paused: " · paused", hidden: " · hidden" }[cardState(card)]}
                    {card.id === current.id ? " · editing" : ""}
                  </p>
                </div>
                {card.id !== current.id ? (
                  <form action={selectCardAction}><input type="hidden" name="card" value={card.id} /><button className="btn btn-ghost shrink-0">Edit</button></form>
                ) : null}
                {card.isDefault ? <span className="text-xs text-nc-cyan">Default</span> : (
                  <form action={setDefaultCardAction}><input type="hidden" name="card" value={card.id} /><button className="btn btn-ghost shrink-0">Set as default</button></form>
                )}
              </li>
            ))}
          </ul>
          {atLimit ? (
            <p className="mt-4 text-sm text-nc-muted">You are using every persona on {catalog[plan.plan].name}. Upgrade to add another.</p>
          ) : (
            <form action={createCardAction} className="mt-4 flex flex-wrap gap-2">
              <input className="field max-w-xs" name="label" aria-label="Persona name" placeholder="Persona name" maxLength={80} autoComplete="off" required />
              <button className="btn btn-primary">Add card</button>
            </form>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            {atLimit ? <Link className="btn btn-primary" href="/dashboard/billing">Upgrade</Link> : null}
            {open ? <Link className="btn btn-ghost" href={`/${user.username}`}>Open public page</Link> : <p className="self-center text-sm text-nc-muted">Your public page is off, because your default persona is {main && cardState(main) === "blocked" ? "turned off by NerdCard" : "hidden"}.</p>}
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {[["Views", stats.views, stats.week.views], ["Saves", stats.saves, stats.week.saves], ["Link taps", stats.taps, stats.week.taps]].map(([label, total, week]) => (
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
          <p className="mt-2 text-sm text-nc-muted">{score}%{score < 100 ? <> · <Link className="inline-block py-1 text-nc-cyan" href="/dashboard/profile">Finish this persona</Link></> : " · Every part is filled in."}</p>
        </article>
      </section>
      <section className="space-y-3">
        {live ? null : <p className="panel p-4 text-sm">Only you can see this persona. {{ public: "", blocked: "NerdCard turned it off, because it breaks the Acceptable Use rules. Profile settings says what to do.", paused: "It is paused until you upgrade or set it as the default.", hidden: "Turn on Public profile in Profile settings to share it." }[cardState(current)]}</p>}
        {preview ? <CardView card={preview} live={live} /> : null}
      </section>
    </div>
  );
}
