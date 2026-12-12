import type { Metadata, Viewport } from "next";
import "./globals.css";

const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://app.getnerdcard.com";

export const metadata: Metadata = {
  metadataBase: new URL("https://getnerdcard.com"),
  title: "NerdCard | Coming soon",
  description: "Digital business cards by networknerd1337. Connect. Share. Network.",
  applicationName: "NerdCard",
  icons: {
    icon: [
      { url: "/icons/icon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  other: { "app-url": appUrl },
};

export const viewport: Viewport = { themeColor: "#04101f", colorScheme: "dark" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
