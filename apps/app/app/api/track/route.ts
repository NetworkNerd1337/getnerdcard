import { findUserByUsername } from "@/lib/accounts";
import { recordEvent } from "@/lib/analytics";
import { toPublicCard } from "@/lib/profile";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { username?: string; kind?: string } | null;
  if (!body?.username || !body.kind || body.kind.length > 80) return new Response(null, { status: 204 });
  const user = await findUserByUsername(body.username.toLowerCase());
  const card = user ? toPublicCard(user) : null;
  if (!user || !card) return new Response(null, { status: 204 });
  const known =
    body.kind === "email" ||
    body.kind.startsWith("phone:") ||
    body.kind.startsWith("web-") ||
    body.kind.startsWith("social-");
  if (known) await recordEvent({ userId: user.id, type: "tap", target: body.kind.slice(0, 191) });
  return new Response(null, { status: 204 });
}
