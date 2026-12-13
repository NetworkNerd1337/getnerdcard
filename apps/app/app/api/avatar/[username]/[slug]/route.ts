import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import { findUserByUsername } from "@/lib/accounts";
import { cardBySlug } from "@/lib/cards";
import { getDb } from "@/lib/db";
import { cardImages } from "@/lib/schema";
import { getSession } from "@/lib/session";
import { validateUsernameFormat } from "@/lib/username";

export const dynamic = "force-dynamic";

async function monogram(): Promise<Response> {
  const file = await readFile(join(process.cwd(), "public/brand/nc-monogram.webp"));
  return new Response(file, { headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=300" } });
}

export async function GET(_request: Request, context: { params: Promise<{ username: string; slug: string }> }) {
  const { username, slug } = await context.params;
  const format = validateUsernameFormat(username);
  if (!format.ok) return new Response(null, { status: 404 });
  const user = await findUserByUsername(format.value);
  if (!user) return monogram();
  const card = await cardBySlug(user.id, slug);
  if (!card) return monogram();
  const session = await getSession().catch(() => null);
  const owner = session?.user.id === user.id || session?.user.role === "admin";
  const visible = owner || (card.status === "active" && card.publicProfile);
  if (!visible || !card.avatarUpdatedAt) return monogram();
  const [image] = await (await getDb()).select().from(cardImages).where(eq(cardImages.cardId, card.id)).limit(1);
  if (!image) return monogram();
  return new Response(new Uint8Array(image.bytes), {
    headers: { "Content-Type": image.mime, "Cache-Control": "private, max-age=60" },
  });
}
