import { notFound } from "next/navigation";
import { DashboardShell } from "@/components/dashboard-shell";

export const dynamic = "force-dynamic";

export default function DashboardNavPreview() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <DashboardShell
      user={{
        username: "ada",
        name: "Ada Lovelace",
        role: "user",
        avatarUrl: "/brand/nc-monogram.webp",
        plan: "Free",
  cardIsPublic: true,
      }}
    >
      <p>Shell preview</p>
    </DashboardShell>
  );
}
