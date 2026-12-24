import type { Metadata, Viewport } from "next";
import { Notice } from "@/components/notice";
import { StoredTheme } from "@/components/stored-theme";
import "./globals.css";

const appDescription = "Log in to NerdCard or create your card. Product details and pricing are on getnerdcard.com.";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL || "https://app.getnerdcard.com"),
  title: { default: "Log in or create your NerdCard", template: "%s | NerdCard" },
  description: appDescription,
  applicationName: "NerdCard",
  authors: [{ name: "NetworkNerd", url: "https://github.com/NetworkNerd1337" }],
  creator: "NetworkNerd",
  robots: { index: true, follow: true },
  alternates: { canonical: "https://app.getnerdcard.com/" },
  openGraph: {
    type: "website",
    siteName: "NerdCard",
    url: "https://app.getnerdcard.com/",
    title: "Log in or create your NerdCard",
    description: appDescription,
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "NerdCard. Log in or create your card." }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Log in or create your NerdCard",
    description: appDescription,
    images: [{ url: "/twitter-image", alt: "NerdCard. Log in or create your card." }],
  },
  icons: {
    icon: [
      { url: "/icons/icon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#04101f",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // The script below can change data-theme before React starts, so React must accept the difference on this tag.
  return (
    <html lang="en" className="h-full antialiased" data-theme="dark" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem("nc-theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t;}catch(e){}})();`,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col">
        <a href="#content" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-nc-cyan focus:px-3 focus:py-2 focus:text-nc-bg">
          Skip to content
        </a>
        {children}
        <Notice />
        <StoredTheme />
      </body>
    </html>
  );
}
