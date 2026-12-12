"use client";

import { useActionState } from "react";
import { ACCENTS } from "@/lib/constants";
import { SOCIALS } from "@/lib/socials";
import { visibilityOf } from "@/lib/profile";
import type { UserRow } from "@/lib/schema";
import { updateProfileAction } from "@/lib/actions/profile";

export function ProfileForm({ user, action = updateProfileAction }: { user: UserRow; action?: typeof updateProfileAction }) {
  const [state, formAction, pending] = useActionState(action, { error: "" });
  const vis = visibilityOf(user.visibilityJson);
  const phones = user.phonesJson ?? [];
  const sites = user.websitesJson ?? [];
  const socials = user.socialsJson ?? {};
  const address = user.addressJson;
  const toggle = (name: string, on: boolean, label: string) => (
    <label key={name} className="flex items-center gap-2 text-sm">
      <input type="checkbox" name={name} defaultChecked={on} /> {label} public
    </label>
  );
  return (
    <form action={formAction} className="panel grid gap-3 p-5">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">First name<input className="field mt-1" name="first_name" defaultValue={user.firstName} /></label>
        <label className="text-sm">Last name<input className="field mt-1" name="last_name" defaultValue={user.lastName} /></label>
      </div>
      <label className="text-sm">Display name<input className="field mt-1" name="display_name" defaultValue={user.displayName} /></label>
      <label className="text-sm">Username<input className="field mt-1" name="username" defaultValue={user.username} required /></label>
      <label className="text-sm">Pronouns<input className="field mt-1" name="pronouns" defaultValue={user.pronouns} /></label>
      <label className="text-sm">Job title<input className="field mt-1" name="job_title" defaultValue={user.jobTitle} /></label>
      <label className="text-sm">Company<input className="field mt-1" name="company" defaultValue={user.company} /></label>
      <label className="text-sm">Bio<textarea className="field mt-1 min-h-24" name="bio" defaultValue={user.bio} maxLength={600} /></label>
      <label className="text-sm">Location<input className="field mt-1" name="location" defaultValue={user.location} /></label>
      <fieldset className="grid gap-2 sm:grid-cols-2">
        <legend className="text-sm font-semibold">Postal address for the vCard</legend>
        <input className="field" name="street" placeholder="Street" defaultValue={address?.street || ""} />
        <input className="field" name="city" placeholder="City" defaultValue={address?.city || ""} />
        <input className="field" name="region" placeholder="Region" defaultValue={address?.region || ""} />
        <input className="field" name="postal" placeholder="Postal code" defaultValue={address?.postalCode || ""} />
        <input className="field sm:col-span-2" name="country" placeholder="Country" defaultValue={address?.country || ""} />
      </fieldset>
      {[1, 2, 3].map((i) => (
        <div key={i} className="grid gap-2 sm:grid-cols-2">
          <input className="field" name={`phone_label_${i}`} placeholder="Phone label" defaultValue={phones[i - 1]?.label || ""} />
          <input className="field" name={`phone_${i}`} placeholder="Phone number" defaultValue={phones[i - 1]?.number || ""} />
        </div>
      ))}
      {[1, 2, 3].map((i) => (
        <div key={`s${i}`} className="grid gap-2 sm:grid-cols-2">
          <input className="field" name={`site_label_${i}`} placeholder="Website label" defaultValue={sites[i - 1]?.label || ""} />
          <input className="field" name={`site_${i}`} placeholder="https://" defaultValue={sites[i - 1]?.url || ""} />
        </div>
      ))}
      {SOCIALS.map((social) => (
        <label key={social.id} className="text-sm">{social.label}
          <input className="field mt-1" name={`social_${social.id}`} defaultValue={socials[social.id] || ""} placeholder="https://" />
        </label>
      ))}
      <fieldset>
        <legend className="text-sm font-semibold">Card accent</legend>
        <div className="mt-2 flex flex-wrap gap-3">
          {Object.keys(ACCENTS).map((accent) => (
            <label key={accent} className="text-sm capitalize">
              <input type="radio" name="accent" value={accent} defaultChecked={(user.cardThemeJson?.accent || "cyan") === accent} /> {accent}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="public_profile" defaultChecked={user.publicProfile} /> Public profile visible
      </label>
      <div className="grid gap-2 sm:grid-cols-2">
        {toggle("vis_email", vis.email, "Email")}
        {toggle("vis_phone", vis.phone, "Phone")}
        {toggle("vis_website", vis.website, "Websites")}
        {toggle("vis_location", vis.location, "Location")}
        {toggle("vis_address", vis.address, "Postal address")}
        {toggle("vis_company", vis.company, "Company")}
        {toggle("vis_title", vis.title, "Title")}
        {toggle("vis_bio", vis.bio, "Bio")}
        {toggle("vis_socials", vis.socials, "Socials")}
        {toggle("vis_pronouns", vis.pronouns, "Pronouns")}
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="product_email" defaultChecked={Boolean(user.preferencesJson?.productEmail)} /> Product email (security mail always sends)
      </label>
      {state.error ? <p className="text-sm text-nc-danger" role="alert">{state.error}</p> : null}
      <button className="btn btn-primary w-fit" disabled={pending}>{pending ? "Saving…" : "Save profile"}</button>
    </form>
  );
}
