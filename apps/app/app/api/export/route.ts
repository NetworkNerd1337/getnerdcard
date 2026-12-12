import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.redirect(new URL("/login?next=/dashboard/privacy", process.env.APP_URL || "http://127.0.0.1:3001"));
  const user = session.user;
  const data = {
    id: user.id,
    email: user.email,
    username: user.username,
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
