"use client";

import { useActionState } from "react";
import { deleteAccountAction } from "@/lib/actions/profile";
import type { ActionState } from "@/lib/action-state";

export function DeleteAccountForm({ username, action = deleteAccountAction }: { username: string; action?: typeof deleteAccountAction }) {
  const [state, formAction, pending] = useActionState(action, {} as ActionState);
  return (
    <form action={formAction} className="panel space-y-3 p-5">
      <h2 className="font-semibold">Delete account</h2>
      <p className="text-sm text-nc-muted">This removes every card, photo, and session. A paid subscription is canceled right away, without a refund for the time left.</p>
      <label className="block text-sm">Current password
        <input className="field mt-1" name="current" type="password" autoComplete="current-password" required />
      </label>
      <label className="block text-sm">Type {username} to confirm
        <input className="field mt-1" name="confirm" autoComplete="off" required />
      </label>
      {state.error ? <p className="text-sm text-nc-danger" role="alert">{state.error}</p> : null}
      <button className="btn btn-danger" disabled={pending} aria-busy={pending}>{pending ? "Deleting…" : "Delete account"}</button>
    </form>
  );
}
