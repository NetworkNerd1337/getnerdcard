import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard-shell";
import { requestMeta } from "@/lib/http";
import { displayNameOf } from "@/lib/profile";
import { getSession } from "@/lib/session";

export const metadata = { robots: { index: false, follow: false } };

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  const meta = await requestMeta();
  if (!session) redirect(`/login?next=${encodeURIComponent(meta.path || "/dashboard")}`);
  const user = session.user;
  return (
    <DashboardShell
      user={{
        username: user.username,
        name: displayNameOf(user),
        role: user.role,
        hasAvatar: Boolean(user.avatarUpdatedAt),
      }}
    >
      {children}
    </DashboardShell>
  );
}
