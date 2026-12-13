import type { Metadata } from "next";
import Link from "next/link";
import { ClosingCta } from "@/components/closing-cta";
import { JsonLd } from "@/components/json-ld";
import { PhoneCard } from "@/components/phone-card";
import { Pricing } from "@/components/pricing";
import { pageMeta } from "@/lib/seo";
import { AUDIENCES, FAQS, FEATURES, SIGNUP_URL, STEPS } from "@/lib/site";
import { faqLd } from "@/lib/structured-data";

const description = "Create a free digital business card with NerdCard from NetworkNerd. Share a link, QR code, or NFC tag. They save your vCard. No app to install.";

export const metadata: Metadata = pageMeta({
  title: "Free Digital Business Card | NerdCard Digital Business Cards",
  description,
  path: "/",
  absolute: true,
});

export default function HomePage() {
  return (
    <main id="content">
      <JsonLd data={{ "@context": "https://schema.org", ...faqLd() }} />
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 md:grid-cols-2 md:py-20">
        <div className="rise">
          <p className="font-mono text-xs uppercase tracking-[0.22em] text-nc-cyan">Connect. Share. Network.</p>
          <h1 className="font-display mt-3 text-4xl font-semibold tracking-tight sm:text-6xl">A free digital business card.</h1>
          <p className="mt-4 max-w-xl text-lg text-nc-muted">
            NerdCard is a virtual business card and electronic contact card from Network Nerd. Share the link, a QR code, or an NFC tag. They save the vCard. No app on their phone.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a className="btn btn-primary" href={SIGNUP_URL}>Create your free digital business card</a>
            <Link className="btn btn-ghost" href="/pricing">See digital business card pricing</Link>
          </div>
        </div>
        <PhoneCard />
      </section>

      <section id="how" className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="page-title rise">How a digital business card works</h2>
        <ol className="mt-6 grid gap-4 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <li key={step.title} className="panel rise p-5" style={{ animationDelay: `${index * 80}ms` }}>
              <p className="font-mono text-xs text-nc-orange">0{index + 1}</p>
              <h3 className="font-display mt-2 text-xl">{step.title}</h3>
              <p className="mt-2 text-sm leading-6 text-nc-muted">{step.copy}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="page-title">What the digital business card includes</h2>
          <Link className="inline-flex min-h-11 items-center text-sm text-nc-cyan" href="/features">See every digital business card feature</Link>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => (
            <article key={feature.title} className="panel p-5">
              <h3 className="font-display text-xl">{feature.title}</h3>
              <p className="mt-2 text-sm leading-6 text-nc-muted">{feature.copy}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="page-title">Who a digital business card is for</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {AUDIENCES.map((item) => (
            <article key={item.title} className="panel p-5">
              <h3 className="font-display text-xl">{item.title}</h3>
              <p className="mt-2 text-sm leading-6 text-nc-muted">{item.copy}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="pricing" className="mx-auto max-w-6xl px-4 py-12">
        <Pricing />
      </section>

      <section id="faq" className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="page-title">Questions about digital business cards</h2>
        <div className="mt-4 space-y-3">
          {FAQS.map(([question, answer]) => (
            <details key={question} className="panel px-4">
              <summary className="flex min-h-11 cursor-pointer items-center font-semibold">{question}</summary>
              <p className="pb-4 text-sm leading-6 text-nc-muted">{answer}</p>
            </details>
          ))}
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4">
        <ClosingCta />
      </div>
    </main>
  );
}
