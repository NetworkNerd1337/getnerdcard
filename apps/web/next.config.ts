import type { NextConfig } from "next";

const dev = process.env.NODE_ENV !== "production";

/**
 * The website loads everything from itself. A script, font, picture, or form that uses another host is blocked by the
 * browser until that host is added here. Next writes inline scripts into static pages, so 'unsafe-inline' has to stay.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "img-src 'self' data:",
  "style-src 'self' 'unsafe-inline'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  // No includeSubDomains: from the main domain it would also cover mail and any later subdomain, for two years.
  { key: "Strict-Transport-Security", value: "max-age=63072000" },
];

const nextConfig: NextConfig = {
  agentRules: false,
  allowedDevOrigins: ["127.0.0.1"],
  images: { unoptimized: true },
  poweredByHeader: false,
  // Stops `next dev` from writing an AGENTS.md into the app folder.
  experimental: { agentUpgrade: false },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.getnerdcard.com" }],
        destination: "https://getnerdcard.com/:path*",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
