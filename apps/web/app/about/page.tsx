import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { ClosingCta } from "@/components/closing-cta";
import { PROFILES, pageMeta } from "@/lib/seo";
import { SUPPORT_EMAIL } from "@/lib/site";

const description = "NerdCard is a digital business card built and run by Ryan Huff (NetworkNerd). What it is for, how it handles your data, and how to reach the person behind it.";

export const metadata: Metadata = pageMeta({
  title: "About NerdCard",
  description,
  path: "/about",
});

export default function AboutPage() {
  return (
    <main id="content" className="mx-auto max-w-6xl px-4 py-14">
      <Breadcrumbs items={[{ name: "About NerdCard", path: "/about" }]} />
      <h1 className="page-title">About NerdCard</h1>
      <p className="mt-3 max-w-2xl text-lg text-nc-muted">
        NerdCard is a simple, clean way to share who you are and how to reach you. It is built with a network engineer&apos;s eye for reliability, security, and privacy.
      </p>
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <article className="panel p-6">
          <h2 className="font-display text-2xl">Why it exists</h2>
          <p className="mt-3 text-sm leading-6 text-nc-muted">
            Paper cards get lost, and the details on them go out of date. A NerdCard is a web page. You share it by link, QR code, or an NFC tag, and the people you meet save your contact in one tap. They install nothing and create no account.
          </p>
        </article>
        <article className="panel p-6">
          <h2 className="font-display text-2xl">Who runs it</h2>
          <p className="mt-3 text-sm leading-6 text-nc-muted">
            Ryan Huff, also known as NetworkNerd and networknerd1337, builds and runs NerdCard. Questions go to <a className="text-nc-cyan" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
          </p>
          <ul className="mt-2 flex flex-wrap gap-x-4 text-sm">
            {PROFILES.map((profile) => (
              <li key={profile.href}>
                <a className="inline-flex min-h-11 items-center text-nc-cyan" href={profile.href} target="_blank" rel={"rel" in profile ? profile.rel : "noopener"}>{profile.label}</a>
              </li>
            ))}
          </ul>
        </article>
        <article className="panel p-6">
          <h2 className="font-display text-2xl">How it is paid for</h2>
          <p className="mt-3 text-sm leading-6 text-nc-muted">
            One card is free. <Link className="text-nc-cyan" href="/pricing">Pro and Pro Ultra</Link> pay for the service. We do not sell personal information, and public cards have no third-party tracker.
          </p>
        </article>
        <article className="panel p-6">
          <h2 className="font-display text-2xl">See for yourself</h2>
          <p className="mt-3 text-sm leading-6 text-nc-muted">
            The code of this website and of the app is public <a className="text-nc-cyan" href="https://github.com/NetworkNerd1337/getnerdcard" target="_blank" rel="noopener">on GitHub</a>. The <Link className="text-nc-cyan" href="/privacy">Privacy Policy</Link> says what is stored, and you can export or delete your data in the app at any time.
          </p>
        </article>
      </div>
      <div className="mt-8"><ClosingCta /></div>
    </main>
  );
}
