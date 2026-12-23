import { avatarResponse } from "@/lib/avatar";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ username: string }> }) {
  return avatarResponse((await context.params).username);
}
