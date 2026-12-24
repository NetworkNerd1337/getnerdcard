import Link from "next/link";
import { notFound } from "next/navigation";
import { findUserById } from "@/lib/accounts";
import { adminPage } from "@/lib/admin-page";
import {
  blockCardAction,
  clearMfaAction,
  disableUserAction,
  forceResetAction,
  grantPlanAction,
  revokeUserSessionsAction,
  stopPaymentsAction,
  updateUserAction,
  verifyUserAction,
} from "@/lib/actions/admin";
import { AdminDeleteForm } from "@/components/admin-delete-form";
import { AdminEditForm } from "@/components/admin-edit-form";
import { LocalTime } from "@/components/local-time";
import { accountPlan, listCards, personaLabel } from "@/lib/cards";
import { subscriptionRunning } from "@/lib/card-policy";
import { planCatalog } from "@/lib/plan";
import { cardState } from "@/lib/profile";
import { lastSeen, listSessions } from "@/lib/session";

export const metadata = { title: "Edit user" };

export default async function EditUserPage({ params }: { params: Promise<{ id: string }> }) {
  if (!(await adminPage())) return null;
  const user = await findUserById((await params).id);
  if (!user) notFound();
  const [plan, cards, sessions, seen] = await Promise.all([accountPlan(user.id), listCards(user.id), listSessions(user.id), lastSeen(user.id)]);
  const catalog = planCatalog();
  const paying = subscriptionRunning(plan.status);
  return (
    <div className="space-y-4">
      <h1 className="font-display text-3xl font-semibold">{user.username}</h1>
      <p className="text-sm text-nc-muted">{catalog[plan.plan].name} plan · {plan.status === "none" ? "no Stripe subscription" : `Stripe: ${plan.status.replace(/_/g, " ")}`} · {cards.length} card{cards.length === 1 ? "" : "s"}{plan.compPlan ? ` · complimentary ${catalog[plan.compPlan].name}` : ""}</p>
      <dl className="panel grid grid-cols-2 gap-x-6 gap-y-3 p-4 text-sm lg:grid-cols-3">
        {([
          ["Status", user.status],
          ["Email", user.emailVerifiedAt ? "confirmed" : "not confirmed"],
          ["Password", user.passwordHash ? "set" : "not set yet"],
          ["Two-factor", user.mfaMethod === "totp" ? "authenticator app" : user.mfaMethod || user.mfaRequired ? "email codes" : "off"],
          ["Joined", <LocalTime key="joined" value={user.createdAt} />],
          ["Last seen", seen ? <><LocalTime value={seen} /> · {sessions.length} open session{sessions.length === 1 ? "" : "s"}</> : "never signed in"],
        ] as const).map(([label, value]) => <div key={label}><dt className="text-nc-muted">{label}</dt><dd>{value}</dd></div>)}
      </dl>
      <div className="flex flex-wrap gap-2">
        {user.status === "active" ? null : <form action={disableUserAction}><input type="hidden" name="id" value={user.id} /><input type="hidden" name="status" value="active" /><button className="btn btn-ghost">Enable</button></form>}
        <form action={forceResetAction}><input type="hidden" name="id" value={user.id} /><button className="btn btn-ghost">Force password reset</button></form>
        {user.mfaMethod && !user.mfaRequired ? <form action={clearMfaAction}><input type="hidden" name="id" value={user.id} /><button className="btn btn-ghost">Clear MFA</button></form> : null}
        {user.emailVerifiedAt ? null : <form action={verifyUserAction}><input type="hidden" name="id" value={user.id} /><button className="btn btn-ghost">Mark email verified</button></form>}
        <form action={revokeUserSessionsAction}><input type="hidden" name="id" value={user.id} /><button className="btn btn-ghost">Revoke sessions</button></form>
        <Link className="btn btn-ghost" href={`/admin/audit?user=${user.id}`}>Audit log</Link>
      </div>
      {user.status !== "active" && paying ? (
        <form action={stopPaymentsAction} className="panel space-y-3 p-4">
          <input type="hidden" name="id" value={user.id} />
          <p className="text-sm text-nc-danger">This account is disabled, but Stripe still has a subscription for it and may charge the person.</p>
          <button className="btn btn-danger">Cancel subscription</button>
        </form>
      ) : null}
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
        // Fields keep their first value. Without a new form, Save would undo the change a button below just made.
        key={user.updatedAt}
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
      />
      <section className="panel p-4">
        <h2 className="font-semibold">Cards</h2>
        <p className="mt-1 text-sm text-nc-muted">Disable turns off one card and emails the person. Their account, their plan, and their other cards stay as they are.</p>
        <ul className="mt-3 grid gap-2 text-sm">
          {cards.map((card) => {
            const name = personaLabel(card, user.username);
            const state = cardState(card);
            const path = card.isDefault ? `/${user.username}` : `/${user.username}/${card.slug}`;
            return (
              <li key={card.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-nc-line px-3 py-2">
                <p className="min-w-0 flex-1 basis-48 break-words">
                  <span className="font-semibold">{name}</span>{card.isDefault ? " (default)" : ""}
                  <span className="block text-nc-muted">{state === "public" && user.status === "active" ? <Link className="text-nc-cyan" href={path}>{path}</Link> : path} · {state === "blocked" ? "disabled by an admin" : state}</span>
                </p>
                <form action={blockCardAction}>
                  <input type="hidden" name="id" value={user.id} />
                  <input type="hidden" name="card" value={card.id} />
                  <input type="hidden" name="blocked" value={card.blockedAt ? "0" : "1"} />
                  <button className="btn btn-ghost" aria-label={`${card.blockedAt ? "Enable" : "Disable"} card ${name}`}>{card.blockedAt ? "Enable card" : "Disable card"}</button>
                </form>
              </li>
            );
          })}
        </ul>
      </section>
      {user.status === "active" ? (
        <details className="panel px-4 py-2">
          <summary className="w-fit cursor-pointer py-1 text-sm text-nc-danger">Disable this user</summary>
          <form action={disableUserAction} className="space-y-3 pb-2 pt-1">
            <input type="hidden" name="id" value={user.id} />
            <input type="hidden" name="status" value="disabled" />
            <p className="text-sm">{user.username} is signed out and cannot sign in, and their cards answer “not found”.{paying ? " Their paid subscription is canceled in Stripe right away, without a refund. Enabling the account again does not bring it back." : ""}</p>
            <button className="btn btn-danger">Disable {user.username}</button>
          </form>
        </details>
      ) : null}
      <AdminDeleteForm id={user.id} username={user.username} />
    </div>
  );
}
