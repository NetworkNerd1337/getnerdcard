import { recordEvent } from "@/lib/analytics";
import { resolvePublic } from "@/lib/public-card";

export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ username: string; kind: string }> }) {
  const { username, kind } = await context.params;
  const slug = new URL(request.url).searchParams.get("card") || undefined;
  const resolved = await resolvePublic(username, slug).catch(() => null);
  if (!resolved) return new Response("Not found", { status: 404 });
  let target = "";
  if (kind.startsWith("web-")) target = resolved.view.websites[Number(kind.slice(4))]?.url || "";
  if (kind.startsWith("social-")) target = resolved.view.socials.find((item) => item.id === kind.slice(7))?.url || "";
  if (!target.startsWith("http://") && !target.startsWith("https://")) return new Response("Not found", { status: 404 });
  await recordEvent({ userId: resolved.user.id, cardId: resolved.card.id, type: "tap", target: kind });
  return Response.redirect(target, 302);
}
