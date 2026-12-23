import Link from "next/link";
import type { PublicCard } from "@/lib/profile";

export function ReportLink({ card }: { card: Pick<PublicCard, "username" | "slug"> }) {
  return (
    <p className="mt-4 text-center text-sm">
      <Link className="inline-block px-3 py-2 text-nc-muted" href={`/report?card=${card.username}/${card.slug}`} prefetch={false} rel="nofollow">Report this card</Link>
    </p>
  );
}
