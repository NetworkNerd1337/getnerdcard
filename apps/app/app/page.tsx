import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { getSession } from "@/lib/session";

const description = "Log in to NerdCard or create your card. Pricing and product details are on getnerdcard.com, not this app home page.";

export const metadata: Metadata = {
  title: { absolute: "Log in or create your NerdCard" },
  description,
  alternates: { canonical: "https://app.getnerdcard.com/" },
  robots: { index: true, follow: true },
  openGraph: {
    title: "Log in or create your NerdCard",
    description,
    url: "https://app.getnerdcard.com/",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "NerdCard. Log in or create your card." }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Log in or create your NerdCard",
    description,
    images: [{ url: "/twitter-image", alt: "NerdCard. Log in or create your card." }],
  },
};

export default async function HomePage() {
  if (await getSession()) redirect("/dashboard");
  return (
    <>
      <div aria-hidden="true" className="bg-grid pointer-events-none fixed inset-0" />
      <SiteHeader />
      <main id="content" className="relative z-10 mx-auto flex w-full max-w-3xl flex-1 flex-col items-center px-4 py-10 text-center sm:py-16">
        <img
          src="/brand/mascot-960.webp"
          alt="Illustrated network engineer holding a glowing NerdCard"
          width={960}
          height={960}
          className="h-auto w-full max-w-[16rem] rounded-[2rem] border border-nc-line object-contain shadow-[var(--shadow)] sm:max-w-sm md:max-w-md"
        />
        <h1 className="font-display mt-8 text-4xl font-semibold tracking-tight sm:text-5xl">Log in or create your NerdCard.</h1>
        <p className="mt-4 max-w-xl text-lg text-nc-muted">
          This is the app. Create a card or sign in here. For what NerdCard is, and for plans, use the site at getnerdcard.com.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link className="btn btn-primary" href="/signup">Create your NerdCard</Link>
          <Link className="btn btn-ghost" href="/login">Log in</Link>
        </div>
        <p className="mt-8 text-sm text-nc-muted">
          <a className="inline-flex min-h-11 items-center text-nc-cyan" href="https://getnerdcard.com/">NerdCard digital business cards on getnerdcard.com</a>
        </p>
      </main>
      <footer className="relative z-10 border-t border-nc-line px-4 py-8 text-center text-sm text-nc-muted">
        <p>Made by networknerd1337</p>
        <p className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-2">
          <a className="inline-flex min-h-11 items-center" href="https://getnerdcard.com/privacy">Privacy Policy</a>
          <a className="inline-flex min-h-11 items-center" href="https://getnerdcard.com/terms">Terms of Service</a>
          <a className="inline-flex min-h-11 items-center" href="https://getnerdcard.com/cookies">Cookie notice</a>
          <a className="inline-flex min-h-11 items-center" href="https://getnerdcard.com/acceptable-use">Acceptable use</a>
        </p>
      </footer>
    </>
  );
}
