import { socialLabel } from "@/lib/socials";
import type { PublicCard } from "@/lib/profile";
import { ShareButton } from "@/components/share-button";
import { TrackedLink } from "@/components/tracked-link";

export function CardView({ card }: { card: PublicCard }) {
  const photo = card.hasAvatar ? `/api/avatar/${card.username}/${card.slug}` : "/brand/nc-monogram.webp";
  const cardQuery = `card=${encodeURIComponent(card.slug)}`;
  return (
    <article className="card-face panel overflow-hidden bg-[#07182e] text-[#e7f2fb]" style={{ ["--accent" as string]: card.accent === "cyan" ? "#22d3ee" : undefined }}>
      <div className="bg-gradient-to-br from-cyan-400/20 via-transparent to-blue-500/10 px-6 pb-6 pt-8 text-center">
        <img src={photo} alt="" width={128} height={128} className="mx-auto h-28 w-28 rounded-full border border-cyan-300/40 object-cover shadow-[0_0_30px_rgba(34,211,238,0.35)]" />
        <h2 className="font-display mt-4 text-3xl font-semibold">
          {card.name} {card.pronouns ? <span className="text-base font-normal text-slate-300">({card.pronouns})</span> : null}
        </h2>
        {card.title || card.company ? (
          <p className="mt-1 text-cyan-200">{[card.title, card.company].filter(Boolean).join(" · ")}</p>
        ) : null}
        {card.location ? <p className="mt-1 text-sm text-slate-300">{card.location}</p> : null}
        {card.bio ? <p className="mx-auto mt-4 max-w-md whitespace-pre-wrap text-sm leading-6 text-slate-200">{card.bio}</p> : null}
      </div>
      <div className="grid gap-3 px-6 py-5">
        {card.email ? <TrackedLink href={`mailto:${card.email}`} username={card.username} kind="email" className="btn btn-ghost">Email</TrackedLink> : null}
        {card.phones.map((phone) => (
          <TrackedLink key={phone.number} href={`tel:${phone.number}`} username={card.username} kind={`phone:${phone.number}`} className="btn btn-ghost">
            {phone.label}: {phone.number}
          </TrackedLink>
        ))}
        {card.websites.map((site, index) => (
          <a key={site.url} className="btn btn-ghost" href={`/go/${card.username}/web-${index}?${cardQuery}`}>{site.label}</a>
        ))}
        {card.socials.length ? (
          <ul className="flex flex-wrap gap-2">
            {card.socials.map((social) => (
              <li key={social.id}>
                <a className="btn btn-ghost text-sm" href={`/go/${card.username}/social-${social.id}?${cardQuery}`}>{socialLabel(social.id)}</a>
              </li>
            ))}
          </ul>
        ) : null}
        <div className="mt-2 flex flex-wrap gap-2">
          <a className="btn btn-primary" href={`/api/vcard/${card.username}/${card.slug}`}>Save contact</a>
          <ShareButton url={card.url} />
        </div>
        <img src={`/api/qr/${card.username}/${card.slug}`} alt={`QR code for ${card.url}`} width={220} height={220} className="mx-auto mt-2 rounded-xl bg-white p-2" />
        <a className="text-center text-sm text-cyan-200" href={`/api/qr/${card.username}/${card.slug}?download=1`}>Download QR</a>
      </div>
    </article>
  );
}
