/**
 * Hostinger's Next.js preset runs `next start` and does not use the package.json
 * start script. Migrations and bootstrap therefore run here, once per process.
 * Node builtins are not imported here: the instrumentation bundle cannot load
 * `node:` specifiers.
 *
 * The process working directory differs between hosts (the app folder locally,
 * the repository root elsewhere) and Hostinger ships only .next, so the build
 * copies the startup files into .next/runtime; several locations are tried. A startup
 * failure is logged but never thrown: throwing here makes every route return 500.
 */
const CANDIDATES = [".next/runtime/scripts/startup.mjs", "scripts/startup.mjs", "apps/app/scripts/startup.mjs"];

export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const cwd = process.cwd().replace(/\\/g, "/");
  const base = cwd.endsWith("/") ? cwd : `${cwd}/`;
  const prefix = `file://${base.startsWith("/") ? "" : "/"}${base}`;

  let startup: { runStartup: () => Promise<void> } | undefined;
  for (const candidate of CANDIDATES) {
    try {
      startup = (await import(/* webpackIgnore: true */ `${prefix}${candidate}`)) as typeof startup;
      break;
    } catch (error) {
      const code = errorCode(error);
      const message = error instanceof Error ? error.message.slice(0, 300) : "unknown";
      console.error(JSON.stringify({ level: "warn", message: "startup module load failed", candidate, code, detail: message }));
    }
  }
  if (!startup) {
    console.error(JSON.stringify({ level: "error", message: "startup skipped: module not found", cwd }));
    return;
  }
  try {
    await startup.runStartup();
  } catch (error) {
    console.error(JSON.stringify({ level: "error", message: "startup failed", code: errorCode(error) }));
  }
}

function errorCode(error: unknown): string {
  return error && typeof error === "object" && "code" in error && error.code ? String(error.code) : "unknown";
}
