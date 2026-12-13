import type { Metadata } from "next";
import { LegalDocument, pageByPath } from "../../components/legal-document";

const page = pageByPath("/cookies");
export const metadata: Metadata = { title: page.title };

export default function CookiesPage() {
  return <LegalDocument page={page} />;
}
