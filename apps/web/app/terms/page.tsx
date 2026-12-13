import type { Metadata } from "next";
import { LegalDocument, pageByPath } from "../../components/legal-document";

const page = pageByPath("/terms");
export const metadata: Metadata = { title: page.title };

export default function TermsPage() {
  return <LegalDocument page={page} />;
}
