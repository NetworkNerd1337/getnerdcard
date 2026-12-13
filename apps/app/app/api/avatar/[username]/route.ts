import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import { findUserByUsername } from "@/lib/accounts";
import { getDb } from "@/lib/db";
import { profileImages } from "@/lib/schema";
import { getSession } from "@/lib/session";
import { validateUsernameFormat } from "@/lib/username";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ username: string }> }) {
  const format = validateUsernameFormat((await context.params).username);
  if (!format.ok) return new Response(null, { status: 404 });
  const user = await findUserByUsername(format.value);
  const session = await getSession().catch(() => null);
  const allowed = user && (user.publicProfile || session?.user.id === user.id || session?.user.role === "admin");
  if (!user || !allowed || !user.avatarUpdatedAt) {
    const file = await readFile(join(process.cwd(), "public/brand/nc-monogram.webp"));
    return new Response(file, { headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=300" } });
  }
  const [image] = await (await getDb()).select().from(profileImages).where(eq(profileImages.userId, user.id)).limit(1);
  if (!image) {
    const file = await readFile(join(process.cwd(), "public/brand/nc-monogram.webp"));
    return new Response(file, { headers: { "Content-Type": "image/webp" } });
  }
  return new Response(new Uint8Array(image.bytes), {
    headers: { "Content-Type": image.mime, "Cache-Control": "public, max-age=300" },
  });
}
