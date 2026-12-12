import { getSession } from "@/lib/session";
import { appUrl } from "@/lib/time";
import { CopyLink } from "@/components/copy-link";

export const metadata = { title: "Share" };

export default async function SharePage() {
  const session = await getSession();
  if (!session) return null;
  const url = `${appUrl()}/${session.user.username}`;
  return (
    <div className="space-y-4">
      <h1 className="font-display text-3xl font-semibold">Share & QR code</h1>
      <div className="panel p-5">
        <p className="break-all font-mono text-sm">{url}</p>
        <CopyLink url={url} />
        <img className="mt-4 rounded-xl bg-white p-2" src={`/api/qr/${session.user.username}`} alt="" width={240} height={240} />
        <a className="btn btn-primary mt-4" href={`/api/qr/${session.user.username}?download=1`}>Download QR</a>
      </div>
    </div>
  );
}
