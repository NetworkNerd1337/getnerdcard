# Stripe setup

Do this in **test mode** first. Repeat it in **live mode** when you are ready to charge real cards. The app keeps running if these values are empty: upgrade buttons say “Coming soon” and the page shows the fallback prices below.

The charged amount is always the Stripe Price. The fallback numbers are only what the app shows when Stripe has not returned an amount.

## Prices to create

| Product name | Price | Suggested amount | Env var |
| --- | --- | --- | --- |
| NerdCard Pro | Monthly | $4.99 | `STRIPE_PRICE_PRO_MONTHLY` |
| NerdCard Pro | Yearly | $49 (about two months free) | `STRIPE_PRICE_PRO_YEARLY` |
| NerdCard Pro Ultra | Monthly | $8.99 | `STRIPE_PRICE_ULTRA_MONTHLY` |
| NerdCard Pro Ultra | Yearly | $89 (about two months free) | `STRIPE_PRICE_ULTRA_YEARLY` |

Copy each price’s `price_...` id. Pro is up to 5 cards total. Pro Ultra is up to 10. Change those caps with `PLAN_PRO_CARD_LIMIT` and `PLAN_ULTRA_CARD_LIMIT`. Free is always 1 card.

## API keys

**Developers → API keys**

| Key | Env var |
| --- | --- |
| Secret key (`sk_test_...` or `sk_live_...`) | `STRIPE_SECRET_KEY` |
| Publishable key (`pk_test_...` or `pk_live_...`) | `STRIPE_PUBLISHABLE_KEY` |

`NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` is also accepted. Prefer `STRIPE_PUBLISHABLE_KEY` so Hostinger can set it at runtime. The billing page receives it from the server. Card numbers are typed only inside Stripe’s frame. See [COMPLIANCE.md](COMPLIANCE.md).

## Webhook

**Developers → Webhooks → Add endpoint**

- URL: `https://app.getnerdcard.com/api/stripe/webhook`
- Events:
  - `customer.subscription.created`
  - `customer.subscription.updated`
  - `customer.subscription.deleted`
  - `invoice.paid`
  - `invoice.payment_failed`

Copy the signing secret (`whsec_...`) into `STRIPE_WEBHOOK_SECRET`.

For local checks: `stripe listen --forward-to localhost:3001/api/stripe/webhook`.

## Customer Portal

**Settings → Billing → Customer portal**

Turn the portal on. Allow customers to update their payment method and cancel. Purchase stays inside NerdCard.

## Branding

**Settings → Branding**

| | Dark | Light |
| --- | --- | --- |
| Background | `#04101f` | `#f4f7fb` |
| Accent | `#22d3ee` | `#0e7490` |
| Text | `#e7f2fb` | `#0c1b33` |

## Env vars

```
STRIPE_SECRET_KEY
STRIPE_PUBLISHABLE_KEY
STRIPE_WEBHOOK_SECRET
STRIPE_PRICE_PRO_MONTHLY
STRIPE_PRICE_PRO_YEARLY
STRIPE_PRICE_ULTRA_MONTHLY
STRIPE_PRICE_ULTRA_YEARLY
PLAN_PRO_CARD_LIMIT
PLAN_ULTRA_CARD_LIMIT
```

The two `PLAN_` values are optional. They default to 5 and 10.
