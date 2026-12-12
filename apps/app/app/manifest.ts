import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "NerdCard",
    short_name: "NerdCard",
    description: "Digital business cards. Connect. Share. Network.",
    start_url: "/",
    display: "standalone",
    background_color: "#04101f",
    theme_color: "#04101f",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
