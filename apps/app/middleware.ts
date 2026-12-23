import { NextResponse, type NextRequest } from "next/server";
import { contentSecurityPolicy } from "@/lib/csp";

export function middleware(request: NextRequest) {
  const requestHeaders = new Headers(request.headers);
  // Sign-in returns people here, so links such as an email confirmation must keep their query.
  requestHeaders.set("x-pathname", `${request.nextUrl.pathname}${request.nextUrl.search}`);
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  const host = request.headers.get("host") ?? "";
  const local = host.startsWith("localhost") || host.startsWith("127.0.0.1");
  const csp = contentSecurityPolicy(process.env.NODE_ENV !== "production");
  response.headers.set("Content-Security-Policy", csp);
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  response.headers.set("X-DNS-Prefetch-Control", "off");
  if (!local) response.headers.set("Strict-Transport-Security", "max-age=63072000; includeSubDomains");
  const path = request.nextUrl.pathname;
  const hidden = ["/login", "/signup", "/dashboard", "/admin", "/e2e", "/api", "/forgot-password", "/reset-password", "/verify-email", "/go", "/report", "/privacy", "/terms", "/cookies", "/acceptable-use"];
  const isPrivate = hidden.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
  if (isPrivate) response.headers.set("X-Robots-Tag", "noindex, nofollow");
  else if (path !== "/") response.headers.set("X-Robots-Tag", "noindex");
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icons/|brand/|fonts/).*)"],
};
