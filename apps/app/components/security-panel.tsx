"use client";

import { useActionState, useState } from "react";
import {
  disableMfaAction,
  enableEmailMfaAction,
  confirmTotpAction,
  regenerateBackupCodesAction,
  startTotpAction,
} from "@/lib/actions/mfa";
import { changePasswordAction } from "@/lib/actions/profile";
import { logoutOthersAction } from "@/lib/actions/auth";
import type { ActionState } from "@/lib/action-state";
import { EmailForm } from "@/components/email-form";
import { StrengthMeter } from "@/components/strength-meter";

function CurrentPassword() {
  return (
    <label className="block text-sm">Current password
      <input className="field mt-1" name="current" type="password" autoComplete="current-password" required />
    </label>
  );
}

function SecondFactor() {
  return (
    <label className="block text-sm">Authenticator or backup code
      <input className="field mt-1" name="code" autoComplete="one-time-code" autoCapitalize="none" spellCheck={false} required />
    </label>
  );
}

export function SecurityPanel({
  username,
  email,
  method,
  required,
}: {
  username: string;
  email: string;
  method: string | null;
  required: boolean;
}) {
  const [passwordState, passwordAction, passwordPending] = useActionState(changePasswordAction, {} as ActionState);
  const [emailState, emailAction, emailPending] = useActionState(enableEmailMfaAction, {} as ActionState);
  const [startState, startAction, startPending] = useActionState(startTotpAction, {} as ActionState);
  const [confirmState, confirmAction, confirmPending] = useActionState(confirmTotpAction, {} as ActionState);
  const [disableState, disableAction, disablePending] = useActionState(disableMfaAction, {} as ActionState);
  const [codesState, codesAction, codesPending] = useActionState(regenerateBackupCodesAction, {} as ActionState);
  const [others, othersAction] = useActionState(logoutOthersAction, {} as ActionState);
  const [password, setPassword] = useState("");
  const codes = confirmState.codes || codesState.codes;
  return (
    <div className="grid gap-4">
      <EmailForm email={email} />
      <form action={passwordAction} className="panel space-y-3 p-5">
        <h2 className="font-semibold">Change password</h2>
        <CurrentPassword />
        <label className="block text-sm">New password
          <input className="field mt-1" name="password" type="password" autoComplete="new-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        <StrengthMeter password={password} username={username} email={email} />
        <label className="block text-sm">Confirm new password
          <input className="field mt-1" name="confirm" type="password" autoComplete="new-password" required />
        </label>
        {passwordState.error ? <p className="text-sm text-nc-danger" role="alert">{passwordState.error}</p> : null}
        {passwordState.ok ? <p className="text-sm text-nc-ok" role="status">{passwordState.ok}</p> : null}
        <button className="btn btn-primary" disabled={passwordPending}>Update password</button>
      </form>

      <section className="panel space-y-3 p-5">
        <h2 className="font-semibold">Two-factor authentication</h2>
        <p className="text-sm text-nc-muted">
          {required ? "Email codes are required on this account." : method ? `Current method: ${method === "totp" ? "authenticator app" : "email codes"}.` : "Choose one method."}
        </p>
        {!required && method !== "email" ? (
          <form action={emailAction} className="grid gap-2">
            <CurrentPassword />
            {method === "totp" ? <SecondFactor /> : null}
            <button className="btn btn-ghost w-fit" disabled={emailPending}>Use email codes</button>
            {emailState.error ? <p className="text-sm text-nc-danger" role="alert">{emailState.error}</p> : null}
          </form>
        ) : null}
        {emailState.ok ? <p className="text-sm text-nc-ok" role="status">{emailState.ok}</p> : null}
        {!required ? (
          <form action={startAction} className="grid gap-2">
            <CurrentPassword />
            {method === "totp" ? <SecondFactor /> : null}
            <button className="btn btn-ghost w-fit" disabled={startPending}>{method === "totp" ? "Replace authenticator" : "Set up authenticator"}</button>
            {startState.error ? <p className="text-sm text-nc-danger" role="alert">{startState.error}</p> : null}
            {startState.totp ? (
              <div>
                <img src={startState.totp.qr} alt="Authenticator QR code" width={180} height={180} />
                <p className="mt-2 break-all font-mono text-xs">{startState.totp.secret}</p>
              </div>
            ) : null}
          </form>
        ) : null}
        {startState.totp ? (
          <form action={confirmAction} className="grid gap-2">
            <label className="block text-sm">Code from the app
              <input className="field mt-1" name="code" inputMode="numeric" autoComplete="one-time-code" required />
            </label>
            <button className="btn btn-primary w-fit" disabled={confirmPending}>Confirm authenticator</button>
          </form>
        ) : null}
        {method && !required ? (
          <form action={disableAction} className="grid gap-2">
            <CurrentPassword />
            {method === "totp" ? <SecondFactor /> : null}
            <button className="btn btn-ghost w-fit" disabled={disablePending}>Turn off MFA</button>
            {disableState.error ? <p className="text-sm text-nc-danger" role="alert">{disableState.error}</p> : null}
            {disableState.ok ? <p className="text-sm text-nc-ok" role="status">{disableState.ok}</p> : null}
          </form>
        ) : null}
        {method === "totp" ? (
          <form action={codesAction} className="grid gap-2">
            <CurrentPassword />
            <SecondFactor />
            <button className="btn btn-ghost w-fit" disabled={codesPending}>Regenerate backup codes</button>
          </form>
        ) : null}
        {confirmState.error || codesState.error ? <p className="text-sm text-nc-danger" role="alert">{confirmState.error || codesState.error}</p> : null}
        {codes ? (
          <div className="rounded-xl bg-nc-bg p-3">
            <p className="text-sm font-semibold">Save these backup codes now.</p>
            <ul className="mt-2 grid gap-1 font-mono text-sm">{codes.map((code) => <li key={code}>{code}</li>)}</ul>
          </div>
        ) : null}
      </section>
      <form action={othersAction}>
        <button className="btn btn-ghost">Sign out other sessions</button>
        {others.ok ? <p className="mt-2 text-sm text-nc-ok" role="status">{others.ok}</p> : null}
        {others.error ? <p className="mt-2 text-sm text-nc-danger" role="alert">{others.error}</p> : null}
      </form>
    </div>
  );
}
