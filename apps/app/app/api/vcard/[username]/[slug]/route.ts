import { recordEvent } from "@/lib/analytics";
import { resolvePublic } from "@/lib/public-card";
import { buildVcard } from "@/lib/vcard";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ username: string; slug: string }> }) {
  const { username, slug } = await context.params;
  const resolved = await resolvePublic(username, slug).catch(() => null);
  if (!resolved) return new Response("Not found", { status: 404 });
  await recordEvent({ userId: resolved.user.id, cardId: resolved.card.id, type: "save", target: "vcard" });
  return new Response(buildVcard(resolved.view), {
    headers: {
      "Content-Type": "text/vcard; charset=utf-8",
      "Content-Disposition": `attachment; filename="${resolved.view.username}-${resolved.view.slug}.vcf"`,
    },
  });
}
