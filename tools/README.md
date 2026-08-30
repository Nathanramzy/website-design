# tools

## screenshot.js

Renders a storefront URL in headless Chromium and writes a PNG, so theme work
can be checked visually instead of by reading Liquid.

    node tools/screenshot.js <url> <out.png>

Preview an unpublished theme by appending its numeric id:

    node tools/screenshot.js "https://tron-us.com/?preview_theme_id=183329718593" draft.png

Notes on this environment:

- Chromium ships at /opt/pw-browsers/chromium-1194/chrome-linux/chrome. Do not
  run `npx playwright install`; the pinned path is passed via executablePath.
- Outbound traffic goes through the local agent proxy. Chromium's default
  ClientHello is too large for the egress relay and every connection is reset,
  so the launch flags disable QUIC and post-quantum key agreement and cap TLS
  at 1.2. Removing those flags breaks all navigation with ERR_CONNECTION_RESET.
- Requests to hosts outside the store and Shopify/Shogun CDNs are aborted to
  keep the proxy from being flooded by third-party trackers.
