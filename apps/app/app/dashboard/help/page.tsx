import Link from "next/link";
import { ContactForm } from "@/components/contact-form";
import { SUPPORT_EMAIL } from "@/lib/legal";

export const metadata = { title: "Help & support" };

const link = "text-nc-cyan underline";

/** The short version of docs/USER_GUIDE.md. Change both together. */
const topics: { title: string; body: React.ReactNode }[] = [
  { title: "Fill in and share my card", body: <>Enter your details in <Link className={link} href="/dashboard/profile">Profile settings</Link>, add a photo and a company logo, and save. <Link className={link} href="/dashboard/share">Share & QR code</Link> has your link and a QR code to download. An NFC tag works too: write the link to it with any NFC app.</> },
  { title: "Hide a detail, or the whole card", body: <>Each detail has a checkbox near the end of <Link className={link} href="/dashboard/profile">Profile settings</Link>. Turn off <strong>Public profile visible</strong> to hide the whole card.</> },
  { title: "Use more than one persona", body: <>Add one on the <Link className={link} href="/dashboard">dashboard</Link>. Each has its own link, and the default one opens at your username. Press <strong>Edit</strong> to switch. You can rename or delete a persona in Profile settings. Free includes one persona.</> },
  { title: "Why a persona is paused or turned off", body: <><strong>Paused</strong> means that your plan has no room for it. Nothing is deleted. It comes back when you upgrade, delete another persona, or set it as the default. See <Link className={link} href="/dashboard/billing">Plans & billing</Link>. <strong>Turned off</strong> means that it breaks the <Link className={link} href="/acceptable-use">rules</Link>. Fix it in Profile settings, then write to us below.</> },
  { title: "Change my username", body: <>You can, in Profile settings. Links, QR codes, and NFC tags that you already shared stop working, because your public link ends in the username. The old name stays reserved for you.</> },
  { title: "Cancel a paid plan", body: <>Press <strong>Cancel or manage</strong> in <Link className={link} href="/dashboard/billing">Plans & billing</Link>. Stripe&apos;s page opens. You keep the plan until the end of the period you paid for.</> },
  { title: "My payment did not go through", body: <>Stripe tries a card again for a while, and you keep the plan in the meantime. Press <strong>Cancel or manage</strong> in <Link className={link} href="/dashboard/billing">Plans & billing</Link> to change your card or pay the invoice.</> },
  { title: "Change my email or password, or lost my phone", body: <>Email and password are on the <Link className={link} href="/dashboard/security">Security</Link> page. If you lost the phone with your authenticator app, sign in with one of your backup codes. Without one, write to us.</> },
  { title: "Get or delete my data", body: <><Link className={link} href="/dashboard/privacy">Privacy & data</Link> has a download of everything you entered, and the button to delete your account.</> },
];

export default function HelpPage() {
  return (
    <div className="space-y-6">
      <h1 className="page-title">Help & support</h1>
      <section className="panel divide-y divide-nc-line px-5" aria-label="Common questions">
        {topics.map((topic) => (
          <details key={topic.title} className="py-1">
            <summary className="cursor-pointer py-2 font-semibold">{topic.title}</summary>
            <p className="pb-3 text-sm leading-6 text-nc-muted">{topic.body}</p>
          </details>
        ))}
      </section>
      <section>
        <h2 className="font-display text-xl font-semibold">Write to us</h2>
        <p className="mt-2 text-sm text-nc-muted">We answer by email. You can also write to <a className={link} href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>. Please report a security problem as the <a className={link} href="https://github.com/NetworkNerd1337/getnerdcard/security/policy">security policy</a> says, not with this form.</p>
        <ContactForm />
      </section>
    </div>
  );
}
