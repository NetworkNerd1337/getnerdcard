import QRCode from "qrcode";
import { resolvePublic } from "@/lib/public-card";

export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ username: string; slug: string }> }) {
  const { username, slug } = await context.params;
  const resolved = await resolvePublic(username, slug).catch(() => null);
  if (!resolved) return new Response("Not found", { status: 404 });
  const buffer = await QRCode.toBuffer(resolved.view.url, { type: "png", width: 512, margin: 1 });
  const download = new URL(request.url).searchParams.get("download") === "1";
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=300",
      ...(download ? { "Content-Disposition": `attachment; filename="${resolved.view.username}-qr.png"` } : {}),
    },
  });
}
