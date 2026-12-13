"use client";

import { useActionState } from "react";
import type { ActionState } from "@/lib/action-state";
import { contactAction } from "@/lib/actions/contact";

export function ContactForm({ action = contactAction }: { action?: typeof contactAction }) {
  const [state, formAction, pending] = useActionState(action, {} as ActionState);
  return (
    <form action={formAction} className="panel mt-4 grid max-w-xl gap-3 p-5">
      <label className="block text-sm">Name<input className="field mt-1" name="name" autoComplete="name" required /></label>
      <label className="block text-sm">Email<input className="field mt-1" name="email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} required /></label>
      <label className="text-sm">Message<textarea className="field mt-1 min-h-28" name="message" required minLength={10} /></label>
      <input className="hidden" name="company_website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      {state.error ? <p className="text-sm text-nc-danger" role="alert">{state.error}</p> : null}
      {state.ok ? <p className="text-sm text-nc-ok" role="status">{state.ok}</p> : null}
      <button className="btn btn-primary" disabled={pending} aria-busy={pending}>{pending ? "Sending…" : "Send"}</button>
    </form>
  );
}
