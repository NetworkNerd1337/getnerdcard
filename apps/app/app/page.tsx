import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { contactAction } from "@/lib/actions/contact";
import { ContactForm } from "@/components/contact-form";

const features = [
  ["Digital card", "A public page with your photo, role, and the links people actually need."],
  ["QR, link, and NFC", "Share one URL. The QR code is the same address, ready for a tag or a lock screen."],
  ["Save contact", "Visitors download a vCard and land in their phone's address book."],
  ["Analytics", "See views, contact saves, and link taps without a tracking maze."],
  ["Security and MFA", "Argon2id passwords, server sessions, and either email codes or an authenticator app."],
  ["Privacy", "Choose what is public, export your data, or delete the account."],
];

const faqs = [
  ["Do visitors need an app?", "No. The card is a web page. Save contact downloads a .vcf file."],
  ["Can I hide fields?", "Yes. Each profile field has a public toggle, and the whole card can be unpublished."],
  ["How do I sign in safely?", "Password first, then an email code or authenticator code if you turn that on. Sessions live in the database and can be revoked."],
  ["Who runs this?", "NerdCard is made by networknerd1337 (Ryan Huff)."],
];

export default function HomePage() {
  return (
    <>
      <div aria-hidden="true" className="bg-grid pointer-events-none fixed inset-0" />
      <SiteHeader />
      <main id="content" className="relative z-10">
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 md:grid-cols-2 md:py-20">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.22em] text-nc-cyan">Connect. Share. Network.</p>
            <h1 className="font-display mt-3 text-4xl font-semibold tracking-tight sm:text-6xl">Your network, on one card.</h1>
            <p className="mt-4 max-w-xl text-lg text-nc-muted">
              NerdCard is a digital business card for people who design, build, and secure networks. Share a link, a QR code, or an NFC tag. The person you just met saves the contact. No app install.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link className="btn btn-primary" href="/signup">Create your card</Link>
              <a className="btn btn-ghost" href="#pricing">See plans</a>
            </div>
          </div>
          <img
            src="/brand/mascot-960.webp"
            alt="Illustrated network engineer holding a glowing NerdCard"
            width={960}
            height={960}
            className="mx-auto w-full max-w-md rounded-[2rem] border border-nc-line shadow-[var(--shadow)]"
          />
        </section>

        <section id="pricing" className="mx-auto max-w-6xl px-4 py-12">
          <h2 className="font-display text-3xl font-semibold">Plans</h2>
          <p className="mt-2 max-w-2xl text-nc-muted">One card is free. Pro and Pro Ultra add more personas. The amount you pay is the Stripe price, shown again before you confirm.</p>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {[
              ["Free", "1 card", "Your public page, QR code, and vCard."],
              ["Pro", "Up to 5 cards", "Extra personas for the other hats you wear."],
              ["Pro Ultra", "Up to 10 cards", "A full set of cards under one username. $8.99/month or $89/year if Stripe has not loaded a different price."],
            ].map(([name, limit, copy]) => (
              <article key={name} className="panel p-5">
                <h3 className="font-display text-2xl text-nc-cyan">{name}</h3>
                <p className="mt-1 font-semibold">{limit}</p>
                <p className="mt-2 text-sm text-nc-muted">{copy}</p>
                <Link className="btn btn-primary mt-4" href={name === "Free" ? "/signup" : "/signup"}>Create your card</Link>
              </article>
            ))}
          </div>
          <p className="mt-4 text-sm text-nc-muted">Already have an account? <Link className="text-nc-cyan" href="/dashboard/billing">Open Plans & billing</Link></p>
        </section>

        <section id="features" className="mx-auto max-w-6xl px-4 py-12">
          <h2 className="font-display text-3xl font-semibold">What you get</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map(([title, copy]) => (
              <article key={title} className="panel p-5">
                <h3 className="font-display text-xl text-nc-cyan">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-nc-muted">{copy}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-12">
          <h2 className="font-display text-3xl font-semibold">How it works</h2>
          <ol className="mt-6 grid gap-4 md:grid-cols-3">
            {["Create an account and confirm your email.", "Fill in the card: name, role, links, photo.", "Share the URL or QR. They tap Save contact."].map((step, index) => (
              <li key={step} className="panel p-5">
                <p className="font-mono text-xs text-nc-orange">0{index + 1}</p>
                <p className="mt-2">{step}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="about" className="mx-auto max-w-6xl px-4 py-12">
          <div className="panel p-6 md:p-8">
            <h2 className="font-display text-3xl font-semibold">About</h2>
            <p className="mt-3 max-w-3xl text-nc-muted">
              NerdCard is built with a network engineer mindset: least privilege, explicit sessions, and a public page that stays fast on a phone. It is made by networknerd1337 (Ryan Huff).
            </p>
          </div>
        </section>

        <section id="faq" className="mx-auto max-w-6xl px-4 py-12">
          <h2 className="font-display text-3xl font-semibold">FAQ</h2>
          <div className="mt-4 space-y-3">
            {faqs.map(([q, a]) => (
              <details key={q} className="panel p-4">
                <summary className="cursor-pointer font-semibold">{q}</summary>
                <p className="mt-2 text-sm text-nc-muted">{a}</p>
              </details>
            ))}
          </div>
        </section>

        <section id="contact" className="mx-auto max-w-6xl px-4 py-12">
          <h2 className="font-display text-3xl font-semibold">Contact</h2>
          <p className="mt-2 text-nc-muted">
            Email <a className="text-nc-cyan" href="mailto:ryan@networknerd1337.com">ryan@networknerd1337.com</a> or send a note.
          </p>
          <ContactForm action={contactAction} />
        </section>
      </main>
      <footer className="relative z-10 border-t border-nc-line px-4 py-8 text-center text-sm text-nc-muted">
        <p>Made by networknerd1337</p>
        <p className="mt-2 space-x-3">
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
          <Link href="/cookies">Cookies</Link>
          <Link href="/acceptable-use">Acceptable use</Link>
        </p>
      </footer>
    </>
  );
}
