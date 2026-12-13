import type { Metadata } from "next";
import { LegalDocument, pageByPath } from "../../components/legal-document";
import { pageMeta } from "@/lib/seo";

const page = pageByPath("/acceptable-use");
const description = "Acceptable use rules for NerdCard digital business cards from NetworkNerd. No spam, phishing, or abuse of a public card, a QR code, or a vCard.";

export const metadata: Metadata = pageMeta({
  title: "NerdCard Acceptable Use",
  description,
  path: "/acceptable-use",
});

export default function AcceptableUsePage() {
  return <LegalDocument page={page} />;
}
