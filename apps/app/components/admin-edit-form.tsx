"use client";

import { useActionState, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { deleteUserAction, updateUserAction } from "@/lib/actions/admin";
import { personasToDelete, type PersonaRecord } from "@/lib/card-policy";
import type { ActionState } from "@/lib/action-state";
import { keepFields } from "@/lib/keep-fields";
import type { UserRow } from "@/lib/schema";

/** Named fields only. A whole user row would send the password hash and authenticator secret to the browser. */
export type EditableUser = Pick<UserRow, "id" | "email" | "username" | "displayName" | "firstName" | "lastName" | "role" | "status">;

export type PlanChoice = "standard" | "pro" | "ultra";

export type SubscriptionEditor = {
  value: PlanChoice;
  legitimateLimit: number;
  proLimit: number;
  ultraLimit: number;
  personas: PersonaRecord[];
};

function allowanceFor(choice: PlanChoice, subscription: SubscriptionEditor): number {
  if (choice === "pro") return subscription.proLimit;
  if (choice === "ultra") return subscription.ultraLimit;
  return subscription.legitimateLimit;
}

export function AdminEditForm({
  user,
  subscription,
  action = updateUserAction,
  deleteAction = deleteUserAction,
}: {
  user: EditableUser;
  subscription: SubscriptionEditor;
  action?: typeof updateUserAction;
  deleteAction?: typeof deleteUserAction;
}) {
  const [state, formAction, pending] = useActionState(action, {} as ActionState);
  const [remove, removeAction, removePending] = useActionState(deleteAction, {} as ActionState);
  const [open, setOpen] = useState(false);
  const [doomed, setDoomed] = useState<PersonaRecord[]>([]);
  const [choice, setChoice] = useState<PlanChoice>(subscription.value);
  const formRef = useRef<HTMLFormElement>(null);
  const confirmRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const mounted = useSyncExternalStore(() => () => {}, () => true, () => false);
  const allowance = allowanceFor(choice, subscription);
  return (
    <div className="grid gap-4">
      <form
        ref={formRef}
        action={formAction}
        className="panel grid gap-3 p-5"
        onSubmit={(event: FormEvent<HTMLFormElement>) => {
          const confirmed = confirmRef.current?.value === "yes";
          const extras = choice === subscription.value ? [] : personasToDelete(subscription.personas, allowance);
          if (confirmed || !extras.length) {
            keepFields(formAction)(event);
            // One answer covers one save. A later change of plan has to ask again.
            if (confirmRef.current) confirmRef.current.value = "";
            return;
          }
          event.preventDefault();
          setDoomed(extras);
          setOpen(true);
          requestAnimationFrame(() => dialogRef.current?.querySelector<HTMLElement>("button")?.focus());
        }}
      >
        <input type="hidden" name="id" value={user.id} />
        <input ref={confirmRef} type="hidden" name="confirm_delete" value="" />
        <label className="text-sm">Email<input className="field mt-1" name="email" defaultValue={user.email} /></label>
        <label className="text-sm">Username<input className="field mt-1" name="username" defaultValue={user.username} /></label>
        <label className="text-sm">Display name<input className="field mt-1" name="display_name" defaultValue={user.displayName} /></label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm">First name<input className="field mt-1" name="first_name" defaultValue={user.firstName} /></label>
          <label className="text-sm">Last name<input className="field mt-1" name="last_name" defaultValue={user.lastName} /></label>
        </div>
        <label className="text-sm">Role
          <select className="field mt-1" name="role" defaultValue={user.role}>
            <option value="user">User</option>
            <option value="admin">Admin</option>
          </select>
        </label>
        <label className="text-sm">Subscription
          <select className="field mt-1" name="plan_override" value={choice} onChange={(event) => setChoice(event.target.value as PlanChoice)}>
            <option value="standard">Standard</option>
            <option value="pro">Pro</option>
            <option value="ultra">Pro Ultra</option>
          </select>
        </label>
        <p className="text-sm text-nc-muted">Standard uses what the person pays for or the complimentary plan above. Pro and Pro Ultra replace both, turn off buying a plan, and do not change Stripe. Lowering this deletes extra personas after you confirm.</p>
        <label className="text-sm">Status
          <select className="field mt-1" name="status" defaultValue={user.status}>
            <option value="active">Active</option>
            <option value="disabled">Disabled</option>
          </select>
        </label>
        <p className="text-sm text-nc-muted">Disabled signs the person out, hides their cards, and cancels a paid subscription in Stripe right away, without a refund. Active does not bring the subscription back.</p>
        {state.error ? <p className="text-sm text-nc-danger" role="alert">{state.error}</p> : null}
        <button className="btn btn-primary w-fit" disabled={pending}>{pending ? "Saving…" : "Save"}</button>
      </form>
      {mounted && open
        ? createPortal(
            <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4" role="presentation" onClick={() => setOpen(false)}>
              <div
                ref={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="persona-delete-title"
                className="panel panel-solid w-full max-w-md p-5 text-nc-ink"
                onClick={(event) => event.stopPropagation()}
                onKeyDown={(event) => {
                  if (event.key === "Escape") setOpen(false);
                }}
              >
                <h2 id="persona-delete-title" className="font-display text-xl font-semibold">Delete extra personas?</h2>
                <p className="mt-3 text-sm leading-6">
                  {choice === "standard"
                    ? "Switching this user back to Standard will delete their additional personas beyond the original one."
                    : `Switching this user to Pro will delete personas beyond the Pro allowance of ${allowance}. The default persona is kept.`}
                </p>
                {choice === "standard" && allowance > 1 ? (
                  <p className="mt-2 text-sm leading-6">Their paid plan still includes {allowance} personas, including the default.</p>
                ) : null}
                <p className="mt-3 text-sm">{doomed.length} persona{doomed.length === 1 ? "" : "s"} will be deleted:</p>
                <ul className="mt-2 list-disc pl-5 text-sm">
                  {doomed.map((persona) => <li key={persona.id}>{persona.name}</li>)}
                </ul>
                <div className="mt-5 flex flex-wrap gap-2">
                  <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>Cancel</button>
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={() => {
                      if (confirmRef.current) confirmRef.current.value = "yes";
                      setOpen(false);
                      formRef.current?.requestSubmit();
                    }}
                  >
                    Delete personas
                  </button>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
      <form action={removeAction} className="panel space-y-3 p-5">
        <input type="hidden" name="id" value={user.id} />
        <h2 className="font-semibold">Delete user</h2>
        <p className="text-sm text-nc-muted">Deletes every card and photo. A paid subscription is canceled in Stripe right away, without a refund.</p>
        <label className="block text-sm">Type {user.username} to confirm<input className="field mt-1" name="confirm" autoComplete="off" autoCapitalize="none" spellCheck={false} /></label>
        {remove.error ? <p className="text-sm text-nc-danger" role="alert">{remove.error}</p> : null}
        <button className="btn btn-danger" disabled={removePending}>Delete</button>
      </form>
    </div>
  );
}
