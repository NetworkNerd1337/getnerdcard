# Admin guide

For people with the **Admin** role. The portal is at `app.getnerdcard.com/admin`, and **Admin portal** in the dashboard menu leads there. Everything in the [user guide](USER_GUIDE.md) applies to an admin's own card too.

## Get an admin account

- **The first admin** is created when the app starts with `ADMIN_EMAIL` and `ADMIN_USERNAME` set. See [Bootstrap accounts](DEPLOYMENT.md#bootstrap-accounts).
- **More admins**: open a user, set **Role** to Admin, and save. Or choose Admin when you create the user.

The app always keeps at least one active admin. Changing someone's role, status, or email signs them out everywhere. Turn on two-factor authentication for every admin account.

## Users

**Overview** counts the accounts. The numbers lead to the matching list. It also names administrators who have no two-factor authentication.

**Users** searches usernames, email addresses, and display names, and filters by role and status.

**Create user** makes an account with a confirmed email address and sends a link to choose a password. The link works for 72 hours. If it expires, use **Force password reset** to send another.

The top of a user's page shows whether the email is confirmed, whether a password and two-factor authentication are set, and when the person was last here. Then:

| Action | What it does |
| --- | --- |
| **Save** | Changes the email, username, names, role, subscription, and status. The names go to the default persona. After a new email address, links that went to the old one stop working, and both addresses get a message. Someone who has no password yet gets a new link to choose one. |
| **Disable** / **Enable** | A disabled user cannot sign in, and their cards answer "not found". Disabling also cancels a paid subscription in Stripe right away, without a refund, and voids unpaid invoices. Enabling does not bring the subscription back. The person can buy a plan again, or you can give them a complimentary one. |
| **Cancel subscription** | Only on a disabled account that Stripe may still charge, for example because Stripe did not answer. **Overview** lists these accounts when there are any. |
| **Force password reset** | Removes the password, signs the user out, and emails a link to choose a new one. |
| **Clear MFA** | Turns two-factor authentication off, for someone who lost their phone. Make sure that you are talking to the account's owner first. Only shown when it is on. |
| **Mark email verified** | Confirms the address without the email link. Only shown when it is not confirmed. |
| **Revoke sessions** | Signs the user out everywhere. |
| **Audit log** | Opens the log with only this person's entries. |
| **Delete** | Deletes the account, its cards, photos, and logos, and cancels a paid subscription right away without a refund. If Stripe does not confirm, nothing is deleted. |

## Cards that break the rules

Every public card has a **Report this card** link. A report arrives by email at `ADMIN_EMAIL`, with the reason, the card, and a link to the owner's page in the portal. Replying answers the person who reported it, if they gave an address. The audit log has an entry for each report, search for `card_reported`. After 5 reports about the same card within an hour, more are not mailed for a while.

**Cards** on the user's page lists every card of that person:

- **Disable card** turns off one card. Its link, QR code, photo, and contact file stop working. The person gets an email, can still edit the card, and sees in the app that it is turned off. They cannot turn it on again. Their account, plan, and other cards stay as they are.
- **Enable card** turns it on again and emails the person.

When the account itself is the problem, use **Disable this user** instead. That also ends a paid subscription.

## Two ways to give someone a plan

| | Complimentary plan | Subscription |
| --- | --- | --- |
| Use it to | give a plan for free | force one exact plan |
| Together with a paid plan | the higher of the two counts | replaces both |
| Can the user still buy a plan? | yes | no |
| Extra personas when you lower it | paused, and they come back later | **deleted** after you confirm |

**Standard** means no forced plan. Neither setting changes anything in Stripe. Someone with a paid subscription keeps paying until they cancel under **Plans & billing**. For most cases the complimentary plan is the right one.

## Reserved names

Nobody can choose a reserved name as a username. Built-in names protect the pages of the app and cannot be released. Names that you add come first in the list. If a user already has a name that you reserve, they keep it until they change it.

**Earlier usernames** are in the list too. When someone changes their username, the old one stays reserved, so that links and QR codes that are already out never open a stranger's card. Only that person can take it back. They can hold up to 5. When **you** change a username, nobody can take the old one, not even the person who had it. **Release** makes a name free for everyone.

## Audit log

Sign-ins, security changes, and admin actions, newest first. The filter finds part of an event code, such as `login`, `mfa`, or `admin`. **Audit log** on a user's page shows one person: what happened to their account, and what they did as an administrator. Entries of deleted accounts stay in the log.

## What the portal does not do

- Delete a single card, or edit what is on it. Disable it, or disable the account.
- Change prices, limits, or email settings. There is no settings page. Those are [environment variables](DEPLOYMENT.md#environment-variables) and [Stripe prices](STRIPE_SETUP.md).
