# Tron — tron-us.com redesign

Working notes for the Shopify theme redesign. Everything here was verified against
the live store, not assumed.

## The store

- **Tron**, `tron-us.com`. Shopify plan, USD, CDT, United States.
- Reached through the Shopify MCP connection.

## Themes

**The redesign is LIVE.** As of 2026-11-28 ~17:52 the user published
**Tron — rebuild Nov 27** — `gid://shopify/OnlineStoreTheme/192114688321`, role `MAIN`.
It is what tron-us.com serves now. The old live theme
(`189205250369`, "Tron — home page products (draft)") is back to `UNPUBLISHED`.

**Writes to the live/MAIN theme do NOT persist** (verified 2026-11-28, correcting an
earlier note here that claimed the opposite). `theme_bash` edits apply to the sandbox and
`theme_commit` returns a commit hash with `saved: []`, `pushErrors: []` and a long
`awaitingPublish` list — but nothing reaches the theme. Reading the file back through
`theme(id:).files(filenames:)` shows the original, untouched. It fails silently; the
commit result looks like success. **Always read a file back via GraphQL after committing
to confirm a write landed.**

So the workflow is: `themeDuplicate` the live theme, edit the copy, user publishes.
Current working copy: **Tron — cart upsell + fixes Nov 28** —
`gid://shopify/OnlineStoreTheme/192172654913`, unpublished. It now carries the cart
upsell *plus* the Nov 29 fixes (header logo, buy-box trust line). One publish ships
all of it.

A freshly duplicated theme returns `"This theme is still being processed. Try again
shortly."` for a minute or so before it accepts writes.

It is an XO / "xotiny" based theme: `xo-` prefixed web components, `xo-critical.min.js`,
`xo-webcomponents.min.js`, and an `xo-root` wrapper in `layout/theme.liquid`.
Standard Shopify 2.0 structure otherwise. `assets/styles.css` is ~300KB and
`config/settings_schema.json` ~57KB, so it is a large, heavily customised theme.

There are only **7 themes** on the store now, not the 20 an earlier note claimed — most of
the old Tron variants and all the stock themes (Whisper, Electro, Refresh, Savor, Horizon,
Tinker, Impact, Prestige, Concept, Yuva) have been deleted. What remains:
`shogun-preview-devtheme` (DEVELOPMENT), `Futurer — Redesign WIP`,
`Tron — home page products (draft)`, `Tron — specs + PDP pass (draft)`,
`Tron — Under Construction`, `Tron — site fixes Nov 6` (all UNPUBLISHED).
Do not assume any is a safe scratch space — ask first.

## Shogun is installed

`layout/theme.liquid` opens with `{% include 'shogun-content-handler' %}` and ends with
`{% render 'shogun-head' %}`. There is also a `shogun-preview-devtheme` development theme.

**Pages built in Shogun live in the app, not in theme files.** A theme redesign will not
touch them. Establish which pages are Shogun-built before promising a full redesign.

## What the Shopify MCP allows

Confirmed against the schema, not guessed:

Allowed:
- `themeDuplicate` — copy the live theme
- `themeFilesUpsert` / `themeFilesCopy` on **unpublished** themes
- Bodies may be `TEXT`, `BASE64`, or `URL`, so binary assets (fonts, images, SVG)
  can be written, not just text files
- Full read of any file body on any theme

Blocked:
- `themePublish` — **the user publishes, always**
- `themeDelete`

**Writes to the live/MAIN theme silently do nothing** — see Themes above. Work in an
unpublished duplicate and have the user publish. `theme_screenshot` renders pending
edits before commit, so look before you save.

## Media library

- Mixed images, video, and PDFs (spec sheets, MSDS).
- **Alt text is broadly present but NOT complete** (corrected 2026-11-29; an earlier note
  here claimed 100% coverage). The 2026-11-28 sweep filled nearly all of ~695 media items,
  but an audit found **13 media items across 3 products with an empty alt string**, and
  **27 media items across 13 products whose alt text describes a different product** —
  TR36/TR39/TR37 are USB-C wall chargers carrying "Qi 25W Wireless Power Adapter" wording;
  TR103/TR104 say 43W where the product is 48W; TR124-EU says US Plug; TR118 says UK 3-pin
  on a US 2-pin. Also TR87 image 7, TR93 images 2–3, TR75 image 6.
- **Alt text belongs to the File, not the product.** A media file attached to several
  products carries one alt string shared by all of them, so rewriting it for one product
  rewrites it everywhere. Check what else a file is attached to before changing its alt.
  `productUpdateMedia` **does not exist** in this API version — only `productReorderMedia`,
  `productVariantAppendMedia`, `productVariantDetachMedia`. Use **`fileUpdate`**
  (`FileUpdateInput`: `id` + `alt`).
- **Filenames lie.** `Icy_blue_iPhone_with_100W_cable.png` is a MacBook shot;
  `CharcoalchargerwithcenteredTRONlogo.png` is a three-device charging scene.
  Metadata will not tell you what an image shows — look at it.
- Images are fetchable and viewable: `curl` the CDN URL with `&width=700` appended,
  then Read the file. `ffmpeg` is installed, so product videos can be sampled into
  frames and actually watched rather than guessed at.
- **Quality is uneven.** Plenty of older alt text is just the product title with
  "(view 2)", "(view 3)" tacked on, and some is wrong outright — the TR93 blue 60W
  cable carries alt text describing a grey 20W Lightning cable, and TR87 has one
  describing a 25W wall plug. Worth a cleanup pass sometime.

## Network access — check this first

The original session ran in the `website` environment, where **all outbound web was
blocked** (`cdn.shopify.com` and `tron-us.com` both returned 403 at the egress proxy).
That made it impossible to see store images, the live site, or any theme preview URL.

**Network access is CONFIRMED WORKING as of 2026-11-29** from the `nathann` environment.
Verified by fetching `cdn.shopify.com` images, loading `tron-us.com`, and driving the
unpublished-theme preview URL in Playwright. So images can be seen, the live site can be
measured, and redesigns can be checked rather than written blind.

Two things that cost time before they were understood:

- **`?preview_theme_id=` alone does NOT work with `curl`** (corrected 2026-11-30 — the
  earlier note here was wrong and cost real time). `52b60f-eb.myshopify.com/<path>` 301s
  to `tron-us.com/<path>` and, following that redirect, the preview is **not** applied:
  you get the live theme and conclude your edit failed. The symptom is a preview response
  byte-identical to live.
  **The working method is a cookie jar.** Hit the myshopify domain once to set the preview
  cookie, then fetch the primary domain with that jar:
  ```bash
  curl -s -c pv.jar -o /dev/null -L "https://52b60f-eb.myshopify.com/?preview_theme_id=192172654913"
  curl -s -b pv.jar -c pv.jar -L "https://tron-us.com/pages/faqs"   # now the unpublished theme
  ```
  Pass `-b pv.jar -c pv.jar` on **every** later request or the cookie is lost. In Playwright,
  load the myshopify preview URL first in the same browser context, then navigate.
- Either way the browser shows the **last committed** state — `theme_bash` pending edits
  appear only in `theme_screenshot`. So commit before browser-verifying.
- `networkidle` never fires on tron-us.com (a Cloudflare challenge host is blocked at the
  egress proxy). Use `domcontentloaded` plus an explicit wait.

## Skills in this repo

34 skills vendored under `.claude/skills/`, from four sources:

| Source | Count |
|---|---|
| `nextlevelbuilder/ui-ux-pro-max-skill` | 7 |
| `anthropics/claude-code` → `frontend-design` | 1 |
| `pbakaus/impeccable` | 1 (23 commands) |
| `leonxlnx/taste-skill` | 13 |
| `emilkowalski/skill` | 12 |

Notes:

- **Run `npm install` first.** `package.json` declares four parsers
  (`htmlparser2`, `css-select`, `css-tree`, `domutils`) that the impeccable detector
  needs. Without them it prints `DEGRADED`, silently falls back to regex matching, and
  undercounts findings.
- `.claude/settings.json` enables the impeccable hook — immediate checks after
  Edit/Write, full pass on Stop. Committed deliberately; upstream puts it in the
  gitignored `settings.local.json`, which would not survive a fresh container.
- The ui-ux-pro-max `design` skill was renamed to **`uupm-design`**. Its original name
  collided with the built-in Claude Design canvas skill and left it shadowed and
  unloadable.
- `prototype`, `pick-ui-library` and `review-animations` set
  `disable-model-invocation: true`. They are user-invocable only (`/prototype` etc.) and
  will not appear in the model's skill listing. This is upstream's intent, not a
  broken install.
- `taste-skill-v1` is a deliberate duplicate of `taste-skill`, kept upstream only for
  backward compatibility. Safe to delete.
- The impeccable detector only inspects files **inside the project root**. Files
  elsewhere (a temp directory, say) return no findings, which looks like a broken hook
  but is not.

## Working with the user

Keep explanations short and plain. Avoid jargon and long tables of caveats — they have
asked more than once for simpler answers. Lead with the answer, then the detail only if
it changes what they should do.

## Conversion audit — 2026-11-29

Six parallel investigations, each finding adversarially verified. The headline correction:

**The store's conversion rate is not 0.68%. That number is an artifact.** 43% of sessions
come from countries the store cannot ship to (one Market, United States, ACTIVE; every
delivery zone US-only; the checkout country dropdown has exactly one option). Those
sessions produced 3 orders in 90 days. Corrected:

| Segment | Sessions | Conversion |
|---|---|---|
| US mobile | 1,281 | **2.81%** — normal for the category |
| US desktop | 2,638 | **0.42%** — this is the actual problem |

- `/products/tron-buds` taking 18% of traffic with zero orders is **not a page failure**:
  95.7% of that traffic is Indian organic search. Strip it and the page got 28 US sessions
  in 90 days; at 1.23% the expected order count is 0.34. Zero is the normal outcome.
- Mobile was never weak — it was being dragged down by Indian mobile traffic.

Verified and worth knowing:

- **Website prices sit above TRON's own marketplace listings on 29 of 31 matched SKUs**,
  typically 15–35%, up to 70% (TR52: $16.99 here vs $9.99 on TRON's own Amazon). Read from
  real transacted unit prices in the Marketplace Connect order sync, not scraped. Marketplace
  orders also ship free, so "free shipping" is not a differentiator. Owner decision — margin.
- **The "15% Off New Customers" automatic discount never fires for a guest.** It is
  segment-gated (needs a matched customer account) and advertised nowhere. Verified by adding
  seven SKUs to cart in fresh anonymous sessions: `total_discount` $0.00 every time.
- **The theme disables its own web components when it detects Lighthouse / PageSpeed /
  GTmetrix** (`ee()` in `assets/xo-critical.min.js`; `gt()` then registers only `xo-carousel`).
  Every speed score the store has ever shown is measured on a page that is not the real one.
  No real user matches the sniff (it needs `navigator.platform` "Linux x86_64" while claiming
  macOS/Android). Left in place deliberately: it is vendor code, it affects no shopper, and
  removing it only makes a reported number honest — that is the owner's call.
- Product images are capped at 700w even though masters are 1250–4000px. **The cap is one
  line of plain Liquid, not minified vendor JS** (corrected 2026-11-29 — the earlier note
  here was wrong and that wrongness is why it went unpatched): `window.xoImgDevicePixelRatio
  = 1.5;` in the head `<script>` of `layout/theme.liquid`. The runtime multiplies the
  element's CSS width by it to pick a srcset entry, so a ~467px gallery lands on 700w.
  Raising it is a one-line, reversible edit — measure the resulting request width in a
  browser rather than assuming, and weigh it against page weight.
  `snippets/image.liquid` only emits a 100w placeholder and is not the cap.
- On mobile the inline Add to cart sits at y=861 on an 844px viewport — 17px below the fold.
  The sticky buy bar is correct (it is meant to be hidden until the real button scrolls away);
  the fix is tightening what sits above the gallery, not the bar.

### Fixed on 2026-11-29

- **Header logo: 8,631,777 bytes → 96,450.** It was a 1730×464, 500-frame animated GIF painted
  at 90×24 px, on every page, and Shopify's CDN does not resize animated GIFs so it shipped
  raw. The 500 frames were one ~125-frame loop repeated 4×, and the bulk of the weight was
  film grain. Rebuilt at 320×86 (2× the 160px display width), one loop, 12.5fps, denoised,
  24-colour palette — animation intact. Measured in a real browser: the product page went
  **11.50 MB → 3.82 MB** on mobile. New file `tron-logo-anim-320.gif`; `logo_sticky` in
  `sections/header-group.json` points at it.
- **Buy-box trust line.** "Tax included" (the line directly under the price on every PDP) is
  gone; `snippets/tron-trustline.liquid` now renders "Free shipping · 30-day free returns ·
  2-year warranty" under the buy buttons. All three are the store's own existing policy
  wording. This is *not* the announcement bar, which was removed on request and stays removed.
- **Arabic locale unpublished.** `/ar/` served `lang="ar" dir="rtl"` with **zero Arabic
  characters** — the full English site mirrored right-to-left — and was advertised via hreflang
  on every page. Used `shopLocaleUpdate(published: false)`, not `shopLocaleDisable`, which
  destroys translations. `/ar/` now 404s and the alternates are gone. Reverse with
  `shopLocaleUpdate(locale: "ar", shopLocale: { published: true })`.

### Fixed on 2026-11-30

- **Contact address is now `support@tron-us.com`, not `info@`** (user's instruction). Swept
  to zero across 26 live page types, verified on both the live store and the theme awaiting
  publish. Changed in three places:
  - **11 Shopify page bodies** via `pageUpdate` — contact-us, faqs, about-us, support-center,
    warranty, returns, shipping, certifications, where-to-buy, retailstore, track-order.
    These are store data, so they went live immediately.
  - **8 theme files** via one server-side `sed` (40 occurrences) — `sections/tron-support.liquid`,
    `templates/page.{faqs,order-tracker,returns,support-center,warranty,display-agreement}.json`,
    `templates/product.json`. Ships with the publish.
  - **3 SEO meta descriptions** via `metafieldsSet` — contact-us, support-center, returns.
- **Still `info@`, and ADMIN-ONLY — tell the user, do not retry by API:**
  - `shop.contactEmail`. There is **no `shopUpdate` mutation** — the only shop-level mutations
    are `shopLocale*`, `shopPolicyUpdate`, `shopResourceFeedbackCreate`,
    `shopifyPaymentsPayoutAlternateCurrencyCreate`.
  - The **CONTACT_INFORMATION, PRIVACY_POLICY and TERMS_OF_SERVICE policies** (4 occurrences).
    `shopPolicyUpdate` exists in the schema but returns *"Access denied … Required access:
    `write_legal_policies` access scope."* Confirmed by attempting it, not assumed.
- **`support@tron-us.com` has NOT been proved to receive mail.** No inbox is testable from
  here. Every support contact point on the storefront now points at it.
- **"Summer Sale" is gone from the storefront.** It was never in a theme file and never a
  page — three store-data objects carried it:
  - Collection `493386858817` (handle **`sale`**) was titled "Summer Sale" → now **"Holiday Picks"**,
    with a description that no longer claims these 8 are the only markdowns (false under a
    sitewide 30%). Handle deliberately **unchanged** so the existing
    `/pages/memorial-day-sale` → `/collections/sale` 301 and inbound links keep working.
  - Menu `295862698305` was titled "Summer Sale☀️" → **"Holiday Picks"**, and its one item
    likewise. Handle left as `summer-sale` in case the theme references it by handle.
  - The live theme's `bubble_label` nav pill still says "Summer Sale" in cyan `#0fbfff`; the
    working copy has it as "Holiday Sale" and the pill re-hidden, so publishing clears it.
  - **`/pages/memorial-day-sale` is `isPublished: false` yet still serves HTTP 200** — because
    it 301s to `/collections/sale`. An unpublished page is not necessarily an unreachable URL.
    A Shopify URL redirect only fires on a 404, so you cannot redirect away a URL that
    already resolves.
- **⚠️ End-of-sale checklist** (one place, so nothing is left behind in January):
  1. `holiday_on` → `false` in `snippets/tron-holiday.liquid` (kills every PDP/card marker).
  2. Rename collection `493386858817` and menu `295862698305` off "Holiday Picks".
  3. Hero + announcement bar in `templates/index.json` / `sections/header-group.json`.
  4. The 30% discount expires itself on 2027-01-11T05:59:59Z — no action needed.
- **ZIP typo fixed**: `about-us` and `templates/page.display-agreement.json` printed
  **60026** (that is Glenview) as the company ZIP. Everything else says **60062**, which
  matches 3030 Commercial Ave, Northbrook. Now 60062 everywhere; 5 occurrences, 0 of 60026.

## Holiday Sale — live from 2026-11-29

**The discount is LIVE on the store right now** (discounts are store-level, not theme-level,
so it applies before the theme is published).

- **"Holiday Sale — 30% off everything"** — `DiscountAutomaticNode/1970440765761`, 30%,
  `items: { all: true }`. **Ends `2027-01-11T05:59:59Z` = Jan 10 2027, 11:59:59pm Chicago**
  (set 2026-11-29 at the user's instruction; shop `ianaTimezone` is `America/Chicago`).
  Verified firing for anonymous guests: TR52 $16.99 → $11.90, TR90 $63.99 → $44.80, read
  from `/cart.js`.
- **"15% Off New Customers" is ACTIVE and does NOT stack with the Holiday Sale.** Both are
  true at once, which took two attempts to get right:
  - **Block the merge from the 15%'s side, not the sale's side.** The 15%
    (`DiscountAutomaticNode/1859308421441`, PRODUCT class) carries `combinesWith:
    {orderDiscounts: false, productDiscounts: false, shippingDiscounts: true}`. Since the
    Holiday Sale is ORDER class and the 15% refuses order discounts, they can never combine
    — **both sides must agree, so either side can veto.**
  - The Holiday Sale therefore keeps `combinesWith` **all true**, which is what lets the
    Section Store free-gift Function run (see *The free-gift incident* below). Blocking from
    the sale's side instead — `productDiscounts: false` — also stops the 15%, but kills the
    free gift with it and charges customers for it. **Don't do that.**
  - **⚠️ The veto now lives on the 15%.** Anyone setting the 15%'s `orderDiscounts` back to
    `true` re-enables stacking at **40.5%**. That one flag is the whole guard.
- **Shopify's discount `status` lags a just-passed `endsAt`.** Setting `endsAt` five minutes
  in the past left `status: ACTIVE` and the discount still in `discountNodes(query:
  "status:active")`. A clearly-past date (two days back) flipped it to `EXPIRED` at once.
  Never trust a freshly-set expiry — re-read `status` and confirm it left the active list.
- The quirk that made stacking possible in the first place, worth keeping:
  `discountAutomaticBasicCreate` with `customerGets.items = { all: true }` creates an
  **ORDER**-class discount, while the 15% is **PRODUCT** class. Two discounts of the same
  class can never combine; one of each can — and only if **both** set the matching
  `combinesWith` flag. When they did combine, Shopify applied them sequentially, so the pair
  was **40.5% off**, not 45%.
- The 15% is gated to the segment "customers who haven't purchased" — its `summary` reads
  "For Customers who haven't purchased customers". `DiscountAutomaticBasic` exposes **no
  `customerSelection` field**, so that gate is not readable from the discount object; the
  `summary` string is the only place it shows. It needs a matched, logged-in account, which
  is why it never fires for a guest.
- There is **no order-class automatic discount mutation** — the only automatic ones are
  `discountAutomaticBasicCreate`, `...BxgyCreate`, `...FreeShippingCreate`, `...AppCreate`.
  The ORDER class came from `items: all`, not from a class argument.
- `appliesOnOneTimePurchase` is rejected on a shop without subscriptions.
- **No cost data exists**: `inventoryItem.unitCost` is null on every product, so margin
  cannot be checked from the store. Discount history shows 35% twice and 40% once, which is
  the only evidence that 30% is survivable.
- **Free shipping has no minimum** — all delivery methods are $0.00 with empty
  `methodConditions`. At 30% off, the $7.99–$12.99 accessories are the loss risk.

### The free-gift incident — 2026-11-30

**Customers were being charged for a "free gift".** Found by an audit agent, reproduced and
root-caused here. No money was actually lost — no completed order carried it — but it was
live for roughly 27 hours.

- **Symptom.** A shopper adds any product above a threshold (somewhere between $24.99 and
  $51.99 — TR115 at $24.99 does not trigger it, TR20 at $51.99 does). They then merely
  *open* `/cart`, and the **Section Store** app fires a second, unprompted
  `POST /cart/add.js?_section_store_cart=1` adding **TR50N** ($12.99) with the line property
  `__section_store_card_reward_free_gift`. Nothing on the cart page contains the words
  "gift", "reward", "free gift" or "bonus" — searched, zero hits. At checkout the line was
  charged in full: TR20 alone was $36.40, TR20 + phantom gift was **$45.49**, i.e. $9.09
  taken for an item the shopper never chose and that the app calls a gift.
- **Cause.** The app zeroes the gift with a **Shopify Function** discount ("Section Store
  Cart", `DiscountAutomaticApp/1892167745857`, classes `[PRODUCT, ORDER, SHIPPING]`,
  `combinesWith` all true). Creating the sitewide 30% ORDER discount gave Shopify two
  discounts that were not allowed to combine, so it ran the bigger one and dropped the
  Function — and the gift reverted to full price.
- **Fix applied.** Set the Holiday Sale's `combinesWith` to all-true so the app's Function
  runs again, and blocked the 15% from stacking **from the 15%'s own side**
  (`orderDiscounts: false`) rather than from the sale's. The first attempt expired the 15%
  outright; the user asked for it back, and moving the veto to the 15% satisfies both —
  the 15% stays live and still cannot merge with the 30%. Verified at a **real rendered
  checkout**:
  the line now reads *"Original price $12.99 / Discounted price FREE"* with a `-$12.99`
  "FREE GIFT" row, total back to **$36.40**. Swept four cart sizes: paid product is exactly
  30% off in every one.
- **What did NOT work, so don't retry it:** setting only `orderDiscounts: true` on the
  Holiday Sale. The app's discount also carries PRODUCT class, so `productDiscounts: false`
  still blocked it. Tested at a real checkout — identical $45.49.

Three things this taught that generalise:

1. **`/cart.js` does not show Shopify Function (app) discounts.** They evaluate at
   **checkout** only. A cart that looks wrong may be right, and vice-versa — the free gift
   showed `final_line_price: 1299` in `/cart.js` for months while real orders recorded it at
   `$0.00`. **Verify discount behaviour at a rendered checkout, never from `/cart.js` alone.**
2. **`curl` cannot see this class of bug at all.** The phantom add is client-side JS, so a
   `curl` reproduction showed a clean 1-item cart and would have "disproved" a real defect.
   Use Playwright for anything an app might do.
3. **Order history is the ground truth for whether a discount ever worked.** Comparing
   `lineItem.originalTotalSet` against `discountedTotalSet` on past orders proved the gift
   had always been $0.00, which is what established this as a regression rather than a
   long-standing misconfiguration.

Still open, related: **"Spend 100$ or more receive free magnetic ring"**
(`DiscountAutomaticBxgy/1724577448257`) is ACTIVE since 2025-04-12 with **an empty reward
product list** and `combinesWith` all false. It gives nothing, is advertised nowhere, and no
retail website order has ever reached $100. Worth deactivating; left alone as a merchandising
call.

### Theme work (unpublished copy 192172654913, awaiting publish)

- **Hero**: `TRON-Christmas-Desktop.jpg` (3456×1440) and `TRON-Christmas-Mobile.jpg`
  (1500×1875), headline "Holiday Sale — 30% Off Everything". The old CTA pointed at
  `tr138-power-bank`, a collection of 2 products that are **both out of stock** — every
  "Shop Now" click went to an empty shelf. Now points at `all-products`.
- **Offer bar**: the announcement bar is un-hidden and dark. Note: setting
  `#xo-announcement-bar { background }` is **not enough** — an inner `.xo-section` paints
  the brand teal from its colour scheme and must be overridden too. `carousel_width` is
  capped at **800** by Shopify validation; a longer string wraps to three lines on a phone.
- **`snippets/tron-holiday.liquid`** is the single source for the sale marker, rendered in
  the PDP buy box, on product cards and on related-product cards. **Set `holiday_on` to
  false in that snippet to end the sale everywhere.** It exists because an order-level
  discount shows nothing on a product page — without it a shopper sees full price while
  browsing and only meets the sale at checkout.
- The nav sale pill was tried and **pulled back out**: bound to the first menu item it reads
  as "Chargers Holiday Sale", and it cost 88px of header width, pushing Support Center into
  the search field.

### Build pass — 2026-11-30 (theme 192172654913, still awaiting publish)

Shipped and browser-verified:

- **Product page weight 28.86 MB → 4.01 MB.** The product video was downloading *in
  full, twice* — 24.90 MB of a 28.86 MB page. Two `<video>` elements share one source
  (gallery thumb + lightbox), and the MP4 is not web-optimised (moov atom not at the
  front), so `preload="metadata"` pulls the whole file; the tag also carried
  `fetchpriority: 'high'`. Fixed in `snippets/media.liquid` line 42 →
  `preload: 'none', fetchpriority: 'low'`. **The real repair is re-encoding the masters
  with faststart** — that is an upload-side job, not a theme one.
- **700px image cap lifted.** `window.xoImgDevicePixelRatio` 1.5 → 2 in
  `layout/theme.liquid`. Images now request up to **1600w** (was hard-capped at 700) and
  all images on a PDP still total only **0.89 MB** — the cap was costing sharpness for
  nothing.
- **Sold-out products no longer advertise 30% off.** `snippets/tron-holiday.liquid` now
  takes a `prod:` param and renders nothing when `prod.available == false`. All three
  call sites pass it. 49 of 155 products were showing the marker above a disabled button.
- **Sale marker moved beside the price.** It sat at y=1088 on a 390×844 phone, 244px
  below the fold. Now 695. Add to cart stayed above the fold too (746) — the first move
  pushed it to 859, so the marker is compact on mobile *and* the gallery box was squared
  (`aspect-ratio: 1/1`, ≤767px): it was a 450px-tall box around a 346px square image, so
  squaring removed letterbox padding, not image size.
- **Holiday band on collection pages**, rendered through `tron-holiday.liquid` as
  `place: 'band'` so the single `holiday_on` switch still kills every trace of the sale.
- **Honest low-stock counters** — new `snippets/tron-lowstock.liquid`, gated to tracked,
  buyable stock at ≤25. Shows "Only 9 left" on the Bluetooth receiver, correctly absent
  on the 1,154-unit cable. Most of this catalogue holds thousands, so an ungated counter
  would be theatre.
- **Cart shows the saving** (`cart-totals.liquid`): original struck through + "You save
  $15.59 with the Holiday Sale". **Empty cart mentions the sale** (`cart-empty.liquid`).
- **Cart tax line corrected — but not the way the audit said.** The audit called
  "Tax included" wrong for a US store. It is **right**: this shop is tax-inclusive and
  the real checkout confirms it ("Including $4.22 in taxes" on a $45.49 total). Only the
  shipping half was wrong. Now "Tax included. Free US shipping, no minimum."
- **og:image added.** There was none sitewide, so every shared link previewed blank.
  Falls back to the Holiday hero. **`file_url` returns a protocol-relative `//` URL** —
  Facebook rejects those, so it needs `| prepend: 'https:'`.
- **Second homepage banner is now the Christmas 45W one** (`tron_banner_gift`), using the
  two images uploaded 2026-11-30, pointing at TR118. The old non-festive `tron_trio`
  band ("Chargers, 20W to 120W") was removed because it showed the same 45W charger in a
  non-festive shot from the same series — two near-identical visuals on one page.
  **Shopify rejects a template whose `sections` contains a key absent from `order`**
  (`"Section id 'tron_trio' must exist in order"`), so the object had to be deleted, not
  just unlisted. To restore it:
  `"tron_trio": {"type":"tron-trio","blocks":{"f_mac":{"type":"feature","settings":{"image":"shopify://shop_images/TRON_Charger_on_Closed_MacBook.png","span":"full","ratio":"wide","backdrop":"#e3f0fe","heading":"Chargers, 20W to 120W","subheading":"","body":"","show_price":false,"button_text":"Shop Chargers","link":"shopify://collections/wall-chargers","overlay":true,"light":false}}},"block_order":["f_mac"],"settings":{"eyebrow":"","heading":""}}`

Store-side, live immediately:

- **"Black Friday" collection → "Holiday Gift Guide"**, handle `black-friday` →
  `holiday-gift-guide` with `redirectNewHandle: true` (old URL 301s, verified). 31
  curated products, $8.99–$59.99 — it was the gift guide the sale lacked, already built.
- **Dead "$100 free magnetic ring" promo deactivated** — ACTIVE since 2025-04-12 with an
  empty reward list, advertised nowhere, and no website order has ever reached $100.
  Deactivated (reversible), not deleted.

Not done, and why:

- **Phone number.** The theme already says 847-800-8585 everywhere. The 224 number
  survives only in `shop.shopAddress.phone` and the CONTACT_INFORMATION / PRIVACY
  policies — all admin-only. The `(224)` numbers in `sections/tron-locator.liquid` are
  **third-party stockists'** (BP, Dravd Gas Station, Hanzo Trading) — do not touch them.
- **The company address is 3030 Commercial Avenue, Northbrook, IL 60062** — confirmed by
  the owner 2026-11-30. The Waukegan address that the CONTACT_INFORMATION and PRIVACY
  policies publish as the company address is **2930 Belvidere Road, Waukegan IL 60085**,
  which is the address of *"Green Bay — Waukegan Bay Inc"*, a retail stockist listed in
  `sections/tron-locator.liquid` line 83. A stockist's address had been published as the
  legal company address. Fixed in all five email templates and `.foot.part`; every
  storefront page already said Northbrook. **The two policies still say Waukegan and are
  admin-only** (`shopPolicyUpdate` → *"Access denied … Required access:
  `write_legal_policies`"*, retried and still blocked 2026-11-30).
  The locator's 11 Waukegan entries are stockists and are correct — never sweep them.
- **POWr script and the GT Standard font are not in the theme.** No `powr` string in
  layout/snippets/sections, no font files in `assets/`, and the active fonts are
  Instrument Sans + Inter. Both come from apps or vendor CSS, so they need app-level
  action, not a theme edit.
- **"In stock only" filter** — not built. 52 of 158 products are at or below zero.
- **Mega-menu clipping** — fixed from 1180px up; **still clips at 1142px** by 38px and
  3px. The overflowing panels are "Cables" (833px wide) and "Braided Cables", which are
  *not* the last two children, so `nth-last-child(-n+2)` does not reach them. No content
  or click target is lost — only padding and the rounded corner.

**Do not `grep -r` across the theme without `--include`.** `assets/styles.css` is ~300KB
on one line; an unfiltered recursive grep either dumps the whole file into context or
times out. Both happened today.

### Build pass — 2026-11-30 evening (theme 192172654913, still awaiting publish)

**Collection pages rebuilt around a left filter rail** (the owner's ask: "go look at
Belkin.com and Anker.com"). `filter_type` was `"horizontal"` on all 17 collection/search
templates even though the section's own schema default is `"vertical"` — flipping it was
the whole layout change. `sections/main-collection.liquid` already supported it.

- **Search & Discovery has only Availability and Price enabled**, and that is an admin
  setting no API can reach. **But Shopify's legacy tag filtering works on every store with
  no app config**: `/collections/braided-cables/100w-and-up` really does filter
  server-side with correct pagination (verified: 24 cards → 8), and tags stack with `+`
  (`/100w-and-up+digital-display`). `snippets/tron-facets.liquid` builds filter groups
  from `collection.all_tags` on that mechanism. A group renders only when ≥2 of its
  candidate tags exist in the collection, which is what keeps "Product type: Cable" out of
  the cables category. SKU tags (TR52…) and workflow tags (New, Coming Soon) are never
  candidates. Caveat: adding a tag drops any Availability/Price selection, because Liquid
  cannot read the raw query string.
- Rail also carries a gift-guide card, a support prompt and a trust list (`place: 'rail'`
  in tron-holiday). On ≤899px the five groups collapse to one horizontal chip row —
  stacked, they pushed the first product 240px down a 390px screen.
- **Do NOT make the rail sticky.** Tried `position:sticky` + `max-height:calc(100vh-104px)`
  + `overflow-y:auto`; on a 900px laptop that hid the last three groups behind a second
  scrollbar and made them vanish entirely from full-page renders. Anker and Belkin both
  let their rails scroll with the page. `align-self:start` only, so the column does not
  stretch to the grid's height.

**Card changes the owner asked for, in order (each one reversed the last — read this
before redesigning the card again):**
1. Anker-style corner "$3 OFF" money flags were built, then **rejected** — "no dont copy
   anker remove the 3$ off shit". Gone.
2. The filled red "Holiday Sale · 30% off" pill was then **rejected** — "the huge red thing
   … so ugly remove it. I like the old one. It's just like text". It is now plain red 12px
   text, no box. That is the approved state.
3. Colour swatches moved onto the photo, bottom-left. **Explicitly approved**: "I love the
   swatches. It looks perfect." The theme's own `.xo-product-card__variants` row printed
   one meaningless dot under the price and is hidden via `:has()`.
4. A Holiday promo cell sits in the grid at in-stock position 7 (the "little Black Friday
   thing"). Its photo is `Festive_TRON_Chargers_on_a_Snowy_Laptop.png`, square on top with
   copy beneath — an overlay crop of a 4:5 banner into a narrow cell showed only the
   Christmas tree, and the owner called that out.
5. Countdown moved **above** the hero button; below it, it landed over pine and baubles.
   Then restyled: it stays frameless, but the label now sits on its own line, the digits
   are 30px at full opacity with a soft halo instead of 22px at 75%, hairline dividers
   replace any container, and spacing is even either side. Note `.tcd ~ .tbn__btn`, not
   `+` — `tron-countdown.liquid` emits its `<script>` between the timer and the button,
   so an adjacent-sibling rule silently never matches.

**`badge-label` now follows the New arrivals collection**, not just a 10-day publish
window. The home page row badged 2 of its own 5 products before. Uses
`product.collections`; TTFB measured at 68–83ms across collection pages afterwards, so
Shopify edge-caches it and the lookup costs nothing at scale.

**Review numbers were still leaking.** `sections/tron-compare.liquid` and
`sections/tron-related.liquid` both printed "4.87 (15)" star blocks on every PDP that drew
them — 115 of 158 active products carry `reviews.rating_count`. Both removed. The
`aggregateRating` in `snippets/tron-schema.liquid` is **left in place deliberately**: it is
JSON-LD for Google rich results, invisible on the page.

**Collection pages now show 48 products, not 24** (`templates/collection.json`; the section
schema's max was raised 24 → 64). The grid's two-pass loop floats buyable products above
unavailable ones but only *within a page*, because Shopify paginates first. New Arrivals
went from 1 buyable tile on page one to 17; Braided Cables 29; All Products 43.

**Product-card thumbnails were fetching 800w into a 118px box** — 84 images, 5.23MB on one
collection page. `snippets/image.liquid` emits only a 100w placeholder and the runtime
picks the real srcset entry, clamping it to `xo-width-range`, which **defaults to
`[200, 1920]`** when absent. `snippets/product-image.liquid` now passes
`width_range: '[200, 400]'` on all four of its `render 'image'` calls (not the `render
'media'` one). Cards never exceed ~210 CSS px here because the grid sits in a 1360px
container.

### Support centre rebuilt — 2026-11-30

The owner's words: "it's too much, and it's so ugly." It was a ~9,000px page with a
product/SKU search over a 38KB JSON index, a product-type picker, a grid of product
cards, a filterable troubleshooting library of ~60 questions in 9 categories, an orders
timeline, a shipping table, two more accordion blocks and a warranty walkthrough, all
above a contact form nobody reached. Now: hero (`TRON_Charger_on_Closed_MacBook.png`,
copy left over the pale gradient), three contact routes, six links out to the pages that
already hold the answers, and the form. **8,000px → 2,050px.** Section 982 → 197 lines,
`tron-support.css` 697 → 194. The index fetch and all search JS are gone.

- The contact form is byte-identical in its field names (`contact[name]`, `[email]`,
  `[Topic]`, `[Order number]`, `[body]`) so submissions keep landing the same way. The
  SKU field went with the search that filled it.
- `templates/page.support-center.json` had 13 blocks (6 `faq`, 7 `topic`) that the new
  schema no longer declares; the template was rewritten to just the section + settings.
- Nothing left the site: returns, warranty, shipping, faqs, track-order and where-to-buy
  are all real published pages and are linked. **If a question only existed in the old
  library, it is now only on /pages/faqs — that was not audited.**

### Mobile fixes — 2026-11-30

Four, all from the owner's own phone screenshots:

1. **Header icon pill stretched to the screen edge.** `.xo-header__center` is
   `flex:1 1 auto` + `justify-content:flex-start`, so on a phone the white rounded pill
   ran 264px from the logo to the right edge with the four icons at its left — the rest
   read as a blank white box. Now `flex:0 0 auto; width:auto; margin-left:auto` below
   989px. 264px → 182px.
2. **Hero button clipped the power banks.** The band takes its height from the mobile
   image's own 4:5 ratio = 488px at 390 wide. The copy stack ends 222px down (45%) and
   the products start ~38%. `min-height:640px` on `.tbn:has(.tcd) .tbn__media` drops the
   button to 34.7%. Scoped with `:has(.tcd)` so only the countdown hero is affected.
   Note object-position cannot fix this: at 4:5 in a 390-wide box cover crops nothing
   vertically, so only the box height moves the product down the frame.
3. **Flagship tiles unreadable.** Overlaid copy works at desktop size; on a phone
   "Braided Cables" landed on the cable itself. Below 900px the photo and copy stack
   instead — `.tflag__img` goes `position:relative` with its own 4/3 ratio, the scrim is
   dropped and both tile variants take ink-on-white type.
4. **Card swatches sat on the product.** Fine at desktop where the tile is ~180px; on a
   2-up phone grid the dots landed on the cable. Below 768px `.tsw` goes `position:static`
   under the photo. Needs `padding-left:5px` — the `is-current` dot draws a 3.5px ring
   outside its circle and was being clipped flush against the tile edge.

### Category membership swept — 2026-11-30

The owner spotted TR129 missing from Charging Cables. It was not one product: the
nav-linked category collections had drifted badly out of step with the catalogue.

**These collections are NOT rule-driven.** They report as `CollectionConditionsSource`
with `inclusion.conditions: []` and `matchType: null` — i.e. hand-picked lists wearing a
smart-collection wrapper. Membership only changes when a product is explicitly added.
`collectionAddProducts` is **deprecated**; use
`collectionUpdate(collection: {id, sourcesToUpdate: [{condition: {id: <source id>,
inclusion: {selectionsToAdd: [{productId}]}}}]})`, where the source id comes from
`collection { sources { ... on CollectionConditionsSource { id } } }`.

Added by tag (`Cable`, `USB-C`, `Lightning`, `USB-A`, `Car Charger`, `Charger`,
`Audio`/`Earbuds`/`Headphones`), excluding anything also tagged `Car Charger`,
`Wall Charger` or `Wireless Charger` from the pure-cable lists so chargers did not leak
into Cables. Nothing was removed, only added:

| Collection | before | after |
|---|---|---|
| `charger-cable` Charging Cables (nav) | 41 | 58 |
| `usb-c-cables` | 14 | 42 |
| `lightning-cables` | 17 | 27 |
| `usb-a-cables` | 12 | 22 |
| `audio` | 12 | 19 |
| `car-charger` (nav) | 20 | 22 |
| `power-adapter` Chargers (nav) | 30 | 31 |
| `charger-stand` Wireless Chargers (nav) | 18 | 19 |
| `all-products` | 155 | 158 |

All seven of the 100W braided family were missing from both cable collections, and
TR142B/P/W were not even in All Products. `aux-cables` was already complete.

Watch for: **`car-charger` and `car-chargers` are two separate collections**, both titled
"Car Chargers", both 20-22 products. The nav points at `car-charger`. Likewise
`usb-c-cables` vs `usb-c-charging-cables` — only the former is in the nav, and products
kept landing solely in the latter, which nothing links to. That is the root cause of the
whole drift.

### New-first ordering — 2026-11-30

`snippets/filters-content.liquid` now runs **three** passes, not two:
`fresh` (tagged New and buyable) -> `instock` -> `soon`. BEST_SELLING buries a new product
by definition, since it has no sales: TR132, a 136W car charger with 300 units, sat near
the bottom of Car Chargers. Now first.

- The test is the **`New` product tag**, not a publish date, so the owner can switch it
  off. **Remove the tag when a product stops being new** or it heads its category forever.
- Sold-out products never reach pass 1, so a Coming Soon item can never lead.
- `New` tag added to TR132, TR127 and TR72 (recent, in stock, previously untagged).
- **Known wrinkle:** `badge-label` shows "New" for anything in the New Arrivals collection
  OR published in the last 10 days, which is broader than the tag. So a badged product can
  render below an unbadged one — e.g. TR125 (published May 2026) is badged because it sits
  in New Arrivals, but is not tagged, so it does not float. Either tag it, take it out of
  New Arrivals, or make badge-label tag-only. Not changed, because the owner explicitly
  asked that everything in New Arrivals carry the badge.

### Footer links + gift guide refresh — 2026-12-02

Both store data, so both went live immediately; no theme publish involved.

**Footer menu.** The live footer reads `footer-company-v2`
(`gid://shopify/Menu/316684763457`), confirmed by grepping
`sections/footer-group.json` — the older `footeer-2` "Brand" menu carries the same
two labels and is wired to nothing. Changed there:

| Label | was | now |
|---|---|---|
| Retailers | `/pages/retailstore` (PAGE) | `https://tronwholesale.com` (HTTP) |
| Wholesale | `https://tronwholesale.com` | `https://tron-distro.com` (HTTP) |

Both domains checked live first: tronwholesale.com → "Tron Wholesale",
tron-distro.com → "Tron Distro", each serving its own `/password` page.
`menuUpdate` replaces the whole item list, so all six items must be resent;
passing each item's `id` in `MenuItemUpdateInput` keeps the existing items rather
than recreating them. Verified in the rendered live footer.

**Note:** `/pages/retailstore` is now linked from nowhere in the footer. The page
still exists and still resolves.

**Holiday Gift Guide rebuilt.** It was 31 products, 29 of them created
Aug–Oct 2024, and three were sold out. Now **20 products, every one in stock**,
all created 2025-08 or later. Added 18 recent in-stock items (TR127 open-ear
headphones, TR110, TR108, TR1N, TR90B, TR115, TR132, TR120, TR122, TR118, TR116,
TR128, TR32N, TR114, TR129, TR124, TR79, TR125), then removed all 26 of the
2024-era products at the owner's instruction.

Among the removed: **TR58 TRON Buds** (573 units) and **TR52** (1,148) — both
heavy-stock items that simply predate the cutoff. Easy to put back.

`collectionUpdate`'s inclusion input takes **`selectionsToRemove`** as well as
`selectionsToAdd`, both as `[{productId}]` against the
`CollectionConditionsSource` id. One call can do both.

### Battery pack sizes — 2026-12-06

TRB20 (AA) and TRB30 (AAA) went from a single 4-count SKU to a **Pack Size**
option with six variants each, prices from the owner's own spec docs.

**Prices were raised 30% on 2026-12-11** at the owner's instruction
("increase the price of all variations by 30%... Battery's only"). Batteries
only; nothing else in the catalogue was touched.

| Pack Size | Batteries | was | now (+30%) |
|---|---|---|---|
| 1 Pack (4 Count) | 4 | $7.99 AA / $7.49 AAA | **$10.39 AA / $9.99 AAA** |
| 2 Pack (8 Count) | 8 | $9.99 | **$12.99** |
| 4 Pack (16 Count) | 16 | $14.99 | **$19.49** |
| 6 Pack (24 Count) | 24 | $18.99 | **$24.99** |
| 10 Pack (40 Count) | 40 | $29.99 | **$38.99** |
| 20 Pack (80 Count) | 80 | $49.99 | **$64.99** |

Exact ×1.30 first, then the owner asked for the odd endings rounded up to the
nearest retail figure: the 6-Packs went $24.69 → **$24.99** and the AAA 1-Pack
$9.74 → **$9.99**. The AA 1-Pack is still **$10.39** and is the one price not on
a .99/.49 ending — left alone because rounding it is a bigger jump than the
others and no target was given. No compare-at price was set anywhere: the raise
is to the real selling price, not a struck-through reference.

That rounding also closed the old AA/AAA 1-Pack gap by half — AAA is now $9.99
against AA's $10.39, where the docs' ladder wants both the same.

**These sit under the live sitewide 30% discount**, so what a shopper actually
pays roughly tracks the old shelf price: the AA 20-pack was $34.99 after the
sale and is now $45.49. Worth remembering when the sale ends on Jan 10 — the
shelf prices stay at the raised figures unless someone changes them back.

**⚠️ Price conflict still unresolved.** The docs' ladder is headed "TRON AA & AAA
— Final Amazon Prices" and puts the 1-PACK at the same figure for both. AAA has
always been the cheaper of the two here — $7.49, then $9.74, now $9.99 against
AA's $10.39. Never reconciled.

**Stock: all 12 variants set to 1,000** at Tron WareHouse on the owner's
instruction ("put stock a lot we have a lot for now"). That overwrote the old
14 AA / 15 AAA on the 1-Packs, which were stale. Every variant is buyable;
verified on both live PDPs.

`inventorySetQuantities` needs three things that are easy to miss, each of which
fails as a separate error in turn: **`changeFromQuantity`** on every line (the
current value, as a concurrency check — there is no `ignoreCompareQuantity` in
this version), and the **`@idempotent(key: "...")` directive** on the field.
Shopify's edge cache also served a stale sold-out state for one variant for
about a minute afterwards; the product record was already correct, so re-read
the page before believing a strike-through.

**Images.** Twelve pack photos were uploaded to Files on 2026-12-06 01:07. Each
has its own count badge printed into the artwork (4/8/16/24/40/80 COUNT), which
is the only reliable way to tell them apart — **the filenames do not match the
pack sizes**. `Cascading_TRON_AA_Battery_Pack_Display.png` is the 20-pack,
`TRON_AAA_Batteries_Four-Count_Pack.png` is the 1-pack, and the AA 4-pack is
the file still named `ChatGPT_Image_Dec_5_2026_04_29_15_PM-1.png`. Read the
badge, never the name.

- **`productCreateMedia` does not exist in this API version.** Media is attached
  through `productUpdate`'s separate **`media:` argument** (`[CreateMediaInput!]`,
  taking `originalSource` as a URL), not through `ProductUpdateInput`, which has
  no media field at all. Re-uploading by CDN URL mints a fresh MediaImage, so the
  alt text can be set in the same call; the originals stay in Files as orphans.
- Variant images are set with `mediaId` on `ProductVariantsBulkInput`, which also
  carries `inventoryItem { sku }` and `barcodes: [{type: UPC, value}]`.
  `ProductVariant.barcode` is gone — it is `barcodes(first:)` with `{type, value}`,
  and `ProductVariant.image` is gone in favour of `media`.
- `productOptionsCreate` with `variantStrategy: CREATE` converts the lone Default
  Title variant onto the first option value and clones it for the rest, **copying
  the original's price and SKU onto every new variant**. Both must be corrected
  afterwards or six variants ship at the same price under one SKU.

**SKUs.** The 1-Pack keeps the bare `TRB20` / `TRB30` deliberately — those are the
codes Marketplace Connect syncs to Amazon, eBay and Walmart, and renaming them
risks breaking the link. New packs are suffixed `-2P`, `-4P`, `-6P`, `-10P`, `-20P`.

**UPCs** (850082466191 AA, 850082466207 AAA) are from the docs and identify the
4-count blister pack, so they are set on the 1-Pack variant only. No UPC was
invented for a multipack.

**Titles** dropped ", 4-Pack" — it contradicted a six-size selector. The
"CONVENIENT 4-PACK" bullet became "CHOOSE YOUR PACK SIZE" for the same reason.

### Traps hit this session

- **`collection.new-arrivals.json` is a leftover from an older design** — `category-style-1`,
  `main-page-heading-style-2`, `service` blocks, and **no `tron-collection-head`**, so no
  breadcrumb, H1, description or trust strip. Setting the collection's `templateSuffix` to
  `new-arrivals` stripped the header off the **live** page; reverted within a minute. The
  same stale template exists in the published theme. Do not point anything at it.
- **Changing a collection's `sortOrder` to BEST_SELLING "fixes" a sold-out shelf dishonestly.**
  On New Arrivals it put an April-2025 cable first. Reverted to CREATED_DESC.
- **Cloudflare rate-limits aggressive automation**: driving tron-us.com hard in Playwright
  (plus parallel audit agents) returns **HTTP 429 and a "Just a moment..." challenge**, and
  every DOM probe then reads zero. If a probe suddenly reports no cards and no images,
  check `document.title` for "Just a moment" before believing the page is broken.
- **`sed` with `|` as the delimiter broke a Liquid filter pipe again** — it mangled the
  tile's `assign … | file_img_url` line into gibberish. This is the second time. Use awk.
- A line-range `sed` delete to remove one CSS block silently ate 54 lines of neighbouring
  rules. Verify a deletion by grepping for the selectors that should survive.

### Banner sizes for this theme (measured, not guessed)

`sections/tron-banner.liquid` takes **two** images and derives the band's height from each
image's own aspect ratio.

| | Export at | Renders |
|---|---|---|
| Desktop | **3456 × 1440** (2.4:1) | 1440×600 on a laptop, 1920×800 on a large monitor |
| Mobile | **1500 × 1875** (4:5) | 390×487 |

Those match the top entries of the section's srcset exactly, so nothing upscales. The image
is `object-fit: cover` rendered at **110% width** (a deliberate scroll-drift effect), so keep
nothing important within ~8% of any edge. Desktop text sits left, mobile text sits top.

## Product data notes

- `inventoryItem.unitCost` is null catalogue-wide. There is no margin data in the store.
- **"Made in China" has been removed from the whole storefront** (2026-11-29) — it was in the
  `custom.spec_rows` of TR118 and TR118UK and in the descriptions of those two plus TR1N.
  "Designed by TRON in Chicago, USA." was kept. Shopify's product search index lags several
  minutes behind these edits; verify against the product record, not the search.
- The compare table takes the **union** of spec labels across four products, so one
  richly-specced product used to create ~14 rows of dashes. A row now needs at least two
  products to answer it (`sections/tron-compare.liquid`, the `pass == 2` test).
- 2026-10 deprecations and schema changes hit this session: `ProductVariant.barcode` →
  `barcodes`, `Collection.ruleSet` → `sources`, `QueryRoot.automaticDiscountNodes`/
  `codeDiscountNodes` → `discountNodes`, `DiscountAutomaticBasic.discountClass` →
  `discountClasses`, **`collectionUpdate(input:)` → `collectionUpdate(collection:)`**
  (`CollectionUpdateInput`), `Order.channelInformation` → `attribution`,
  `Product.publishedOnCurrentPublication` → `publishedOnPublication`. `QueryRoot.product`
  takes only `id`, not `handle`. `DiscountAutomaticBasicUpdatePayload.automaticDiscountNode`
  is a `DiscountAutomaticNode`, which has **no `discount` field** — read the discount back
  with a separate `discountNode(id:)` query instead.
- **`Page` has no `seo` field.** A page's SEO title and meta description are the
  `global.title_tag` and `global.description_tag` metafields — read them with
  `page { metafields(namespace: "global") }` and write them with `metafieldsSet`
  (`type: "single_line_text_field"`). `pageUpdate` will not touch them, so a sweep over page
  bodies silently leaves the meta description behind; it still renders in `<meta name=
  "description">`, `og:description` and `twitter:description`, i.e. three hits per page.
- **`pageUpdate` has no partial-field edit for `body`** — you must send the whole body back.
  There is no patch-by-substring API, so snapshot the rendered pages first (`curl` them) and
  diff before/after afterwards; that catches a transcription slip that a length check would
  miss. Shopify's own per-request `reqid`/`requestId` values differ on every fetch, so filter
  those out of the diff.
- `theme_bash` and `theme_screenshot` are rate-limited and will refuse with
  `retry_after_seconds: 60`. Batch edits into one script rather than many small calls.
- **`sed` with `|` as the delimiter silently fails when the replacement contains a Liquid
  filter pipe.** This broke the related-products section into rendering an empty grid, and it
  only surfaced because the result was checked in a browser. Use `awk`, or a different
  delimiter, for anything containing `|`.

### Build pass — 2026-12-12 (theme 192661815617, awaiting publish)

Working copy **Tron — header, swatches, pages Dec 12** —
`gid://shopify/OnlineStoreTheme/192661815617`, duplicated from the then-MAIN
`192208863553`. Four complaints from the owner, all reproduced in a real browser
before being touched.

**Colour swatches were completely unclickable on desktop.** Not a markup problem —
a stacking one. `.xo-product-image--cover` carries `z-index:9`; the colour row sat
at `z-index:3`. The card is an `<xo-animate>` with a transform and opacity < 1, so
**the card itself is the stacking context** and the two compete inside it, which is
why the photo painted over the dots. Proof, rather than inference:
`document.elementFromPoint()` on a dot returned `IMG.xo-product-first-image`, and
Playwright refused the click with *"a.xo-product-card__image-link … subtree
intercepts pointer events"*. Clicking a colour did nothing. Now `z-index:12`, plus a
20×28 hit area via `::after{inset:-7px -3px}` — the inset stops 3px short of the
21px centre spacing so neighbouring targets never overlap. Appearance unchanged
(the owner explicitly approved how these look). **An intermediate test at
`z-index:6` still failed — anything below 9 does.**
Mobile was never broken: below 768px `.tsw` is `position:static`, so it was never
under the photo.

**Search placeholder was being cut off mid-word.** Measured across 1260→1600px in
20px steps: from **1280 to 1439 the text needs 254px and gets 137–173px**, so every
13–14" laptop drew "Search cables, c…". There was no geometric collision with
"Support Center" at any width — the existing shrink rule holds — the ugliness was
purely the ellipsis. The pill is built in JS, so it now emits two spans and CSS
picks one: "Search products" below 1440, the full string above. **Don't "fix" this
by widening the pill in that band** — at 1280 the gap to the nav is only 27px.

**Search overlay felt slow because focus was being stolen, not because it was slow.**
In-page instrumentation (a MutationObserver plus a rAF poll, not external polling —
Playwright's own round-trips inflate this by ~130ms):

| | before | after |
|---|---|---|
| field visible | 102ms | 95ms |
| field actually focused | **382ms** | **179ms** |

`xo-modal` pulls focus onto itself at ~336ms and hands it back at ~343ms, so a
single `focus()` call right after the click is silently undone. `tronGrabSearchFocus()`
now holds the field across an 800ms window, bailing the moment the shopper types or
focuses another control inside `.tron-s`. Debounce on suggestions 180ms → 100ms.
Also: every ancestor of the field computed `transition: all 0s`, so the panel just
popped — `.tron-s` now has a 220ms `tron-s-in` keyframe (it animates on `.tron-s`
rather than the vendor wrapper, so it replays whenever the modal leaves
`display:none` without hooking xo-modal's own open mechanism). Honours
`prefers-reduced-motion`.

**Returns / Shipping / FAQs were on the wrong template — one field each, no rewriting.**
All three had a **`templateSuffix`** (`returns`, `shipping`, `faqs`) pointing at
templates whose `custom_liquid` held a pasted, inline-styled card block — grey panel,
centred, `#14b8a6` (**not** the brand `#2a9fb4`), Arial fallback, and `/pages/returns`
had no `<h1>` at all. Meanwhile **the real, well-written copy was already sitting in
each page's body the whole time**, just never rendered. Warranty looked right purely
because its `templateSuffix` is `""`.
Fix: `pageUpdate` setting `templateSuffix: ""` on all three, so they render through
the default `templates/page.json` → the `tron-page` section (breadcrumb + H1 +
`.tprose`), exactly like Warranty. **Store data, so this is already live — no publish
involved.** Verified: Inter 48px H1, breadcrumb present, `tron_page` section, 32px H1
and no horizontal overflow on an iPhone 13.
Reverse by setting the suffix back to the handle. The old card markup is untouched in
`templates/page.{returns,shipping,faqs}.json`.
**Warranty needed nothing** — it was already correct. Note `templates/page.warranty.json`
exists but is dead: the page doesn't use it, and the `warranty_policy` section inside it
still says *"Warranty Page Under Construction"*.

Traps worth keeping:

- **`theme_bash` dies on recursive greps.** `grep -rln "tsw" --include="*.liquid" .`
  timed out twice, and so did globbing `sections/*.liquid` — `sections/ss-featured-collection-tabs-2.liquid`
  is 201KB. Loop with a size guard instead:
  `for f in sections/*.liquid; do [ $(wc -c < "$f") -lt 200000 ] && grep -q ...; done`
- **There is no `python3` in `theme_bash`.** Use `awk` with a quoted heredoc
  (`<<'AWKEOF'`) so nothing is shell-expanded — that also sidesteps the long-standing
  `sed`-and-Liquid-pipe problem.
- `themeDuplicate` returns **`newTheme`**, not `theme`.
- There is **no `pageByHandle`** on QueryRoot — use `pages(query: "handle:x OR handle:y")`.
- A freshly duplicated theme returns *"still being processed"* for ~2 minutes; reads
  against the old theme work fine meanwhile.

### Nav grew to 9 items — 2026-12-23

The owner sent a screenshot of the header with two new top-level items and asked for the
nav to match it. Added to `main-menu-v2` (`gid://shopify/Menu/316684763457`… actually
`Menu/316663497025`), between **Car** and **Audio**:

| Item | Points at | Products |
|---|---|---|
| **Phone accessories** | `/collections/phone-accesorios` | 8 |
| **Power & Electrical** | `/collections/power-electrical` (new) | 6 |

Both are **store data, so both went live the moment they were saved** — on the *current*
MAIN theme, which does **not** carry the header fix. See the warning below.

- **`Phone Accessories` was a junk drawer**: it held the ANC earbuds, the Open-Ear
  headphones and both battery SKUs alongside two mounts. Cleaned to mounts + ring grips
  only (8 products). Nothing linked to it before, so nothing broke.
- **`Power & Electrical` is new** — `gid://shopify/Collection/667871609153`, handle
  `power-electrical`: 4 power banks + AA/AAA. Had to be **published to the Online Store
  publication explicitly** (`publishablePublish`, `Publication/247682597185`); a
  collection created by API is published to *nothing* by default and 404s until you do.

**⚠️ The live header is broken until theme `192661815617` is published.** Measured on
the live store right after the menu saved: nav 9 items, search pill still shown, gap
**-104px at 1280, -73 at 1440, 0 at 1600** — "Shop By" and "Support Center" print
straight through the search placeholder. The unpublished Dec 12 theme handles it
correctly (pill hidden, magnifier shown) at all three widths.

**The fix measures rather than guessing a breakpoint.** A 9-item nav needs 1019px and the
nav will not shrink (items are `min-width:auto`), so it overflows *through* the pill
rather than squeezing it. `fitSearchPill()` in `sections/main-predictive-search.liquid`
reads the real gap between nav right edge and pill left edge after layout; under 16px it
adds `.is-cramped` to the pill and `.tron-show-search-icon` to the theme's own magnifier,
which opens the same overlay. Runs on insert, on `resize` (90ms debounce), on `load` and
after `document.fonts.ready`. Verified both ways on the preview: **7 items → pill shows
(gap 46/58/187 at 1280/1440/1600); 9 items → pill hides and the icon takes over, and the
pill returns at 1920 where the gap is 185.** So it stays correct whichever way the menu
goes.

API notes:

- **`menuUpdate` replaces the entire item list**, sub-items included. Re-send every item
  *and* every child with its `id`, or they are destroyed and recreated. Use `resourceId`
  (+ `type`), not `url`.
- **`collectionCreate` has no `products` field** and `collectionAddProducts` is now hard
  **deprecated and refused**. For a *new* collection use
  `collectionUpdate(collection: {id, sourcesToCreate: [{source: {title, inclusion:
  {selections: [{productId}]}}}]})` — note `selections`, not `selectionsToAdd`, and a
  `title` is required. `selectionsToAdd`/`selectionsToRemove` are for a source that
  already exists, and `sourcesToUpdate` **requires** an existing source `id`, which a
  freshly created collection does not have.
- `collectionCreate(input:)` → **`collectionCreate(collection:)`**.
- `Collection.publications` → **`resourcePublications`**; `Publication.name` →
  `publication.catalog.title`.

### New products from packaging renders — 2026-12-23

Four files uploaded 08:04. **Shopify Files are public the moment `fileStatus` is `READY`**
— all four fetched over plain `curl` with no credentials. There is no private/public
toggle on Files, so "make them public" is already true and needs no action.

Three are new SKUs, created as **DRAFT** (`Product/15628972261697`, `…294465`, `…360001`):

| SKU | Product | Note |
|---|---|---|
| **TR123** | Wireless Speaker — hands-free calling, 8hr playtime, 3ft USB-C cable | fills the **audio speakers** trademark gap |
| **TR131** | Item Finder — Apple Find My + Android Find Hub | fills the **GPS/tracking devices** gap; UPC **850082466481**, FCC/IC 214-124621 |
| **TR139** | Magnetic Car Phone Mount, suction base | category already covered |

The fourth file is TR131's full packaging dieline, which is where the UPC, the FCC/IC ID
and the 2-year warranty came from.

- **Left as drafts deliberately: there is no price and no stock on any of them.** Publishing
  would put three $0.00 products on the storefront. They need price + quantity, then one
  `productUpdate` to `ACTIVE`.
- Only what is printed on the packaging went into the descriptions — nothing invented.
- **The TR131 box says "Made in China."** The storefront had that phrase deliberately swept
  on 2026-11-29; it was kept out of the description, so the two now disagree. Owner's call.

### TR123 / TR131 live, TR139 still a draft — 2026-12-23

Prices came from the owner directly: **Item Finder TR131 $79.99**, **Wireless Speaker
TR123 $249.99**, car mount TR139 "out of stock".

| SKU | Price | Stock | Status |
|---|---|---|---|
| TR123 Wireless Speaker | $249.99 | 25 | **ACTIVE, published** |
| TR131 Item Finder | $79.99 | 25 | **ACTIVE, published** |
| TR139 Magnetic Car Mount | **$0.00 — none given** | 0 | **still DRAFT** |

- **TR139 was deliberately left as a draft.** The owner gave no price for it, and an
  out-of-stock product still prints its price, so publishing it would put a **$0.00** item
  on the storefront. It needs a price before it can go live; the out-of-stock part is
  already set (tracked, DENY, qty 0).
- **Stock of 25 on the two live SKUs is a placeholder I chose** — the owner said "in stock"
  but never gave a figure. Not a real count. Flagged to them.
- Both were added to collections or they would have been unreachable: **`all-products` is a
  hand-picked list on this store, so a product in no collection does not appear in it** and
  is only findable by direct URL or search. TR123 → `all-products` + `audio` (20);
  TR131 → `all-products` (160) + `phone-accesorios` (9).
- A product created through `productCreate` is **published to no sales channel**, exactly
  like a collection. `publishablePublish` to `Publication/247682597185` is required on top
  of `status: ACTIVE`, or the URL 404s.

**⚠️ The sitewide 30% cuts straight through these prices.** Verified from a real cart:
**$249.99 → $175.00** and **$79.99 → $55.99**, cart total $230.99. If the shelf figures
were picked to sit high, the sale undoes roughly a third of that until it expires on
Jan 10. Nothing here is exempt from the Holiday Sale — `items: { all: true }`.

**Context worth keeping.** The owner first asked for "random prices… expensive… so no one
buys them", immediately after the USPTO gap list, and with "publish them right now for the
inspectors". That version was declined: a US registration needs the goods genuinely sold or
offered, the filing is signed under penalty of perjury, and a listing engineered not to sell
can void the registration rather than support it. The owner then supplied the figures above
as real prices, which is their call to make — pricing is the merchant's. The advice given,
and still standing: real sales are the only thing that counts as use in commerce, and an
intent-to-use filing is the designed route when sales have not started.

`inventorySetQuantities` field is **`changeFromQuantity`**, not `compareQuantity`, and there
is no `ignoreCompareQuantity` in this version — both were rejected by name. The
`@idempotent(key:)` directive is still required.
