/**
 * Every status message a redirect can show. The text travels in the address, so anyone can write a link
 * with their own words in it. Only these are shown.
 */
export const NOTICES = [
  "Account created, but the invite email failed. Use Force password reset to send another.",
  "Account deleted",
  "Another account now uses that email",
  "Billing is not available yet",
  "Built-in names stay reserved",
  "Card disabled",
  "Card enabled",
  "Choose a plan",
  "Coming soon",
  "Could not create that persona. Try another name.",
  "Could not update",
  "Disabled, but Stripe did not confirm that the subscription was canceled. Press Cancel subscription to try again.",
  "Email MFA is required",
  "Email marked verified",
  "Email updated",
  "Invite sent",
  "Keep one active admin",
  "Link invalid or expired",
  "Logo removed",
  "Logo saved",
  "MFA cleared",
  "Name released",
  "Name reserved",
  "Name reserved. A user already has it and keeps it until they change it.",
  "Password cleared, but the email failed. Try again.",
  "Persona created",
  "Persona deleted",
  "Persona name saved",
  "Photo removed",
  "Photo saved",
  "Plan updated",
  "Profile saved",
  "Public card updated",
  "Reset email sent",
  "Session signed out",
  "Sessions revoked",
  "Set another persona as the default before you delete this one.",
  "Status updated",
  "Subscription canceled",
  "That persona no longer exists. Refresh the page.",
  "That persona was not found",
  "That session was already signed out",
  "This persona is paused. Set it as your public card, or upgrade, to edit it.",
  "Type a name for the persona.",
  "Upgrade to add another card",
  "User deleted",
  "User saved",
  "User saved, but the email to the new address failed. Use Force password reset to send another.",
  "User saved. A link to set a password went to the new address.",
] as const;

export type NoticeText = (typeof NOTICES)[number];

export function withNotice(path: string, text: NoticeText): string {
  return `${path}?notice=${encodeURIComponent(text)}`;
}

export function noticeFrom(value: string | null): NoticeText | null {
  return NOTICES.find((text) => text === value) ?? null;
}
