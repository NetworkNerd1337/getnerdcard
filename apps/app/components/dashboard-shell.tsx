"use client";

import Link from "next/link";
import { useState } from "react";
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

export function DashboardShell({ user, children }: { user: ShellUser; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-nc-line bg-nc-bg/90 px-4 py-3 backdrop-blur">
        <button
          type="button"
          className="rounded-full border border-nc-line"
          aria-expanded={open}
          aria-controls="account-pane"
          onClick={() => setOpen(true)}
        >
          <span className="sr-only">Open account menu</span>
          <img src={user.avatarUrl} alt="" width={44} height={44} className="h-11 w-11 rounded-full object-cover" />
        </button>
        <div className="min-w-0">
          <p className="truncate font-display text-lg font-semibold">{user.name}</p>
          <p className="truncate text-xs text-nc-muted">@{user.username} · {user.plan}</p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle className="hidden sm:inline-flex" />
          <Link className="btn btn-primary" href={`/${user.username}`}>View card</Link>
        </div>
      </header>
      {open ? <button type="button" className="fixed inset-0 z-40 bg-black/50" aria-label="Close menu" onClick={() => setOpen(false)} /> : null}
      <aside
        id="account-pane"
        className={`fixed left-0 top-0 z-50 flex h-full w-[min(20rem,100%)] flex-col gap-1 border-r border-nc-line bg-nc-bg-2 p-4 transition-transform ${open ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="mb-3 flex items-center justify-between">
          <p className="font-display text-lg">Account</p>
          <button type="button" className="btn btn-ghost px-3" onClick={() => setOpen(false)}>Close</button>
        </div>
        {items.map(([href, label]) => (
          <Link key={href} href={href} className="rounded-xl px-3 py-3 hover:bg-nc-cyan/10" onClick={() => setOpen(false)}>
            {label}
          </Link>
        ))}
        {user.role === "admin" ? (
          <Link href="/admin" className="rounded-xl px-3 py-3 text-nc-cyan hover:bg-nc-cyan/10" onClick={() => setOpen(false)}>
            Admin portal
          </Link>
        ) : null}
        <form action={logoutAction} className="mt-auto">
          <button className="btn btn-ghost w-full">Sign out</button>
        </form>
      </aside>
      <main id="content" className="mx-auto w-full max-w-6xl px-4 py-6">{children}</main>
    </div>
  );
}
