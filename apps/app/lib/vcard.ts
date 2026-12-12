import type { PublicCard } from "@/lib/profile";

function esc(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
}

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
  for (const phone of card.phones) {
    lines.push(`TEL;TYPE=${esc(phone.label || "CELL")}:${esc(phone.number)}`);
  }
  for (const site of card.websites) lines.push(`URL:${esc(site.url)}`);
  if (card.address) {
    const a = card.address;
    lines.push(`ADR;TYPE=WORK:;;${esc(a.street)};${esc(a.city)};${esc(a.region)};${esc(a.postalCode)};${esc(a.country)}`);
  } else if (card.location) {
    lines.push(`ADR;TYPE=WORK:;;;${esc(card.location)};;;;`);
  }
  if (card.bio) lines.push(`NOTE:${esc(card.bio)}`);
  lines.push(`URL:${esc(card.url)}`);
  lines.push("END:VCARD");
  return lines.join("\r\n") + "\r\n";
}
