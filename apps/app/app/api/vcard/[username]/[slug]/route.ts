import { vcardResponse } from "@/lib/vcard-response";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ username: string; slug: string }> }) {
  const { username, slug } = await context.params;
  return vcardResponse(username, slug);
}
