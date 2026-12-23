import type { PublicCard } from "@/lib/profile";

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

export function buildVcard(card: PublicCard): string {
  const [first, ...rest] = card.name.split(" ");
  const last = rest.join(" ");
  const lines = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:${esc(last)};${esc(first)};;;`,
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
  // ADR parts: PO box; extended; street; city; region; postal code; country.
  const a = card.address;
  if (a && [a.street, a.city, a.region, a.postalCode, a.country].some((part) => part.trim())) {
    lines.push(`ADR;TYPE=WORK:;;${esc(a.street)};${esc(a.city)};${esc(a.region)};${esc(a.postalCode)};${esc(a.country)}`);
  } else if (card.location) {
    lines.push(`ADR;TYPE=WORK:;;;${esc(card.location)};;;`);
  }
  if (card.bio) lines.push(`NOTE:${esc(card.bio)}`);
  lines.push(`URL:${uri(card.url)}`);
  lines.push("END:VCARD");
  return lines.join("\r\n") + "\r\n";
}
