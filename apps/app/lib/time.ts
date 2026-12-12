export function appUrl(): string {
  return (process.env.APP_URL || "http://127.0.0.1:3001").replace(/\/$/, "");
}

export function safeNext(value: string | null | undefined, fallback = "/dashboard"): string {
  if (!value) return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\") || value.includes("://")) {
    return fallback;
  }
  return value;
}
