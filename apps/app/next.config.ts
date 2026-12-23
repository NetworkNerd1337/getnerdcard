import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false,
  allowedDevOrigins: ["127.0.0.1"],
  serverExternalPackages: ["mysql2", "nodemailer", "stripe"],
  images: { unoptimized: true },
  poweredByHeader: false,
  experimental: {
    // Stops `next dev` from writing an AGENTS.md into the app folder.
    agentUpgrade: false,
    serverActions: {
      bodySizeLimit: "3mb",
    },
  },
};

export default nextConfig;
