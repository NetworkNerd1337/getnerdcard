"use client";

import { useActionState, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { resetPasswordAction } from "@/lib/actions/auth";
import type { ActionState } from "@/lib/action-state";
import { StrengthMeter } from "@/components/strength-meter";

function Form() {
  const token = useSearchParams().get("token") || "";
  const [password, setPassword] = useState("");
  const [state, action, pending] = useActionState(resetPasswordAction, {} as ActionState);
  return (
    <form action={action} className="panel mt-6 space-y-3 p-5">
      <input type="hidden" name="token" value={token} />
      <label className="text-sm">New password
        <input className="field mt-1" name="password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
      </label>
      <StrengthMeter password={password} />
      <label className="text-sm">Confirm<input className="field mt-1" name="confirm" type="password" required /></label>
      {state.error ? <p className="text-sm text-nc-danger">{state.error}</p> : null}
      {state.ok ? <p className="text-sm text-nc-ok">{state.ok}</p> : null}
      <button className="btn btn-primary w-full" disabled={pending || !token}>Save password</button>
    </form>
  );
}

export default function ResetPage() {
  return (
    <main id="content" className="mx-auto w-full max-w-md px-4 py-12">
      <h1 className="font-display text-3xl font-semibold">Choose a password</h1>
      <Suspense fallback={<p className="mt-4 text-nc-muted">Loading…</p>}>
        <Form />
      </Suspense>
    </main>
  );
}
