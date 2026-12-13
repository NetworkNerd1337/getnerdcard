import type { Metadata } from "next";
import { LegalDocument, pageByPath } from "@/components/legal-document";

const page = pageByPath("/cookies");
export const metadata: Metadata = {
  title: page.title,
  robots: { index: false, follow: false },
  alternates: { canonical: `https://getnerdcard.com${page.path}` },
};

export default function CookiesPage() {
  return <LegalDocument page={page} />;
}
