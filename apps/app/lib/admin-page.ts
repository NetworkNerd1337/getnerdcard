import { redirect } from "next/navigation";
import { requestMeta } from "@/lib/http";
import { getSession } from "@/lib/session";

/**
 * The check for an admin page. Call it first in the layout and in every page under app/admin:
 *
 *   if (!(await adminPage())) return null;
 *
 * A check in the layout alone protects nothing. Next.js renders the page next to its layout and sends both,
 * even when the layout redirects or shows something else.
 */
export async function adminPage(): Promise<boolean> {
  const session = await getSession();
  if (!session) redirect(`/login?next=${encodeURIComponent((await requestMeta()).path || "/admin")}`);
  return session.user.role === "admin";
}
