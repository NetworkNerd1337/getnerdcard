"use client";

import { useActionState } from "react";
import { forgotPasswordAction } from "@/lib/actions/auth";
import type { ActionState } from "@/lib/action-state";

export default function ForgotPage() {
  const [state, action, pending] = useActionState(forgotPasswordAction, {} as ActionState);
  return (
    <main id="content" className="page-shell mx-auto w-full max-w-md">
      <h1 className="page-title">Reset password</h1>
      <form action={action} className="panel mt-6 space-y-3 p-5">
        <label className="block text-sm">Email
          <input className="field mt-1" type="email" name="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} required />
        </label>
        {state.error ? <p className="text-sm text-nc-danger" role="alert">{state.error}</p> : null}
        {state.ok ? <p className="text-sm text-nc-ok" role="status">{state.ok}</p> : null}
        <button className="btn btn-primary w-full" disabled={pending} aria-busy={pending}>{pending ? "Sending…" : "Send reset link"}</button>
      </form>
    </main>
  );
}
