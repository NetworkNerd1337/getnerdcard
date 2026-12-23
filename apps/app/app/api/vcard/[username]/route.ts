import { vcardResponse } from "@/lib/vcard-response";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ username: string }> }) {
  return vcardResponse((await context.params).username);
}
