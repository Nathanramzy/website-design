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
- **Alt text is complete as of 2026-11-28.** All ~695 media items across the 157
  active products carry alt text. Don't repeat that sweep — an earlier note here
  said it was empty everywhere, which was true once and is no longer.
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

- The preview URL is `https://52b60f-eb.myshopify.com/<path>?preview_theme_id=<id>`
  (the `theme_screenshot` result returns it). A browser hit on that URL shows the
  **last committed** state — `theme_bash` pending edits appear only in `theme_screenshot`.
  So commit before browser-verifying, or you will "verify" the old theme and conclude
  your edit failed.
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
- Product images are capped at 700w by the `xo-lazyload` runtime, though masters are
  1250–4000px. The cap is in minified vendor JS, not Liquid — `snippets/image.liquid` only
  emits a 100w placeholder. Not patched for that reason.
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
