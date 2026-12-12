// Prints the CHANGELOG section for a tag (vX.Y.Z), or with --title the release title.
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";

const args = process.argv.slice(2);
const titleOnly = args[0] === "--title";
const tag = titleOnly ? args[1] : args[0];
if (!tag) {
  console.error("usage: changelog-notes.mjs [--title] vX.Y.Z");
  process.exit(2);
}
const version = tag.replace(/^v/, "");
const text = readFileSync(join(resolve(import.meta.dirname, ".."), "CHANGELOG.md"), "utf8");
const lines = text.split("\n");
const esc = version.replace(/\./g, "\\.");
const re = new RegExp(`^## \\[?${esc}\\]?( .*)?$`);
const start = lines.findIndex((l) => re.test(l));
if (start < 0) {
  console.error(`No CHANGELOG heading for ${version}`);
  process.exit(1);
}
if (titleOnly) {
  console.log(`v${version}`);
} else {
  let end = lines.findIndex((l, i) => i > start && /^## /.test(l));
  if (end < 0) end = lines.length;
  console.log(lines.slice(start + 1, end).join("\n").trim());
}
