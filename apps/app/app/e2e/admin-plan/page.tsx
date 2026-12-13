import { notFound } from "next/navigation";
import { AdminEditForm } from "@/components/admin-edit-form";
import type { ActionState } from "@/lib/action-state";
import type { UserRow } from "@/lib/schema";

export const dynamic = "force-dynamic";

const user = {
  id: "preview",
  email: "ada@example.com",
  username: "ada",
  displayName: "Ada Lovelace",
  firstName: "Ada",
  lastName: "Lovelace",
  role: "user",
  status: "active",
  planOverride: "ultra",
} as UserRow;

async function previewSave(prev: ActionState, formData: FormData): Promise<ActionState> {
  "use server";
  void prev;
  void formData;
  return { ok: "Saved" };
}

export default function AdminPlanPreview() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <main id="content" className="page-shell mx-auto max-w-3xl">
      <h1 className="page-title">ada</h1>
      <AdminEditForm
        user={user}
        action={previewSave}
        deleteAction={previewSave}
        subscription={{
          value: "ultra",
          legitimateLimit: 1,
          proLimit: 5,
          ultraLimit: 10,
          personas: [
            { id: "1", name: "Ada Lovelace", isDefault: true, createdAt: "2026-01-01" },
            { id: "2", name: "Conference", isDefault: false, createdAt: "2026-02-01" },
            { id: "3", name: "Consulting", isDefault: false, createdAt: "2026-03-01" },
          ],
        }}
      />
    </main>
  );
}
