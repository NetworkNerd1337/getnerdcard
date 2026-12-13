import { PreviewShell } from "@/components/preview-shell";

export const dynamic = "force-dynamic";

export default function EmptyPreview() {
  return (
    <PreviewShell>
      <h1 className="page-title">Analytics</h1>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <article className="panel p-4"><p className="text-sm text-nc-muted">Views</p><p className="font-display text-3xl">0</p></article>
        <article className="panel p-4"><p className="text-sm text-nc-muted">Saves</p><p className="font-display text-3xl">0</p></article>
        <article className="panel p-4"><p className="text-sm text-nc-muted">Link taps</p><p className="font-display text-3xl">0</p></article>
      </div>
      <div className="empty-state mt-4">
        <p className="font-display text-lg font-semibold text-nc-ink">No events yet</p>
        <p className="mt-2 text-sm">Share your card to start seeing views, saves, and link taps.</p>
      </div>
    </PreviewShell>
  );
}
