import QRCode from "qrcode";
import { resolvePublic } from "@/lib/public-card";

export const dynamic = "force-dynamic";

async function png(username: string, slug: string | undefined, download: boolean): Promise<Response> {
  const resolved = await resolvePublic(username, slug).catch(() => null);
  if (!resolved) return new Response("Not found", { status: 404 });
  const buffer = await QRCode.toBuffer(resolved.view.url, { type: "png", width: 512, margin: 1 });
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=300",
      ...(download ? { "Content-Disposition": `attachment; filename="${resolved.view.username}-qr.png"` } : {}),
    },
  });
}

export async function GET(request: Request, context: { params: Promise<{ username: string }> }) {
  const { username } = await context.params;
  return png(username, undefined, new URL(request.url).searchParams.get("download") === "1");
}
