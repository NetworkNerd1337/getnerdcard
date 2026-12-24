# Changelog

Release notes for GitHub Releases. The heading for a release is `## X.Y.Z - YYYY-MM-DD` and has to match the `package.json` version. `npm run version:check` enforces that. The `vX.Y.Z` tag publishes the GitHub Release, and the notes are the section under that heading.

`## Unreleased` is everything that is on `main` but not in a numbered release yet. When the list is empty, the section is `_No unreleased items._`.

## Unreleased

- **Fixed:** The deployment guide says that Hostinger installs the versions in the root lockfile, and how to check it in a build log.
- **Fixed:** The admin portal says when a user does not exist, instead of talking about a card. Security no longer offers email codes when they are already on. (#57)
- **Fixed:** The not-found page keeps the light theme. (#59)
- **Fixed:** When an administrator changes an email address, links that were sent to the old address stop working, both addresses get a message, and someone without a password gets a new link. The audit log says that the address or the username changed. (#52)
- **Fixed:** Two administrators can no longer remove each other in the same moment and leave none. (#51)
- **Fixed:** User search in the admin portal finds addresses with an underscore, says how many people match, and does not offer an empty next page. (#50)
- **Added:** A user's page in the admin portal shows the state of the account, and the audit log can show one person. The overview names administrators without two-factor authentication. Deleting is last on the page. (#53)
- **Fixed:** Login on the start page of the app works before the page has finished loading. (#55)
- **Changed:** `middleware.ts` of the app is `proxy.ts`, the name that Next.js 16 uses. (#54)
- **Security:** Every page of the admin portal checks the administrator role itself, not only their shared layout. A test covers new pages.
- **Security:** Next.js 16.5.2 and Nodemailer 10.6.7, which fix security problems in the framework and in reading email addresses. Also mysql2 3.27.0 and newer Stripe browser packages. (#20, #21)
- **Changed:** Disabling a user cancels their paid subscription in Stripe right away, without a refund, and voids an overdue invoice. If Stripe does not answer, the account is disabled anyway, and the admin portal shows who may still be charged.
- **Changed:** The old name stays reserved when a username changes, so shared links and QR codes never open a stranger's card. The person can go back to it. Up to 5 names are kept for one person.
- **Changed:** The Privacy Policy lists security records, support messages, and earlier usernames. The terms say that suspending an account ends its paid plan. Both take effect on December 23, 2026. (#39)
- **Changed:** The Stripe guide keeps pausing and switching plans off in the customer portal.
- **Fixed:** After a user is disabled or enabled, the edit form in the admin portal shows the new status. Before, the next save quietly undid the change.
- **Added:** A company logo on the card. A logo with a transparent background gets a white or a dark plate, so it can be read on the dark card. (#38)
- **Added:** Every public card has a Report this card link. An administrator can disable one card and leave the account alone. The owner is told by email and in the app. (#38)
- **Added:** An About page on the website. (#38)
- **Security:** The website sends security headers, as the app already does: a Content-Security-Policy, HTTPS only, no framing, and no camera, microphone, or location.
- **Changed:** CI runs the database tests against MariaDB. Before, they were skipped there.
- **Fixed:** `npm run dev:web` reloads the page after a change when it is open on 127.0.0.1.
- **Added:** Personas can be renamed and deleted in Profile settings. The link stays the same after a rename. (#27)
- **Added:** An account's email address can be changed on the Security page. The new address has to be confirmed first, and Stripe gets the new address too. (#26)
- **Added:** A [user guide](docs/USER_GUIDE.md), an [admin guide](docs/ADMIN_GUIDE.md), and answers to common questions under Help & support. (#37)
- **Changed:** Plans & billing says how many personas each plan includes, which plan you have, and where to cancel. A paid subscription can be canceled there even when an administrator has set the plan. (#30)
- **Changed:** Saved contacts include the photo and social links, and use the first and last name from the profile. (#34)
- **Changed:** Analytics names the personas it counts and can show one of them. The security log, sessions, and the admin audit log use plain words and local times. (#31)
- **Changed:** An owner's own visits, saves, and taps are not counted while they are signed in. (#36)
- **Changed:** In the admin portal, the form for reserved names is at the top, releasing a name is in the audit log, the log can be searched by part of a code and has pages, and the two plan settings are explained. (#32)
- **Fixed:** Public cards are readable in the light theme. (#23)
- **Fixed:** A reply to a support message goes to the person who wrote it. (#24)
- **Fixed:** An admin invite that could not be sent for lack of SMTP settings is not recorded as sent. (#25)
- **Fixed:** Copy link and Share say what happened, also when the browser blocks the clipboard. (#28)
- **Fixed:** The dashboard does not link to a hidden card, and a paused persona's form is read-only. (#29)
- **Fixed:** Fields on the Security page and in the admin portal have labels, and their messages are announced. Public cards have a main heading. (#33)
- **Fixed:** A long persona name does not make the dashboard scroll sideways on a phone. (#40)
- **Fixed:** The payment form closes after a payment, and an old error goes away with the next try. A form in an outdated tab says that it is out of date. (#42)
- **Fixed:** Plans & billing shows a pause made on Stripe's page, with the date it ends and the next charge. Choosing another plan removes a scheduled pause. (#43)
- **Fixed:** Plans & billing names the card that is charged, says where to pay an overdue invoice, and no longer promises access after a plan has ended. (#44)
- **Changed:** An overdue payment has to be paid before the plan can be changed, the same as on Stripe's page.
- **Added:** The Stripe setup guide says which portal and failed-payment settings to use, and how to test payments.
- **Fixed:** Smaller texts that did not match the app, and a doubled full stop in link previews. (#35)
- **Security:** Status messages on a page come from a fixed list and not from the address.
- **Security:** The profile page and the admin user page no longer send the account's password hash and encrypted authenticator secret to the browser. Both forms now get only the fields they show.
- **Security:** Sign-in codes are limited per account, and a code request ends after 5 wrong codes. Before, the limit followed the IP address in a header the visitor can set, so the 6-digit code could be guessed. Password attempts are counted before the password is checked.
- **Security:** Sign-in no longer follows a `next` address that hides another site behind a tab or line break. The sign-up form gives the same answer whether or not an email has an account. Email links and backup codes work once, even when used twice at the same moment. Replacing an authenticator asks for a current code or a backup code, the same as turning it off.
- **Security:** `/api/track` stores only taps on links the card shows. Photos of disabled, paused, and hidden cards are no longer public.
- **Fixed:** Billing copies the current state from Stripe instead of trusting the order of webhook events. A declined first payment no longer gives a paid plan, an abandoned checkout no longer removes one, a late event no longer undoes one, and subscribing again after canceling opens a new subscription. The "subscription has started" email goes out once, after the first payment.
- **Changed:** Changing between paid plans charges the difference right away, and a declined card leaves the old plan as it was. Before, the difference waited for the next invoice, so a yearly plan could run up to a year unpaid.
- **Fixed:** A cancellation made in the Stripe portal shows on the billing page, and choosing the same plan removes it. Changing the plan choice before paying loads a new payment form.
- **Fixed:** Deleting an account, by its owner or an admin, cancels its Stripe subscription first. If Stripe cannot be reached the account stays, so nobody is billed for an account that is gone.
- **Fixed:** Paused personas come back when a plan has room for them again, as the terms say. Creating personas at the same moment can no longer pass the plan limit.
- **Fixed:** Rate limits no longer fail with a database deadlock when many first attempts arrive together. The app keeps one database pool per server process.
- **Fixed:** Saving a profile writes to the persona on screen, even when another tab switched to a different one. Forms keep what was typed when a save is refused. An email or username that is already taken shows a message instead of the error page.
- **Security:** Signing up again with an email that was never confirmed keeps neither password. The inbox gets a link to choose one, so a stranger who typed the same address cannot get into the account. Before, the second password was dropped without a word.
- **Fixed:** Both resend buttons on the sign-in form work, and email-change links survive the sign-in page.
- **Fixed:** An admin's edit of a display name reaches the public card. Admin user pages keep their filters.
- **Fixed:** Card accent colors show on the card. Choosing a second photo replaces the first in the editor. Taps are counted for the persona that was tapped. The data export includes every persona, photo, and analytics total.
- **Fixed:** vCards keep their format with line breaks, addresses, custom phone labels, and web addresses that contain punctuation.
- **Fixed:** Mail server problems no longer stop startup or show the error page after a change was saved.
- **Changed:** `acceptable-use`, `e2e`, `opengraph-image`, and `twitter-image` are reserved usernames.
- **Added:** `CLAUDE.md`, regression tests for the fixes above, and `tests/db.test.ts`, which runs against a real database when `TEST_DATABASE_URL` is set.
- **Fixed:** The app home page shows the NerdCard character again. A signed-in visitor to / is sent to /dashboard.
- **Changed:** The dashboard header identity and a Dashboard item in the sidebar and mobile menu link back to /dashboard. My cards is no longer a second name for that page.
- **Added:** Admins can set a user's subscription to Standard, Pro, or Pro Ultra. Standard follows Stripe or Free. Pro and Pro Ultra override the plan without changing Stripe. Dropping below the real allowance deletes the newest extra personas after a confirmation, and always keeps the default.
- **Changed:** The app home page is a sign-in door, not a second sales site. Private routes send noindex. Public cards stay out of search until an owner can opt in, and shared links still preview the card.
- **Added:** Search metadata, structured data, and a keyword map for the getnerdcard.com marketing site. Titles, descriptions, and FAQ answers match the product. `docs/SEO.md` lists the steps that stay outside the repo. Organization `sameAs` and the footer include NetworkNerd on GitHub, LinkedIn, X, Mastodon, and networknerd1337.com. Twitter cards name @networknerd1337.
- **Added:** The marketing site at getnerdcard.com replaces the coming-soon page. Home, features, and pricing use the app's navy and cyan theme, and the sign-up and log-in links go to the app.
- **Fixed:** App screens use one type scale, solid dialogs, and buttons whose label contrast meets AA. The dashboard sidebar starts at 960px so a laptop near 1000px wide keeps the full menu. Phone headers no longer show a desktop Menu button, fields stay 16px for the on-screen keyboard, and empty, loading, and error states use the same panel.
- **Added:** Repository workflow: CI (lint, typecheck, build on Node 22 and 24), release workflow, issue and pull request templates, CODEOWNERS, Dependabot, supply-chain checks, and contributing and security docs.
- **Added:** `typecheck`, `version:check`, and `supply-chain` npm scripts.
- **Added:** npm workspaces monorepo with `apps/web` (getnerdcard.com) and `apps/app` (app.getnerdcard.com), Drizzle and mysql2, account security (Argon2id, email verification, sessions, email or authenticator MFA), public cards, and an admin portal.
- **Added:** Startup migrations, an admin bootstrap account, and an assistant bootstrap account (`ASSISTANT_EMAIL`, default username `grokbot`, email MFA required).
- **Changed:** Tailwind CSS and `@tailwindcss/postcss` 4.3.5. ESLint 10. TypeScript pinned at 6.0.3 because `eslint-config-next` does not accept TypeScript 7. Build tools are dependencies so a production `npm install` can still build.
- **Fixed:** One-time codes and backup codes use `crypto.randomInt` so the draw is uniform. Startup logs no longer include tokens, links, or account names.
- **Fixed:** Migrations and bootstrap run from Next.js `instrumentation.ts` because Hostinger starts `next start` directly. Unknown public usernames return 404. Database failures log a code only.
- **Fixed:** Migrations and bootstrap are compiled into the server bundle. Hostinger does not ship `scripts/` or files copied in after the webpack build, so startup no longer reads those paths.
- **Fixed:** Dashboard navigation is a persistent sidebar on large screens and a labeled Menu button plus drawer on smaller screens. The drawer is portaled out of the blurred header.
- **Fixed:** The header Login dialog is rendered on `document.body`. Safari was clipping it because `backdrop-filter` on the header became the positioning box for the fixed overlay.
- **Removed:** The contact form section from the app landing page. Help still has the form, and card vCard downloads are unchanged.
- **Fixed:** A Stripe customer or subscription id from the other mode (test vs live) is cleared and the plan returns to Free, then checkout creates a new customer. The dashboard no longer keeps showing Pro for a missing Stripe subscription.
- **Fixed:** Each app carries its own copy of the legal text. Hostinger builds `apps/app` and `apps/web` with only that folder present, so imports of `packages/brand` failed.
- **Added:** Freemium cards. Free includes 1 persona, Pro up to 5, Pro Ultra up to 10. Stripe Payment Element checkout, Customer Portal, and webhooks. The public username shows the default card. Extra cards pause instead of being deleted when a plan ends. Privacy, terms, cookies, and acceptable use are on both sites.

## 0.1.0 - 2026-12-12

- **Added:** Minimal Next.js app with the NerdCard coming-soon home page, deployed to getnerdcard.com and app.getnerdcard.com on Hostinger.
