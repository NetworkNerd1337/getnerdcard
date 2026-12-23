import { asc } from "drizzle-orm";
import { removeReservedAction } from "@/lib/actions/admin";
import { AddReservedForm } from "@/components/add-reserved-form";
import { getDb } from "@/lib/db";
import { reservedUsernames } from "@/lib/schema";

export const metadata = { title: "Reserved names" };

export default async function ReservedPage() {
  const rows = await (await getDb()).select().from(reservedUsernames).orderBy(asc(reservedUsernames.isSystem), asc(reservedUsernames.name));
  return (
    <div>
      <h1 className="font-display text-3xl font-semibold">Reserved usernames</h1>
      <p className="mt-2 max-w-2xl text-sm text-nc-muted">Nobody can take a reserved name as a username. Names that you add come first. Built-in names protect the pages of the app and cannot be released.</p>
      <AddReservedForm />
      <ul className="mt-4 divide-y divide-nc-line text-sm">
        {rows.map((row) => (
          <li key={row.name} className="flex items-center justify-between gap-3 py-2">
            <span className="min-w-0 break-words">{row.name} <span className="text-nc-muted">· {row.isSystem ? "built-in" : row.reason}</span></span>
            {row.isSystem ? null : (
              <form action={removeReservedAction}>
                <input type="hidden" name="name" value={row.name} />
                <button className="btn btn-ghost" aria-label={`Release ${row.name}`}>Release</button>
              </form>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
