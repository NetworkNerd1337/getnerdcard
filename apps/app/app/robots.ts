import type { MetadataRoute } from "next";

const hidden = [
  "/login",
  "/signup",
  "/dashboard",
  "/admin",
  "/e2e",
  "/api",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
  "/go",
  "/report",
  "/privacy",
  "/terms",
  "/cookies",
  "/acceptable-use",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: hidden },
    sitemap: "https://app.getnerdcard.com/sitemap.xml",
    host: "https://app.getnerdcard.com",
  };
}
