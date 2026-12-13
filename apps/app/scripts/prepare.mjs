import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { runStartup } from "../lib/startup-node.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function loadEnvFile(file, override) {
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq < 1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (override || process.env[key] === undefined) process.env[key] = value;
  }
}

loadEnvFile(join(root, ".env"), false);
loadEnvFile(join(root, ".env.local"), true);

runStartup().catch((error) => {
  const code = error && typeof error === "object" && "code" in error && error.code ? String(error.code) : "unknown";
  console.error(JSON.stringify({ level: "error", message: "startup prepare failed", code }));
  process.exit(1);
});
