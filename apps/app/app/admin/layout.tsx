import Link from "next/link";
import { AdminNav } from "@/components/admin-nav";
import { adminPage } from "@/lib/admin-page";

export const metadata = { robots: { index: false, follow: false }, title: "Admin" };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!(await adminPage())) {
    return (
      <main id="content" className="mx-auto max-w-lg px-4 py-20 text-center">
        <h1 className="font-display text-3xl">403</h1>
        <p className="mt-2 text-nc-muted">This area is for administrators.</p>
        <Link className="btn btn-primary mt-4" href="/dashboard">Back to the dashboard</Link>
      </main>
    );
  }
  return (
    <div>
      <AdminNav />
      <main id="content" className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </div>
  );
}
