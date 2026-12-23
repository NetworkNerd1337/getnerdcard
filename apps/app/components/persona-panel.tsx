import Link from "next/link";
import { deleteCardAction, renameCardAction, setDefaultCardAction } from "@/lib/actions/cards";

export type PersonaPanelCard = { id: string; label: string; isDefault: boolean; paused: boolean };

/** The persona's own settings: its name in the owner's list, and removing it. The card fields are in the form below it. */
export function PersonaPanel({ card }: { card: PersonaPanelCard }) {
  return (
    <section className="panel space-y-4 p-5">
      <h2 className="font-semibold">Persona</h2>
      {card.paused ? (
        <div className="space-y-3">
          <p className="text-sm">This persona is paused, because your plan has no room for it. You can read it here. To edit it, upgrade or make it your public card.</p>
          <div className="flex flex-wrap gap-2">
            <Link className="btn btn-primary" href="/dashboard/billing">See plans</Link>
            <form action={setDefaultCardAction}><input type="hidden" name="card" value={card.id} /><button className="btn btn-ghost">Set as default</button></form>
          </div>
        </div>
      ) : (
        <form action={renameCardAction} className="flex flex-wrap items-end gap-2">
          <input type="hidden" name="card" value={card.id} />
          <label className="block min-w-0 flex-1 basis-60 text-sm">Persona name
            <input className="field mt-1" name="label" defaultValue={card.label} maxLength={80} autoComplete="off" required />
          </label>
          <button className="btn btn-ghost">Save name</button>
          <p className="basis-full text-sm text-nc-muted">Only you see this name. The link stays the same when you change it.</p>
        </form>
      )}
      {card.isDefault ? null : (
        <details>
          <summary className="w-fit cursor-pointer py-1 text-sm text-nc-danger">Delete this persona</summary>
          <form action={deleteCardAction} className="mt-2 space-y-3">
            <input type="hidden" name="card" value={card.id} />
            <p className="text-sm">This deletes {card.label} with its photo and analytics. Its link and QR code stop working. You cannot undo it.</p>
            <button className="btn btn-danger">Delete {card.label}</button>
          </form>
        </details>
      )}
    </section>
  );
}
