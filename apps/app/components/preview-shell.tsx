import { notFound } from "next/navigation";
import { DashboardShell, type ShellUser } from "@/components/dashboard-shell";

export const previewUser: ShellUser = {
  username: "ada",
  name: "Ada Lovelace",
  role: "user",
  avatarUrl: "/brand/nc-monogram.webp",
  plan: "Free",
  cardIsPublic: true,
};

export function PreviewShell({ children }: { children: React.ReactNode }) {
  if (process.env.NODE_ENV === "production") notFound();
  return <DashboardShell user={previewUser}>{children}</DashboardShell>;
}
