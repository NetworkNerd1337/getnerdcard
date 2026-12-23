# Payments and privacy compliance

**Template. Have a lawyer review this before you rely on it.** This note is not shown on the public site.

## PCI DSS

NerdCard is intended to stay in **PCI DSS SAQ A** scope.

- Shoppers type card data only inside Stripe’s Payment Element iframe.
- The browser loads Stripe.js from `https://js.stripe.com` via the official `@stripe/stripe-js` loader. The app does not vendor, bundle, or self-host `stripe.js`.
- The Content-Security-Policy allows scripts and frames from `js.stripe.com`, connections to `api.stripe.com`, and frames from `hooks.stripe.com`.
- Our servers never receive, store, log, or transmit the PAN, CVC, or track data.
- The database stores Stripe customer, subscription, and price ids, plus status, period end, and whether the subscription cancels at period end.
- Brand, last four, and expiry are requested from Stripe when the billing page renders. They are not written to MySQL.

Once a year, the operator (Ryan Huff / NetworkNerd1337) should complete the SAQ A self-assessment in the Stripe Dashboard (or with the acquiring bank) and keep the completed form with the business records. This repository does not store that form.

## Data retention and deletion

- Account, card content, and analytics stay until the person deletes the account from Privacy & data, or asks `support@getnerdcard.com`.
- Deleting the account cancels its Stripe subscription, then removes the user row. Cards, images, sessions, earlier usernames, and the subscription row are removed with it (foreign keys cascade).
- The security log (`audit_events`) keeps the IP address and browser of sign-ins and account changes, also after the account is deleted.
- Deleting or disabling an account also voids its unpaid Stripe invoices, so an overdue payment is not tried again.
- Stripe keeps its own payment records under Stripe’s policy. Canceling a subscription in the app does not delete the Stripe customer. Ask support if you also want the Stripe customer removed.
- Pausing extra cards on a downgrade does not delete them.
- Webhook event ids are kept so a repeated Stripe delivery is not applied twice. They do not contain card numbers.
