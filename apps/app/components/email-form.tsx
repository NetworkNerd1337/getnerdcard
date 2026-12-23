"use client";

import { useActionState } from "react";
import type { ActionState } from "@/lib/action-state";
import { changeEmailAction } from "@/lib/actions/profile";
import { keepFields } from "@/lib/keep-fields";

export function EmailForm({ email, action = changeEmailAction }: { email: string; action?: typeof changeEmailAction }) {
  const [state, formAction, pending] = useActionState(action, {} as ActionState);
  return (
    <section className="panel space-y-3 p-5">
      <h2 className="font-semibold">Change email</h2>
      <p className="break-words text-sm text-nc-muted">You sign in with {email}. We send a link to the new address, and nothing changes until you open it.</p>
      {state.ok ? <p className="text-sm text-nc-ok" role="status">{state.ok}</p> : (
        <form action={formAction} onSubmit={keepFields(formAction)} className="space-y-3">
          <label className="block text-sm">New email
            <input className="field mt-1" name="email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} required />
          </label>
          <label className="block text-sm">Current password
            <input className="field mt-1" name="current" type="password" autoComplete="current-password" required />
          </label>
          {state.error ? <p className="text-sm text-nc-danger" role="alert">{state.error}</p> : null}
          <button className="btn btn-primary" disabled={pending} aria-busy={pending}>{pending ? "Sending…" : "Send confirmation link"}</button>
        </form>
      )}
    </section>
  );
}
