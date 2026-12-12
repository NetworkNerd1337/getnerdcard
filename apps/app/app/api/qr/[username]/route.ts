import QRCode from "qrcode";
import { findUserByUsername } from "@/lib/accounts";
import { toPublicCard } from "@/lib/profile";
import { validateUsernameFormat } from "@/lib/username";

export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ username: string }> }) {
  const format = validateUsernameFormat((await context.params).username);
  if (!format.ok) return new Response("Not found", { status: 404 });
  const user = await findUserByUsername(format.value);
  const card = user ? toPublicCard(user) : null;
  if (!card) return new Response("Not found", { status: 404 });
  const png = await QRCode.toBuffer(card.url, { type: "png", width: 512, margin: 1 });
  const download = new URL(request.url).searchParams.get("download");
  return new Response(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=300",
      ...(download ? { "Content-Disposition": `attachment; filename="${card.username}-qr.png"` } : {}),
    },
  });
}
