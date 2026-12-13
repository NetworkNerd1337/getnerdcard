"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { LoginForm } from "@/components/login-form";
import { ThemeToggle } from "@/components/theme-toggle";

const links = [
  { href: "/#about", label: "About" },
  { href: "/#features", label: "Features" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const dialogRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!loginOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setLoginOpen(false);
    };
    window.addEventListener("keydown", onKey);
    const frame = requestAnimationFrame(() => {
      dialogRef.current?.querySelector<HTMLElement>("input:not([type='hidden'])")?.focus();
    });
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
      cancelAnimationFrame(frame);
    };
  }, [loginOpen]);
  return (
    <header className="relative z-20 border-b border-nc-line/70 bg-nc-bg/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="font-display text-xl font-semibold tracking-tight">
          Nerd<span className="text-nc-cyan">Card</span>
        </Link>
        <nav className="hidden items-center gap-5 text-sm text-nc-muted md:flex" aria-label="Primary">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="hover:text-nc-ink">{link.label}</Link>
          ))}
          <Link href="/signup" className="hover:text-nc-ink">Sign up</Link>
        </nav>
        <div className="flex items-center gap-2">
          <ThemeToggle className="hidden sm:inline-flex" />
          <button type="button" className="btn btn-primary" onClick={() => setLoginOpen(true)}>Login</button>
          <button type="button" className="btn btn-ghost px-3 md:hidden" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
            Menu
          </button>
        </div>
      </div>
      {open ? (
        <nav className="grid gap-2 border-t border-nc-line px-4 py-3 md:hidden" aria-label="Mobile">
          {links.map((link) => (
            <Link key={link.href} href={link.href} onClick={() => setOpen(false)}>{link.label}</Link>
          ))}
          <Link href="/signup" onClick={() => setOpen(false)}>Sign up</Link>
          <ThemeToggle />
        </nav>
      ) : null}
      {mounted && loginOpen
        ? createPortal(
            <div
              className="fixed inset-0 z-50 overflow-auto bg-black/70 p-4"
              role="presentation"
              onClick={() => setLoginOpen(false)}
            >
              <div
                ref={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="login-title"
                className="panel mx-auto mt-8 w-full max-w-md bg-nc-bg p-6 text-nc-ink sm:mt-16"
                onClick={(event) => event.stopPropagation()}
              >
                <div className="mb-3 flex justify-end">
                  <button type="button" className="btn btn-ghost px-3" onClick={() => setLoginOpen(false)}>Close</button>
                </div>
                <h2 id="login-title" className="sr-only">Sign in</h2>
                <img src="/brand/wordmark.webp" alt="NerdCard. Connect. Share. Network." width={1186} height={752} className="mx-auto mb-4 h-20 w-auto max-w-full object-contain sm:h-36" />
                <LoginForm />
              </div>
            </div>,
            document.body,
          )
        : null}
    </header>
  );
}
