import Image from "next/image";
import Link from "next/link";
import { LOGIN_URL, SIGNUP_URL, SUPPORT_EMAIL } from "@/lib/site";

const legal = [
  ["/privacy", "Privacy"],
  ["/terms", "Terms"],
  ["/cookies", "Cookies"],
  ["/acceptable-use", "Acceptable use"],
] as const;

export function SiteFooter() {
  return (
    <footer className="border-t border-nc-line">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-[1.2fr_1fr]">
        <div>
          <Image src="/brand/wordmark.webp" alt="NerdCard. Connect. Share. Network." width={1186} height={752} className="h-16 w-auto max-w-full object-contain object-left" />
          <p className="mt-3 max-w-sm text-sm text-nc-muted">Digital business cards for people who design, build, and secure networks.</p>
          <p className="mt-3 text-sm">
            <a className="inline-flex min-h-11 items-center text-nc-cyan" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
          </p>
        </div>
        <div className="flex flex-col gap-1 text-sm">
          <a className="inline-flex min-h-11 items-center" href={SIGNUP_URL}>Create your free card</a>
          <a className="inline-flex min-h-11 items-center text-nc-muted" href={LOGIN_URL}>Log in</a>
          {legal.map(([href, label]) => (
            <Link key={href} className="inline-flex min-h-11 items-center text-nc-muted" href={href}>{label}</Link>
          ))}
        </div>
      </div>
      <p className="px-4 pb-8 text-center text-sm text-nc-muted">Made by networknerd1337</p>
    </footer>
  );
}
