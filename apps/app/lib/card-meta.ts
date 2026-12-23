import type { Metadata } from "next";
import type { PublicCard } from "@/lib/profile";

/** Public cards stay out of search until an owner can opt in. Share previews still use the card. */
export const cardRobots = { index: false, follow: true } as const;

export function cardMetadata(card: PublicCard): Metadata {
  const role = [card.title, card.company].filter(Boolean).join(", ");
  const title = card.name || card.username;
  // A company such as "Example Inc." already ends the sentence.
  const bits = [card.bio ? role.replace(/\.$/, "") : role, card.bio].filter(Boolean).join(". ");
  const description = (bits || `${title} on NerdCard.`).slice(0, 160);
  const image = card.hasAvatar ? `/api/avatar/${card.username}/${card.slug}` : "/brand/nc-monogram.webp";
  const alt = role ? `${title}, ${role}, on NerdCard` : `${title} on NerdCard`;
  return {
    title: { absolute: `${title} | NerdCard` },
    description,
    robots: cardRobots,
    alternates: { canonical: card.url },
    openGraph: {
      title,
      description,
      url: card.url,
      type: "profile",
      images: [{ url: image, alt }],
    },
    twitter: {
      card: "summary",
      title,
      description,
      images: [{ url: image, alt }],
    },
  };
}
