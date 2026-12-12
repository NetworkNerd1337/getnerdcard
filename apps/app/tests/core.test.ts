import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { decryptString, encryptString, randomFromAlphabet, randomNumericCode, timingSafeEqualHex, tokenHash } from "../lib/crypto";
import { logDbError } from "../lib/db-error";
import { normalizeEmail } from "../lib/email-address";
import { assessPassword } from "../lib/password-policy";
import { safeNext } from "../lib/time";
import { Secret, TOTP } from "otpauth";
import { createTotp, generateBackupCodes, hashBackupCode, normalizeBackupCode, totpStep } from "../lib/totp";
import { validateUsernameFormat } from "../lib/username";
import { buildVcard } from "../lib/vcard";
import type { PublicCard } from "../lib/profile";

describe("email", () => {
  it("accepts the assistant mailbox and plus-addressing", () => {
    assert.equal(normalizeEmail("networknerd1337@mail.grokbot.com"), "networknerd1337@mail.grokbot.com");
    assert.equal(
      normalizeEmail("NetworkNerd1337+NerdCard@mail.grokbot.com"),
      "networknerd1337+nerdcard@mail.grokbot.com",
    );
    assert.equal(normalizeEmail("not an email"), null);
  });
});

describe("username", () => {
  it("enforces the public URL rules and reserved names", () => {
    assert.equal(validateUsernameFormat("grokbot").ok, true);
    assert.equal(validateUsernameFormat("Ab").ok, false);
    assert.equal(validateUsernameFormat("a--b").ok, false);
    assert.equal(validateUsernameFormat("-abc").ok, false);
    assert.equal(validateUsernameFormat("login").ok, false);
    assert.deepEqual(validateUsernameFormat("Ada-Lovelace"), { ok: true, value: "ada-lovelace" });
  });
});

describe("password policy", () => {
  it("rejects short, common, and username-based passwords", () => {
    assert.equal(assessPassword("short").ok, false);
    assert.equal(assessPassword("password1234").ok, false);
    assert.equal(assessPassword("grokbot-password-1", { username: "grokbot" }).ok, false);
    const strong = assessPassword("river-lantern-quartz-77");
    assert.equal(strong.ok, true);
    assert.ok(strong.score >= 3);
  });
});

describe("database error logs", () => {
  it("records the driver code and not the driver message", () => {
    const lines: string[] = [];
    const original = console.error;
    console.error = (line?: unknown) => {
      lines.push(String(line));
    };
    try {
      const error = new Error("connect ECONNREFUSED secret-host password=hunter2");
      (error as Error & { code: string }).code = "ECONNREFUSED";
      logDbError("public-card", error);
    } finally {
      console.error = original;
    }
    assert.equal(lines.length, 1);
    assert.match(lines[0] ?? "", /database query failed/);
    assert.match(lines[0] ?? "", /ECONNREFUSED/);
    assert.doesNotMatch(lines[0] ?? "", /hunter2|secret-host/);
  });
});

describe("random codes", () => {
  it("draws uniform numeric and alphabet codes without modulo", () => {
    for (let i = 0; i < 20; i++) {
      assert.match(randomNumericCode(6), /^\d{6}$/);
      assert.match(randomFromAlphabet("0123456789abcdef", 16), /^[0-9a-f]{16}$/);
    }
  });
});

describe("crypto", () => {
  it("round-trips ciphertext and compares tokens in constant length", () => {
    const secret = "x".repeat(40);
    const payload = encryptString("totp-secret", secret);
    assert.equal(decryptString(payload, secret), "totp-secret");
    const hash = tokenHash(secret, "token");
    assert.equal(timingSafeEqualHex(hash, tokenHash(secret, "token")), true);
    assert.equal(timingSafeEqualHex(hash, tokenHash(secret, "other")), false);
  });
});

describe("totp", () => {
  it("validates a code from the same secret and hashes backup codes", () => {
    const { base32, uri } = createTotp("person@example.com");
    assert.match(uri, /^otpauth:\/\/totp\//);
    const code = new TOTP({ secret: Secret.fromBase32(base32), digits: 6, period: 30, algorithm: "SHA1" }).generate();
    assert.equal(typeof totpStep(code, base32), "number");
    const [first] = generateBackupCodes();
    assert.equal(hashBackupCode(first), hashBackupCode(normalizeBackupCode(first).toUpperCase()));
  });
});

describe("redirects and vcards", () => {
  it("blocks open redirects and escapes vCard text", () => {
    assert.equal(safeNext("/dashboard"), "/dashboard");
    assert.equal(safeNext("https://evil.example"), "/dashboard");
    assert.equal(safeNext("//evil.example"), "/dashboard");
    const card: PublicCard = {
      username: "ada",
      name: "Ada, Lovelace",
      pronouns: "",
      title: "Engineer",
      company: "Analytical",
      bio: "line\nnext",
      location: "",
      email: "ada@example.com",
      phones: [],
      websites: [],
      socials: [],
      address: null,
      accent: "cyan",
      hasAvatar: false,
      url: "https://app.getnerdcard.com/ada",
    };
    const vcard = buildVcard(card);
    assert.match(vcard, /FN:Ada\\, Lovelace/);
    assert.match(vcard, /NOTE:line\\nnext/);
  });
});
