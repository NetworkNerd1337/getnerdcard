import { SUPPORT_EMAIL } from "@/lib/legal";

/** Public app origin. Signup and login live on the app, not this site. */
export const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "https://app.getnerdcard.com";
export const SIGNUP_URL = `${APP_URL}/signup`;
export const LOGIN_URL = APP_URL;
export { SUPPORT_EMAIL };

/**
 * Public prices and limits. These match the defaults in apps/app/lib/plan.ts
 * (PRICE_FALLBACK and planCatalog). The app can raise a limit with env vars;
 * this site advertises the published defaults.
 */
export const PLANS = [
  {
    id: "free",
    name: "Free",
    cards: 1,
    month: "$0",
    year: "$0",
    detail: "Your public page, a QR code, and a vCard download.",
    cta: "Create your free card",
  },
  {
    id: "pro",
    name: "Pro",
    cards: 5,
    month: "$4.99",
    year: "$49",
    detail: "Five personas. The username still shows the one you mark as default.",
    cta: "Get Pro",
  },
  {
    id: "ultra",
    name: "Pro Ultra",
    cards: 10,
    month: "$8.99",
    year: "$89",
    detail: "Ten personas for people who keep a card for each role.",
    cta: "Get Pro Ultra",
  },
] as const;

export const FEATURES = [
  {
    title: "Personas",
    copy: "Free includes one card. Pro includes five, and Pro Ultra includes ten. The public username shows the card you set as default. The others have their own links.",
  },
  {
    title: "Link, QR, and NFC",
    copy: "Every card is a URL. Download the QR code for the same address. An NFC tag you already have can open that URL. NerdCard does not sell tags.",
  },
  {
    title: "Save contact",
    copy: "The person you just met taps Save contact and gets a vCard. It lands in their phone's address book. They do not install an app.",
  },
  {
    title: "Analytics",
    copy: "See views, contact saves, and link taps for the card you are editing. There is no third-party tracker on the public page.",
  },
  {
    title: "Logo, accents, and themes",
    copy: "Add your photo and your company logo. The public card uses one of five accents: cyan, blue, violet, emerald, or orange. The app itself has a light theme and a dark theme.",
  },
  {
    title: "Privacy and sign-in",
    copy: "Each field can be public or hidden, and the whole card can be unpublished. Export your data or delete the account. Sign-in is a password plus an email code or an authenticator app when you turn that on.",
  },
] as const;

export const STEPS = [
  {
    title: "Create the card",
    copy: "Sign up, confirm the email, and fill in the name, role, links, and photo you want people to keep.",
  },
  {
    title: "Share it",
    copy: "Send the link, show the QR code, or tap an NFC tag that opens the same page.",
  },
  {
    title: "They save the contact",
    copy: "One tap downloads the vCard. No app, no account, no form they have to finish first.",
  },
] as const;

export const AUDIENCES = [
  {
    title: "People who work the room",
    copy: "Conferences, meetups, and job sites. The card is on your phone before the conversation ends.",
  },
  {
    title: "Consultants and founders",
    copy: "A different persona for a client, a talk, or a side project, without a second paper card.",
  },
  {
    title: "Network engineers",
    copy: "A plain web page, a session you can revoke, and a public profile you can turn off field by field.",
  },
] as const;

export const FAQS = [
  ["What is a digital business card?", "A digital business card is a web page with your name, role, and the ways people reach you. NerdCard is that page. It is also called a virtual business card, an electronic business card, or a digital contact card."],
  ["Do people need an app to receive my card?", "No. They open the link in a browser. Save contact downloads a vCard (.vcf) into the address book they already use. There is no app to install."],
  ["Can I use NFC or QR codes?", "Yes. Every card is a URL, so a QR code business card and an NFC business card are the same page. Download the QR code. An NFC tag you already own can open that URL. NerdCard does not sell tags."],
  ["Is NerdCard free?", "One card is free, including the public page, a QR code, and a vCard download. Pro is $4.99 a month or $49 a year for up to 5 cards. Pro Ultra is $8.99 a month or $89 a year for up to 10."],
  ["How do Pro and Pro Ultra bill?", "Paid plans renew until you cancel. You cancel in the app, and the paid plan lasts through the period you already paid for. Extra cards are not deleted if you downgrade. They pause until you upgrade or choose a different default."],
  ["Can I hide fields?", "Yes. Each profile field has a public toggle, and the whole card can be unpublished. You can also export your data or delete the account."],
  ["Do you sell NFC tags or run a contacts inbox?", "No. NFC only opens the card URL. Lead capture is not in this version. When someone saves your card, that save still counts in analytics."],
  ["Who runs NerdCard?", "Ryan Huff (NetworkNerd, also networknerd1337). Questions go to support@getnerdcard.com."],
] as const;
