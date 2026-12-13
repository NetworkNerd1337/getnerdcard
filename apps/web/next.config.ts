import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false,
  images: { unoptimized: true },
  poweredByHeader: false,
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
