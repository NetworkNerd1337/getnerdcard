# Contributing to NerdCard

NerdCard is a single-maintainer project. The charter ([docs/PROJECT_CHARTER.md](docs/PROJECT_CHARTER.md)) is the source of truth for scope and decisions. Read it first.

## Before you start

- Bugs and features start as an issue, using the issue templates. Questions go in Discussions.
- Adding or changing a dependency needs approval in the issue first. Direct dependencies are on `scripts/allowed-dependencies.json`.
- Security problems go through [SECURITY.md](SECURITY.md), never a public issue.

## Setup

Use Node 22 (what Hostinger runs) or newer, and npm.

```bash
npm ci
npm run dev:web
npm run dev:app
```

The app needs MySQL or MariaDB. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Checks

CI runs these on Node 22 and 24 for every pull request and every push to `main`. Run them before you push.

| Command | What it does |
| --- | --- |
| `npm run lint` | ESLint with eslint-config-next |
| `npm run typecheck` | `next typegen`, then `tsc --noEmit` |
| `npm run build` | `next build --webpack`, the same build Hostinger runs |
| `npm run version:check` | package.json version, CHANGELOG, and Markdown links |
| `npm run supply-chain` | Action SHA pins, no install hooks, allowed dependencies |

The build uses webpack on purpose. Hostinger's build servers block the worker process that Turbopack needs, so do not change `next build --webpack`.

## Pull requests

1. Branch from `main`: `feat/...`, `fix/...`, `docs/...`, or `chore/...`.
2. Keep the change small and focused. Update docs, and the charter decision log when a decision changes.
3. Add an entry under `## Unreleased` in [CHANGELOG.md](CHANGELOG.md). Do not bump the version.
4. Open a pull request and fill in the template. The **verify** check must pass.
5. The ruleset on `main` requires a pull request, a code-owner review, and a squash merge.

**Hostinger deploys both getnerdcard.com and app.getnerdcard.com from `main` on every push, so `main` must always build.**

## Releases

A maintainer bumps the version in `package.json`, moves the Unreleased notes under a new `## X.Y.Z - YYYY-MM-DD` heading in the changelog, merges, then pushes the tag `vX.Y.Z`. The Release workflow checks that the tag matches `package.json` and publishes a GitHub Release from the changelog section. Tags do not deploy; deploys come from `main`.

## License

By contributing you agree your work is licensed under [AGPL-3.0](LICENSE).
