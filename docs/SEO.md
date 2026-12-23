# NerdCard SEO

The marketing site is https://getnerdcard.com (`apps/web`). The app at https://app.getnerdcard.com should not compete for the same searches. This note covers the marketing site.

## Target keywords

Primary: digital business card, digital business cards.

Brand: NerdCard, NetworkNerd, Network Nerd, networknerd1337.

Related: virtual business card, electronic business card, QR code business card, NFC business card, contactless business card, digital contact card, vCard, free digital business card, business card app.

## Per-page map

| Page | Intent | Title |
| --- | --- | --- |
| `/` | Free digital business card, brand | Free Digital Business Card \| NerdCard Digital Business Cards |
| `/features` | QR, NFC, vCard, what the product does | QR and NFC Card Features \| NerdCard Digital Business Cards |
| `/pricing` | Free, Pro, Pro Ultra prices | Digital Card Pricing \| NerdCard Digital Business Cards |
| `/about` | Who runs NerdCard, and why | About NerdCard \| NerdCard Digital Business Cards |
| `/privacy` | Privacy policy | NerdCard Privacy Policy \| NerdCard Digital Business Cards |
| `/terms` | Terms, billing, cancellation | NerdCard Terms of Service \| NerdCard Digital Business Cards |
| `/cookies` | Essential cookies | NerdCard Cookie Notice \| NerdCard Digital Business Cards |
| `/acceptable-use` | Abuse rules | NerdCard Acceptable Use \| NerdCard Digital Business Cards |

Prices in copy and structured data match the app defaults: Free $0 (1 card), Pro $4.99/mo or $49/yr (5 cards), Pro Ultra $8.99/mo or $89/yr (10 cards). There is no review markup, because there are no reviews.

## In the repo

- Unique titles, descriptions, canonical URLs, Open Graph, Twitter cards, robots, keywords, author, and creator.
- JSON-LD for Organization, WebSite, SoftwareApplication, FAQPage, and BreadcrumbList. Organization `sameAs` lists GitHub, LinkedIn (`https://www.linkedin.com/in/networknerd1337/`), X (`https://x.com/networknerd1337`), Mastodon (`https://mastodon.social/@networknerd1337`), and `https://networknerd1337.com/` (it forwards to ryanthomashuff.com). Twitter card `site` and `creator` are `@networknerd1337`. The footer links those profiles. The Mastodon link uses `rel="me noopener"` so the account can verify the site.
- `sitemap.xml`, `robots.txt`, `humans.txt`, and `llms.txt`.
- A redirect from `www.getnerdcard.com` to `https://getnerdcard.com` when the request reaches this Next.js app.

## Not in the repo

Do these in the hosting and search accounts. They are not code.

1. **DNS and Hostinger.** Point `www.getnerdcard.com` at the same Web App as the apex, and force HTTPS. The app redirect only runs if Hostinger sends the `www` host to Next.js. If `www` never reaches the app, add the redirect in hPanel instead.
2. **Google Search Console.** Add the property `https://getnerdcard.com`, verify it (DNS TXT or the HTML file Google gives you), and submit `https://getnerdcard.com/sitemap.xml`.
3. **Bing Webmaster Tools.** Add the same site, verify it, and submit the same sitemap.
4. **Google Business Profile.** Optional. Create one only if there is a real public business presence to show. Do not invent an address. The legal pages do not publish a street address.
5. **Do not buy reviews or add star ratings.** The site has no customer reviews to mark up.
