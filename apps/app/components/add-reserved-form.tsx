"use client";

import { useActionState } from "react";
import { addReservedAction } from "@/lib/actions/admin";
import { keepFields } from "@/lib/keep-fields";
import type { ActionState } from "@/lib/action-state";

export function AddReservedForm() {
  const [state, action, pending] = useActionState(addReservedAction, {} as ActionState);
  return (
    <form action={action} onSubmit={keepFields(action)} className="panel mt-4 grid max-w-lg gap-3 p-4">
      <h2 className="font-semibold">Reserve a name</h2>
      <label className="block text-sm">Name<input className="field mt-1" name="name" autoComplete="off" autoCapitalize="none" spellCheck={false} required /></label>
      <label className="block text-sm">Reason (optional)<input className="field mt-1" name="reason" maxLength={255} autoComplete="off" /></label>
      {state.error ? <p className="text-sm text-nc-danger" role="alert">{state.error}</p> : null}
      <button className="btn btn-primary w-fit" disabled={pending}>Reserve</button>
    </form>
  );
}
