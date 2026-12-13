import type { Metadata } from "next";
import { LegalDocument, pageByPath } from "../../components/legal-document";
import { pageMeta } from "@/lib/seo";

const page = pageByPath("/privacy");
const description = "Privacy Policy for NerdCard, the digital business card from NetworkNerd. What we collect, who we share it with, and how to export or delete it.";

export const metadata: Metadata = pageMeta({
  title: "NerdCard Privacy Policy",
  description,
  path: "/privacy",
});

export default function PrivacyPage() {
  return <LegalDocument page={page} />;
}
