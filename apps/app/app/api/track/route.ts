import { tapTarget } from "@/lib/analytics";
import { countVisit } from "@/lib/visits";
import { resolvePublic } from "@/lib/public-card";

export const dynamic = "force-dynamic";

/** Counts email and phone taps. Websites and social links are counted by /go, which redirects them. */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { username?: unknown; kind?: unknown; slug?: unknown } | null;
  if (!body || typeof body.username !== "string") return new Response(null, { status: 204 });
  const slug = typeof body.slug === "string" ? body.slug : undefined;
  const resolved = await resolvePublic(body.username, slug).catch(() => null);
  const target = resolved ? tapTarget(resolved.view, body.kind) : null;
  if (resolved && target) await countVisit({ userId: resolved.user.id, cardId: resolved.card.id, type: "tap", target });
  return new Response(null, { status: 204 });
}
