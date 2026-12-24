"use client";

import { useActionState } from "react";
import { deleteUserAction } from "@/lib/actions/admin";
import type { ActionState } from "@/lib/action-state";

export function AdminDeleteForm({ id, username }: { id: string; username: string }) {
  const [remove, removeAction, removePending] = useActionState(deleteUserAction, {} as ActionState);
  return (
    <form action={removeAction} className="panel space-y-3 p-5">
      <input type="hidden" name="id" value={id} />
      <h2 className="font-semibold">Delete user</h2>
      <p className="text-sm text-nc-muted">Deletes every card and photo. A paid subscription is canceled in Stripe right away, without a refund.</p>
      <label className="block text-sm">Type {username} to confirm<input className="field mt-1" name="confirm" autoComplete="off" autoCapitalize="none" spellCheck={false} /></label>
      {remove.error ? <p className="text-sm text-nc-danger" role="alert">{remove.error}</p> : null}
      <button className="btn btn-danger" disabled={removePending}>Delete</button>
    </form>
  );
}
