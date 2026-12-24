# NerdCard Project Charter

**Project:** NerdCard, a digital business card web app, plus the getnerdcard.com marketing website
**Owner / Sponsor:** Ryan Huff (NetworkNerd)
**Charter version:** 1.0, drafted December 12, 2026
**Status:** Foundation is deployed from `main`. Freemium cards and Stripe billing are part of the app.

## Current state

`apps/web` is getnerdcard.com and `apps/app` is app.getnerdcard.com. Hostinger ships the webpack output and `node_modules`. Migrations and bootstrap run from the bundled startup path. A user has one card on Free, up to 5 on Pro, and up to 10 on Pro Ultra. Paid checkout uses Stripe’s Payment Element inside the app. The public URL shows the card marked default.

---

## 1. Purpose

Build NerdCard, a digital business card platform in the same category as Blinq (blinq.me), HiHello (hihello.com), and Popl (popl.co). People create a polished digital card, share it instantly by link, QR code, or NFC, and the people they meet can save the contact in one tap without installing anything.

Alongside the app, getnerdcard.com is the public face of the product: awareness, branding, support, and the front door into the app and its admin portal.

## 2. Vision

The simplest, cleanest way for a professional to share who they are and how to reach them, built with a network engineer's eye for reliability, security, and privacy.

## 3. Scope

### 3.1 The two experiences

They may share one codebase and one deployment, but they serve different jobs and feel different to the user.

| | Website (getnerdcard.com) | Web App (NerdCard) |
|---|---|---|
| Audience | Prospects, the public, search engines | Signed-in card owners, admins, and card viewers |
| Job | Explain, build trust, convert, support | Create, share, and manage cards; view analytics |
| Examples | Home, Features, Pricing, About, FAQ/Support, Contact, Legal | Dashboard, Card editor, Public card pages, Contacts, Analytics, Admin portal |
| Routes | `getnerdcard.com/*` (`apps/web`) | `app.getnerdcard.com/*` (`apps/app`). Public cards at `app.getnerdcard.com/<username>` |

### 3.2 In scope for v1 (MVP)

1. Account sign-up and sign-in (email + password to start; Google/Microsoft sign-in later).
2. Card editor: name, title, company, photo, logo, brand colors, phone, email, website, address, social links, short bio.
3. Public card page per card, mobile-first, fast, no app required to view.
4. Sharing: unique link, QR code (downloadable), and "Save contact" that downloads a vCard (.vcf).
5. Basic analytics: card views, link taps, contact saves.
6. Owner dashboard to manage one or more cards.
7. Admin portal (for Ryan): users, cards, abuse/moderation.
8. Marketing website with core pages, SEO basics, and a support/contact form.
9. HTTPS everywhere, on getnerdcard.com, hosted on Hostinger.

### 3.3 Later phases (not v1)

- Site settings in the admin portal. Settings are environment variables in Hostinger until then.
- Lead capture ("share your info back" form) and a contacts list with CSV export.
- Apple Wallet and Google Wallet passes.
- NFC card/tag ordering and programming guidance.
- Email signature generator and virtual meeting backgrounds with QR.
- Teams/company plans with centrally managed branding.
- Paid tiers beyond Pro and Pro Ultra (teams, metered add-ons). Stripe billing for Pro and Pro Ultra is in the current app.
- CRM integrations (HubSpot, Salesforce), custom domains per user.

### 3.4 Out of scope

- Native iOS/Android apps (the web app should be installable as a PWA instead).
- Physical card manufacturing.

## 4. Objectives and success criteria

1. getnerdcard.com resolves to Hostinger over valid HTTPS.
2. A new user can sign up, build a card, and share it by link and QR in under 5 minutes.
3. A viewer can open a card and save the contact on iPhone and Android in one tap.
4. Public card pages load fast on mobile (target Lighthouse performance 90+).
5. All source lives in GitHub, with deployments reproducible from the repo.
6. No secrets in the repo; credentials stored only in secure stores.

## 5. Platforms and resources

| Item | Value |
|---|---|
| Domain | getnerdcard.com (registered at GoDaddy) |
| Hosting | Hostinger (Ryan's account) |
| Source control | https://github.com/NetworkNerd1337/getnerdcard |
| DNS plan | Point getnerdcard.com at Hostinger (nameservers or A/CNAME records), preserving any email records |
| Secrets | GitHub token, GoDaddy login, and Hostinger access kept in secure storage, never in the repo or chat |

## 6. Technical direction

- **Framework:** Next.js (React + TypeScript) as two apps in one repo: `apps/web` and `apps/app`. Builds are `next build --webpack`.
- **Database:** MySQL/MariaDB on Hostinger through Drizzle ORM and mysql2. SQL migrations run when the app process starts.
- **Auth:** Custom server sessions. Argon2id passwords, email verification, and one MFA method (email code or authenticator app).
- **Styling:** Tailwind CSS with the NerdCard navy, cyan, and orange tokens.
- **Deploys:** GitHub to Hostinger auto-deploy from `main`. Each Web App uses its own root directory.
- **Assets:** Profile photos are stored in the database so a redeploy does not wipe them.

## 7. Phased roadmap

| Phase | Name | Key outcomes |
|---|---|---|
| 0 | Foundations | Charter saved; access to GitHub, GoDaddy, Hostinger verified; domain pointed to Hostinger; website/app slot created on Hostinger with SSL; repo initialized with README, license, .gitignore |
| 1 | Design and architecture | Brand (logo, colors, type), sitemap, wireframes for site and card, data model, final stack decision |
| 2 | Marketing website | Home, Features, Pricing, About, Support/Contact, Legal pages live |
| 3 | Core app MVP | Auth, card editor, public card pages, vCard, QR, dashboard |
| 4 | Analytics and admin | View/tap/save tracking, admin portal |
| 5 | Hardening and launch | Security review, performance, backups, monitoring, privacy policy, launch |
| 6+ | Growth | Lead capture, wallet passes, NFC, teams, billing, integrations |

## 8. Roles

- **Ryan Huff:** owner, product decisions, branding, approvals, account holder for all platforms.
- **GetNerdCard (assistant):** planning, coding, deployment, DNS and hosting configuration, documentation, keeping this charter current.

## 9. Working principles

1. Plan first, then build; this charter is the source of truth and gets updated when decisions change.
2. Ryan approves anything irreversible or costly (DNS cutovers, paid plans, deleting data, going public).
3. Security and privacy by default: least privilege, HTTPS, no secrets in code, minimal personal data collected.
4. Small, reviewable changes through pull requests.
5. Every decision gets logged below with its date and reason.

## 10. Risks

| Risk | Mitigation |
|---|---|
| Hostinger plan may not support Node.js | Confirm plan in Phase 0; fall back to PHP stack |
| DNS change breaks email on the domain | Inventory existing records before changing anything |
| Credential exposure | Secure stores only; scoped tokens; rotate if exposed |
| Scope creep from feature-rich competitors | Hold to the v1 list; park ideas in later phases |
| Abuse (spam/phishing cards) | Moderation tools in the admin portal, rate limits, reporting |

## 11. Decision log

| Date | Decision | Reason |
|---|---|---|
| 2026-12-12 | Project chartered; domain getnerdcard.com, Hostinger hosting, GitHub repo NetworkNerd1337/getnerdcard | Ryan's direction |
| 2026-12-12 | Website and app may share one codebase but stay functionally distinct | Ryan's direction |
| 2026-12-12 | Hosting confirmed: Hostinger Unlimited Web Hosting plan supports Node.js Web Apps deployed from GitHub; stack Next.js + TypeScript + Tailwind | Verified in hPanel |
| 2026-12-12 | Keep AGPL-3.0 license while the repo is public; Ryan may make the repo private once the project is complete | Ryan's direction |
| 2026-12-12 | Repo workflow mirrors NetworkNerd1337/nerdgram1337: CI (lint, typecheck, build on Node 22 and 24) with required check `verify`, release workflow from tags, issue/PR/discussion templates, CODEOWNERS, Dependabot, supply-chain checks, CONTRIBUTING/SECURITY/CHANGELOG/AGENTS, and a ruleset on main (PR + code-owner review + squash, required `verify`, no force push or deletion; owner and admins bypass). Docker, npm, and Ko-fi pieces skipped as not applicable | Ryan's direction: set up like nerdgram1337 |
| 2026-12-12 | Split the repo into `apps/web` and `apps/app`. Hostinger root directories become those folders. Public cards live at `app.getnerdcard.com/<username>` | Two Web Apps already deploy this repo; each must build from its own folder |
| 2026-12-12 | Drizzle ORM plus mysql2, not Prisma. Custom sessions instead of Auth.js | mysql2 is pure JavaScript. Drizzle applies SQL files with no query-engine binary. The MFA step-up flow is easier to see in our own session code |
| 2026-12-12 | Profile images and generated secrets: images in MySQL. `AUTH_SECRET` and `DATA_ENCRYPTION_KEY` prefer env, then `NERDCARD_DATA_DIR`, then the `app_secrets` table | The deploy folder can be replaced. A DB fallback boots without a persistent disk, and a dump must be treated as secret if the keys are stored there |
| 2026-12-12 | Tailwind 4.3.5 and ESLint 10. TypeScript stays on 6.0.3. Build tools are `dependencies` | TypeScript 7 does not satisfy `eslint-config-next`'s peer range (`typescript` `<6.1.0`). `NODE_ENV=production` during `npm install` must still be able to compile Tailwind and typecheck the Next build |
| 2026-12-12 | Assistant bootstrap account next to the admin. `ASSISTANT_EMAIL` (example `networknerd1337@mail.grokbot.com`), username default `grokbot`, role user unless `ASSISTANT_ROLE=admin`, email MFA required | Gives the test assistant a real account with no shared password. Plus-addressing stays valid for every email field |
| 2026-12-12 | Run migrations and bootstrap from `instrumentation.ts` under a MySQL advisory lock | Hostinger's Next.js preset runs `next start` and ignores the package.json start script, so `prepare.mjs` never ran in production |
| 2026-12-13 | Compile migrations and bootstrap into the server bundle. Do not read `scripts/`, `migrations/`, or `data/` at runtime | Hostinger's deploy contains `.next/server` and `node_modules` only. Files copied beside the bundle are not shipped |
| 2026-12-13 | getnerdcard.com is the sales site: home, features, and pricing, with sign-up and log-in on app.getnerdcard.com. The coming-soon page is gone. The site advertises only what the app ships, so it does not claim a contacts inbox. Published prices match the app defaults: Free 1 card, Pro 5 at $4.99/mo or $49/yr, Pro Ultra 10 at $8.99/mo or $89/yr | Ryan's direction: a marketing front, not a second app |
| 2026-12-13 | Freemium cards with Stripe Elements. Free = 1 card, Pro = up to 5, Pro Ultra = up to 10. Limits are env-overridable. Prices come from Stripe Price ids (display fallbacks Pro $4.99/month or $49/year, Pro Ultra $8.99/month or $89/year). Checkout stays in the app and never handles raw card data. Downgrades pause extra cards and never delete them. The default card is the public `/{username}` page | Ryan's direction: a natural subscription for additional personas |
| 2026-12-23 | Billing copies the customer's current subscriptions from Stripe on every webhook, on return from payment, and at most every 15 minutes on a dashboard visit. Event payloads are only a signal | Stripe does not promise event order. Reading payloads gave paid plans to declined cards and removed plans from paying users |
| 2026-12-23 | Personas paused by a downgrade return on their own when the plan has room, most recently edited first. Only a confirmed admin downgrade deletes personas | The terms say extra cards are paused until the user upgrades |
| 2026-12-23 | Deleting an account cancels its Stripe subscriptions first and stops if Stripe cannot confirm | A deleted account has no page left where its owner could cancel |
| 2026-12-23 | Sign-in codes: 5 wrong codes end the request, and failures are counted per account, not only per IP. A backup code is accepted wherever an authenticator code is | The IP comes from a header the client can set. A lost phone must not lock someone out of turning the authenticator off |
| 2026-12-23 | Signing up again with an email that was never confirmed clears its password and emails a link to choose one | Two people may have typed the address. Keeping either password would let one of them into the account the other confirms |
| 2026-12-23 | A change between paid plans is charged at once (`always_invoice`), restarts the period when it goes from monthly to yearly or back, and is refused as a whole when the card is declined (`error_if_incomplete`) | Stripe's flexible billing no longer bills an interval change by itself. The difference could wait a year for the next invoice, or never be paid |
| 2026-12-23 | Owners can delete a persona, except the default. Renaming one keeps its link | The plan limit counts personas, so one that cannot be removed forces a larger plan. A changed link would break printed QR codes |
| 2026-12-23 | An administrator's plan override turns off buying and changing plans, not canceling | The terms say people can cancel anytime, and the override does not stop Stripe from charging |
| 2026-12-23 | An owner's own visits are not counted while they are signed in | For a new card most views were its owner checking it |
| 2026-12-23 | Saved contacts take the first and last name from the profile only where the card shows them | A name someone keeps off their card must not appear in the file |
| 2026-12-23 | The plan cannot be changed in the app while a payment is overdue. The overdue invoice comes first | Stripe's own page has the same rule |
| 2026-12-23 | Choosing another plan removes a pause that was scheduled on Stripe's page, as it already does for a cancellation | The pause would stop the new plan on the date chosen for the old one |
| 2026-12-23 | Pausing and switching plans are off in Stripe's customer portal | Ryan's direction. Stripe charges again by itself after a pause, and plan changes belong in the app |
| 2026-12-23 | The app does not collect sales tax | Ryan's direction |
| 2026-12-23 | Disabling a user cancels their Stripe subscription at once and voids unpaid invoices, without a refund. The account is disabled even when Stripe does not answer. The next webhook or the button on the user's page then cancels | Ryan's direction: payment stops when a user is disabled. Someone who has to be out must not stay in because Stripe is down |
| 2026-12-23 | A username that its owner changes stays reserved for them, up to 5 names, until they delete the account. After an administrator's change nobody can take the old name until it is released | Ryan's direction. Printed links and QR codes must not open a stranger's card. The limit stops one person from blocking many names |
| 2026-12-23 | The Privacy Policy names security records, support messages, and earlier usernames. The terms say that suspending an account ends its paid plan. Terms version 2026-12-23 | Ryan's direction. The policy has to say what the app stores |
| 2026-12-23 | The company logo, card moderation, and the About page from version 1 are built. Site settings in the admin portal move to later phases (issue #38) | Ryan's direction to follow the recommendation. The settings change rarely, and several of them are secrets that belong in Hostinger |
| 2026-12-23 | An administrator can disable one card. The owner is told by email and in the app and can still edit it, but only an administrator turns it on again. Visitors report a card with a form that sends an email. Reports are not stored in a table | The Acceptable Use page already said that a card can be disabled. One person reads the reports, so the inbox is enough. The owner does not see that the card was reported |
| 2026-12-23 | A logo is hidden together with the Company field. A logo with a transparent background gets a white or dark plate that is drawn into the picture | A logo names the company. Public cards are always dark, and many logos are dark too |
| 2026-12-23 | The website sends the same kind of security headers as the app, from `next.config.ts`. Its Strict-Transport-Security covers only getnerdcard.com, not every subdomain | Ryan's direction. Browsers keep that rule for two years, and the domain also has mail subdomains |
| 2026-12-23 | CI starts a MariaDB and runs the database tests on every pull request | Ryan's direction. Locking, one-time codes, and plan limits only show their faults on a real database |
| 2026-12-24 | Every page under `/admin` calls `adminPage()` first, and a test fails when one does not | A page has to protect itself. Next.js can render a page without its layout |
| 2026-12-24 | When an administrator changes an email address, the old address is told that it changed but not to what. Every open link is withdrawn, and an invited person gets a new one (issue #52) | The old address may belong to a stranger after a typing mistake |
