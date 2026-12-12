# Changelog

Release notes for GitHub Releases. The heading for a release is `## X.Y.Z - YYYY-MM-DD` and has to match the `package.json` version. `npm run version:check` enforces that. The `vX.Y.Z` tag publishes the GitHub Release, and the notes are the section under that heading.

`## Unreleased` is everything that is on `main` but not in a numbered release yet. When the list is empty, the section is `_No unreleased items._`.

## Unreleased

- **Added:** Repository workflow: CI (lint, typecheck, build on Node 22 and 24), release workflow, issue and pull request templates, CODEOWNERS, Dependabot, supply-chain checks, and contributing and security docs.
- **Added:** `typecheck`, `version:check`, and `supply-chain` npm scripts.

## 0.1.0 - 2026-12-12

- **Added:** Minimal Next.js app with the NerdCard coming-soon home page, deployed to getnerdcard.com and app.getnerdcard.com on Hostinger.
