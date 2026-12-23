import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";
import { EMBEDDED_MIGRATIONS } from "../lib/embedded-migrations";
import { decryptString, encryptString, randomFromAlphabet, randomNumericCode, timingSafeEqualHex, tokenHash } from "../lib/crypto";
import { logDbError } from "../lib/db-error";
import { normalizeEmail } from "../lib/email-address";
import { assessPassword } from "../lib/password-policy";
import { tapTarget } from "../lib/analytics";
import { accentOf } from "../lib/constants";
import { safeNext } from "../lib/time";
import nodemailer from "nodemailer";
import { Secret, TOTP } from "otpauth";
import { createTotp, generateBackupCodes, hashBackupCode, normalizeBackupCode, totpStep } from "../lib/totp";
import { validateUsernameFormat } from "../lib/username";
import { buildVcard } from "../lib/vcard";
import { cardMetadata } from "../lib/card-meta";
import { actionLabel, deviceLabel, eventLabel } from "../lib/labels";
import { sendMail } from "../lib/mail";
import { noticeFrom, withNotice } from "../lib/notices";
import type { PublicCard } from "../lib/profile";

describe("embedded migrations", () => {
  it("matches the SQL files byte for byte", () => {
    const root = join(dirname(fileURLToPath(import.meta.url)), "..");
    const dir = join(root, "migrations");
    const files = readdirSync(dir).filter((name) => name.endsWith(".sql")).sort();
    assert.deepEqual(
      EMBEDDED_MIGRATIONS.map((migration) => migration.id),
      files.map((file) => file.replace(/\.sql$/, "")),
    );
    for (const file of files) {
      const id = file.replace(/\.sql$/, "");
      const sql = readFileSync(join(dir, file), "utf8");
      assert.equal(EMBEDDED_MIGRATIONS.find((migration) => migration.id === id)?.sql, sql);
    }
  });

  it("keeps the home page character and the signed-in redirect", () => {
    const source = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "app", "page.tsx"), "utf8");
    assert.match(source, /\/brand\/mascot-960\.webp/);
    assert.match(source, /if \(await getSession\(\)\) redirect\("\/dashboard"\)/);
    assert.match(source, /canonical: "https:\/\/app\.getnerdcard\.com\/"/);
    assert.match(source, /title: \{ absolute: "Log in or create your NerdCard" \}/);
  });

  it("does not read migration files from disk in the server module", () => {
    const source = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "lib", "startup-node.ts"), "utf8");
    assert.equal(source.includes("readFileSync"), false);
    assert.equal(source.includes("readdirSync"), false);
    assert.equal(source.includes("migrations/"), false);
  });
});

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
    slug: "card",
    url: "https://app.getnerdcard.com/ada",
  };

  it("blocks open redirects and escapes vCard text", () => {
    assert.equal(safeNext("/dashboard"), "/dashboard");
    assert.equal(safeNext("/dashboard/profile?emailToken=abc"), "/dashboard/profile?emailToken=abc");
    assert.equal(safeNext("https://evil.example"), "/dashboard");
    assert.equal(safeNext("//evil.example"), "/dashboard");
    // Browsers drop these characters, which leaves "//evil.example".
    for (const hidden of ["\t", "\n", "\r"]) assert.equal(safeNext(`/${hidden}/evil.example`), "/dashboard");
    assert.equal(safeNext("/\\evil.example"), "/dashboard");
    const vcard = buildVcard(card);
    assert.match(vcard, /FN:Ada\\, Lovelace/);
    assert.match(vcard, /NOTE:line\\nnext/);
  });

  it("writes vCard lines that address books can read", () => {
    const address = { street: "", city: "", region: "", postalCode: "", country: "" };
    const lines = buildVcard({
      ...card,
      bio: "one\r\ntwo\rthree",
      location: "London",
      address,
      phones: [{ label: "Work", number: "+1 555 0100" }, { label: "Front desk; ext", number: "+1 555 0101" }],
      websites: [{ label: "Site", url: "https://example.com/a;b?x=1,2" }],
    }).split("\r\n");
    assert.ok(lines.includes("NOTE:one\\ntwo\\nthree"), "a text area sends CRLF, which must not end the line");
    assert.ok(lines.includes("ADR;TYPE=WORK:;;;London;;;"), "seven parts, and an empty address does not hide the location");
    assert.ok(lines.includes("TEL;TYPE=WORK:+1 555 0100"));
    assert.ok(lines.includes("item2.TEL;TYPE=VOICE:+1 555 0101"), "a made-up label is not a TYPE");
    assert.ok(lines.includes("item2.X-ABLabel:Front desk\\; ext"));
    assert.ok(lines.includes("URL:https://example.com/a;b?x=1,2"), "a URL is not escaped as text");
  });

  it("cuts the name where the profile does, and never adds a name the card does not show", () => {
    const n = (over: Partial<PublicCard>) => buildVcard({ ...card, ...over }).split("\r\n").find((line) => line.startsWith("N:"));
    assert.equal(n({ name: "Mary Ann Smith", firstName: "Mary Ann", lastName: "Smith" }), "N:Smith;Mary Ann;;;");
    assert.equal(n({ name: "Dr. Mary Ann Smith", firstName: "Mary Ann", lastName: "Smith" }), "N:Smith;Dr. Mary Ann;;;");
    assert.equal(n({ name: "Ludwig van Beethoven", firstName: "Ludwig", lastName: "" }), "N:van Beethoven;Ludwig;;;");
    assert.equal(n({ name: "Annie", firstName: "Mary Ann", lastName: "Smith" }), "N:;Annie;;;");
    assert.doesNotMatch(buildVcard({ ...card, name: "Annie", firstName: "Mary Ann", lastName: "Smith" }), /Smith/);
  });

  it("puts the photo and social links in the saved contact", () => {
    const bytes = Buffer.from(Array.from({ length: 400 }, (_, i) => i % 256));
    const social = { ...card, phones: [{ label: "Front desk", number: "+1 555 0101" }], socials: [{ id: "linkedin", url: "https://www.linkedin.com/in/ada" }] };
    const file = buildVcard(social, { mime: "image/jpeg", bytes });
    const lines = file.split("\r\n");
    assert.ok(lines.includes("item1.X-ABLabel:Front desk"));
    assert.ok(lines.includes("item2.URL:https://www.linkedin.com/in/ada"), "a group number is used once");
    assert.ok(lines.includes("item2.X-ABLabel:LinkedIn"));
    const photo = file.replace(/\r\n /g, "").split("\r\n").find((line) => line.startsWith("PHOTO"));
    assert.equal(photo, `PHOTO;ENCODING=b;TYPE=JPEG:${bytes.toString("base64")}`);
    assert.ok(lines.every((line) => line.length <= 75));
    assert.doesNotMatch(buildVcard(social, { mime: "image/webp", bytes }), /PHOTO/, "contacts apps do not read WebP");
  });

  it("does not double the full stop after a company name", () => {
    const text = (over: Partial<PublicCard>) => cardMetadata({ ...card, title: "", ...over }).description;
    assert.equal(text({ company: "Example Inc.", bio: "Hello." }), "Example Inc. Hello.");
    assert.equal(text({ company: "Example", bio: "Hello." }), "Example. Hello.");
    assert.equal(text({ company: "Example Inc.", bio: "" }), "Example Inc.");
  });

  it("counts only taps on links the card shows", () => {
    const shown = { email: "ada@example.com", phones: [{ label: "Work", number: "+1 555 0100" }] };
    assert.equal(tapTarget(shown, "email"), "email");
    assert.equal(tapTarget(shown, "phone:+1 555 0100"), "phone:+1 555 0100");
    assert.equal(tapTarget({ ...shown, email: "" }, "email"), null);
    for (const junk of ["phone:anything", "web-BUY NOW", ["email"], null, 7]) assert.equal(tapTarget(shown, junk), null);
  });

  it("does not mistake object internals for an accent", () => {
    assert.equal(accentOf("orange"), "orange");
    for (const junk of ["constructor", "toString", "__proto__", "", null]) assert.equal(accentOf(junk), "cyan");
  });
});

describe("messages and labels", () => {
  it("shows only its own status messages, whatever the address says", () => {
    const url = new URL(withNotice("/dashboard", "Name reserved. A user already has it and keeps it until they change it."), "https://app.test");
    assert.equal(noticeFrom(url.searchParams.get("notice")), "Name reserved. A user already has it and keeps it until they change it.");
    for (const other of ["Your account is locked. Call us.", "profile saved", "", null]) assert.equal(noticeFrom(other), null);
  });

  it("has a name for every logged action", () => {
    const root = join(dirname(fileURLToPath(import.meta.url)), "..", "lib");
    const files = readdirSync(root, { recursive: true, encoding: "utf8" }).filter((name) => name.endsWith(".ts"));
    const actions = new Set(files.flatMap((name) => [...readFileSync(join(root, name), "utf8").matchAll(/\baction: "([a-z_]+)"/g)].map((match) => match[1])));
    assert.ok(actions.size > 20);
    const labels = readFileSync(join(root, "labels.ts"), "utf8");
    for (const action of actions) assert.match(labels, new RegExp(`^  ${action}: "`, "m"), `${action} needs a name in lib/labels.ts`);
    assert.equal(actionLabel("constructor"), "Constructor");
  });

  it("names devices and card activity in plain words", () => {
    assert.equal(deviceLabel("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1"), "Safari on iPhone");
    assert.equal(deviceLabel("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36 Edg/140.0.0.0"), "Edge on Windows");
    assert.equal(deviceLabel("Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36"), "Chrome on Android");
    assert.equal(deviceLabel("curl/8.5.0"), "curl/8.5.0");
    assert.equal(deviceLabel(null), "Unknown device");
    assert.equal(eventLabel("save", "vcard"), "Contact saved");
    assert.equal(eventLabel("tap", "phone:+1 555 0100"), "Phone number +1 555 0100 tapped");
    assert.equal(eventLabel("tap", "social-github"), "GitHub opened");
    assert.equal(eventLabel("tap", "web-0"), "Website 1 opened");
  });

  it("sends a reply to the person who wrote, not to the no-reply sender", async (t) => {
    const sent: Record<string, unknown>[] = [];
    t.mock.method(nodemailer, "createTransport", () => ({ sendMail: async (mail: Record<string, unknown>) => void sent.push(mail) }));
    t.mock.method(console, "log", () => {});
    const before = { ...process.env };
    Object.assign(process.env, { SMTP_HOST: "smtp.test", SMTP_USER: "user", SMTP_PASSWORD: "unused" });
    try {
      await sendMail({ to: "owner@example.test", subject: "Hello", text: "Hi", replyTo: "visitor@example.test" });
    } finally {
      for (const name of ["SMTP_HOST", "SMTP_USER", "SMTP_PASSWORD"]) if (before[name] === undefined) delete process.env[name]; else process.env[name] = before[name];
    }
    assert.equal(sent[0].replyTo, "visitor@example.test");
  });
});

describe("routes and usernames", () => {
  it("reserves every top-level route, so no username can hide a page or be hidden by one", () => {
    const app = join(dirname(fileURLToPath(import.meta.url)), "..", "app");
    const names = readdirSync(app, { withFileTypes: true })
      .map((entry) => (entry.isDirectory() ? entry.name : /^(opengraph-image|twitter-image|robots|sitemap|manifest)\.tsx?$/.exec(entry.name)?.[1]))
      .filter((name): name is string => Boolean(name) && !name?.startsWith("["));
    assert.ok(names.includes("dashboard"));
    for (const name of names) assert.equal(validateUsernameFormat(name).ok, false, `add "${name}" to data/username.json`);
  });
});
