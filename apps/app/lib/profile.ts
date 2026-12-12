import { accentOf, type Accent } from "@/lib/constants";
import type { AddressValue, PhoneValue, UserRow, Visibility, WebsiteValue } from "@/lib/schema";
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

export function completeness(user: UserRow): number {
  const phones = user.phonesJson ?? [];
  const websites = user.websitesJson ?? [];
  const socials = Object.values(user.socialsJson ?? {}).filter(Boolean).length;
  const checks: [boolean, number][] = [
    [Boolean(user.avatarUpdatedAt), 15],
    [Boolean(displayNameOf(user)), 15],
    [Boolean(user.jobTitle), 10],
    [Boolean(user.company), 10],
    [Boolean(user.bio), 10],
    [phones.length > 0, 10],
    [websites.length > 0, 10],
    [socials > 0, 10],
    [Boolean(user.location), 5],
    [Boolean(user.email), 5],
  ];
  return checks.reduce((sum, [on, weight]) => sum + (on ? weight : 0), 0);
}

export type PublicCard = {
  username: string;
  name: string;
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
  url: string;
};

export function toPublicCard(user: UserRow): PublicCard | null {
  if (!user.publicProfile || user.status !== "active") return null;
  const vis = visibilityOf(user.visibilityJson);
  const socials = Object.entries(user.socialsJson ?? {})
    .filter(([, url]) => Boolean(url))
    .map(([id, url]) => ({ id, url }));
  return {
    username: user.username,
    name: displayNameOf(user),
    pronouns: vis.pronouns ? user.pronouns : "",
    title: vis.title ? user.jobTitle : "",
    company: vis.company ? user.company : "",
    bio: vis.bio ? user.bio : "",
    location: vis.location ? user.location : "",
    email: vis.email ? user.email : "",
    phones: vis.phone ? (user.phonesJson ?? []) : [],
    websites: vis.website ? (user.websitesJson ?? []) : [],
    socials: vis.socials ? socials : [],
    address: vis.address ? user.addressJson : null,
    accent: accentOf(user.cardThemeJson?.accent),
    hasAvatar: Boolean(user.avatarUpdatedAt),
    url: `${appUrl()}/${user.username}`,
  };
}
