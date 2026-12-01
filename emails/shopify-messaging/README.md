# Paste-ready for Shopify Messaging

These are the same emails as the ones a folder up, changed in two ways so Shopify
Messaging's **Code your own** option accepts them.

## How to send one

1. Shopify admin → **Apps** → **Messaging**
2. **Create message**
3. Choose **Code your own**
4. Either **Import** the `.html` file straight off your computer, or open the file
   in a text editor and paste the whole thing into the code box
5. Pick who it goes to under **To**
6. Subject line — the suggested ones are below
7. **Send a test to yourself first**, then send

## Subject lines

| File | Subject | Preview text |
|---|---|---|
| `05-holiday-sale.html` | Holiday Sale — 30% off everything | No code needed. Ends January 10. |
| `02-welcome.html` | Welcome to TRON | Free shipping, 30-day returns, 2-year warranty. |
| `03-winback.html` | It has been a while | 15% off your next order with WELCOMEBACK15. |
| `04-replace-your-cable.html` | Check your cable | When a charging cable is worn, it is worth replacing. |

## What was changed, and why

Shopify Messaging will not accept a custom-coded email without an unsubscribe
variable, and the tag the originals used is from a different Shopify feature.

1. `{% unsubscribe %}` → `{{ unsubscribe_url }}`
   `{% unsubscribe %}` only works in order-notification templates, not here.
2. Added `{{ open_tracking_block }}` in a hidden div before `</body>`.
   Shopify requires this variable if open tracking is switched on. It renders
   nothing visible, and costs nothing if tracking is off.

Nothing else differs. Verified in a browser: same page height, all 6 images load,
no Liquid text visible to the reader.

## Limits worth knowing

- Max **500 KB** per custom-coded email. The largest of these is 11 KB.
- Import only takes **.html** files.
- Attachments are not supported.
- Shopify Messaging is billed per message sent — check the pricing page before a
  large send.

## Not for this folder

`01-abandoned-checkout.liquid` (a folder up) is an order-notification template,
not a campaign. It goes in **Settings → Notifications → Abandoned checkout →
Edit code**, and it keeps the `{% unsubscribe %}` style tags, which are correct
there.
