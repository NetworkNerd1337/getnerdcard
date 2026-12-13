import type { Metadata } from "next";
import { LegalDocument, pageByPath } from "../../components/legal-document";

const page = pageByPath("/privacy");
export const metadata: Metadata = { title: page.title };

export default function PrivacyPage() {
  return <LegalDocument page={page} />;
}
