import { confirmEmailChangeAction, removeAvatarAction, updateProfileAction, uploadAvatarAction } from "@/lib/actions/profile";
import { AvatarEditor } from "@/components/avatar-editor";
import { ProfileForm } from "@/components/profile-form";
import { selectedCard } from "@/lib/cards";
import { getSession } from "@/lib/session";

export const metadata = { title: "Profile settings" };

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ emailToken?: string; notice?: string }> }) {
  const session = await getSession();
  if (!session) return null;
  const query = await searchParams;
  const card = await selectedCard(session.user);
  const editor = {
    ...session.user,
    firstName: card.firstName,
    lastName: card.lastName,
    displayName: card.displayName,
    pronouns: card.pronouns,
    jobTitle: card.jobTitle,
    company: card.company,
    bio: card.bio,
    location: card.location,
    addressJson: card.addressJson,
    phonesJson: card.phonesJson,
    websitesJson: card.websitesJson,
    socialsJson: card.socialsJson,
    visibilityJson: card.visibilityJson,
    cardThemeJson: card.cardThemeJson,
    publicProfile: card.publicProfile,
    avatarUpdatedAt: card.avatarUpdatedAt,
  };
  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-semibold">{card.label}</h1>
      <p className="text-sm text-nc-muted">{card.isDefault ? "This persona is public at your username." : card.status === "inactive" ? "This persona is paused until you set it as the default or upgrade." : `Share it at /${session.user.username}/${card.slug}`}</p>
      {query.notice ? <p className="panel p-4 text-sm">{query.notice}</p> : null}
      {query.emailToken ? (
        <form action={confirmEmailChangeAction} className="panel p-4">
          <input type="hidden" name="token" value={query.emailToken} />
          <p className="text-sm">Confirm the email change from your inbox.</p>
          <button className="btn btn-primary mt-3">Confirm new email</button>
        </form>
      ) : null}
      <AvatarEditor
        username={session.user.username}
        hasAvatar={Boolean(card.avatarUpdatedAt)}
        photoSrc={card.avatarUpdatedAt ? `/api/avatar/${session.user.username}/${card.slug}` : "/brand/nc-monogram.webp"}
        upload={uploadAvatarAction}
        remove={removeAvatarAction}
      />
      <ProfileForm user={editor} action={updateProfileAction} />
    </div>
  );
}
