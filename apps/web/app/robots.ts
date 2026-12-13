import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: "https://getnerdcard.com/sitemap.xml",
    host: "https://getnerdcard.com",
  };
}
