import { notFound } from "next/navigation";
import { findUserById } from "@/lib/accounts";
import {
  clearMfaAction,
  deleteUserAction,
  disableUserAction,
  forceResetAction,
  grantPlanAction,
  revokeUserSessionsAction,
  updateUserAction,
  verifyUserAction,
} from "@/lib/actions/admin";
import { AdminEditForm } from "@/components/admin-edit-form";
import { accountPlan, listCards, personaLabel } from "@/lib/cards";
import { planCatalog } from "@/lib/plan";

export const metadata = { title: "Edit user" };

export default async function EditUserPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await findUserById((await params).id);
  if (!user) notFound();
  const [plan, cards] = await Promise.all([accountPlan(user.id), listCards(user.id)]);
  const catalog = planCatalog();
  return (
    <div className="space-y-4">
      <h1 className="font-display text-3xl font-semibold">{user.username}</h1>
      <p className="text-sm text-nc-muted">{catalog[plan.plan].name} plan · {plan.status === "none" ? "no Stripe subscription" : `Stripe: ${plan.status.replace(/_/g, " ")}`} · {cards.length} card{cards.length === 1 ? "" : "s"}{plan.compPlan ? ` · complimentary ${catalog[plan.compPlan].name}` : ""}</p>
      <form action={grantPlanAction} className="panel flex flex-wrap items-end gap-2 p-4">
        <input type="hidden" name="id" value={user.id} />
        <label className="text-sm">Complimentary plan
          <select className="field mt-1" name="plan" defaultValue={plan.compPlan ?? "none"}>
            <option value="none">None</option>
            <option value="pro">Pro</option>
            <option value="ultra">Pro Ultra</option>
          </select>
        </label>
        <button className="btn btn-primary">Save complimentary plan</button>
        <p className="basis-full text-sm text-nc-muted">A free plan next to what the person pays for. The higher of the two counts. Lowering it pauses extra personas and keeps them.</p>
      </form>
      {user.bootstrapKind ? <p className="text-sm text-nc-orange">Bootstrap account: {user.bootstrapKind}{user.mfaRequired ? " · email MFA required" : ""}</p> : null}
      <AdminEditForm
        user={{
          id: user.id,
          email: user.email,
          username: user.username,
          displayName: user.displayName,
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.role,
          status: user.status,
        }}
        subscription={{
          value: plan.override === "pro" || plan.override === "ultra" ? plan.override : "standard",
          legitimateLimit: planCatalog()[plan.legitimate].cards,
          proLimit: catalog.pro.cards,
          ultraLimit: catalog.ultra.cards,
          personas: cards.map((card) => ({
            id: card.id,
            name: personaLabel(card, user.username),
            isDefault: card.isDefault,
            createdAt: card.createdAt,
          })),
        }}
        action={updateUserAction}
        deleteAction={deleteUserAction}
      />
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
