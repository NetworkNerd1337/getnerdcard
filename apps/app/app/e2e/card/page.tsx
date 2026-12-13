import { notFound } from "next/navigation";
import { CardView } from "@/components/card-view";
import type { PublicCard } from "@/lib/profile";

export const dynamic = "force-dynamic";

const card: PublicCard = {
  username: "ada",
  name: "Ada Lovelace",
  pronouns: "she/her",
  title: "Network engineer",
  company: "Analytical Engines",
  bio: "Notes on the analytical engine, and the people who build networks.",
  location: "London",
  email: "ada@example.com",
  phones: [{ label: "Mobile", number: "+1 555 0100" }],
  websites: [{ label: "Notes", url: "https://example.com" }],
  socials: [{ id: "github", url: "https://github.com/ada" }],
  address: null,
  accent: "cyan",
  hasAvatar: false,
  url: "https://app.getnerdcard.com/ada",
  slug: "main",
};

export default function CardPreview() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <main id="content" className="page-shell mx-auto w-full max-w-lg">
      <CardView card={card} />
    </main>
  );
}
