# NerdCard

**Digital business cards. Website + web app for [getnerdcard.com](https://getnerdcard.com).**

NerdCard lets professionals create a polished digital business card and share it instantly by link, QR code, or NFC. People they meet can save the contact in one tap, with no app install. It is in the same category as Blinq, HiHello, and Popl, built with a network engineer's eye for reliability, security, and privacy.

The marketing site is `apps/web` (getnerdcard.com). The product is `apps/app` (app.getnerdcard.com). Public cards are `https://app.getnerdcard.com/<username>`.

## Docs

- [Project charter](docs/PROJECT_CHARTER.md): scope and decision log.
- [User guide](docs/USER_GUIDE.md): cards, personas, sharing, plans, and security for people who use NerdCard.
- [Admin guide](docs/ADMIN_GUIDE.md): the admin portal.
- [Deployment](docs/DEPLOYMENT.md): Hostinger settings, env vars, migrations, and bootstrap accounts.
- [Stripe setup](docs/STRIPE_SETUP.md): prices, keys, webhook, and customer portal.
- [Search](docs/SEO.md): page titles, keywords, and the steps outside the repo.
- [Payments and privacy](docs/COMPLIANCE.md) and [legal drafts](docs/LEGAL.md).

## Local development

Node.js 22 or newer and npm. The app needs MySQL or MariaDB (`docker compose up -d`, then copy [`.env.example`](.env.example) to `apps/app/.env.local`).

```bash
npm ci
npm run dev:web    # http://127.0.0.1:3000
npm run dev:app    # http://127.0.0.1:3001
npm run lint
npm run typecheck
npm test
npm run build      # next build --webpack in each app
```

Each app can also be installed from its own folder, which is what Hostinger does. npm still uses the lockfile at the root:

```bash
cd apps/app && npm install && npm run build && npm start
```

## Stack

Next.js (App Router), React, TypeScript, Tailwind CSS, Drizzle ORM, mysql2, and a custom session layer (Argon2id, database sessions, email or authenticator MFA). Builds use webpack because Hostinger blocks Turbopack workers.

## Bootstrap accounts

If `ADMIN_EMAIL` and `ADMIN_USERNAME` are set and no account uses either of them, startup creates that admin (verified email, no password) and emails a 72-hour set-password link once. Other admins do not matter for this.

If `ASSISTANT_EMAIL` is set, startup also creates the assistant account the same way. Username defaults to `grokbot`. Leave `ASSISTANT_EMAIL` empty to skip it. The role is `user` unless `ASSISTANT_ROLE=admin`. Email MFA is required. Details are in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Deployment

Hostinger Node.js 22. Root directory `apps/web` for the marketing site and `apps/app` for the product. Build command `build`, output `.next`, start `npm start`. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) before merging to `main`.

## Contributing and security

- [Contributing](CONTRIBUTING.md)
- [Security policy](SECURITY.md)
- [Changelog](CHANGELOG.md)

## License

Copyright (c) 2026 Ryan Huff. NerdCard is licensed under the GNU Affero General Public License v3.0 (AGPL-3.0). See [`LICENSE`](LICENSE).
