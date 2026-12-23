import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import { findUserByUsername } from "@/lib/accounts";
import { cardBySlug, defaultCard } from "@/lib/cards";
import { getDb } from "@/lib/db";
import { cardImages } from "@/lib/schema";
import { getSession } from "@/lib/session";
import { validateUsernameFormat } from "@/lib/username";

async function monogram(): Promise<Response> {
  const file = await readFile(join(process.cwd(), "public/brand/nc-monogram.webp"));
  return new Response(new Uint8Array(file), { headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=300" } });
}

/** A photo is as public as its card: hidden, paused, and disabled cards show the monogram to everyone else. */
export async function avatarResponse(username: string, slug?: string): Promise<Response> {
  const format = validateUsernameFormat(username);
  if (!format.ok) return new Response(null, { status: 404 });
  const user = await findUserByUsername(format.value);
  const card = user ? await (slug === undefined ? defaultCard(user) : cardBySlug(user.id, slug)) : null;
  if (!user || !card?.avatarUpdatedAt) return monogram();
  if (user.status !== "active" || card.status !== "active" || !card.publicProfile) {
    const session = await getSession().catch(() => null);
    if (session?.user.id !== user.id && session?.user.role !== "admin") return monogram();
  }
  const [image] = await (await getDb()).select().from(cardImages).where(eq(cardImages.cardId, card.id)).limit(1);
  if (!image) return monogram();
  return new Response(new Uint8Array(image.bytes), {
    headers: { "Content-Type": image.mime, "Cache-Control": "private, max-age=60" },
  });
}
