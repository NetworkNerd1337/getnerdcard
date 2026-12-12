# AGENTS.md

Rules for coding agents in this repository. Read it before you change anything. Hard rules use MUST and MUST NOT. If a task would break one, stop and ask. Do not look for a way around it.

This file is for agents, not for users. Do not link it from the docs.

## What NerdCard is

NerdCard is a digital business card product: the website at getnerdcard.com and the web app at app.getnerdcard.com. Scope, stack, and decisions are in [docs/PROJECT_CHARTER.md](docs/PROJECT_CHARTER.md), which is the source of truth.

Every change MUST keep these:

- `main` always builds. Hostinger deploys both sites from `main` on every push.
- The build script stays `next build --webpack`. Hostinger blocks Turbopack workers.
- No secrets, tokens, or credentials in the repo, in logs, or in CI output. Environment variables are set in hPanel and GitHub settings.
- The website and the app stay functionally distinct, even while they share a codebase.
- Direct dependencies are on `scripts/allowed-dependencies.json`. Adding one needs Ryan's approval in the issue.

## Repo map

```
apps/web/               marketing site (getnerdcard.com)
apps/app/               product app (app.getnerdcard.com)
packages/brand/         canonical tokens; each app keeps a copy
docs/PROJECT_CHARTER.md charter and decision log
docs/DEPLOYMENT.md      Hostinger settings, env, migrations
scripts/                version check, supply chain, brand token check
CHANGELOG.md            release notes. Pending work goes under ## Unreleased
.github/workflows/      ci.yml on PRs and main. release.yml on tags only
.github/                CODEOWNERS, dependabot.yml, issue and PR templates
```

## Setup and checks

Use Node 22 or later. Install with `npm ci`, not `npm install`. If a lockfile changes and you did not mean to change it, restore it with `git checkout -- package-lock.json`.

| Command | What it does |
| --- | --- |
| `npm run dev` | development server on localhost:3000 |
| `npm run lint` | ESLint |
| `npm run typecheck` | `next typegen`, then `tsc --noEmit` |
| `npm run build` | production build with webpack |
| `npm run version:check` | version, changelog, Markdown links |
| `npm run supply-chain` | Action SHA pins, no install hooks, allowed dependencies |

## Pull requests

Work on a branch and open a pull request. CI check **verify** must pass. Add a CHANGELOG Unreleased entry, and do not bump the version. Log decisions in the charter decision log (in both `docs/PROJECT_CHARTER.md` and the copy the owner keeps).
