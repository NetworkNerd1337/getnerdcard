import { confirmEmailChangeAction, removeAvatarAction, updateProfileAction, uploadAvatarAction } from "@/lib/actions/profile";
import { AvatarEditor } from "@/components/avatar-editor";
import { ProfileForm, type ProfileValues } from "@/components/profile-form";
import { selectedCard } from "@/lib/cards";
import { avatarSrc } from "@/lib/profile";
import { getSession } from "@/lib/session";

export const metadata = { title: "Profile settings" };

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ emailToken?: string }> }) {
  const session = await getSession();
  if (!session) return null;
  const query = await searchParams;
  const card = await selectedCard(session.user);
  const values: ProfileValues = {
    username: session.user.username,
    preferencesJson: session.user.preferencesJson,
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
  };
  // The fields start over when the saved profile or the persona changes, but not when only the photo does.
  const saved = JSON.stringify([card.id, values]);
  return (
    <div className="space-y-6">
      <h1 className="page-title">{card.label}</h1>
      <p className="text-sm text-nc-muted">{card.isDefault ? "This persona is public at your username." : card.status === "inactive" ? "This persona is paused until you set it as the default or upgrade." : `Share it at /${session.user.username}/${card.slug}`}</p>
      {query.emailToken ? (
        <form action={confirmEmailChangeAction} className="panel p-4">
          <input type="hidden" name="token" value={query.emailToken} />
          <p className="text-sm">Confirm the email change from your inbox.</p>
          <button className="btn btn-primary mt-3">Confirm new email</button>
        </form>
      ) : null}
      <AvatarEditor
        key={`photo:${card.id}:${card.avatarUpdatedAt}`}
        cardId={card.id}
        username={session.user.username}
        hasAvatar={Boolean(card.avatarUpdatedAt)}
        photoSrc={avatarSrc(session.user.username, card.slug, card.avatarUpdatedAt)}
        upload={uploadAvatarAction}
        remove={removeAvatarAction}
      />
      <ProfileForm key={saved} user={values} cardId={card.id} action={updateProfileAction} />
    </div>
  );
}
