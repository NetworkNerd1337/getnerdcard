import rules from "@/data/username.json";
import { FORMER_USERNAMES_MAX } from "@/lib/constants";
import { SUPPORT_EMAIL } from "@/lib/legal";

const pattern = new RegExp(rules.pattern);
const reserved = new Set(rules.reserved);

export type UsernameResult =
  | { ok: true; value: string }
  | { ok: false; reason: "invalid" | "reserved" };

export function validateUsernameFormat(name: string): UsernameResult {
  const value = name.trim().toLowerCase();
  if (!pattern.test(value) || rules.rejectIncludes.some((part) => value.includes(part))) {
    return { ok: false, reason: "invalid" };
  }
  if (reserved.has(value)) return { ok: false, reason: "reserved" };
  return { ok: true, value };
}

export function usernameMessage(reason: "invalid" | "reserved" | "taken" | "limit"): string {
  if (reason === "limit") return `You already have ${FORMER_USERNAMES_MAX} earlier usernames reserved. Go back to one of them, or write to ${SUPPORT_EMAIL}.`;
  if (reason === "reserved") return "That username is reserved.";
  if (reason === "taken") return "That username is unavailable.";
  return "Use 3–30 characters: lowercase letters, numbers, and single hyphens.";
}
