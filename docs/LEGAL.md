# Legal drafts

**Template. Have a lawyer review this before you rely on it.** This banner is not rendered on getnerdcard.com or app.getnerdcard.com.

The public pages are the Privacy Policy, Terms of Service, Cookie notice, and Acceptable Use text in `packages/brand/legal.ts`, copied to `apps/app/lib/legal.ts` and `apps/web/lib/legal.ts`. Both sites render their own copy. `npm run version:check` fails if a copy drifts. Change `SUPPORT_EMAIL` there to replace `support@getnerdcard.com` everywhere those pages mention it.

Effective date on the public pages: December 23, 2026. Sign-up stores terms version `2026-12-23`. A new version does not ask existing users to accept again.

## Privacy Policy

**Template. Have a lawyer review this before you rely on it.**

Operator: Ryan Huff (NetworkNerd1337). No street address. Contact support@getnerdcard.com.

Covers account data and earlier usernames, security records (IP address and browser of sign-ins and account changes, kept after deletion), support messages, reports about a card, card content the user publishes, hashed card-view analytics, and the fact that Stripe processes payments. Subprocessors: Hostinger (hosting and email), Stripe (payments). GDPR/CCPA access, export, and deletion, with a pointer to Privacy & data in the app. No sale of personal information. Not for children under 16.

## Terms of Service

**Template. Have a lawyer review this before you rely on it.**

Free is one card. Pro is up to five. Pro Ultra is up to ten unless the caps change. Paid plans auto-renew at the price shown at checkout. Cancel anytime in Plans & billing or the Stripe customer portal. Cancellation takes effect at period end. No prorated refunds for a partial period except where the law requires one. Price changes get 30 days’ notice. A downgrade pauses extra cards and does not delete them. Suspending an account cancels its paid plan at once.

## Cookie notice

**Template. Have a lawyer review this before you rely on it.**

Essential cookies only: session, sign-in challenge, selected persona, and theme. Stripe may set cookies inside its payment frame. No advertising cookies.

## Acceptable use

**Template. Have a lawyer review this before you rely on it.**

No illegal use, phishing, spam, impersonation, malware, or harassment. No accounts for anyone under 16.
