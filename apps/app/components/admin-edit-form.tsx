"use client";

import { useActionState } from "react";
import { deleteUserAction, updateUserAction } from "@/lib/actions/admin";
import type { ActionState } from "@/lib/action-state";
import type { UserRow } from "@/lib/schema";

export function AdminEditForm({
  user,
  action = updateUserAction,
  deleteAction = deleteUserAction,
}: {
  user: UserRow;
  action?: typeof updateUserAction;
  deleteAction?: typeof deleteUserAction;
}) {
  const [state, formAction, pending] = useActionState(action, {} as ActionState);
  const [remove, removeAction, removePending] = useActionState(deleteAction, {} as ActionState);
  return (
    <div className="grid gap-4">
      <form action={formAction} className="panel grid gap-3 p-5">
        <input type="hidden" name="id" value={user.id} />
        <label className="text-sm">Email<input className="field mt-1" name="email" defaultValue={user.email} /></label>
        <label className="text-sm">Username<input className="field mt-1" name="username" defaultValue={user.username} /></label>
        <label className="text-sm">Display name<input className="field mt-1" name="display_name" defaultValue={user.displayName} /></label>
        <div className="grid gap-3 sm:grid-cols-2">
          <input className="field" name="first_name" defaultValue={user.firstName} placeholder="First name" />
          <input className="field" name="last_name" defaultValue={user.lastName} placeholder="Last name" />
        </div>
        <label className="text-sm">Role
          <select className="field mt-1" name="role" defaultValue={user.role}>
            <option value="user">User</option>
            <option value="admin">Admin</option>
          </select>
        </label>
        <label className="text-sm">Status
          <select className="field mt-1" name="status" defaultValue={user.status}>
            <option value="active">Active</option>
            <option value="disabled">Disabled</option>
          </select>
        </label>
        {state.error ? <p className="text-sm text-nc-danger">{state.error}</p> : null}
        <button className="btn btn-primary w-fit" disabled={pending}>Save</button>
      </form>
      <form action={removeAction} className="panel space-y-3 p-5">
        <input type="hidden" name="id" value={user.id} />
        <h2 className="font-semibold">Delete user</h2>
        <input className="field" name="confirm" placeholder={`Type ${user.username}`} />
        {remove.error ? <p className="text-sm text-nc-danger">{remove.error}</p> : null}
        <button className="btn btn-danger" disabled={removePending}>Delete</button>
      </form>
    </div>
  );
}
