"use client";

import { useActionState } from "react";
import { deleteAccountAction } from "@/lib/actions/profile";
import type { ActionState } from "@/lib/action-state";

export function DeleteAccountForm({ username, action = deleteAccountAction }: { username: string; action?: typeof deleteAccountAction }) {
  const [state, formAction, pending] = useActionState(action, {} as ActionState);
  return (
    <form action={formAction} className="panel space-y-3 p-5">
      <h2 className="font-semibold">Delete account</h2>
      <p className="text-sm text-nc-muted">This removes the card, sessions, and profile photo.</p>
      <input className="field" name="current" type="password" placeholder="Current password" required />
      <input className="field" name="confirm" placeholder={`Type ${username}`} required />
      {state.error ? <p className="text-sm text-nc-danger">{state.error}</p> : null}
      <button className="btn btn-danger" disabled={pending}>Delete account</button>
    </form>
  );
}
