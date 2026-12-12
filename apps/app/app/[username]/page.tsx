import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { CardView } from "@/components/card-view";
import { findUserByUsername } from "@/lib/accounts";
import { recordEvent } from "@/lib/analytics";
import { isPrefetch, visitorHash } from "@/lib/http";
import { toPublicCard } from "@/lib/profile";
import { getAuthSecret } from "@/lib/secrets";
import { validateUsernameFormat } from "@/lib/username";

export async function generateMetadata({ params }: { params: Promise<{ username: string }> }): Promise<Metadata> {
  const { username } = await params;
  return { title: username, description: `${username} on NerdCard` };
}

export default async function PublicCardPage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const format = validateUsernameFormat(username);
  if (!format.ok) notFound();
  const user = await findUserByUsername(format.value);
  const card = user ? toPublicCard(user) : null;
  if (!user || !card) notFound();
  const h = await headers();
  if (!isPrefetch(h)) {
    const secret = await getAuthSecret();
    const ip = (h.get("x-forwarded-for") || "").split(",")[0]?.trim() || "";
    await recordEvent({
      userId: user.id,
      type: "view",
      visitor: visitorHash(secret, ip, h.get("user-agent") || ""),
    });
  }
  return (
    <main id="content" className="mx-auto w-full max-w-lg px-4 py-8">
      <CardView card={card} />
    </main>
  );
}
