import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep defaults; Tailwind CSS is processed via postcss.config.mjs so both
  // Turbopack and webpack builds produce the same styles.
};

export default nextConfig;
