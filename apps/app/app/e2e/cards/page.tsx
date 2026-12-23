import { PreviewShell } from "@/components/preview-shell";

export const dynamic = "force-dynamic";

export default function CardsPreview() {
  return (
    <PreviewShell>
      <div className="panel p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-widest text-nc-cyan">Free</p>
            <h1 className="page-title">My cards</h1>
          </div>
          <p className="text-sm text-nc-muted">1 of 1 personas</p>
        </div>
        <ul className="mt-4 grid gap-2">
          <li className="flex flex-wrap items-center gap-2 rounded-xl border border-nc-line px-3 py-3">
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">Ada Lovelace</p>
              <p className="truncate text-xs text-nc-muted">Public at https://app.getnerdcard.com/ada · editing</p>
            </div>
            <span className="text-xs text-nc-cyan">Default</span>
          </li>
        </ul>
        <p className="mt-4 text-sm text-nc-muted">You are using every persona on Free. Upgrade to add another.</p>
      </div>
    </PreviewShell>
  );
}
