import type { Metadata } from "next";
import { ClosingCta } from "@/components/closing-cta";
import { FEATURES } from "@/lib/site";

export const metadata: Metadata = {
  title: "Features",
  description: "Personas, QR codes, vCard save, analytics, card accents, and privacy controls that NerdCard ships today.",
  alternates: { canonical: "/features" },
};

export default function FeaturesPage() {
  return (
    <main id="content" className="mx-auto max-w-6xl px-4 py-14">
      <h1 className="page-title">Features</h1>
      <p className="mt-3 max-w-2xl text-lg text-nc-muted">What the app does now. Nothing on this page is a roadmap item.</p>
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {FEATURES.map((feature) => (
          <article key={feature.title} className="panel p-6">
            <h2 className="font-display text-2xl">{feature.title}</h2>
            <p className="mt-3 text-sm leading-6 text-nc-muted">{feature.copy}</p>
          </article>
        ))}
      </div>
      <ClosingCta />
    </main>
  );
}
