# Tron — tron-us.com redesign

Working notes for the Shopify theme redesign. Everything here was verified against
the live store, not assumed.

## The store

- **Tron**, `tron-us.com`. Shopify plan, USD, CDT, United States.
- Reached through the Shopify MCP connection.

## Themes

Live theme (verified 2026-11-28) is **Tron — home page products (draft)** —
`gid://shopify/OnlineStoreTheme/189205250369`, role `MAIN`. Futurer
(`187515011393`) is **gone from the store**; don't go looking for it.

The redesign work lives in **Tron — rebuild Nov 27** —
`gid://shopify/OnlineStoreTheme/192114688321`, unpublished.

It is an XO / "xotiny" based theme: `xo-` prefixed web components, `xo-critical.min.js`,
`xo-webcomponents.min.js`, and an `xo-root` wrapper in `layout/theme.liquid`.
Standard Shopify 2.0 structure otherwise. `assets/styles.css` is ~300KB and
`config/settings_schema.json` ~57KB, so it is a large, heavily customised theme.

There are 19 other themes on the store, all unpublished or demo. Several are older
Tron variants (`Tron`, `Tron with Installments message`, `Updated copy of Tron | US`)
and several are stock themes (Whisper, Electro, Refresh, Savor, Horizon, Tinker,
Impact, Prestige, Concept, Yuva). Do not assume any of them is a safe scratch space —
ask first.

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

**Writes to the live/MAIN theme are NOT blocked** (verified 2026-11-28 — an earlier
note here claimed they were). `theme_bash` + `theme_commit` against the MAIN theme
go live the moment you commit, with no second confirmation. Treat every live-theme
edit as an outward-facing change and get the user's say-so first. `theme_screenshot`
renders pending edits before commit, so always look before you save.

So the workflow is: duplicate Futurer, rebuild inside the copy, user publishes.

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

This branch is now used from the `nathann` environment, described as having full network
access. **Verify it** — fetch a store image and actually Read it. If images cannot be
seen, say so plainly rather than working around it; the user's fallback is pasting
images into chat.

Being able to load an unpublished theme's preview URL (`/t/<n>`) matters as much as
seeing images: without it, any redesign is written blind, with no way to look at the
result or self-critique.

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
