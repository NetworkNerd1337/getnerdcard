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
      <input className="field" name="email" type="email" placeholder="Email" required />
      <input className="field" name="username" placeholder="Username" required />
      <select className="field" name="role" defaultValue="user">
        <option value="user">User</option>
        <option value="admin">Admin</option>
      </select>
      {state.error ? <p className="text-sm text-nc-danger">{state.error}</p> : null}
      <button className="btn btn-primary" disabled={pending}>Send set-password link</button>
    </form>
  );
}
