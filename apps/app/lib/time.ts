export function appUrl(): string {
  return (process.env.APP_URL || "http://127.0.0.1:3001").replace(/\/$/, "");
}

export function safeNext(value: string | null | undefined, fallback = "/dashboard"): string {
  if (!value) return fallback;
  // Browsers drop tabs and line breaks from a URL, so "/<tab>/evil.example" would leave the site.
  if (!value.startsWith("/") || value.startsWith("//") || /[\\\u0000-\u001f\u007f]/.test(value) || value.includes("://")) {
    return fallback;
  }
  return value;
}
