"use client";

import { useActionState } from "react";
import { createUserAction } from "@/lib/actions/admin";
import { keepFields } from "@/lib/keep-fields";
import type { ActionState } from "@/lib/action-state";

export default function NewUserPage() {
  const [state, action, pending] = useActionState(createUserAction, {} as ActionState);
  return (
    <form action={action} onSubmit={keepFields(action)} className="panel grid max-w-lg gap-3 p-5">
      <h1 className="font-display text-2xl font-semibold">Create user</h1>
      <p className="text-sm text-nc-muted">The person gets an email with a link to choose a password. It works for 72 hours.</p>
      <label className="block text-sm">Email<input className="field mt-1" name="email" type="email" autoComplete="off" required /></label>
      <label className="block text-sm">Username<input className="field mt-1" name="username" autoComplete="off" autoCapitalize="none" spellCheck={false} required /></label>
      <label className="block text-sm">Role
        <select className="field mt-1" name="role" defaultValue="user">
          <option value="user">User</option>
          <option value="admin">Admin</option>
        </select>
      </label>
      {state.error ? <p className="text-sm text-nc-danger" role="alert">{state.error}</p> : null}
      <button className="btn btn-primary" disabled={pending}>Send set-password link</button>
    </form>
  );
}
