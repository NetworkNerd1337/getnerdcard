import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import { findUserByUsername } from "@/lib/accounts";
import { cardBySlug, defaultCard } from "@/lib/cards";
import { getDb } from "@/lib/db";
import { cardState, visibilityOf } from "@/lib/profile";
import { cardImages, cardLogos, type CardRow, type UserRow } from "@/lib/schema";
import { getSession } from "@/lib/session";
import { validateUsernameFormat } from "@/lib/username";

async function monogram(): Promise<Response> {
  const file = await readFile(join(process.cwd(), "public/brand/nc-monogram.webp"));
  return new Response(new Uint8Array(file), { headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=300" } });
}

async function findCard(username: string, slug?: string): Promise<{ user: UserRow; card: CardRow } | null> {
  const user = await findUserByUsername(username);
  const card = user ? await (slug === undefined ? defaultCard(user) : cardBySlug(user.id, slug)) : null;
  return user && card ? { user, card } : null;
}

/** The owner sees their own pictures at any time, and so does an admin who looks into a report. */
async function mayPreview(user: UserRow): Promise<boolean> {
  const session = await getSession().catch(() => null);
  return session?.user.id === user.id || session?.user.role === "admin";
}

function imageResponse(image: { mime: string; bytes: Buffer }): Response {
  return new Response(new Uint8Array(image.bytes), {
    headers: { "Content-Type": image.mime, "Cache-Control": "private, max-age=60" },
  });
}

/** A photo is as public as its card: hidden, paused, and disabled cards show the monogram to everyone else. */
export async function avatarResponse(username: string, slug?: string): Promise<Response> {
  const format = validateUsernameFormat(username);
  if (!format.ok) return new Response(null, { status: 404 });
  const found = await findCard(format.value, slug);
  if (!found?.card.avatarUpdatedAt) return monogram();
  const { user, card } = found;
  if ((user.status !== "active" || cardState(card) !== "public") && !(await mayPreview(user))) return monogram();
  const [image] = await (await getDb()).select().from(cardImages).where(eq(cardImages.cardId, card.id)).limit(1);
  return image ? imageResponse(image) : monogram();
}

/** A logo names the company, so it is hidden together with the Company field. */
export async function logoResponse(username: string, slug: string): Promise<Response> {
  const missing = () => new Response(null, { status: 404 });
  const format = validateUsernameFormat(username);
  const found = format.ok ? await findCard(format.value, slug) : null;
  if (!found?.card.logoUpdatedAt) return missing();
  const { user, card } = found;
  const open = user.status === "active" && cardState(card) === "public" && visibilityOf(card.visibilityJson).company;
  if (!open && !(await mayPreview(user))) return missing();
  const [image] = await (await getDb()).select().from(cardLogos).where(eq(cardLogos.cardId, card.id)).limit(1);
  return image ? imageResponse(image) : missing();
}
