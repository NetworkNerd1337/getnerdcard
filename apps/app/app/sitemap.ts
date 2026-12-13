import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: "https://app.getnerdcard.com/",
      lastModified: new Date("2026-12-13"),
    },
  ];
}
