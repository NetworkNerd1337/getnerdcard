import { accentOf, type Accent } from "@/lib/constants";
import type { AddressValue, CardRow, PhoneValue, UserRow, Visibility, WebsiteValue } from "@/lib/schema";
import { appUrl } from "@/lib/time";

export const DEFAULT_VISIBILITY: Visibility = {
  email: false,
  phone: true,
  website: true,
  location: false,
  address: false,
  company: true,
  title: true,
  bio: true,
  socials: true,
  pronouns: true,
};

export function visibilityOf(value: Partial<Visibility> | null | undefined): Visibility {
  return { ...DEFAULT_VISIBILITY, ...(value ?? {}) };
}

export function displayNameOf(user: Pick<UserRow, "displayName" | "firstName" | "lastName" | "username">): string {
  if (user.displayName.trim()) return user.displayName.trim();
  const full = `${user.firstName} ${user.lastName}`.trim();
  return full || user.username;
}

export function completeness(card: CardRow, email: string, username: string): number {
  const phones = card.phonesJson ?? [];
  const websites = card.websitesJson ?? [];
  const socials = Object.values(card.socialsJson ?? {}).filter(Boolean).length;
  const checks: [boolean, number][] = [
    [Boolean(card.avatarUpdatedAt), 15],
    [Boolean(displayNameOf({ ...card, username })), 15],
    [Boolean(card.jobTitle), 10],
    [Boolean(card.company), 10],
    [Boolean(card.bio), 10],
    [phones.length > 0, 10],
    [websites.length > 0, 10],
    [socials > 0, 10],
    [Boolean(card.location), 5],
    [Boolean(email), 5],
  ];
  return checks.reduce((sum, [on, weight]) => sum + (on ? weight : 0), 0);
}

/** The address of a card's photo, or the monogram when there is none. */
export function avatarSrc(username: string, slug: string, version: string | null | undefined): string {
  return version ? `/api/avatar/${username}/${slug}?v=${encodeURIComponent(version)}` : "/brand/nc-monogram.webp";
}

export type PublicCard = {
  username: string;
  name: string;
  firstName?: string;
  lastName?: string;
  pronouns: string;
  title: string;
  company: string;
  bio: string;
  location: string;
  email: string;
  phones: PhoneValue[];
  websites: WebsiteValue[];
  socials: { id: string; url: string }[];
  address: AddressValue | null;
  accent: Accent;
  hasAvatar: boolean;
  /** Changes with the photo, so browsers do not keep showing the old one. */
  avatarVersion?: string;
  url: string;
  slug: string;
};

export function toPublicCard(user: Pick<UserRow, "username" | "email" | "status">, card: CardRow, force = false): PublicCard | null {
  if (user.status !== "active") return null;
  if (!force && (card.status !== "active" || !card.publicProfile)) return null;
  const vis = visibilityOf(card.visibilityJson);
  const socials = Object.entries(card.socialsJson ?? {})
    .filter(([, url]) => Boolean(url))
    .map(([id, url]) => ({ id, url }));
  const slug = card.slug;
  return {
    username: user.username,
    name: displayNameOf({ ...card, username: user.username }),
    firstName: card.firstName,
    lastName: card.lastName,
    pronouns: vis.pronouns ? card.pronouns : "",
    title: vis.title ? card.jobTitle : "",
    company: vis.company ? card.company : "",
    bio: vis.bio ? card.bio : "",
    location: vis.location ? card.location : "",
    email: vis.email ? user.email : "",
    phones: vis.phone ? (card.phonesJson ?? []) : [],
    websites: vis.website ? (card.websitesJson ?? []) : [],
    socials: vis.socials ? socials : [],
    address: vis.address ? card.addressJson : null,
    accent: accentOf(card.cardThemeJson?.accent),
    hasAvatar: Boolean(card.avatarUpdatedAt),
    avatarVersion: card.avatarUpdatedAt ?? undefined,
    slug,
    url: card.isDefault ? `${appUrl()}/${user.username}` : `${appUrl()}/${user.username}/${slug}`,
  };
}
