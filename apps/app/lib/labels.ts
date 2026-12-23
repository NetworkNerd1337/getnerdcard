import { socialLabel } from "@/lib/socials";

/** What each entry of the security and audit logs is called on screen. */
const ACTIONS: Record<string, string> = {
  account_deleted: "Account deleted",
  admin_card_disable: "Card disabled by an admin",
  admin_card_enable: "Card enabled by an admin",
  admin_mfa_reset: "Two-factor authentication cleared by an admin",
  admin_reserved_add: "Username reserved",
  admin_reserved_remove: "Reserved username released",
  admin_sessions_revoked: "Signed out everywhere by an admin",
  admin_user_create: "Account created by an admin",
  admin_user_delete: "Account deleted by an admin",
  admin_user_update: "Account changed by an admin",
  backup_codes_regenerated: "New backup codes created",
  bootstrap_account: "Account created at startup",
  card_reported: "Card reported by a visitor",
  email_change_complete: "Email address changed",
  email_change_request: "Email address change requested",
  email_verified: "Email address confirmed",
  login_failure: "Failed sign-in",
  login_success: "Signed in",
  logout: "Signed out",
  mfa_disabled: "Two-factor authentication turned off",
  mfa_enabled: "Two-factor authentication turned on",
  mfa_failure: "Wrong sign-in code",
  mfa_success: "Sign-in code accepted",
  password_change: "Password changed",
  password_reset_complete: "Password reset",
  password_reset_request: "Password reset requested",
  persona_deleted: "Persona deleted",
  profile_update: "Profile saved",
  register: "Account created",
  register_again: "Sign-up repeated with the same email",
  session_revoked: "Session signed out",
};

export function actionLabel(action: string): string {
  if (Object.hasOwn(ACTIONS, action)) return ACTIONS[action];
  const words = action.replace(/_/g, " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

const BROWSERS: [RegExp, string][] = [
  [/\bEdg(?:e|A|iOS)?\//, "Edge"],
  [/\bOPR\//, "Opera"],
  [/\bSamsungBrowser\//, "Samsung Internet"],
  [/\b(?:Firefox|FxiOS)\//, "Firefox"],
  [/\b(?:Chrome|CriOS|HeadlessChrome)\//, "Chrome"],
  [/\bVersion\/[\d.]+.*\bSafari\//, "Safari"],
];
const SYSTEMS: [RegExp, string][] = [
  [/\biPhone\b/, "iPhone"],
  [/\biPad\b/, "iPad"],
  [/\bAndroid\b/, "Android"],
  [/\bWindows\b/, "Windows"],
  [/\bMac OS X\b|\bMacintosh\b/, "Mac"],
  [/\bCrOS\b/, "ChromeOS"],
  [/\bLinux\b/, "Linux"],
];

/** "Chrome on Windows". The full text is too long to read, and still worth showing on hover. */
export function deviceLabel(userAgent: string | null | undefined): string {
  if (!userAgent) return "Unknown device";
  const browser = BROWSERS.find(([pattern]) => pattern.test(userAgent))?.[1];
  const system = SYSTEMS.find(([pattern]) => pattern.test(userAgent))?.[1];
  if (browser && system) return `${browser} on ${system}`;
  return browser ?? system ?? userAgent.slice(0, 40);
}

/** One line of the analytics list. `target` is what `recordEvent` stored. */
export function eventLabel(type: string, target: string | null): string {
  if (type === "view") return "Card opened";
  if (type === "save") return "Contact saved";
  if (!target) return "Link opened";
  if (target === "email") return "Email tapped";
  if (target.startsWith("phone:")) return `Phone number ${target.slice(6)} tapped`;
  if (target.startsWith("social-")) return `${socialLabel(target.slice(7))} opened`;
  const site = /^web-(\d+)$/.exec(target);
  return site ? `Website ${Number(site[1]) + 1} opened` : `${target} opened`;
}
