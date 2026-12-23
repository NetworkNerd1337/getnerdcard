import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false,
  images: { unoptimized: true },
  poweredByHeader: false,
  // Stops `next dev` from writing an AGENTS.md into the app folder.
  experimental: { agentUpgrade: false },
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
