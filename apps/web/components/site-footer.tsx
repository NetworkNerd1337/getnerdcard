import Image from "next/image";
import Link from "next/link";
import { PROFILES } from "@/lib/seo";
import { LOGIN_URL, SIGNUP_URL, SUPPORT_EMAIL } from "@/lib/site";

const legal = [
  ["/privacy", "Privacy Policy"],
  ["/terms", "Terms of Service"],
  ["/cookies", "Cookie notice"],
  ["/acceptable-use", "Acceptable use"],
] as const;

export function SiteFooter() {
  return (
    <footer className="border-t border-nc-line">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-[1.2fr_1fr]">
        <div>
          <Image src="/brand/wordmark.webp" alt="NerdCard wordmark. Connect. Share. Network." width={1186} height={752} sizes="(max-width: 768px) 70vw, 280px" className="h-16 w-auto max-w-full object-contain object-left" />
          <p className="mt-3 max-w-sm text-sm text-nc-muted">Digital business cards for people who design, build, and secure networks.</p>
          <p className="mt-3 text-sm">
            <a className="inline-flex min-h-11 items-center text-nc-cyan" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
          </p>
        </div>
        <div className="flex flex-col gap-1 text-sm">
          <a className="inline-flex min-h-11 items-center" href={SIGNUP_URL}>Create your free digital business card</a>
          <Link className="inline-flex min-h-11 items-center text-nc-muted" href="/features">Digital business card features</Link>
          <Link className="inline-flex min-h-11 items-center text-nc-muted" href="/pricing">Digital business card pricing</Link>
          <Link className="inline-flex min-h-11 items-center text-nc-muted" href="/about">About NerdCard</Link>
          <a className="inline-flex min-h-11 items-center text-nc-muted" href={LOGIN_URL}>Log in</a>
          {legal.map(([href, label]) => (
            <Link key={href} className="inline-flex min-h-11 items-center text-nc-muted" href={href}>{label}</Link>
          ))}
        </div>
      </div>
      <div className="px-4 pb-8 text-center text-sm text-nc-muted">
        <p>Built by NetworkNerd</p>
        <ul className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
          {PROFILES.map((profile) => (
            <li key={profile.href}>
              <a
                className="inline-flex min-h-11 items-center hover:text-nc-ink"
                href={profile.href}
                target="_blank"
                rel={"rel" in profile ? profile.rel : "noopener"}
              >
                {profile.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
