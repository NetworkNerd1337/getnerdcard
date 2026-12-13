import type { Metadata } from "next";
import { LegalDocument, pageByPath } from "../../components/legal-document";

const page = pageByPath("/acceptable-use");
export const metadata: Metadata = { title: page.title };

export default function AcceptableUsePage() {
  return <LegalDocument page={page} />;
}
