"use client";

import { useActionState } from "react";
import type { ActionState } from "@/lib/action-state";
import { reportCardAction } from "@/lib/actions/report";
import { keepFields } from "@/lib/keep-fields";
import { REPORT_REASONS } from "@/lib/report";

export function ReportForm({ username, slug, action = reportCardAction }: { username: string; slug: string; action?: typeof reportCardAction }) {
  const [state, formAction, pending] = useActionState(action, {} as ActionState);
  if (state.ok) return <p className="panel mt-4 p-5 text-sm text-nc-ok" role="status">{state.ok}</p>;
  return (
    <form action={formAction} onSubmit={keepFields(formAction)} className="panel mt-4 grid gap-4 p-5">
      <input type="hidden" name="username" value={username} />
      <input type="hidden" name="slug" value={slug} />
      <fieldset className="grid gap-1">
        <legend className="text-sm font-semibold">What is wrong with it?</legend>
        {Object.entries(REPORT_REASONS).map(([id, label]) => (
          <label key={id} className="flex min-h-11 items-center gap-3 text-sm"><input type="radio" name="reason" value={id} required /> {label}</label>
        ))}
      </fieldset>
      <label className="block text-sm">Details (optional)<textarea className="field mt-1 min-h-28" name="details" maxLength={2000} /></label>
      <label className="block text-sm">Your email, if we may ask you about it (optional)
        <input className="field mt-1" name="email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} />
      </label>
      <input className="hidden" name="company_website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      {state.error ? <p className="text-sm text-nc-danger" role="alert">{state.error}</p> : null}
      <button className="btn btn-primary w-fit" disabled={pending} aria-busy={pending}>{pending ? "Sending…" : "Send report"}</button>
      <p className="text-sm text-nc-muted">Only NerdCard sees your report. The owner of the card is not told who sent it.</p>
    </form>
  );
}
