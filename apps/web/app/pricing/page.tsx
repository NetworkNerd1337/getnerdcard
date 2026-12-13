import type { Metadata } from "next";
import { ClosingCta } from "@/components/closing-cta";
import { Pricing } from "@/components/pricing";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Free includes 1 card. Pro is 5 cards at $4.99/mo or $49/yr. Pro Ultra is 10 cards at $8.99/mo or $89/yr.",
  alternates: { canonical: "/pricing" },
};

export default function PricingPage() {
  return (
    <main id="content" className="mx-auto max-w-6xl px-4 py-14">
      <Pricing heading="Pricing" level="h1" />
      <ClosingCta />
    </main>
  );
}
