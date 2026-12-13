import type { Metadata } from "next";
import { LegalDocument, pageByPath } from "../../components/legal-document";
import { pageMeta } from "@/lib/seo";

const page = pageByPath("/terms");
const description = "Terms of Service for NerdCard digital business cards. Free, Pro, and Pro Ultra plans, renewal, cancellation, and what happens when a plan ends.";

export const metadata: Metadata = pageMeta({
  title: "NerdCard Terms of Service",
  description,
  path: "/terms",
});

export default function TermsPage() {
  return <LegalDocument page={page} />;
}
