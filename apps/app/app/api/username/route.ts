import { usernameAvailable } from "@/lib/accounts";
import { isLocked, rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const ip = (request.headers.get("x-forwarded-for") || "unknown").split(",")[0]?.trim() || "unknown";
  const key = `username:ip:${ip}`;
  if (await isLocked(key)) return Response.json({ available: false, reason: "limited" }, { status: 429 });
  const limited = await rateLimit(key, "username");
  if (!limited.ok) return Response.json({ available: false, reason: "limited" }, { status: 429 });
  const name = new URL(request.url).searchParams.get("name") || "";
  const result = await usernameAvailable(name);
  if (!result.ok) return Response.json({ available: false, reason: result.reason });
  return Response.json({ available: true });
}
