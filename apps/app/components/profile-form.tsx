"use client";

import { useActionState } from "react";
import { ACCENTS } from "@/lib/constants";
import { keepFields } from "@/lib/keep-fields";
import { SOCIALS } from "@/lib/socials";
import { visibilityOf } from "@/lib/profile";
import type { CardRow, UserRow } from "@/lib/schema";
import { updateProfileAction } from "@/lib/actions/profile";

/** Named fields only. A whole user row would send the password hash and authenticator secret to the browser. */
export type ProfileValues = Pick<UserRow, "username" | "preferencesJson"> &
  Pick<
    CardRow,
    | "firstName" | "lastName" | "displayName" | "pronouns" | "jobTitle" | "company" | "bio" | "location" | "addressJson"
    | "phonesJson" | "websitesJson" | "socialsJson" | "visibilityJson" | "cardThemeJson" | "publicProfile"
  >;

export function ProfileForm({ user, cardId, action = updateProfileAction }: { user: ProfileValues; cardId?: string; action?: typeof updateProfileAction }) {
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
    <form action={formAction} onSubmit={keepFields(formAction)} className="panel grid gap-3 p-5">
      <input type="hidden" name="card" value={cardId ?? ""} />
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm">First name<input className="field mt-1" name="first_name" autoComplete="given-name" defaultValue={user.firstName} /></label>
        <label className="block text-sm">Last name<input className="field mt-1" name="last_name" autoComplete="family-name" defaultValue={user.lastName} /></label>
      </div>
      <label className="block text-sm">Display name<input className="field mt-1" name="display_name" autoComplete="nickname" defaultValue={user.displayName} /></label>
      <label className="block text-sm">Username<input className="field mt-1" name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} aria-describedby="username-hint" defaultValue={user.username} required /></label>
      <p id="username-hint" className="-mt-1 text-sm text-nc-muted">Your public link ends in this name. If you change it, links, QR codes, and NFC tags that you already shared stop working. The old name stays reserved for you.</p>
      <label className="block text-sm">Pronouns<input className="field mt-1" name="pronouns" defaultValue={user.pronouns} /></label>
      <label className="block text-sm">Job title<input className="field mt-1" name="job_title" autoComplete="organization-title" defaultValue={user.jobTitle} /></label>
      <label className="block text-sm">Company<input className="field mt-1" name="company" autoComplete="organization" defaultValue={user.company} /></label>
      <label className="block text-sm">Bio<textarea className="field mt-1 min-h-24" name="bio" defaultValue={user.bio} maxLength={600} /></label>
      <label className="block text-sm">Location<input className="field mt-1" name="location" autoComplete="address-level2" defaultValue={user.location} /></label>
      <fieldset className="grid gap-2 sm:grid-cols-2">
        <legend className="text-sm font-semibold">Postal address for the vCard</legend>
        <input className="field" name="street" aria-label="Street" autoComplete="address-line1" placeholder="Street" defaultValue={address?.street || ""} />
        <input className="field" name="city" aria-label="City" autoComplete="address-level2" placeholder="City" defaultValue={address?.city || ""} />
        <input className="field" name="region" aria-label="Region" autoComplete="address-level1" placeholder="Region" defaultValue={address?.region || ""} />
        <input className="field" name="postal" aria-label="Postal code" autoComplete="postal-code" placeholder="Postal code" defaultValue={address?.postalCode || ""} />
        <input className="field sm:col-span-2" name="country" aria-label="Country" autoComplete="country-name" placeholder="Country" defaultValue={address?.country || ""} />
      </fieldset>
      {[1, 2, 3].map((i) => (
        <div key={i} className="grid gap-2 sm:grid-cols-2">
          <input className="field" name={`phone_label_${i}`} aria-label={`Phone ${i} label`} placeholder="Phone label" defaultValue={phones[i - 1]?.label || ""} />
          <input className="field" name={`phone_${i}`} aria-label={`Phone ${i}`} type="tel" inputMode="tel" autoComplete="tel" placeholder="Phone number" defaultValue={phones[i - 1]?.number || ""} />
        </div>
      ))}
      {[1, 2, 3].map((i) => (
        <div key={`s${i}`} className="grid gap-2 sm:grid-cols-2">
          <input className="field" name={`site_label_${i}`} aria-label={`Website ${i} label`} placeholder="Website label" defaultValue={sites[i - 1]?.label || ""} />
          <input className="field" name={`site_${i}`} aria-label={`Website ${i}`} type="url" inputMode="url" autoComplete="url" placeholder="https://" defaultValue={sites[i - 1]?.url || ""} />
        </div>
      ))}
      {SOCIALS.map((social) => (
        <label key={social.id} className="text-sm">{social.label}
          <input className="field mt-1" name={`social_${social.id}`} type="url" inputMode="url" autoComplete="url" defaultValue={socials[social.id] || ""} placeholder="https://" />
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
      <button className="btn btn-primary w-full sm:w-fit" disabled={pending} aria-busy={pending}>{pending ? "Saving…" : "Save profile"}</button>
    </form>
  );
}
