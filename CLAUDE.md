# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

AGENTS.md holds the hard rules, the repo map, and the checks. This file adds how to run things and how the parts fit together.

## Commands

Run from the repository root unless noted. `dev`, `lint`, `typecheck`, and `build` cover both apps; add `-w @nerdcard/app` or `-w @nerdcard/web` for one.

```bash
docker compose up -d                       # local MariaDB; then copy .env.example to apps/app/.env.local (DB_PASSWORD=nerdcard)
npm run dev:app                            # product on http://127.0.0.1:3001
npm run dev:web                            # marketing site on http://127.0.0.1:3000
npm test                                   # app unit tests, no database needed
```

Tests live in `apps/app`. From that folder:

```bash
node --import tsx --test tests/billing.test.ts                                      # one file
node --import tsx --test --test-name-pattern "first payment" tests/billing.test.ts  # one test
npx playwright test e2e/smoke.spec.ts --project=chromium                            # one browser spec, starts the dev server
TEST_DATABASE_URL=mysql://root:nerdcard@127.0.0.1:3306/nerdcard_test node --import tsx --test tests/db.test.ts
```

- `tests/db.test.ts` covers locking and one-time use, which only a real MySQL or MariaDB shows. CI runs it against MariaDB. Locally it is skipped without `TEST_DATABASE_URL`, so create the empty database and run it after any change to `lib/cards.ts`, `lib/rate-limit.ts`, `lib/tokens.ts`, `lib/second-factor.ts`, or billing.
- CI does not run the Playwright specs. Most of them open `/e2e/*`, preview pages that render components with fixed data and return 404 in production.
- Outside production, mail is printed to the server log when SMTP is not set. Confirmation links and sign-in codes are read from there.
- `typecheck` and `build` both write `.next`. Do not run them at the same time, or next to a dev server, in the same app.

## Architecture

**Two deployables, no shared imports.** Hostinger runs `npm install` and the build inside `apps/web` and `apps/app`. npm finds the workspace root from there, so the root `package-lock.json` decides which versions go live. Do not add a lockfile to an app. Nothing may import from outside its own app. `packages/brand` is the canonical copy of the tokens and legal text; edit it there, copy it into both apps, and `version:check` catches drift.

**Startup is the migration system.** `instrumentation.ts` and the first `getDb()` or `getPool()` both await `ensureStartup()` in `lib/startup-node.ts`, which takes a MySQL lock and runs migrations, reserved usernames, secrets, bootstrap accounts, and the card backfill. The deployed server has no `migrations/` folder, so a new migration needs both the `.sql` file and an identical entry in `lib/embedded-migrations.ts` (a test compares them). In production this also runs during the Hostinger build, before the new code serves traffic, so a migration must work with the old code still running. `data/username.json` reserves names: a new top-level route in `apps/app/app` must be added there, and a test checks it.

**`cards` is the source of truth for personas.** Older profile columns on `users` are a mirror of the default card, kept by `mirrorDefault()`. Read and write cards through `lib/cards.ts`. Anything that adds, pauses, deletes, or changes the default takes `lockOwner()` (a row lock on the user) inside its transaction, because plan limits are checked against a count. Change a username only through `swapUsername()` in `lib/accounts.ts`, which reserves the old one. The `nc_card` cookie only remembers which persona is being edited; a form that saves a persona sends its card id, so a second tab cannot redirect the save.

**Plan resolution.** `users.plan_override` (set by an admin) wins. Otherwise it is the higher of `subscriptions.comp_plan` and the Stripe plan while that is `active`, `trialing`, or `past_due`. When the limit drops, `applyLimit()` pauses the extras and it reactivates them when there is room again. Only a confirmed admin downgrade deletes personas.

**Billing copies Stripe's current state and never interprets an event.** A webhook only means "this customer changed". `syncSubscription()` in `lib/card-policy.ts` lists the customer's subscriptions, picks one, and saves it only if the row has not changed since it was read, then retries. Event order, duplicates, and abandoned checkouts therefore do not matter. Do not write plan fields from an event payload. `card-policy.ts` is pure and takes a store, `billing-store.ts` is the database and Stripe store, and `billing.ts` holds checkout, plan changes, and the portal. The billing page forces a sync when someone returns from payment, so a late webhook does not show the wrong plan. Disabling an account always succeeds and then calls `stopPayments()`. If Stripe does not confirm, the next webhook (`stopIfDisabled()`) or an admin cancels. Without Stripe env vars, billing turns itself off. New subscriptions use Stripe's flexible billing mode: the portal cancels with `cancel_at`, not `cancel_at_period_end` (use `isCanceling()`), and an interval change moves the billing date only when `billing_cycle_anchor` is sent.

**Sessions and MFA are our own code.** `proxy.ts` (Next.js used to call it middleware) sets the security headers and CSP and protects nothing. (The website sets its own in `apps/web/next.config.ts`. Anything it loads from another host has to be added there.) The check is `getSession()` in each page, action, and route. A layout is not enough, because Next.js renders the page even when the layout redirects. Every page under `app/admin` starts with `adminPage()`, and a test checks it. Server actions also call `assertSameOrigin()`. Failed attempts are counted per account as well as per IP, because the client controls `X-Forwarded-For`. One-time values (email links, backup codes, authenticator steps) are spent with a single conditional `UPDATE`, never read and then written.

**Status messages and logs.** A redirect shows a message with `withNotice()`, and only texts in `lib/notices.ts` are displayed, because the address is anyone's to write. A new `audit()` action needs a name in `lib/labels.ts`; a test checks it. Record card activity with `countVisit()`, not `recordEvent()`, so owners do not count themselves. Show database times with `<LocalTime>`.

**Server to client.** Pass client components only the fields they use. A whole `users` row given as a prop puts the password hash and the encrypted authenticator secret in the page source. React clears uncontrolled fields after a form action returns, so forms that can fail validation use `keepFields()` from `lib/keep-fields.ts`.
