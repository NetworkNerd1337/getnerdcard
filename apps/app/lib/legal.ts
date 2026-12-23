export const SUPPORT_EMAIL = "support@getnerdcard.com";
export const OPERATOR_NAME = "Ryan Huff";
export const OPERATOR_BRAND = "NetworkNerd1337";
export const TERMS_VERSION = "2026-12-23";
export const EFFECTIVE_DATE = "December 23, 2026";

export type LegalSection = { heading: string; body: string[] };

export type LegalPage = { title: string; path: string; sections: LegalSection[] };

const who = `${OPERATOR_NAME} (${OPERATOR_BRAND}) operates NerdCard. There is no street address on these pages. Contact ${SUPPORT_EMAIL}.`;

export const legalPages: LegalPage[] = [
  {
    title: "Privacy Policy",
    path: "/privacy",
    sections: [
      {
        heading: "Who we are",
        body: [
          who,
          `This policy is effective ${EFFECTIVE_DATE}. It covers getnerdcard.com and app.getnerdcard.com.`,
        ],
      },
      {
        heading: "What we collect",
        body: [
          "Account data: email address, username, usernames you had before, password hash, and the time you accepted these terms.",
          "Security records: the IP address and browser used for each sign-in and account change, so that you and we can spot misuse. The security log is kept when an account is deleted.",
          "Support messages and reports about a card: what you write, and your name and email address when you give them.",
          "Card content you choose to publish: name, title, company, photo, logo, contact details, social links, and theme. Public fields are visible to anyone with the link.",
          "Analytics on card views, contact saves, and link taps. We store a hash of the visitor IP and user agent, not the raw IP, so we can count unique views.",
          "Payment data is handled by Stripe. NerdCard does not receive, store, or log your full card number, CVC, or magnetic-stripe data. We store Stripe customer, subscription, and price ids, plus subscription status. Brand, last four digits, and expiry are read from Stripe when we show the billing page and are not saved in our database.",
        ],
      },
      {
        heading: "Subprocessors",
        body: [
          "Hostinger hosts the sites and sends email.",
          "Stripe, Inc. processes subscription payments.",
        ],
      },
      {
        heading: "Your rights",
        body: [
          "If GDPR or CCPA applies to you, you can ask to access, correct, export, or delete your personal information.",
          "Signed-in users can export or delete the account from Privacy & data in the app.",
          `You can also email ${SUPPORT_EMAIL}. We do not sell personal information.`,
        ],
      },
      {
        heading: "Children",
        body: ["NerdCard is not for anyone under 16. Do not create an account if you are under 16."],
      },
    ],
  },
  {
    title: "Terms of Service",
    path: "/terms",
    sections: [
      {
        heading: "Agreement",
        body: [
          who,
          `These terms are effective ${EFFECTIVE_DATE}. Creating an account means you agree to them and to the Privacy Policy. You must be at least 16.`,
        ],
      },
      {
        heading: "The service",
        body: [
          "Free includes one card. Pro includes up to five cards total. Pro Ultra includes up to ten, unless the operator sets a different cap. Your username shows the card you mark as default. Other active cards have their own links.",
        ],
      },
      {
        heading: "Subscriptions",
        body: [
          "Paid plans renew automatically each month or year, at the price shown before you pay, until you cancel.",
          "You can cancel anytime from Plans & billing or the Stripe customer portal. Cancellation takes effect at the end of the period you already paid for. You keep the paid plan until then.",
          "We do not give prorated refunds for a partial period, except where the law requires a refund.",
          "If a price will change, we will tell you at least 30 days before the next renewal.",
          "If a plan ends or drops to a lower limit, we do not delete cards. The default card stays public. Extra cards are paused: not public, and read-only until you upgrade or set one of them as the default.",
        ],
      },
      {
        heading: "Acceptable use",
        body: ["Follow the Acceptable Use page. We may suspend an account that breaks it. If we do, its paid plan is canceled right away and does not renew."],
      },
    ],
  },
  {
    title: "Cookie notice",
    path: "/cookies",
    sections: [
      {
        heading: "Essential cookies",
        body: [
          who,
          `Effective ${EFFECTIVE_DATE}. NerdCard uses only cookies the product needs: a sign-in session, a short-lived sign-in challenge when you use a second factor, the persona you are editing, and your light or dark theme (stored in the browser).`,
          "We do not use advertising or analytics cookies.",
          "On the payment step, Stripe may set its own cookies inside the payment frame it hosts. Those cookies are Stripe's. We do not read your card number from them.",
        ],
      },
    ],
  },
  {
    title: "Acceptable use",
    path: "/acceptable-use",
    sections: [
      {
        heading: "Rules",
        body: [
          who,
          `Effective ${EFFECTIVE_DATE}. Do not use NerdCard to break the law, phish, spam, impersonate someone else, publish malware, or harass people.`,
          "Do not upload card content you do not have the right to share. Public card fields are visible to anyone with the link.",
          "Do not create an account if you are under 16.",
          `We may disable a card or an account that breaks these rules. To tell us about a card, use the Report this card link under it, or write to ${SUPPORT_EMAIL}.`,
        ],
      },
    ],
  },
];
