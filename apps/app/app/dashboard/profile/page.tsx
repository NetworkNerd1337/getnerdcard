import { confirmEmailChangeAction, removeAvatarAction, updateProfileAction, uploadAvatarAction } from "@/lib/actions/profile";
import { AvatarEditor } from "@/components/avatar-editor";
import { ProfileForm } from "@/components/profile-form";
import { getSession } from "@/lib/session";

export const metadata = { title: "Profile settings" };

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ emailToken?: string }> }) {
  const session = await getSession();
  if (!session) return null;
  const token = (await searchParams).emailToken;
  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-semibold">Profile settings</h1>
      {token ? (
        <form action={confirmEmailChangeAction} className="panel p-4">
          <input type="hidden" name="token" value={token} />
          <p className="text-sm">Confirm the email change from your inbox.</p>
          <button className="btn btn-primary mt-3">Confirm new email</button>
        </form>
      ) : null}
      <AvatarEditor username={session.user.username} hasAvatar={Boolean(session.user.avatarUpdatedAt)} upload={uploadAvatarAction} remove={removeAvatarAction} />
      <ProfileForm user={session.user} action={updateProfileAction} />
    </div>
  );
}
