# Wholesale application form — Tron Wholesale password page

Store: **Tron Wholesale**, theme **Refresh**, password template already carries a
**Custom Liquid** section. That section is the install point — no theme files are
edited.

## Install

Paste `custom-liquid-paste.liquid` into the Custom Liquid section on the password
template, below the password form. Save, then preview.

## Why it is hand-written HTML, not `{% form 'contact' %}`

Shopify's docs list what a password template may contain: the password message,
the password form (`form 'storefront_password'`) and the email sign-up form
(`form 'customer'`). **`contact` is not on that list, and is not stated as
unsupported either** — checked 2026-12-01 against
shopify.dev/docs/storefronts/themes/architecture/templates/password.

So relying on the tag would be a guess. The block instead writes the same POST by
hand: `<form method="post" action="/contact">` with `form_type=contact` and
`utf8`, which is exactly what the tag emits. That removes the dependency on the
tag being available in this context.

**Still unverified:** whether Shopify accepts a POST to `/contact` while the store
is in private mode. No doc states it either way. This has to be settled with one
real submission.

## Where submissions go

The store's contact email — **Settings → Store details**. There is no per-form
recipient in Liquid. Set it to `deaary@yahoo.com` (spelling confirmed with the
owner 2026-12-01). It moves every contact form on the store, which is acceptable
on a wholesale-only store.

## Fields

`I am a` (Retailer / Distributor), First name, Last name, Company, Email, Phone
number, plus a hidden `Source` of "Wholesale password page". All visible fields
required. Field names are written as readable labels because Shopify prints
`contact[...]` names verbatim in the notification email.

## Colours

Sampled from the live page, not guessed: background `#181818`, navy bands
`#081848`, mint `#00dfc4`.

## Checked

Rendered at 1280px and 390px against a rebuild of the real password page. No
horizontal overflow at 390px. Radio faces 54px, inputs 52px, button 56px, input
font-size 16px so iOS does not zoom on focus.

## Not used

`sections/wholesale-apply.liquid` and `assets/wholesale-apply.css` were the first
attempt, for a theme where section files can be added. Kept in case the install
route changes; the Custom Liquid block is the one to use.
