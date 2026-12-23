import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { formerUsernames } from "@/lib/accounts";
import { statsFor } from "@/lib/analytics";
import { listCards, storedPlan } from "@/lib/cards";
import { getDb } from "@/lib/db";
import { cardImages, type CardRow } from "@/lib/schema";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

async function exportCard(userId: string, card: CardRow) {
  const [image] = await (await getDb()).select().from(cardImages).where(eq(cardImages.cardId, card.id)).limit(1);
  const { views, saves, taps } = await statsFor(userId, card.id);
  return {
    slug: card.slug,
    label: card.label,
    isDefault: card.isDefault,
    status: card.status,
    publicProfile: card.publicProfile,
    name: { first: card.firstName, last: card.lastName, display: card.displayName, pronouns: card.pronouns },
    jobTitle: card.jobTitle,
    company: card.company,
    bio: card.bio,
    location: card.location,
    address: card.addressJson,
    phones: card.phonesJson,
    websites: card.websitesJson,
    socials: card.socialsJson,
    visibility: card.visibilityJson,
    theme: card.cardThemeJson,
    photo: image ? `data:${image.mime};base64,${Buffer.from(image.bytes).toString("base64")}` : null,
    analytics: { views, saves, taps },
    createdAt: card.createdAt,
    updatedAt: card.updatedAt,
  };
}

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.redirect(new URL("/login?next=/dashboard/privacy", process.env.APP_URL || "http://127.0.0.1:3001"));
  const user = session.user;
  const [cards, plan, earlier] = await Promise.all([listCards(user.id), storedPlan(user.id), formerUsernames(user.id)]);
  const data = {
    id: user.id,
    email: user.email,
    username: user.username,
    earlierUsernames: earlier,
    role: user.role,
    status: user.status,
    bootstrapKind: user.bootstrapKind,
    name: { first: user.firstName, last: user.lastName, display: user.displayName, pronouns: user.pronouns },
    jobTitle: user.jobTitle,
    company: user.company,
    bio: user.bio,
    location: user.location,
    address: user.addressJson,
    phones: user.phonesJson,
    websites: user.websitesJson,
    socials: user.socialsJson,
    visibility: user.visibilityJson,
    theme: user.cardThemeJson,
    publicProfile: user.publicProfile,
    preferences: user.preferencesJson,
    plan: { name: plan.plan, status: plan.status, currentPeriodEnd: plan.currentPeriodEnd, cancelAtPeriodEnd: plan.cancelAtPeriodEnd },
    personas: await Promise.all(cards.map((card) => exportCard(user.id, card))),
    termsAcceptedAt: user.termsAcceptedAt,
    termsVersion: user.termsVersion,
    mfaMethod: user.mfaMethod,
    mfaRequired: user.mfaRequired,
    createdAt: user.createdAt,
  };
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="${user.username}-nerdcard.json"`,
    },
  });
}
