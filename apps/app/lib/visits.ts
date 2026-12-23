import { recordEvent } from "@/lib/analytics";
import { getSession } from "@/lib/session";

/** Counts what visitors do with a card. An owner looking at their own card, while signed in, is not a visitor. */
export async function countVisit(event: Parameters<typeof recordEvent>[0]): Promise<void> {
  const session = await getSession().catch(() => null);
  if (session?.user.id === event.userId) return;
  await recordEvent(event);
}
