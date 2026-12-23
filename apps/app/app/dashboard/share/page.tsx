import { selectedCard } from "@/lib/cards";
import { cardState, toPublicCard } from "@/lib/profile";
import { getSession } from "@/lib/session";
import { appUrl } from "@/lib/time";
import { CopyLink } from "@/components/copy-link";

export const metadata = { title: "Share & QR code" };

export default async function SharePage() {
  const session = await getSession();
  if (!session) return null;
  const card = await selectedCard(session.user);
  const live = toPublicCard(session.user, card) !== null;
  const url = card.isDefault ? `${appUrl()}/${session.user.username}` : `${appUrl()}/${session.user.username}/${card.slug}`;
  return (
    <div className="space-y-4">
      <h1 className="page-title">Share & QR code</h1>
      {live ? null : (
        <p className="panel p-4 text-sm" role="status">
          {cardState(card) === "blocked" ? "NerdCard turned this persona off, so its link does not open. Profile settings says what to do." : card.status === "inactive" ? "This persona is paused, so its link does not open. Upgrade, or set it as the default." : "This persona is hidden, so its link does not open. Turn on Public profile in Profile settings."}
        </p>
      )}
      <div className="panel p-5">
        <p className="break-all font-mono text-sm">{url}</p>
        <CopyLink url={url} />
        {live ? (
          <>
            <img className="mt-4 rounded-xl bg-white p-2" src={`/api/qr/${session.user.username}/${card.slug}`} alt={`QR code for ${url}`} width={240} height={240} />
            <a className="btn btn-primary mt-4" href={`/api/qr/${session.user.username}/${card.slug}?download=1`}>Download QR</a>
          </>
        ) : null}
      </div>
    </div>
  );
}
