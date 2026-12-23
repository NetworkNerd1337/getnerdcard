import type { Metadata, Viewport } from "next";
import { JsonLd } from "@/components/json-ld";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { KEYWORDS, OG_ALT, SITE_URL, TWITTER_HANDLE } from "@/lib/seo";
import { graphLd, organizationLd, softwareLd, websiteLd } from "@/lib/structured-data";
import "./globals.css";

const description = "NerdCard is a free digital business card from NetworkNerd. Share it by link, QR code, or NFC, and the other person saves a vCard. No app install.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "NerdCard Digital Business Cards", template: "%s | NerdCard Digital Business Cards" },
  description,
  applicationName: "NerdCard",
  authors: [{ name: "NetworkNerd", url: "https://github.com/NetworkNerd1337" }],
  creator: "NetworkNerd",
  category: "Business",
  keywords: KEYWORDS,
  formatDetection: { telephone: false, email: false, address: false },
  robots: { index: true, follow: true },
  alternates: { canonical: `${SITE_URL}/` },
  openGraph: {
    type: "website",
    siteName: "NerdCard",
    url: `${SITE_URL}/`,
    title: "NerdCard Digital Business Cards",
    description,
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: OG_ALT }],
  },
  twitter: {
    card: "summary_large_image",
    site: TWITTER_HANDLE,
    creator: TWITTER_HANDLE,
    title: "NerdCard Digital Business Cards",
    description,
    images: [{ url: "/twitter-image", alt: OG_ALT }],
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
        <link rel="preload" href="/brand/icon.webp" as="image" type="image/webp" />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem("nc-theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t;}catch(e){}})();`,
          }}
        />
      </head>
      <body className="flex min-h-full flex-col">
        <JsonLd data={graphLd([organizationLd(), websiteLd(), softwareLd()])} />
        <div aria-hidden="true" className="bg-grid pointer-events-none fixed inset-0" />
        <a href="#content" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-nc-cyan focus:px-3 focus:py-2 focus:text-[#042033]">
          Skip to content
        </a>
        <div className="relative z-10 flex min-h-full flex-1 flex-col">
          <SiteHeader />
          <div className="flex-1">{children}</div>
          <SiteFooter />
        </div>
      </body>
    </html>
  );
}
