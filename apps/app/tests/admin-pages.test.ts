import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const root = join(import.meta.dirname, "..", "app", "admin");

test("every admin page checks the role itself, before anything else", () => {
  const pages = readdirSync(root, { recursive: true, encoding: "utf8" }).filter((file) => /(^|[\\/])page\.tsx$/.test(file));
  assert.ok(pages.length >= 6, `found ${pages.length} pages`);
  for (const file of pages) {
    const source = readFileSync(join(root, file), "utf8");
    // The first statement of the page, right after the line that opens the function.
    assert.match(source, /export default async function \w+\(.*\) \{\n {2}if \(!\(await adminPage\(\)\)\) return null;\n/, `${file} must start with the adminPage() check`);
  }
});

test("an admin route handler checks the session", () => {
  const routes = readdirSync(root, { recursive: true, encoding: "utf8" }).filter((file) => /(^|[\\/])route\.ts$/.test(file));
  for (const file of routes) assert.match(readFileSync(join(root, file), "utf8"), /getSession\(/, `${file} must check the session`);
});
