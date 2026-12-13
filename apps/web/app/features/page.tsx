import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { ClosingCta } from "@/components/closing-cta";
import { pageMeta } from "@/lib/seo";
import { FEATURES } from "@/lib/site";

const description = "NerdCard features for a digital business card: personas, QR codes, NFC links, vCard save, analytics, and privacy controls. Built by NetworkNerd.";

export const metadata: Metadata = pageMeta({
  title: "QR and NFC Card Features",
  description,
  path: "/features",
});

export default function FeaturesPage() {
  return (
    <main id="content" className="mx-auto max-w-6xl px-4 py-14">
      <Breadcrumbs items={[{ name: "Digital business card features", path: "/features" }]} />
      <h1 className="page-title">Digital business card features</h1>
      <p className="mt-3 max-w-2xl text-lg text-nc-muted">
        What the NerdCard app does today: a contactless business card you share by link, QR code, or NFC, plus a vCard download. Nothing here is a roadmap item.
      </p>
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {FEATURES.map((feature) => (
          <article key={feature.title} className="panel p-6">
            <h2 className="font-display text-2xl">{feature.title}</h2>
            <p className="mt-3 text-sm leading-6 text-nc-muted">{feature.copy}</p>
          </article>
        ))}
      </div>
      <p className="mt-6 text-sm text-nc-muted">
        <Link className="text-nc-cyan" href="/pricing">Compare Free, Pro, and Pro Ultra pricing</Link>
        {" for this digital business card."}
      </p>
      <ClosingCta />
    </main>
  );
}
