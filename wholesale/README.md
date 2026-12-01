# Wholesale application form

For the wholesale store's **password page** — the form sits below the existing
content, so a retailer who does not have the password can still apply.

## Files

| File | Goes to |
|---|---|
| `sections/wholesale-apply.liquid` | the theme's `sections/` |
| `assets/wholesale-apply.css` | the theme's `assets/` |

The section then needs adding to `templates/password.json` (or to
`layout/password.liquid` for a non-OS-2.0 theme), and the stylesheet linking
from `layout/password.liquid`.

## Fields

`I am a` (Retailer / Distributor), First name, Last name, Company, Email,
Phone number. All required.

The field names are what the recipient reads in the email, so they are written
as plain labels, not slugs. `contact[email]` is Shopify's reserved name and
becomes the reply-to address.

## Where submissions go

Shopify's contact form posts to the store's own contact email. **There is no
per-form recipient in Liquid.** The destination is set in
**Settings → Store details → Contact email**, and for this store that is to be
`deaary@yahoo.com` (spelling confirmed with the owner 2026-12-01).

Changing it moves *every* contact form on that store, which is fine on a
wholesale-only store and is why this route was chosen over installing an app.

## Still to verify on the live theme

- That `{% form 'contact' %}` renders inside the password page on this theme.
  The password page is a restricted context and not every theme exposes it.
- That a submission with no `contact[body]` field is accepted and lists the
  custom fields in the email.

Both need the store connected; neither is assumed here.

## Checked

Rendered at 1280px and 390px from a faithful mock of the Liquid output:
no horizontal overflow at 390px, radio faces 56px tall, inputs 52px, button
56px, input font-size 16px so iOS does not zoom on focus.
