import { recordEvent } from "@/lib/analytics";
import { resolvePublic } from "@/lib/public-card";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { username?: string; kind?: string; slug?: string } | null;
  if (!body?.username || !body.kind || body.kind.length > 80) return new Response(null, { status: 204 });
  const resolved = await resolvePublic(body.username, body.slug).catch(() => null);
  if (!resolved) return new Response(null, { status: 204 });
  const known =
    body.kind === "email" ||
    body.kind.startsWith("phone:") ||
    body.kind.startsWith("web-") ||
    body.kind.startsWith("social-");
  if (known) await recordEvent({ userId: resolved.user.id, cardId: resolved.card.id, type: "tap", target: body.kind.slice(0, 191) });
  return new Response(null, { status: 204 });
}
