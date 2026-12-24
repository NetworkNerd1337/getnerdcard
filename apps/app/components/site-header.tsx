"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { LoginForm } from "@/components/login-form";
import { ThemeToggle } from "@/components/theme-toggle";

const links = [
  { href: "https://getnerdcard.com/#how", label: "How it works" },
  { href: "https://getnerdcard.com/#pricing", label: "Pricing" },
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
      if (event.key !== "Tab" || !dialogRef.current) return;
      const nodes = [...dialogRef.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), input:not([disabled]), textarea, select")];
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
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
    <header className="app-bar relative z-20 border-b border-nc-line/70 bg-nc-bg/95 py-3 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2">
        <Link href="/" className="min-w-0 font-display text-xl font-semibold tracking-tight">
          Nerd<span className="text-nc-cyan">Card</span>
        </Link>
        <nav className="hidden items-center gap-5 text-sm text-nc-muted md:flex" aria-label="Primary">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="hover:text-nc-ink">{link.label}</Link>
          ))}
          <Link href="/signup" className="hover:text-nc-ink">Sign up</Link>
        </nav>
        <div className="flex shrink-0 items-center gap-2">
          <ThemeToggle className="hidden sm:inline-flex" />
          {/* A link, so that a tap before the scripts have loaded still leads to signing in. */}
          <Link
            href="/login"
            prefetch={false}
            className="btn btn-primary px-3 sm:px-4"
            onClick={(event) => {
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
              event.preventDefault();
              setLoginOpen(true);
            }}
          >
            Login
          </Link>
          <button type="button" className="btn btn-ghost px-3 md:hidden" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
            Menu
          </button>
        </div>
      </div>
      {open ? (
        <nav className="grid gap-1 border-t border-nc-line py-2 md:hidden" aria-label="Mobile">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="flex min-h-11 items-center rounded-xl px-3 hover:bg-nc-cyan/10" onClick={() => setOpen(false)}>{link.label}</Link>
          ))}
          <Link href="/signup" className="flex min-h-11 items-center rounded-xl px-3 hover:bg-nc-cyan/10" onClick={() => setOpen(false)}>Sign up</Link>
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
                className="panel panel-solid mx-auto mt-4 max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto p-5 text-nc-ink sm:mt-16 sm:p-6"
                onClick={(event) => event.stopPropagation()}
              >
                <div className="mb-3 flex justify-end">
                  <button type="button" className="btn btn-ghost px-3" onClick={() => setLoginOpen(false)}>Close</button>
                </div>
                <h2 id="login-title" className="sr-only">Sign in</h2>
                <img src="/brand/wordmark.webp" alt="NerdCard. Connect. Share. Network." width={1186} height={752} className="mx-auto mb-4 h-16 w-auto max-w-full object-contain sm:h-28" />
                <LoginForm />
              </div>
            </div>,
            document.body,
          )
        : null}
    </header>
  );
}
