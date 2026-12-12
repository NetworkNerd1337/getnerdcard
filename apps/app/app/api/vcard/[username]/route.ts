import { findUserByUsername } from "@/lib/accounts";
import { recordEvent } from "@/lib/analytics";
import { toPublicCard } from "@/lib/profile";
import { buildVcard } from "@/lib/vcard";
import { validateUsernameFormat } from "@/lib/username";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ username: string }> }) {
  const format = validateUsernameFormat((await context.params).username);
  if (!format.ok) return new Response("Not found", { status: 404 });
  const user = await findUserByUsername(format.value);
  const card = user ? toPublicCard(user) : null;
  if (!user || !card) return new Response("Not found", { status: 404 });
  await recordEvent({ userId: user.id, type: "save", target: "vcard" });
  return new Response(buildVcard(card), {
    headers: {
      "Content-Type": "text/vcard; charset=utf-8",
      "Content-Disposition": `attachment; filename="${card.username}.vcf"`,
    },
  });
}
