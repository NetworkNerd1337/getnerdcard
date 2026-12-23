import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminNav } from "@/components/admin-nav";
import { requestMeta } from "@/lib/http";
import { getSession } from "@/lib/session";

export const metadata = { robots: { index: false, follow: false }, title: "Admin" };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  const meta = await requestMeta();
  if (!session) redirect(`/login?next=${encodeURIComponent(meta.path || "/admin")}`);
  if (session.user.role !== "admin") {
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
