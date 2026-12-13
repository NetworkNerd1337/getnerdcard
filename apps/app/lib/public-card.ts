import { findUserByUsername } from "@/lib/accounts";
import { cardBySlug, defaultCard } from "@/lib/cards";
import { toPublicCard, type PublicCard } from "@/lib/profile";
import type { CardRow, UserRow } from "@/lib/schema";
import { validateUsernameFormat } from "@/lib/username";

export async function resolvePublic(username: string, slug?: string): Promise<{ user: UserRow; card: CardRow; view: PublicCard } | null> {
  const format = validateUsernameFormat(username);
  if (!format.ok) return null;
  const user = await findUserByUsername(format.value);
  if (!user) return null;
  const card = slug ? await cardBySlug(user.id, slug) : await defaultCard(user);
  if (!card) return null;
  const view = toPublicCard(user, card);
  if (!view) return null;
  return { user, card, view };
}
