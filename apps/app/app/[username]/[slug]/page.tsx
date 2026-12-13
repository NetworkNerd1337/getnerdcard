import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { CardView } from "@/components/card-view";
import { recordEvent } from "@/lib/analytics";
import { logDbError } from "@/lib/db-error";
import { isPrefetch, visitorHash } from "@/lib/http";
import { resolvePublic } from "@/lib/public-card";
import { getAuthSecret } from "@/lib/secrets";

export async function generateMetadata({ params }: { params: Promise<{ username: string; slug: string }> }): Promise<Metadata> {
  const { username, slug } = await params;
  return { title: `${username} · ${slug}`, description: `${username} on NerdCard` };
}

export default async function PersonaPage({ params }: { params: Promise<{ username: string; slug: string }> }) {
  const { username, slug } = await params;
  let resolved;
  try {
    resolved = await resolvePublic(username, slug);
  } catch (error) {
    logDbError("public-card", error);
    throw new Error("database query failed");
  }
  if (!resolved) notFound();
  const h = await headers();
  if (!isPrefetch(h)) {
    try {
      const secret = await getAuthSecret();
      const ip = (h.get("x-forwarded-for") || "").split(",")[0]?.trim() || "";
      await recordEvent({
        userId: resolved.user.id,
        cardId: resolved.card.id,
        type: "view",
        visitor: visitorHash(secret, ip, h.get("user-agent") || ""),
      });
    } catch (error) {
      logDbError("public-card", error);
      throw new Error("database query failed");
    }
  }
  return (
    <main id="content" className="page-shell mx-auto w-full max-w-lg">
      <CardView card={resolved.view} />
    </main>
  );
}
