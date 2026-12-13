export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    try {
      const { runStartup } = await import("./lib/startup-node");
      await runStartup();
    } catch (error) {
      if (error instanceof Error && error.message === "startup failed") return;
      const code =
        error && typeof error === "object" && "code" in error && error.code ? String(error.code) : "unknown";
      console.error(JSON.stringify({ level: "error", message: "startup failed", code }));
    }
  }
}
