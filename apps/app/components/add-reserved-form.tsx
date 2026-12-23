"use client";

import { useActionState } from "react";
import { addReservedAction } from "@/lib/actions/admin";
import { keepFields } from "@/lib/keep-fields";
import type { ActionState } from "@/lib/action-state";

export function AddReservedForm() {
  const [state, action, pending] = useActionState(addReservedAction, {} as ActionState);
  return (
    <form action={action} onSubmit={keepFields(action)} className="panel mt-4 grid max-w-lg gap-3 p-4">
      <input className="field" name="name" placeholder="name" required />
      <input className="field" name="reason" placeholder="Reason" />
      {state.error ? <p className="text-sm text-nc-danger">{state.error}</p> : null}
      <button className="btn btn-primary w-fit" disabled={pending}>Reserve</button>
    </form>
  );
}
