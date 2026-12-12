/**
 * Hostinger's Next.js preset runs `next start` and does not use the package.json
 * start script. Migrations and bootstrap therefore run here, once per process.
 * Node builtins are not imported here: the instrumentation bundle cannot load
 * `node:` specifiers.
 */
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const cwd = process.cwd().replace(/\\/g, "/");
  const base = cwd.endsWith("/") ? cwd : `${cwd}/`;
  const href = `file://${base.startsWith("/") ? "" : "/"}${base}scripts/startup.mjs`;
  try {
    const startup = (await import(/* webpackIgnore: true */ href)) as { runStartup: () => Promise<void> };
    await startup.runStartup();
  } catch (error) {
    const code = error && typeof error === "object" && "code" in error && error.code ? String(error.code) : "unknown";
    if (!(error instanceof Error && error.message === "startup failed")) {
      console.error(JSON.stringify({ level: "error", message: "startup failed", code }));
    }
    throw new Error("startup failed");
  }
}
