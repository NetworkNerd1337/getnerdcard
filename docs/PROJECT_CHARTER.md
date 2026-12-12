# NerdCard Project Charter

**Project:** NerdCard, a digital business card web app, plus the getnerdcard.com marketing website
**Owner / Sponsor:** Ryan Huff (NetworkNerd)
**Charter version:** 1.0, drafted December 12, 2026
**Status:** Phase 0, Foundations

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
| Suggested routes | `getnerdcard.com/*` | `getnerdcard.com/app/*`, public cards at `getnerdcard.com/c/<handle>` (or an `app.` subdomain later) |

### 3.2 In scope for v1 (MVP)

1. Account sign-up and sign-in (email + password to start; Google/Microsoft sign-in later).
2. Card editor: name, title, company, photo, logo, brand colors, phone, email, website, address, social links, short bio.
3. Public card page per card, mobile-first, fast, no app required to view.
4. Sharing: unique link, QR code (downloadable), and "Save contact" that downloads a vCard (.vcf).
5. Basic analytics: card views, link taps, contact saves.
6. Owner dashboard to manage one or more cards.
7. Admin portal (for Ryan): users, cards, abuse/moderation, site settings.
8. Marketing website with core pages, SEO basics, and a support/contact form.
9. HTTPS everywhere, on getnerdcard.com, hosted on Hostinger.

### 3.3 Later phases (not v1)

- Lead capture ("share your info back" form) and a contacts list with CSV export.
- Apple Wallet and Google Wallet passes.
- NFC card/tag ordering and programming guidance.
- Email signature generator and virtual meeting backgrounds with QR.
- Teams/company plans with centrally managed branding.
- Paid tiers and billing (e.g., Stripe).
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

## 6. Proposed technical direction (to confirm in Phase 1)

- **Framework:** Next.js (React + TypeScript), one app serving both the website and the web app, since Hostinger supports Node.js apps. Fallback if the plan only supports static/PHP hosting: Laravel (PHP) or a static site plus a lightweight PHP API.
- **Database:** MySQL/MariaDB on Hostinger, accessed through an ORM (e.g., Prisma).
- **Auth:** Auth.js (NextAuth) or similar, with secure password hashing and session handling.
- **Styling:** Tailwind CSS with a NerdCard design system.
- **Deploys:** GitHub to Hostinger auto-deploy from the `main` branch; work happens on feature branches with pull requests.
- **Assets:** Uploaded photos/logos stored on the host to start, object storage later if needed.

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
