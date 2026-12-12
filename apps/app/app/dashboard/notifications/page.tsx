import { getSession } from "@/lib/session";

export const metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const session = await getSession();
  return (
    <div className="panel p-6">
      <h1 className="font-display text-3xl font-semibold">Notifications</h1>
      <ul className="mt-4 space-y-2 text-sm text-nc-muted">
        <li>Security email is always on: password changes, MFA changes, and new sign-ins.</li>
        <li>Product email is {session?.user.preferencesJson?.productEmail ? "on" : "off"}. Change it under Profile settings.</li>
      </ul>
    </div>
  );
}
