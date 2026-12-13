import type { Metadata } from "next";
import { LegalDocument, pageByPath } from "../../components/legal-document";
import { pageMeta } from "@/lib/seo";

const page = pageByPath("/cookies");
const description = "Cookie notice for NerdCard digital business cards. Essential sign-in cookies only. No advertising cookies. Stripe may set its own cookies in the payment frame.";

export const metadata: Metadata = pageMeta({
  title: "NerdCard Cookie Notice",
  description,
  path: "/cookies",
});

export default function CookiesPage() {
  return <LegalDocument page={page} />;
}
