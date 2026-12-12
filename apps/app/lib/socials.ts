export const SOCIALS = [
  { id: "linkedin", label: "LinkedIn", hosts: ["linkedin.com"] },
  { id: "x", label: "X", hosts: ["x.com", "twitter.com"] },
  { id: "github", label: "GitHub", hosts: ["github.com"] },
  { id: "mastodon", label: "Mastodon", hosts: [] },
  { id: "instagram", label: "Instagram", hosts: ["instagram.com"] },
  { id: "facebook", label: "Facebook", hosts: ["facebook.com"] },
  { id: "youtube", label: "YouTube", hosts: ["youtube.com", "youtu.be"] },
  { id: "tiktok", label: "TikTok", hosts: ["tiktok.com"] },
  { id: "discord", label: "Discord", hosts: ["discord.com", "discord.gg"] },
  { id: "bluesky", label: "Bluesky", hosts: ["bsky.app"] },
  { id: "twitch", label: "Twitch", hosts: ["twitch.tv"] },
  { id: "telegram", label: "Telegram", hosts: ["t.me", "telegram.me"] },
  { id: "whatsapp", label: "WhatsApp", hosts: ["wa.me", "whatsapp.com"] },
  { id: "reddit", label: "Reddit", hosts: ["reddit.com"] },
] as const;

export type SocialId = (typeof SOCIALS)[number]["id"];

export function socialLabel(id: string): string {
  return SOCIALS.find((item) => item.id === id)?.label ?? id;
}

export function validHttpUrl(value: string, hosts: readonly string[] = []): boolean {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return false;
    if (!hosts.length) return true;
    const host = url.hostname.replace(/^www\./, "");
    return hosts.some((allowed) => host === allowed || host.endsWith(`.${allowed}`));
  } catch {
    return false;
  }
}
