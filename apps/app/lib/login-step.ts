import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { MFA_COOKIE } from "@/lib/constants";
import { tokenHash } from "@/lib/crypto";
import { getDb } from "@/lib/db";
import { loginChallenges, users } from "@/lib/schema";
import { getAuthSecret } from "@/lib/secrets";

export async function currentLoginChallenge(): Promise<"email" | "totp" | null> {
  const token = (await cookies()).get(MFA_COOKIE)?.value;
  if (!token) return null;
  const secret = await getAuthSecret();
  const [row] = await (await getDb())
    .select({ method: users.mfaMethod, required: users.mfaRequired })
    .from(loginChallenges)
    .innerJoin(users, eq(users.id, loginChallenges.userId))
    .where(eq(loginChallenges.tokenHash, tokenHash(secret, token)))
    .limit(1);
  if (!row) return null;
  if (row.method === "totp" && !row.required) return "totp";
  return "email";
}
