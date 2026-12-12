import { Secret, TOTP } from "otpauth";
import { randomFromAlphabet, sha256Hex } from "@/lib/crypto";

export function createTotp(label: string, secretBase32?: string): { base32: string; uri: string } {
  const secret = secretBase32 ? Secret.fromBase32(secretBase32) : new Secret({ size: 20 });
  const totp = new TOTP({
    issuer: "NerdCard",
    label,
    algorithm: "SHA1",
    digits: 6,
    period: 30,
    secret,
  });
  return { base32: secret.base32, uri: totp.toString() };
}

export function totpStep(token: string, secretBase32: string): number | null {
  const secret = Secret.fromBase32(secretBase32);
  const totp = new TOTP({ issuer: "NerdCard", label: "user", algorithm: "SHA1", digits: 6, period: 30, secret });
  const delta = totp.validate({ token: token.replace(/\s/g, ""), window: 1 });
  if (delta === null) return null;
  return Math.floor(Date.now() / 1000 / 30) + delta;
}

const BACKUP_ALPHABET = "0123456789abcdef";

export function generateBackupCodes(): string[] {
  return Array.from({ length: 10 }, () => {
    const raw = randomFromAlphabet(BACKUP_ALPHABET, 16);
    return `${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}-${raw.slice(12)}`;
  });
}

export function normalizeBackupCode(value: string): string {
  return value.replace(/[^a-f0-9]/gi, "").toLowerCase();
}

export function hashBackupCode(value: string): string {
  return sha256Hex(normalizeBackupCode(value));
}
