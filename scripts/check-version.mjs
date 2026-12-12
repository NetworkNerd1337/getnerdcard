// Checks that package.json has a stable X.Y.Z version, that CHANGELOG.md has a
// matching heading plus an Unreleased section, and that relative Markdown links
// in the root and docs/ resolve.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const errors = [];
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const version = pkg.version;

if (!/^\d+\.\d+\.\d+$/.test(version ?? "")) {
  errors.push(`package.json version "${version}" is not a stable X.Y.Z version`);
}

const changelog = readFileSync(join(root, "CHANGELOG.md"), "utf8");
if (!/^## Unreleased\s*$/m.test(changelog)) {
  errors.push("CHANGELOG.md has no '## Unreleased' section");
}
const heading = new RegExp(`^## \\[?${version.replace(/\./g, "\\.")}\\]?( .*)?$`, "m");
if (!heading.test(changelog)) {
  errors.push(`CHANGELOG.md has no heading for version ${version}`);
}

const mdFiles = [];
function walk(dir, depth) {
  for (const name of readdirSync(dir)) {
    if (["node_modules", ".git", ".next", "dist", "build", "out"].includes(name)) continue;
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) {
      if (depth < 2 && (dir === root ? name === "docs" || name === ".github" : true)) walk(full, depth + 1);
    } else if (name.endsWith(".md") && !name.startsWith("AGENTS")) {
      mdFiles.push(full);
    }
  }
}
walk(root, 0);

for (const file of mdFiles) {
  const text = readFileSync(file, "utf8").replace(/```[\s\S]*?```/g, "");
  for (const m of text.matchAll(/\[[^\]]*\]\(([^)\s]+)\)/g)) {
    const target = m[1];
    if (/^(https?:|mailto:|#)/.test(target)) continue;
    const path = target.split("#")[0];
    if (!path) continue;
    if (!existsSync(resolve(dirname(file), path))) {
      errors.push(`${file.slice(root.length + 1)}: broken link ${target}`);
    }
  }
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(`version check ok (${version})`);
