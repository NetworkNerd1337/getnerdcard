"use client";

import { Suspense, useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { verifyEmailAction } from "@/lib/actions/auth";
import type { ActionState } from "@/lib/action-state";
import Link from "next/link";

function Form() {
  const token = useSearchParams().get("token") || "";
  const [state, action, pending] = useActionState(verifyEmailAction, {} as ActionState);
  return (
    <form action={action} className="panel mt-6 space-y-3 p-5">
      <input type="hidden" name="token" value={token} />
      <p className="text-sm text-nc-muted">Confirm this address so you can sign in. The link works once.</p>
      {state.error ? <p className="text-sm text-nc-danger">{state.error}</p> : null}
      {state.ok ? <p className="text-sm text-nc-ok">{state.ok}</p> : null}
      <button className="btn btn-primary w-full" disabled={pending || !token}>Confirm email</button>
      <Link className="text-sm text-nc-cyan" href="/login">Go to login</Link>
    </form>
  );
}

export default function VerifyPage() {
  return (
    <main id="content" className="mx-auto w-full max-w-md px-4 py-12">
      <h1 className="font-display text-3xl font-semibold">Confirm email</h1>
      <Suspense fallback={<p className="mt-4">Loading…</p>}><Form /></Suspense>
    </main>
  );
}
