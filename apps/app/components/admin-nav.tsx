"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  ["/admin", "Overview"],
  ["/admin/users", "Users"],
  ["/admin/audit", "Audit log"],
  ["/admin/reserved", "Reserved names"],
] as const;

export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav className="flex flex-wrap items-center gap-x-1 border-b border-nc-line px-2 py-1 text-sm" aria-label="Admin">
      {items.map(([href, label]) => {
        const on = href === "/admin" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
        return <Link key={href} href={href} aria-current={on ? "page" : undefined} className={`rounded-lg px-3 py-2 ${on ? "bg-nc-cyan/15 font-semibold" : "text-nc-muted hover:text-nc-ink"}`}>{label}</Link>;
      })}
      <Link href="/dashboard" className="rounded-lg px-3 py-2 text-nc-muted hover:text-nc-ink">Back to my dashboard</Link>
    </nav>
  );
}
