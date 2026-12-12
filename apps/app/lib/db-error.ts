export function logDbError(scope: string, error: unknown): void {
  const code =
    error && typeof error === "object" && "code" in error && (error as { code?: unknown }).code
      ? String((error as { code: unknown }).code)
      : "unknown";
  console.error(JSON.stringify({ level: "error", message: "database query failed", scope, code }));
}
