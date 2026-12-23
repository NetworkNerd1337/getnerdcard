import type { MetadataRoute } from "next";

const paths = ["", "/features", "/pricing", "/about", "/privacy", "/terms", "/cookies", "/acceptable-use"];

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date("2026-12-23");
  return paths.map((path) => ({
    url: `https://getnerdcard.com${path || "/"}`,
    lastModified,
  }));
}
