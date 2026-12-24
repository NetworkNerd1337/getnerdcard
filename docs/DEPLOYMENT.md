# Deployment

NerdCard is an npm workspaces monorepo. Hostinger runs each site as its own Node.js Web App, with the root directory set to that app. Do not point either Web App at the repository root after this layout ships: the root `package.json` does not start a Next.js server.

`main` deploys on every push. Merge only after both Web Apps use the settings below.

## Hostinger settings

Both apps use Node.js 22, npm, output directory `.next`, and the build script `build` (`next build --webpack`). Hostinger runs `npm install`, then `npm run build`, then `npm start`. It cannot take a custom build command, so the webpack flag lives in each app's `build` script.

| | getnerdcard.com | app.getnerdcard.com |
|---|---|---|
| Root directory | `apps/web` | `apps/app` |
| Framework | Next.js | Next.js |
| Node.js | 22 | 22 |
| Package manager | npm | npm |
| Build command | `build` | `build` |
| Output directory | `.next` | `.next` |
| Start | `next start` (Hostinger's Next.js preset) | `next start` (Hostinger's Next.js preset) |
| Entry file | ignored for Next.js | ignored for Next.js |

`npm install` inside `apps/web` or `apps/app` works with only that folder present. Neither app may import a file outside its own directory, so that each one builds without the rest of the repository. Shared legal text is copied to `apps/app/lib/legal.ts` and `apps/web/lib/legal.ts`. `npm run version:check` fails if either copy drifts from `packages/brand/legal.ts`. Each app lists its own dependencies, including the packages required at build time. A production install (`NODE_ENV=production`) still installs Tailwind, Postcss, TypeScript, and the React type packages, because those are `dependencies`, not `devDependencies`. ESLint and Playwright stay in `devDependencies`; Hostinger does not need them to build.

### Which versions go live

Hostinger clones the whole repository and runs `npm install` inside the app's folder. npm finds the workspace root above it and installs the versions in the `package-lock.json` at the root, the same ones that CI installs with `npm ci` and tests. Do not add a lockfile to `apps/web` or `apps/app`. npm ignores it there.

`npm install` does not stop when `package.json` and the lockfile disagree, but `npm ci` does. CI therefore has to pass before a merge.

To check a deployment, compare the line `added … packages, and audited … packages` in its build log with the same command in a fresh clone of that commit, on Linux and with the same npm version:

```bash
cd apps/app && npm install
```

## Migrations

Hostinger's Next.js preset starts the server with `next start` and ships the webpack output under `.next` plus `node_modules`. It does not ship `scripts/`, `migrations/`, or `data/`, and it does not run the `package.json` `start` script. Migrations and bootstrap are compiled into the server bundle (`lib/startup-node.ts`, with the SQL embedded from `migrations/*.sql`). `instrumentation.ts` calls that module on the Node.js runtime. `getDb()` and `getPool()` also await the same memoized startup, so the first query still migrates if instrumentation did not. A MySQL `GET_LOCK('nerdcard_startup')` advisory lock keeps concurrent workers from applying the same migration together. Applied ids are recorded in `schema_migrations`. Running startup again is safe. `register()` logs a failure and does not throw.

`scripts/prepare.mjs` runs that same module for local `npm run dev` and `npm start` (via `tsx`). Production does not depend on it.

The startup path creates the admin and assistant bootstrap accounts when their env vars are set. A successful boot logs `startup complete`. It does not log recipients, tokens, or links.

## Environment variables

Set these on the **app** Web App (`apps/app`). The marketing site only needs `NEXT_PUBLIC_APP_URL` (default `https://app.getnerdcard.com`).

| Variable | Purpose |
|---|---|
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | MySQL or MariaDB. `DB_PORT` defaults to 3306. |
| `DATABASE_URL` | Optional `mysql://` URL. When set, it is used instead of the `DB_*` variables. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD` | Hostinger SMTP. Typical values: `smtp.hostinger.com`, `465`, `true`. |
| `MAIL_FROM` | Default `NerdCard <noreply@getnerdcard.com>`. |
| `APP_URL` | Public app origin, `https://app.getnerdcard.com`. |
| `ADMIN_USERNAME`, `ADMIN_EMAIL` | First admin (`networknerd1337`, `ryan@networknerd1337.com`). Created once, when no account uses either value. `ADMIN_EMAIL` also receives the support form and reports about cards. |
| `ASSISTANT_USERNAME` | Defaults to `grokbot` when unset. |
| `ASSISTANT_EMAIL` | No default. The account is skipped when this is empty. Use a mailbox that you control, because its sign-in codes go there. |
| `ASSISTANT_ROLE` | `user` (default) or `admin`. |
| `AUTH_SECRET`, `DATA_ENCRYPTION_KEY` | At least 32 characters each. |
| `STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET` | Stripe API keys. Empty means purchases show “Coming soon”. See [STRIPE_SETUP.md](STRIPE_SETUP.md). |
| `STRIPE_PRICE_PRO_MONTHLY`, `STRIPE_PRICE_PRO_YEARLY`, `STRIPE_PRICE_ULTRA_MONTHLY`, `STRIPE_PRICE_ULTRA_YEARLY` | Stripe Price ids. Amounts are read from Stripe. Fallbacks if Stripe is silent: Pro $4.99/month or $49/year, Pro Ultra $8.99/month or $89/year. |
| `PLAN_PRO_CARD_LIMIT`, `PLAN_ULTRA_CARD_LIMIT` | Optional. Default 5 and 10 cards total. Free is 1. |
| `NERDCARD_DATA_DIR` | Optional directory **outside** the app folder for generated secrets. |

When SMTP is not configured, startup logs only that the bootstrap email was not sent. It does not print the recipient, the link, or the token. The invite goes out on the first start that has SMTP. Until then, **Forgot password** prints a link in the log of a development server. The running app, and only when `NODE_ENV` is not `production`, prints the message text so a local developer can follow a confirmation link. Production never prints message bodies, codes, or links. A missing SMTP setup in production fails the send.

### Secrets trade-off

Set `AUTH_SECRET` and `DATA_ENCRYPTION_KEY` in hPanel. They pepper session tokens and encrypt TOTP secrets. If they are missing, startup generates them and stores them in `NERDCARD_DATA_DIR` when that path is set, otherwise in the `app_secrets` table.

A database copy then includes the keys, so a dump can decrypt TOTP secrets and forge session hashes. A file outside the deploy directory survives a redeploy without sitting in the database, but only if that path is actually persistent on the host. The database fallback is what lets the app boot with no extra disk. Prefer the env vars.

### Bootstrap accounts

On startup, if no account uses that email or username and both `ADMIN_EMAIL` and `ADMIN_USERNAME` are set, the app creates that admin with a verified email and **no password**, then emails one 72-hour set-password link. Later restarts do not send it again. Forgot password sends a new link.

If `ASSISTANT_EMAIL` is set, the same thing happens for the assistant. The username defaults to `grokbot`. The role is a normal user unless `ASSISTANT_ROLE=admin`. Email MFA is turned on and required, so after the password step a sign-in code is emailed to that inbox. There is no TOTP secret and the account cannot turn MFA off. The creation is written to the audit log as `bootstrap_account`. An admin can see the bootstrap label in the user list and can disable the account. Plus-addressing (`name+tag@host`) is accepted for every email field; the assistant mailbox itself has no plus tag.

No default passwords are created.

## Local database

```bash
docker compose up -d
```

Or use any MySQL or MariaDB and point `DB_*` at it. Copy `.env.example` to `apps/app/.env.local`.

```bash
npm ci
npm run dev:app   # http://127.0.0.1:3001
npm run dev:web   # http://127.0.0.1:3000
```

The tests in `apps/app/tests/db.test.ts` need a real database. CI starts a MariaDB for them. On your computer they are skipped unless you give them an empty database with `test` in its name. They create the tables themselves.

```bash
docker compose exec db mariadb -uroot -pnerdcard -e "CREATE DATABASE IF NOT EXISTS nerdcard_test"
cd apps/app
TEST_DATABASE_URL=mysql://root:nerdcard@127.0.0.1:3306/nerdcard_test node --import tsx --test tests/db.test.ts
```
