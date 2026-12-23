import { ACCENTS } from "@/lib/constants";
import { socialLabel } from "@/lib/socials";
import { avatarSrc, logoSrc, type PublicCard } from "@/lib/profile";
import { ShareButton } from "@/components/share-button";
import { TrackedLink } from "@/components/tracked-link";

/** `live` is false in the owner's preview of a hidden or paused card, whose links and QR code answer 404. */
export function CardView({ card, live = true, heading: Heading = "h2" }: { card: PublicCard; live?: boolean; heading?: "h1" | "h2" }) {
  const photo = avatarSrc(card.username, card.slug, card.avatarVersion);
  const logo = logoSrc(card.username, card.slug, card.logoVersion);
  const cardQuery = `card=${encodeURIComponent(card.slug)}`;
  return (
    <article data-theme="dark" className="card-face panel overflow-hidden" style={{ ["--accent" as string]: ACCENTS[card.accent] }}>
      <div className="card-hero px-6 pb-6 pt-8 text-center">
        <img src={photo} alt="" width={128} height={128} className="card-photo mx-auto h-28 w-28 rounded-full border object-cover" />
        <Heading className="font-display mt-4 text-3xl font-semibold">
          {card.name} {card.pronouns ? <span className="text-base font-normal text-slate-300">({card.pronouns})</span> : null}
        </Heading>
        {card.title || card.company ? (
          <p className="card-accent mt-1">{[card.title, card.company].filter(Boolean).join(" · ")}</p>
        ) : null}
        {logo ? <img src={logo} alt={card.company ? `${card.company} logo` : "Company logo"} className="mx-auto mt-4 h-14 w-auto max-w-full rounded-lg object-contain" /> : null}
        {card.location ? <p className="mt-1 text-sm text-slate-300">{card.location}</p> : null}
        {card.bio ? <p className="mx-auto mt-4 max-w-md whitespace-pre-wrap text-sm leading-6 text-slate-200">{card.bio}</p> : null}
      </div>
      <div className="grid gap-3 px-6 py-5">
        {card.email ? <TrackedLink href={`mailto:${card.email}`} username={card.username} slug={card.slug} kind="email" className="btn btn-ghost">Email</TrackedLink> : null}
        {card.phones.map((phone) => (
          <TrackedLink key={phone.number} href={`tel:${phone.number}`} username={card.username} slug={card.slug} kind={`phone:${phone.number}`} className="btn btn-ghost">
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
        {live ? (
          <>
            <div className="mt-2 flex flex-wrap gap-2">
              <a className="btn btn-primary" href={`/api/vcard/${card.username}/${card.slug}`}>Save contact</a>
              <ShareButton url={card.url} />
            </div>
            <img src={`/api/qr/${card.username}/${card.slug}`} alt={`QR code for ${card.url}`} width={220} height={220} className="mx-auto mt-2 rounded-xl bg-white p-2" />
            <a className="card-accent mx-auto px-3 py-2 text-center text-sm" href={`/api/qr/${card.username}/${card.slug}?download=1`}>Download QR</a>
          </>
        ) : null}
      </div>
    </article>
  );
}
