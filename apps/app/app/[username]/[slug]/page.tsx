import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { CardView } from "@/components/card-view";
import { ReportLink } from "@/components/report-link";
import { countVisit } from "@/lib/visits";
import { logDbError } from "@/lib/db-error";
import { isPrefetch, visitorHash } from "@/lib/http";
import { resolvePublic } from "@/lib/public-card";
import { cardMetadata } from "@/lib/card-meta";
import { getAuthSecret } from "@/lib/secrets";

export async function generateMetadata({ params }: { params: Promise<{ username: string; slug: string }> }): Promise<Metadata> {
  const { username, slug } = await params;
  try {
    const resolved = await resolvePublic(username, slug);
    if (resolved) return cardMetadata(resolved.view);
  } catch (error) {
    logDbError("public-card", error);
  }
  return { title: "Card", robots: { index: false, follow: false } };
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
      await countVisit({
        userId: resolved.user.id,
        cardId: resolved.card.id,
        type: "view",
        visitor: visitorHash(secret, ip, h.get("user-agent") || ""),
      });
    } catch (error) {
      // The visit is not counted. The card still opens.
      logDbError("public-card", error);
    }
  }
  return (
    <main id="content" className="page-shell mx-auto w-full max-w-lg">
      <CardView card={resolved.view} heading="h1" />
      <ReportLink card={resolved.view} />
    </main>
  );
}
