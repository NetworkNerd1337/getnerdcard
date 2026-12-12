import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://getnerdcard.com"),
  title: {
    default: "NerdCard | Coming Soon",
    template: "%s | NerdCard",
  },
  description:
    "NerdCard: your digital business card, built by a network nerd. Coming soon to getnerdcard.com.",
  applicationName: "NerdCard",
  openGraph: {
    title: "NerdCard | Coming Soon",
    description:
      "Your digital business card, built by a network nerd. Coming soon to getnerdcard.com.",
    url: "https://getnerdcard.com",
    siteName: "NerdCard",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#070b14",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
