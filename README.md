# NerdCard

**Digital business cards. Website + web app for [getnerdcard.com](https://getnerdcard.com).**

NerdCard lets professionals create a polished digital business card and share it instantly by link, QR code, or NFC. People they meet can save the contact in one tap, with no app install. It is in the same category as Blinq, HiHello, and Popl, built with a network engineer's eye for reliability, security, and privacy.

> **Status: Phase 0 (Foundations).** No application code yet. This repository currently holds the project charter and repo scaffolding.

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

## Contributing and security

Work happens on feature branches with pull requests into `main`. Never commit secrets (tokens, passwords, `.env` files).

## License

Copyright (c) 2026 Ryan Huff. **All rights reserved.** NerdCard is proprietary for now.

> Note: the repository was created with an AGPL-3.0 `LICENSE` file. Licensing is pending an owner decision (see the decision log in the charter); until then, treat this project as all rights reserved.
