import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard-shell";
import { accountPlan, defaultCard, selectedCard } from "@/lib/cards";
import { requestMeta } from "@/lib/http";
import { planCatalog } from "@/lib/plan";
import { avatarSrc, displayNameOf, toPublicCard } from "@/lib/profile";
import { getSession } from "@/lib/session";

export const metadata = { robots: { index: false, follow: false } };

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  const meta = await requestMeta();
  if (!session) redirect(`/login?next=${encodeURIComponent(meta.path || "/dashboard")}`);
  const user = session.user;
  const card = await selectedCard(user);
  const plan = await accountPlan(user.id);
  const avatarUrl = avatarSrc(user.username, card.slug, card.avatarUpdatedAt);
  return (
    <DashboardShell
      user={{
        username: user.username,
        name: displayNameOf({ ...card, username: user.username }),
        role: user.role,
        avatarUrl,
        plan: planCatalog()[plan.plan].name,
        cardIsPublic: toPublicCard(user, card.isDefault ? card : await defaultCard(user)) !== null,
      }}
    >
      {children}
    </DashboardShell>
  );
}
