import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const files = ["tokens.css", "fonts.css"];
const errors = [];

for (const name of files) {
  const canonical = readFileSync(resolve(root, "packages/brand", name), "utf8");
  for (const app of ["apps/web", "apps/app"]) {
    const copy = readFileSync(resolve(root, app, "app", name), "utf8");
    if (copy !== canonical) errors.push(`${app}/app/${name} does not match packages/brand/${name}`);
  }
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log("brand tokens match");
