import { findUserByUsername } from "@/lib/accounts";
import { recordEvent } from "@/lib/analytics";
import { toPublicCard } from "@/lib/profile";
import { validateUsernameFormat } from "@/lib/username";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ username: string; kind: string }> }) {
  const { username, kind } = await context.params;
  const format = validateUsernameFormat(username);
  if (!format.ok) return new Response("Not found", { status: 404 });
  const user = await findUserByUsername(format.value);
  const card = user ? toPublicCard(user) : null;
  if (!user || !card) return new Response("Not found", { status: 404 });
  let target = "";
  if (kind.startsWith("web-")) target = card.websites[Number(kind.slice(4))]?.url || "";
  if (kind.startsWith("social-")) target = card.socials.find((item) => item.id === kind.slice(7))?.url || "";
  if (!target.startsWith("http://") && !target.startsWith("https://")) return new Response("Not found", { status: 404 });
  await recordEvent({ userId: user.id, type: "tap", target: kind });
  return Response.redirect(target, 302);
}
