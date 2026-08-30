const { chromium } = require('playwright');
(async () => {
  const url = process.argv[2], out = process.argv[3];
  const b = await chromium.launch({
    executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome',
    args: ['--no-sandbox','--disable-dev-shm-usage','--disable-quic','--disable-features=PostQuantumKyber,X25519Kyber768Draft00,UseMLKEM,EncryptedClientHello,AsyncDns','--ssl-version-max=tls1.2'],
    proxy: { server: 'http://127.0.0.1:42937' },
  });
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, ignoreHTTPSErrors: true });
  const p = await ctx.newPage();
  // drop third-party trackers so the proxy isn't flooded
  await ctx.route('**/*', r => {
    const h = new URL(r.request().url()).hostname;
    const ok = h.endsWith('tron-us.com') || h.endsWith('shopify.com') || h.endsWith('shopifycdn.com') || h.endsWith('shopifysvc.com') || h.endsWith('getshogun.com') || h.endsWith('shogun.com');
    return ok ? r.continue() : r.abort();
  });
  for (let i = 1; i <= 3; i++) {
    try { await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 }); break; }
    catch (e) { console.log('attempt ' + i + ' failed: ' + e.message.split('\n')[0]); if (i === 3) throw e; await p.waitForTimeout(3000); }
  }
  await p.waitForTimeout(5000);
  await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 800) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 120)); } window.scrollTo(0, 0); });
  await p.waitForTimeout(1500);
  console.log('rendered theme:', await p.evaluate(() => window.Shopify?.theme ? window.Shopify.theme.name + ' / ' + window.Shopify.theme.id + ' / ' + window.Shopify.theme.role : 'unknown'));
  await p.screenshot({ path: out, fullPage: false });
  await b.close();
})();
