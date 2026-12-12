# Security policy

NerdCard handles personal contact details and account credentials. Report a vulnerability in private. Do not open a public issue, and do not send real credentials.

## Supported versions

NerdCard is in pre-release development (Phase 0 and 1, see [the charter](docs/PROJECT_CHARTER.md)). Only the code on `main` is supported, and it is what getnerdcard.com and app.getnerdcard.com deploy. Once numbered releases start, this file will list the supported line.

| Version | Supported |
| --- | --- |
| `main` | Yes |
| Anything else | No |

## How to report

Use GitHub private vulnerability reporting. Open the Security tab of this repository, then choose **Report a vulnerability**. Do not open a public issue for a security report.

The maintainer turns private vulnerability reporting on in the repository settings. This file is the policy those reports follow.

## What to include

- The URL or area (website, web app, build) and the commit if you know it.
- What you expected, what happened, and the steps that show it.
- The smallest request or page that demonstrates it. Remove tokens, passwords, and personal data you do not want the maintainer to see.

Never send a real password, API token, or session cookie. A redacted excerpt is enough.

## Response

This is a single-maintainer project. A report is read and answered on a best-effort basis. There is no promised response time.

## Repository supply chain

- Actions in `.github/workflows` are pinned to a full commit SHA, with the version in a comment. `node scripts/check-supply-chain.mjs` fails CI when one is not.
- `package.json` may not add `preinstall`, `install`, or `postinstall` scripts, and direct dependencies must be on `scripts/allowed-dependencies.json` with a permissive license.
- Each workflow starts with `contents: read`. Checkout steps do not persist credentials.
- `.github/CODEOWNERS` names the maintainer for `.github/` and package manifests, and the ruleset on `main` requires that review.
- Secret scanning with push protection, Dependabot alerts, and CodeQL are on.
