"use client";

import { useActionState, useRef, useState } from "react";
import Link from "next/link";
import { signupAction } from "@/lib/actions/auth";
import type { ActionState } from "@/lib/action-state";
import { StrengthMeter } from "@/components/strength-meter";

export default function SignupPage() {
  const [state, action, pending] = useActionState(signupAction, {} as ActionState);
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [hint, setHint] = useState("");
  const latest = useRef("");
  return (
    <main id="content" className="page-shell mx-auto w-full max-w-md">
      <h1 className="page-title">Create your card</h1>
      <p className="mt-2 text-sm text-nc-muted">Confirm the email before the portal opens.</p>
      <form action={action} className="panel mt-6 space-y-3 p-5">
        <label className="block text-sm">Email
          <input className="field mt-1" name="email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="block text-sm">Username
          <input
            className="field mt-1"
            name="username"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            required
            minLength={3}
            maxLength={30}
            value={username}
            onChange={async (e) => {
              const value = e.target.value;
              setUsername(value);
              latest.current = value;
              setHint("");
              if (value.length < 3) return;
              const res = await fetch(`/api/username?name=${encodeURIComponent(value)}`).catch(() => null);
              const data = (await res?.json().catch(() => null)) as { available?: boolean; reason?: string } | null;
              // Answers can come back out of order. Only the one for the current text counts.
              if (!data || latest.current !== value || data.reason === "limited") return;
              setHint(data.available ? "Available" : data.reason === "reserved" ? "Reserved" : data.reason === "invalid" ? "Use letters, numbers, and single hyphens" : "Unavailable");
            }}
          />
        </label>
        {hint ? <p className="text-xs text-nc-muted">{hint}</p> : null}
        <label className="block text-sm">Password
          <input className="field mt-1" name="password" type="password" autoComplete="new-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        <StrengthMeter password={password} username={username} email={email} />
        <label className="block text-sm">Confirm password
          <input className="field mt-1" name="confirm" type="password" autoComplete="new-password" required />
        </label>
        <label className="flex items-start gap-2 text-sm">
          <input className="mt-1" type="checkbox" name="accept_terms" required />
          <span>I agree to the <Link className="text-nc-cyan" href="/terms">Terms</Link> and <Link className="text-nc-cyan" href="/privacy">Privacy Policy</Link>.</span>
        </label>
        <input className="hidden" name="company_website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
        {state.error ? <p className="text-sm text-nc-danger" role="alert">{state.error}</p> : null}
        {state.ok ? <p className="text-sm text-nc-ok" role="status">{state.ok}</p> : null}
        <button className="btn btn-primary w-full" disabled={pending} aria-busy={pending}>{pending ? "Creating…" : "Create account"}</button>
        <p className="text-sm text-nc-muted">Already registered? <Link className="text-nc-cyan" href="/login">Sign in</Link></p>
      </form>
    </main>
  );
}
