import { headers } from "next/headers";
import { sha256Hex } from "@/lib/crypto";

export async function requestMeta(): Promise<{ ip: string; userAgent: string; path: string }> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for");
  const ip = (forwarded ? forwarded.split(",")[0] : h.get("x-real-ip") || "").trim().slice(0, 64);
  return {
    ip,
    userAgent: (h.get("user-agent") || "").slice(0, 512),
    path: h.get("x-pathname") || "/",
  };
}

export async function assertSameOrigin(): Promise<string | null> {
  const h = await headers();
  const origin = h.get("origin");
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (!origin || !host) return "That request was rejected. Refresh the page and try again.";
  try {
    if (new URL(origin).host !== host) return "That request was rejected. Refresh the page and try again.";
  } catch {
    return "That request was rejected. Refresh the page and try again.";
  }
  return null;
}

export function visitorHash(secret: string, ip: string, userAgent: string): string {
  return sha256Hex(`${secret}:${ip}:${userAgent}`).slice(0, 64);
}

export function isPrefetch(h: Headers): boolean {
  return (
    h.get("next-router-prefetch") === "1" ||
    h.get("purpose") === "prefetch" ||
    h.get("sec-purpose") === "prefetch"
  );
}
