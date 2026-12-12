# NerdCard

**Digital business cards. Website + web app for [getnerdcard.com](https://getnerdcard.com).**

NerdCard lets professionals create a polished digital business card and share it instantly by link, QR code, or NFC. People they meet can save the contact in one tap, with no app install. It is in the same category as Blinq, HiHello, and Popl, built with a network engineer's eye for reliability, security, and privacy.

> **Status: Phase 0 (Foundations).** The repository now contains a minimal Next.js app that serves a "coming soon" home page, ready to deploy on Hostinger.

## Two experiences, one project

| | Website | Web app (NerdCard) |
|---|---|---|
| Audience | Prospects, the public, search engines | Card owners, admins, and card viewers |
| Job | Explain, build trust, convert, support | Create, share, and manage cards; analytics; admin portal |
| Routes | `getnerdcard.com/*` | `getnerdcard.com/app/*`, public cards at `getnerdcard.com/c/<handle>` |

They may share one codebase and one deployment, but they serve different jobs and feel different to the user.

## Docs

- [Project charter](docs/PROJECT_CHARTER.md): scope, stack direction, roadmap, risks, and decision log (source of truth).

## Roadmap

| Phase | Name |
|---|---|
| 0 | Foundations (current) |
| 1 | Design and architecture |
| 2 | Marketing website |
| 3 | Core app MVP |
| 4 | Analytics and admin |
| 5 | Hardening and launch |
| 6+ | Growth |

See the charter for details.

## Local development

Requirements: Node.js 20.9 or newer (Node 20 LTS or 22 LTS recommended) and npm.

```bash
npm ci          # install exact dependencies from package-lock.json
npm run dev     # development server at http://localhost:3000
npm run lint    # ESLint
npm run typecheck  # next typegen + tsc --noEmit
npm run build   # production build (output in .next/)
npm run start   # serve the production build (honors the PORT environment variable)
```

Stack: Next.js (App Router), TypeScript, Tailwind CSS, ESLint.

Project layout:

```
app/
  layout.tsx    Root layout, metadata, theme
  page.tsx      Website home (currently the "coming soon" page)
  icon.svg      Favicon
  globals.css   Tailwind CSS and global styles
public/         Static assets
docs/           Project charter and documentation
```

Planned routes (not built yet): the NerdCard web app under `/app/*` and public cards at `/c/<handle>`.

## Deployment (Hostinger Web App from main)

The site is deployed as a Hostinger Node.js Web App that builds from the GitHub repository `NetworkNerd1337/getnerdcard`, branch `main`.

| Setting | Value |
|---|---|
| Framework | Next.js |
| Node.js version | 20.x or 22.x (Node 20.9+ required by Next.js 16) |
| Install / build command | `npm ci && npm run build` (or `npm run build` after install) |
| Start command | `npm run start` |
| Output directory | `.next` |
| Branch | `main` |

Pushes to `main` are picked up by Hostinger and redeployed. Never commit secrets; set any environment variables in hPanel.

## Contributing and security

Work happens on feature branches with pull requests into `main`. CI (lint, typecheck, build on Node 22 and 24) must pass. Never commit secrets (tokens, passwords, `.env` files).

- [Contributing](CONTRIBUTING.md)
- [Security policy](SECURITY.md)
- [Changelog](CHANGELOG.md)

## License

Copyright (c) 2026 Ryan Huff. NerdCard is licensed under the GNU Affero General Public License v3.0 (AGPL-3.0). See [`LICENSE`](LICENSE).
