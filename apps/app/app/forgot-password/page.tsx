"use client";

import { useActionState } from "react";
import { forgotPasswordAction } from "@/lib/actions/auth";
import type { ActionState } from "@/lib/action-state";

export default function ForgotPage() {
  const [state, action, pending] = useActionState(forgotPasswordAction, {} as ActionState);
  return (
    <main id="content" className="mx-auto w-full max-w-md px-4 py-12">
      <h1 className="font-display text-3xl font-semibold">Reset password</h1>
      <form action={action} className="panel mt-6 space-y-3 p-5">
        <label className="text-sm">Email<input className="field mt-1" type="email" name="email" required /></label>
        {state.error ? <p className="text-sm text-nc-danger">{state.error}</p> : null}
        {state.ok ? <p className="text-sm text-nc-ok">{state.ok}</p> : null}
        <button className="btn btn-primary w-full" disabled={pending}>Send reset link</button>
      </form>
    </main>
  );
}
