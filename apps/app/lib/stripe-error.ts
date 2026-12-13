/** True when the stored id belongs to the other Stripe mode, or the object is gone. */
export function isStripeResourceMissing(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const code = "code" in error && error.code ? String(error.code) : "";
  if (code === "resource_missing") return true;
  const message = error instanceof Error ? error.message : "";
  if (/No such (customer|subscription|price)/i.test(message)) return true;
  if (/similar object exists in test mode/i.test(message)) return true;
  if (/similar object exists in live mode/i.test(message)) return true;
  return false;
}

/** Log a Stripe failure without the API key or the request body. */
export function logStripeError(error: unknown, scope: string): void {
  const code = error && typeof error === "object" && "code" in error && error.code ? String(error.code) : "unknown";
  const detail = error instanceof Error ? error.message.slice(0, 300) : "unknown";
  console.error(JSON.stringify({ level: "error", message: "stripe request failed", scope, code, detail }));
}
