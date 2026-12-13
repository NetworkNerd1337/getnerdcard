// Hostinger deploys only the build output (.next), package.json and node_modules,
// so the startup script and the files it reads are copied into .next/runtime.
import { cpSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const target = join(root, ".next", "runtime");
rmSync(target, { recursive: true, force: true });
for (const dir of ["scripts", "data", "migrations"]) {
  cpSync(join(root, dir), join(target, dir), { recursive: true });
}
console.log("copied startup files to .next/runtime");
