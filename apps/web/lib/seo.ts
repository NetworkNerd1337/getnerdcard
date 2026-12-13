import type { Metadata } from "next";

export const SITE_URL = "https://getnerdcard.com";
export const TITLE_BRAND = "NerdCard Digital Business Cards";
export const OG_ALT = "NerdCard, a free digital business card from NetworkNerd. Connect. Share. Network.";

/** Real public profiles named in this repo. No social accounts are invented. */
export const SAME_AS = [
  "https://github.com/NetworkNerd1337",
  "https://github.com/NetworkNerd1337/getnerdcard",
] as const;

export const KEYWORDS = [
  "digital business card",
  "virtual business card",
  "electronic business card",
  "QR code business card",
  "NFC business card",
  "contactless business card",
  "digital contact card",
  "vCard",
  "free digital business card",
  "business card app",
  "NerdCard",
  "NetworkNerd",
  "networknerd1337",
  "Network Nerd",
];

export function fullTitle(title: string, absolute = false): string {
  return absolute ? title : `${title} | ${TITLE_BRAND}`;
}

export function pageMeta(input: {
  title: string;
  description: string;
  path: string;
  absolute?: boolean;
}): Metadata {
  const url = input.path === "/" ? `${SITE_URL}/` : `${SITE_URL}${input.path}`;
  const title = fullTitle(input.title, input.absolute);
  return {
    title: input.absolute ? { absolute: title } : input.title,
    description: input.description,
    keywords: KEYWORDS,
    authors: [{ name: "NetworkNerd", url: "https://github.com/NetworkNerd1337" }],
    creator: "NetworkNerd",
    category: "Business",
    robots: { index: true, follow: true },
    alternates: { canonical: url },
    openGraph: {
      title,
      description: input.description,
      url,
      siteName: "NerdCard",
      type: "website",
      images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: OG_ALT }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: input.description,
      images: [{ url: "/twitter-image", alt: OG_ALT }],
    },
  };
}
