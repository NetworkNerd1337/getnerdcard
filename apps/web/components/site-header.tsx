"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { LOGIN_URL, SIGNUP_URL } from "@/lib/site";
import { ThemeToggle } from "@/components/theme-toggle";

const links = [
  { href: "/features", label: "Card features" },
  { href: "/pricing", label: "Plans and pricing" },
  { href: "/#how", label: "How it works" },
  { href: "/#faq", label: "FAQ" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  return (
    <header className="app-bar sticky top-0 z-30 border-b border-nc-line bg-nc-bg py-3">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2">
        <Link href="/" className="flex min-w-0 items-center gap-2 font-display text-xl font-semibold tracking-tight">
          <Image src="/brand/icon.webp" alt="" width={36} height={36} sizes="36px" className="h-9 w-9 shrink-0" />
          <span className="whitespace-nowrap">Nerd<span className="text-nc-cyan">Card</span></span>
        </Link>
        <nav className="hidden items-center gap-5 text-sm text-nc-muted md:flex" aria-label="Primary">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="inline-flex min-h-11 items-center hover:text-nc-ink">{link.label}</Link>
          ))}
        </nav>
        <div className="flex shrink-0 items-center gap-2">
          <ThemeToggle className="hidden sm:inline-flex" />
          <a className="hidden min-h-11 items-center px-2 text-sm font-semibold text-nc-ink sm:inline-flex" href={LOGIN_URL}>Log in</a>
          <a className="btn btn-primary whitespace-nowrap px-3 sm:px-4" href={SIGNUP_URL}>Sign up</a>
          <button
            type="button"
            className="btn btn-ghost px-3 md:hidden"
            aria-expanded={open}
            aria-controls="site-menu"
            onClick={() => setOpen((value) => !value)}
          >
            Menu
          </button>
        </div>
      </div>
      {open ? (
        <nav id="site-menu" className="mx-auto grid max-w-6xl gap-1 border-t border-nc-line py-2 md:hidden" aria-label="Mobile">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="flex min-h-11 items-center rounded-xl px-3 hover:bg-nc-cyan/10" onClick={() => setOpen(false)}>
              {link.label}
            </Link>
          ))}
          <a className="flex min-h-11 items-center rounded-xl px-3 font-semibold hover:bg-nc-cyan/10" href={LOGIN_URL}>Log in</a>
          <ThemeToggle />
        </nav>
      ) : null}
    </header>
  );
}
