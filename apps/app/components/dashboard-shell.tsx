"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { logoutAction } from "@/lib/actions/auth";
import { ThemeToggle } from "@/components/theme-toggle";

export type ShellUser = {
  username: string;
  name: string;
  role: string;
  avatarUrl: string;
  plan: string;
};

const items = [
  ["/dashboard/profile", "Profile settings"],
  ["/dashboard", "My cards"],
  ["/dashboard/billing", "Plans & billing"],
  ["/dashboard/share", "Share & QR code"],
  ["/dashboard/analytics", "Analytics"],
  ["/dashboard/contacts", "Contacts / Leads"],
  ["/dashboard/security", "Security"],
  ["/dashboard/notifications", "Notifications"],
  ["/dashboard/appearance", "Appearance"],
  ["/dashboard/privacy", "Privacy & data"],
  ["/dashboard/help", "Help & support"],
] as const;

function isActive(pathname: string, href: string): boolean {
  if (href === "/dashboard") return pathname === "/dashboard";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavLinks({
  user,
  pathname,
  onNavigate,
}: {
  user: ShellUser;
  pathname: string;
  onNavigate?: () => void;
}) {
  const linkClass = (href: string) =>
    `rounded-xl px-3 py-3 ${isActive(pathname, href) ? "bg-nc-cyan/15 font-semibold text-nc-ink" : "text-nc-muted hover:bg-nc-cyan/10 hover:text-nc-ink"}`;
  return (
    <>
      {items.map(([href, label]) => (
        <Link
          key={href}
          href={href}
          aria-current={isActive(pathname, href) ? "page" : undefined}
          className={linkClass(href)}
          onClick={onNavigate}
        >
          {label}
        </Link>
      ))}
      {user.role === "admin" ? (
        <Link href="/admin" className="rounded-xl px-3 py-3 text-nc-cyan hover:bg-nc-cyan/10" onClick={onNavigate}>
          Admin portal
        </Link>
      ) : null}
      <form action={logoutAction} className="mt-auto pt-4">
        <button className="btn btn-ghost w-full">Sign out</button>
      </form>
    </>
  );
}

export function DashboardShell({ user, children }: { user: ShellUser; children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [path, setPath] = useState(pathname);
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const drawerRef = useRef<HTMLDivElement>(null);
  if (pathname !== path) {
    setPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
      if (event.key !== "Tab" || !drawerRef.current) return;
      const nodes = [...drawerRef.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), input:not([disabled]), textarea, select")];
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
      drawerRef.current?.focus();
    });
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
      cancelAnimationFrame(frame);
    };
  }, [open]);

  return (
    <div className="min-h-screen">
      <header className="app-bar sticky top-0 z-30 flex items-center gap-2 border-b border-nc-line bg-nc-bg/95 py-3 backdrop-blur">
        <button
          type="button"
          className="btn btn-ghost shrink-0 gap-2 px-3 min-[960px]:hidden"
          aria-expanded={open}
          aria-controls="account-pane"
          onClick={() => setOpen(true)}
        >
          <span aria-hidden="true" className="flex flex-col gap-1">
            <span className="block h-0.5 w-5 bg-current" />
            <span className="block h-0.5 w-5 bg-current" />
            <span className="block h-0.5 w-5 bg-current" />
          </span>
          Menu
        </button>
        <img src={user.avatarUrl} alt="" width={44} height={44} className="hidden h-11 w-11 shrink-0 rounded-full border border-nc-line object-cover min-[960px]:block" />
        <button
          type="button"
          className="shrink-0 rounded-full border border-nc-line min-[960px]:hidden"
          aria-expanded={open}
          aria-controls="account-pane"
          aria-label="Open account menu"
          onClick={() => setOpen(true)}
        >
          <img src={user.avatarUrl} alt="" width={44} height={44} className="h-11 w-11 rounded-full object-cover" />
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-lg font-semibold">{user.name}</p>
          <p className="truncate text-xs text-nc-muted">@{user.username} · {user.plan}</p>
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <ThemeToggle className="hidden sm:inline-flex" />
          <Link className="btn btn-primary whitespace-nowrap px-3 sm:px-4" href={`/${user.username}`}>View card</Link>
        </div>
      </header>
      <div className="min-[960px]:grid min-[960px]:grid-cols-[16rem_minmax(0,1fr)]">
        <aside className="sticky top-[4.75rem] hidden h-[calc(100dvh-4.75rem)] flex-col gap-1 overflow-y-auto border-r border-nc-line bg-nc-bg-2 p-4 min-[960px]:flex">
          <p className="px-3 pb-2 font-display text-lg">Account</p>
          <NavLinks user={user} pathname={pathname} />
        </aside>
        <main id="content" className="page-shell mx-auto w-full max-w-6xl !pt-6">{children}</main>
      </div>
      {mounted && open
        ? createPortal(
            <div className="fixed inset-0 z-50 bg-black/50 min-[960px]:hidden" role="presentation" onClick={() => setOpen(false)}>
              <div
                ref={drawerRef}
                id="account-pane"
                role="dialog"
                aria-modal="true"
                aria-labelledby="account-menu-title"
                tabIndex={-1}
                className="flex h-full w-[min(20rem,100%)] flex-col gap-1 overflow-y-auto border-r border-nc-line bg-nc-bg-2 p-4 outline-none"
                onClick={(event) => event.stopPropagation()}
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <p id="account-menu-title" className="font-display text-lg">Account</p>
                  <ThemeToggle />
                  <button type="button" className="btn btn-ghost px-3" onClick={() => setOpen(false)}>Close</button>
                </div>
                <NavLinks user={user} pathname={pathname} onNavigate={() => setOpen(false)} />
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
