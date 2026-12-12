import { notFound } from "next/navigation";
import { findUserById } from "@/lib/accounts";
import {
  clearMfaAction,
  deleteUserAction,
  disableUserAction,
  forceResetAction,
  revokeUserSessionsAction,
  updateUserAction,
  verifyUserAction,
} from "@/lib/actions/admin";
import { AdminEditForm } from "@/components/admin-edit-form";

export const metadata = { title: "Edit user" };

export default async function EditUserPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await findUserById((await params).id);
  if (!user) notFound();
  return (
    <div className="space-y-4">
      <h1 className="font-display text-3xl font-semibold">{user.username}</h1>
      {user.bootstrapKind ? <p className="text-sm text-nc-orange">Bootstrap account: {user.bootstrapKind}{user.mfaRequired ? " · email MFA required" : ""}</p> : null}
      <AdminEditForm user={user} action={updateUserAction} deleteAction={deleteUserAction} />
      <div className="flex flex-wrap gap-2">
        <form action={disableUserAction}><input type="hidden" name="id" value={user.id} /><button className="btn btn-ghost">{user.status === "active" ? "Disable" : "Enable"}</button></form>
        <form action={forceResetAction}><input type="hidden" name="id" value={user.id} /><button className="btn btn-ghost">Force password reset</button></form>
        <form action={clearMfaAction}><input type="hidden" name="id" value={user.id} /><button className="btn btn-ghost">Clear MFA</button></form>
        <form action={verifyUserAction}><input type="hidden" name="id" value={user.id} /><button className="btn btn-ghost">Mark email verified</button></form>
        <form action={revokeUserSessionsAction}><input type="hidden" name="id" value={user.id} /><button className="btn btn-ghost">Revoke sessions</button></form>
      </div>
    </div>
  );
}
