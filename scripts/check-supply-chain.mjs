// Supply-chain checks:
//  1. every uses: line in .github/workflows is pinned to a 40-character SHA
//  2. no package.json adds preinstall, install, or postinstall scripts
//  3. every direct dependency is on scripts/allowed-dependencies.json
//  4. when node_modules exists, direct dependency licenses are permissive
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const errors = [];

const wfDir = join(root, ".github", "workflows");
if (existsSync(wfDir)) {
  for (const f of readdirSync(wfDir).filter((n) => /\.ya?ml$/.test(n))) {
    readFileSync(join(wfDir, f), "utf8").split("\n").forEach((line, i) => {
      const m = line.match(/^\s*(?:-\s*)?uses:\s*(\S+)/);
      if (!m) return;
      if (m[1].startsWith("./")) return;
      if (!/@[0-9a-f]{40}$/.test(m[1])) errors.push(`${f}:${i + 1}: action not pinned to a full SHA: ${m[1]}`);
    });
  }
}

const allowed = JSON.parse(readFileSync(join(root, "scripts", "allowed-dependencies.json"), "utf8"));
const allowedLicenses = new Set(allowed.allowedLicenses);

function checkManifest(dir) {
  const pkgPath = join(dir, "package.json");
  if (!existsSync(pkgPath)) return;
  const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
  for (const hook of ["preinstall", "install", "postinstall"]) {
    if (pkg.scripts?.[hook]) errors.push(`${pkgPath.slice(root.length + 1)}: forbidden ${hook} script`);
  }
  for (const [field, list] of [["dependencies", allowed.dependencies], ["devDependencies", allowed.devDependencies]]) {
    for (const name of Object.keys(pkg[field] ?? {})) {
      if (!list.includes(name) && !allowed.dependencies.includes(name) && !allowed.devDependencies.includes(name)) {
        errors.push(`${name} (${field}) is not on scripts/allowed-dependencies.json`);
        continue;
      }
      const local = join(dir, "node_modules", name, "package.json");
      const hoisted = join(root, "node_modules", name, "package.json");
      const installed = existsSync(local) ? local : hoisted;
      if (existsSync(installed)) {
        const lic = JSON.parse(readFileSync(installed, "utf8")).license;
        const text = typeof lic === "string" ? lic : lic?.type;
        if (!text || !allowedLicenses.has(text)) errors.push(`${name}: license "${text}" is not on the permissive list`);
      }
    }
  }
}

checkManifest(root);
for (const group of ["apps", "packages"]) {
  const dir = join(root, group);
  if (existsSync(dir)) for (const d of readdirSync(dir)) checkManifest(join(dir, d));
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log("supply chain check ok");
