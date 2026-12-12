const STEMS = new Set([
  "password", "qwerty", "letmein", "welcome", "admin", "nerdcard", "iloveyou",
  "sunshine", "football", "baseball", "dragon", "master", "shadow", "monkey",
  "trustno", "login", "changeme", "secret", "pokemon", "whatever", "princess",
  "starwars", "superman", "passw0rd", "abcabc", "asdfasdf",
]);

const COMMON = new Set([
  "password1234", "password12345", "qwertyuiop12", "123456789012", "111111111111",
  "000000000000", "letmein12345", "welcome12345", "adminadmin12", "iloveyou1234",
  "qwertyqwerty", "asdfasdfasdf", "1q2w3e4r5t6y", "zaq12wsxcde3", "passw0rd1234",
  "changeme1234", "trustno1abc", "welcome123456", "passwordpassword",
]);

function isSequential(value: string): boolean {
  if (value.length < 8) return false;
  let up = true;
  let down = true;
  for (let i = 1; i < value.length; i++) {
    if (value.charCodeAt(i) !== value.charCodeAt(i - 1) + 1) up = false;
    if (value.charCodeAt(i) !== value.charCodeAt(i - 1) - 1) down = false;
  }
  return up || down;
}

export type PasswordAssessment = { ok: boolean; reasons: string[]; score: number };

export function assessPassword(
  password: string,
  hints: { username?: string; email?: string } = {},
): PasswordAssessment {
  const reasons: string[] = [];
  if (password.length < 12) reasons.push("Use at least 12 characters.");
  if (password.length > 128) reasons.push("Use at most 128 characters.");
  const lower = password.toLowerCase();
  const letters = lower.replace(/[^a-z]/g, "");
  const easy =
    COMMON.has(lower) ||
    /^(.)\1+$/.test(password) ||
    isSequential(lower) ||
    (STEMS.has(letters) && lower.replace(/[a-z]/g, "").length <= 8);
  if (easy) reasons.push("That password is too easy to guess.");
  const username = (hints.username ?? "").toLowerCase();
  const local = (hints.email ?? "").split("@")[0]?.toLowerCase() ?? "";
  if (username.length >= 3 && lower.includes(username)) reasons.push("Don't include your username.");
  if (local.length >= 3 && lower.includes(local)) reasons.push("Don't include your email.");

  const classes = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((re) => re.test(password)).length;
  let score = 0;
  if (password.length >= 12) score += 1;
  if (password.length >= 16) score += 1;
  if (classes >= 2) score += 1;
  if (classes >= 3 && password.length >= 14) score += 1;
  if (reasons.length) score = Math.min(score, 1);
  return { ok: reasons.length === 0, reasons, score };
}
