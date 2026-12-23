export const SESSION_COOKIE = "nc_session";
export const CARD_COOKIE = "nc_card";
export const MFA_COOKIE = "nc_mfa";
export const IDLE_HOURS = 12;
export const ABSOLUTE_DAYS = 14;
export const MFA_MINUTES = 10;
export const MFA_MAX_ATTEMPTS = 5;
export const VERIFY_HOURS = 24;
export const RESET_HOURS = 1;
export const INVITE_HOURS = 72;
/** How many earlier usernames stay reserved for one person. Without a cap, renaming again and again would block names for everyone. */
export const FORMER_USERNAMES_MAX = 5;

export const ROLES = ["user", "admin"] as const;
export type Role = (typeof ROLES)[number];

export function isRole(value: string): value is Role {
  return (ROLES as readonly string[]).includes(value);
}

export const ACCENTS = {
  cyan: "#22d3ee",
  blue: "#3b82f6",
  violet: "#a78bfa",
  emerald: "#34d399",
  orange: "#ff8a1e",
} as const;

export type Accent = keyof typeof ACCENTS;

export function accentOf(value: unknown): Accent {
  if (typeof value === "string" && Object.hasOwn(ACCENTS, value)) return value as Accent;
  return "cyan";
}
