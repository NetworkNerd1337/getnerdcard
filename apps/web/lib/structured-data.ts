import { FAQS, SUPPORT_EMAIL } from "@/lib/site";
import { SAME_AS, SITE_URL } from "@/lib/seo";

const orgId = `${SITE_URL}/#organization`;
const siteId = `${SITE_URL}/#website`;
const appId = `${SITE_URL}/#app`;

export function organizationLd() {
  return {
    "@type": "Organization",
    "@id": orgId,
    name: "NerdCard",
    legalName: "NerdCard",
    brand: { "@type": "Brand", name: "NetworkNerd" },
    url: SITE_URL,
    logo: `${SITE_URL}/icons/icon-512.png`,
    email: SUPPORT_EMAIL,
    sameAs: [...SAME_AS],
    founder: { "@type": "Person", name: "Ryan Huff", alternateName: "NetworkNerd1337" },
  };
}

export function websiteLd() {
  return {
    "@type": "WebSite",
    "@id": siteId,
    name: "NerdCard",
    url: `${SITE_URL}/`,
    description: "Free digital business cards from NetworkNerd. Share by link, QR code, or NFC, and save a vCard.",
    publisher: { "@id": orgId },
    inLanguage: "en",
  };
}

export function softwareLd() {
  const offers = [
    { name: "Free", price: "0", cadence: "one card" },
    { name: "Pro monthly", price: "4.99", cadence: "per month, up to 5 cards" },
    { name: "Pro yearly", price: "49", cadence: "per year, up to 5 cards" },
    { name: "Pro Ultra monthly", price: "8.99", cadence: "per month, up to 10 cards" },
    { name: "Pro Ultra yearly", price: "89", cadence: "per year, up to 10 cards" },
  ];
  return {
    "@type": ["SoftwareApplication", "WebApplication"],
    "@id": appId,
    name: "NerdCard",
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    url: `${SITE_URL}/`,
    description: "A digital business card you share by link, QR code, or NFC. Visitors save a vCard. No app install.",
    publisher: { "@id": orgId },
    offers: offers.map((offer) => ({
      "@type": "Offer",
      name: `${offer.name}: ${offer.cadence}`,
      price: offer.price,
      priceCurrency: "USD",
      url: `${SITE_URL}/pricing`,
      availability: "https://schema.org/InStock",
    })),
  };
}

export function faqLd() {
  return {
    "@type": "FAQPage",
    mainEntity: FAQS.map(([question, answer]) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };
}

export function breadcrumbLd(items: { name: string; path: string }[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.path === "/" ? `${SITE_URL}/` : `${SITE_URL}${item.path}`,
    })),
  };
}

export function graphLd(nodes: Record<string, unknown>[]) {
  return { "@context": "https://schema.org", "@graph": nodes };
}
