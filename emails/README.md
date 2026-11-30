# TRON — marketing emails

Five emails. Four built 2026-11-28, the Holiday Sale broadcast added 2026-11-29. Every factual claim in them is checked against the
store's own policies, not assumed:

- **Free shipping on every order** — verified; all standard shipping zones are $0.
  (A $5.99 express upgrade exists and was left in place.)
- **30-day returns, free return shipping, no restocking fee** — from the store's
  refund policy.
- **2-year limited warranty** — from the store's refund policy.
- Contact address and postal address — from the store's contact policy.

No invented specs, no review counts, no award or certification language.

## The files

| File | What it is | Where it goes |
|---|---|---|
| `01-abandoned-checkout.liquid` | Cart recovery | **Drop-in.** Shopify admin → Settings → Notifications → Customer notifications → Abandoned checkout → Edit code → replace the whole template. Raw Liquid/HTML is accepted here. |
| `02-welcome.html` | New subscriber welcome | Shopify Email campaign — rebuild in the editor, or paste into any ESP that takes HTML. |
| `03-winback.html` | Lapsed subscribers | Same. Carries the real code `WELCOMEBACK15`. |
| `04-replace-your-cable.html` | Post-purchase cable nudge | Same. |
| `05-holiday-sale.html` | Holiday Sale broadcast — 30% off everything, ends Jan 10 | Same. One-off send, not an automation. No code needed: the 30% is automatic. |

## One important limitation

The Shopify Admin API **cannot create or edit Shopify Email campaigns, marketing
automations, or customer notification templates.** Checked against the schema:
the only marketing mutations are `marketingActivity*` (deprecated, and only for
reporting an external campaign's metrics back to Shopify) and the consent-update
mutations. There is no notification-template mutation at all.

So `01` has to be pasted into the admin by hand, and `02`–`04` have to be rebuilt in
the Shopify Email drag-and-drop editor, which does not accept pasted HTML. The copy
and structure are the work; the HTML is there for the day the store moves to an ESP
that does take it (Klaviyo, Omnisend, Mailchimp).

## The discount code

`WELCOMEBACK15` is a real code, created on the store:

- 15% off, minimum subtotal $25
- One use per customer
- **Restricted to the "Winback customers" segment** (`last_order_date <= -60d AND
  email_subscription_status = 'SUBSCRIBED'`) — so even if the code leaks publicly,
  nobody outside that segment can redeem it. This is deliberate: nine never-expiring
  unrestricted codes were deleted from this store earlier for exactly that risk.
- Combines with shipping discounts only.

## Context worth knowing before sending any of this

- **256 email subscribers**, out of 9,571 customers and 8,545 who have purchased.
  A ~3% opt-in rate. 230 of the 256 are already lapsed (no order in 60+ days).
- **17 abandoned checkouts, ever**, most recent 2026-11-16, and one disposable-email
  address accounts for four of them. Cart recovery is worth switching on because it
  is free and automatic, but it is not a meaningful revenue lever at this volume.
- **~96% of orders come from eBay, Amazon and Walmart**, not the website. Marketplace
  customers arrive with proxy email addresses and cannot lawfully be marketed to.
  That is the real reason the list is small.

The bottleneck is not the emails. It is that almost nobody is subscribing.
