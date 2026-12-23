"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { loginAction, mfaAction, resendMfaAction, resendVerificationAction } from "@/lib/actions/auth";
import type { ActionState } from "@/lib/action-state";

const initial: ActionState = {};

export function LoginForm({ next = "/dashboard", mode = "password" }: { next?: string; mode?: "password" | "email" | "totp" }) {
  const [state, action, pending] = useActionState(mode === "password" ? loginAction : mfaAction, initial);
  const [resend, resendAction, resendPending] = useActionState(resendVerificationAction, initial);
  const [codeState, codeAction, codePending] = useActionState(resendMfaAction, initial);
  // Controlled, so the address is still there after a failed try and for "Resend confirmation email".
  const [email, setEmail] = useState("");
  return (
    <div className="space-y-4">
      {mode === "password" ? (
        <form action={action} className="space-y-3">
          <input type="hidden" name="next" value={next} />
          <label className="block text-sm">
            Email
            <input className="field mt-1" name="email" type="email" inputMode="email" autoComplete="username" autoCapitalize="none" spellCheck={false} required value={email} onChange={(event) => setEmail(event.target.value)} />
          </label>
          <label className="block text-sm">
            Password
            <input className="field mt-1" name="password" type="password" autoComplete="current-password" required />
          </label>
          {state.error ? <p className="text-sm text-nc-danger" role="alert">{state.error}</p> : null}
          <button className="btn btn-primary w-full" disabled={pending} aria-busy={pending}>{pending ? "Checking…" : "Sign in"}</button>
          {state.unverified ? (
            <button className="btn btn-ghost w-full" formAction={resendAction} formNoValidate disabled={resendPending}>
              {resendPending ? "Sending…" : "Resend confirmation email"}
            </button>
          ) : null}
          {resend.error ? <p className="text-sm text-nc-danger" role="alert">{resend.error}</p> : null}
          {resend.ok ? <p className="text-sm text-nc-ok" role="status">{resend.ok}</p> : null}
        </form>
      ) : (
        <form action={action} className="space-y-3">
          <input type="hidden" name="next" value={next} />
          <p className="text-sm text-nc-muted">
            {mode === "email" ? "Enter the 6-digit code we emailed you." : "Enter the code from your authenticator app, or a backup code."}
          </p>
          <label className="block text-sm">
            {mode === "email" ? "Email code" : "Authenticator code"}
            <input className="field mt-1" name="code" inputMode="numeric" autoComplete="one-time-code" required={mode === "email"} />
          </label>
          {mode === "totp" ? (
            <label className="block text-sm">
              Backup code
              <input className="field mt-1" name="backup" autoComplete="off" placeholder="Optional" />
            </label>
          ) : null}
          {state.error ? <p className="text-sm text-nc-danger" role="alert">{state.error}</p> : null}
          {codeState.error ? <p className="text-sm text-nc-danger" role="alert">{codeState.error}</p> : null}
          {codeState.ok ? <p className="text-sm text-nc-ok" role="status">{codeState.ok}</p> : null}
          <button className="btn btn-primary w-full" disabled={pending} aria-busy={pending}>{pending ? "Checking…" : "Continue"}</button>
          {mode === "email" ? (
            <button className="btn btn-ghost w-full" formAction={codeAction} formNoValidate disabled={codePending}>
              {codePending ? "Sending…" : "Resend code"}
            </button>
          ) : null}
        </form>
      )}
      {mode === "password" ? (
        <p className="flex flex-wrap items-center justify-between gap-2 text-sm text-nc-muted">
          <Link className="inline-flex min-h-11 items-center text-nc-cyan" href="/forgot-password">Forgot password</Link>
          <Link className="inline-flex min-h-11 items-center text-nc-cyan" href="/signup">Create an account</Link>
        </p>
      ) : null}
    </div>
  );
}
