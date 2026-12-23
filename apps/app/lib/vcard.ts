import type { PublicCard } from "@/lib/profile";
import { socialLabel } from "@/lib/socials";

/** Text values, RFC 2426 section 4. Text areas submit CRLF, and a bare CR would end the line early. */
function esc(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/\r\n|\r|\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
}

/** URL values are not text. Escaping a comma or semicolon in one breaks the link. */
function uri(value: string): string {
  return value.replace(/[\r\n]/g, "");
}

const PHONE_TYPES: Record<string, string> = {
  mobile: "CELL", cell: "CELL", work: "WORK", office: "WORK", business: "WORK", home: "HOME", fax: "FAX", pager: "PAGER", main: "PREF",
};

/**
 * Given and family name for the N line. The first and last name fields only decide where the shown name is
 * cut, so a name that the card does not show never ends up in the file.
 */
function nameParts(card: PublicCard): { given: string; family: string } {
  const name = card.name.trim();
  const first = card.firstName?.trim();
  const last = card.lastName?.trim();
  if (last && name.endsWith(` ${last}`)) return { given: name.slice(0, -last.length).trim(), family: last };
  if (first && name.startsWith(`${first} `)) return { given: first, family: name.slice(first.length).trim() };
  const [given, ...rest] = name.split(" ");
  return { given, family: rest.join(" ") };
}

/** RFC 2426 section 2.6. A photo is one long value, and some address books refuse unfolded lines. */
function fold(line: string): string[] {
  const parts = [line.slice(0, 75)];
  for (let at = 75; at < line.length; at += 74) parts.push(` ${line.slice(at, at + 74)}`);
  return parts;
}

export type CardPhoto = { mime: string; bytes: Buffer };

/** The photo types that both iPhone and Android contacts read. */
const PHOTO_TYPES: Record<string, string> = { "image/jpeg": "JPEG", "image/png": "PNG" };

export function buildVcard(card: PublicCard, photo?: CardPhoto | null): string {
  const { given, family } = nameParts(card);
  const lines = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:${esc(family)};${esc(given)};;;`,
    `FN:${esc(card.name)}`,
  ];
  if (card.company) lines.push(`ORG:${esc(card.company)}`);
  if (card.title) lines.push(`TITLE:${esc(card.title)}`);
  if (card.email) lines.push(`EMAIL;TYPE=INTERNET:${esc(card.email)}`);
  card.phones.forEach((phone, index) => {
    const known = PHONE_TYPES[phone.label.trim().toLowerCase()];
    if (known) {
      lines.push(`TEL;TYPE=${known}:${esc(phone.number)}`);
      return;
    }
    // A label someone made up is not a valid TYPE. Grouping keeps the wording next to the number.
    lines.push(`item${index + 1}.TEL;TYPE=VOICE:${esc(phone.number)}`);
    if (phone.label.trim()) lines.push(`item${index + 1}.X-ABLabel:${esc(phone.label.trim())}`);
  });
  for (const site of card.websites) lines.push(`URL:${uri(site.url)}`);
  // Address books have no common field for social profiles. A web address with a label works in all of them.
  card.socials.forEach((social, index) => {
    const group = `item${card.phones.length + index + 1}`;
    lines.push(`${group}.URL:${uri(social.url)}`, `${group}.X-ABLabel:${esc(socialLabel(social.id))}`);
  });
  // ADR parts: PO box; extended; street; city; region; postal code; country.
  const a = card.address;
  if (a && [a.street, a.city, a.region, a.postalCode, a.country].some((part) => part.trim())) {
    lines.push(`ADR;TYPE=WORK:;;${esc(a.street)};${esc(a.city)};${esc(a.region)};${esc(a.postalCode)};${esc(a.country)}`);
  } else if (card.location) {
    lines.push(`ADR;TYPE=WORK:;;;${esc(card.location)};;;`);
  }
  if (card.bio) lines.push(`NOTE:${esc(card.bio)}`);
  lines.push(`URL:${uri(card.url)}`);
  const type = photo ? PHOTO_TYPES[photo.mime] : undefined;
  if (photo && type) lines.push(...fold(`PHOTO;ENCODING=b;TYPE=${type}:${photo.bytes.toString("base64")}`));
  lines.push("END:VCARD");
  return lines.join("\r\n") + "\r\n";
}
