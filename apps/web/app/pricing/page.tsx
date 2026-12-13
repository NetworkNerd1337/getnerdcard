import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { ClosingCta } from "@/components/closing-cta";
import { Pricing } from "@/components/pricing";
import { pageMeta } from "@/lib/seo";

const description = "NerdCard pricing for a digital business card from NetworkNerd: free for 1 card, Pro at $4.99/mo or $49/yr, and Pro Ultra at $8.99/mo or $89/yr.";

export const metadata: Metadata = pageMeta({
  title: "Digital Card Pricing",
  description,
  path: "/pricing",
});

export default function PricingPage() {
  return (
    <main id="content" className="mx-auto max-w-6xl px-4 py-14">
      <Breadcrumbs items={[{ name: "Digital business card pricing", path: "/pricing" }]} />
      <Pricing heading="Digital business card pricing" level="h1" />
      <p className="mt-6 text-sm text-nc-muted">
        <Link className="text-nc-cyan" href="/features">See what each digital business card includes</Link>
        {" before you choose a plan."}
      </p>
      <ClosingCta />
    </main>
  );
}
