import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { logDbError } from "@/lib/db-error";
import { resolvePublic } from "@/lib/public-card";
import { cardImages } from "@/lib/schema";
import { buildVcard, type CardPhoto } from "@/lib/vcard";
import { countVisit } from "@/lib/visits";

async function photoOf(cardId: string): Promise<CardPhoto | null> {
  try {
    const [image] = await (await getDb()).select({ mime: cardImages.mime, bytes: cardImages.bytes }).from(cardImages).where(eq(cardImages.cardId, cardId)).limit(1);
    return image ?? null;
  } catch (error) {
    // The contact is worth more than its photo.
    logDbError("vcard-photo", error);
    return null;
  }
}

export async function vcardResponse(username: string, slug?: string): Promise<Response> {
  const resolved = await resolvePublic(username, slug).catch(() => null);
  if (!resolved) return new Response("Not found", { status: 404 });
  await countVisit({ userId: resolved.user.id, cardId: resolved.card.id, type: "save", target: "vcard" });
  const name = slug ? `${resolved.view.username}-${resolved.view.slug}` : resolved.view.username;
  return new Response(buildVcard(resolved.view, resolved.view.hasAvatar ? await photoOf(resolved.card.id) : null), {
    headers: {
      "Content-Type": "text/vcard; charset=utf-8",
      "Content-Disposition": `attachment; filename="${name}.vcf"`,
    },
  });
}
