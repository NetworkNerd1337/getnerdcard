import { deleteAccountAction } from "@/lib/actions/profile";
import { getSession } from "@/lib/session";
import { DeleteAccountForm } from "@/components/delete-account-form";

export const metadata = { title: "Privacy" };

export default async function PrivacyPage() {
  const session = await getSession();
  if (!session) return null;
  return (
    <div className="space-y-4">
      <h1 className="page-title">Privacy & data</h1>
      <div className="panel p-5">
        <p className="text-sm text-nc-muted">Public profile is {session.user.publicProfile ? "on" : "off"} for your default card. Change field visibility on Profile settings. The export covers every persona, with its photo, logo, and totals.</p>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a className="btn btn-ghost mt-3" href="/api/export">Export my data</a>
      </div>
      <DeleteAccountForm action={deleteAccountAction} username={session.user.username} />
    </div>
  );
}
