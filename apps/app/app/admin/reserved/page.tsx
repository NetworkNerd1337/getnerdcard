import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { removeReservedAction } from "@/lib/actions/admin";
import { AddReservedForm } from "@/components/add-reserved-form";
import { adminPage } from "@/lib/admin-page";
import { getDb } from "@/lib/db";
import { reservedUsernames, users } from "@/lib/schema";

export const metadata = { title: "Reserved names" };

export default async function ReservedPage() {
  if (!(await adminPage())) return null;
  const rows = await (await getDb())
    .select({ name: reservedUsernames.name, reason: reservedUsernames.reason, isSystem: reservedUsernames.isSystem, userId: reservedUsernames.userId, username: users.username })
    .from(reservedUsernames)
    .leftJoin(users, eq(users.id, reservedUsernames.userId))
    .orderBy(asc(reservedUsernames.isSystem), asc(reservedUsernames.name));
  return (
    <div>
      <h1 className="font-display text-3xl font-semibold">Reserved usernames</h1>
      <p className="mt-2 max-w-2xl text-sm text-nc-muted">Nobody can take a reserved name as a username. Names that you add and earlier usernames come first. A person can take back their own earlier username until you release it. Built-in names protect the pages of the app and cannot be released.</p>
      <AddReservedForm />
      <ul className="mt-4 divide-y divide-nc-line text-sm">
        {rows.map((row) => (
          <li key={row.name} className="flex items-center justify-between gap-3 py-2">
            <span className="min-w-0 break-words">{row.name} <span className="text-nc-muted">· {row.isSystem ? "built-in" : row.reason}{row.userId ? <> of <Link className="text-nc-cyan" href={`/admin/users/${row.userId}`}>{row.username}</Link></> : null}</span></span>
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
