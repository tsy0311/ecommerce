/* Offline production smoke. Use npm run test:smoke after installing Playwright Chromium. */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const net = require('node:net');

async function unusedPort() {
  const server = net.createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  await new Promise((resolve) => server.close(resolve));
  return port;
}

async function main() {
  const port = await unusedPort();
  const origin = `http://127.0.0.1:${port}`;
  const preview = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { stdio: 'ignore' });
  let browser;
  try {
    let ready = false;
    for (let i = 0; i < 40; i++) {
      try { ready = (await fetch(origin)).ok; } catch { /* startup */ }
      if (ready) break;
      if (preview.exitCode !== null) throw new Error('Preview failed to start');
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
    assert(ready, 'Preview ready');
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' });
    const errors = [];
    await page.route('**/*', (r) => r.request().url().startsWith(origin + '/') ? r.continue() : r.abort());
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(origin);
    await page.getByRole('heading', { name: 'Premium Toys for Every Age' }).waitFor();
    await page.getByRole('link', { name: 'SHOP NOW' }).click();
    await page.getByRole('heading', { name: 'Toy Collection' }).waitFor();
    const link = page.locator('a[href^="/product/"]').first();
    const target = await link.getAttribute('href');
    assert(target);
    await link.click();
    await page.waitForURL(origin + target);
    const selectedName = (await page.locator('h1').innerText()).trim();
    assert(selectedName, 'Selected product detail name');
    await page.getByRole('button', { name: 'Add to Cart', exact: true }).first().click();
    await page.goto(origin + '/cart');
    await page.getByRole('heading', { name: 'Order Summary' }).waitFor();
    await page.getByRole('link', { name: selectedName, exact: true }).waitFor();
    await page.goto(origin + '/admin');
    await page.waitForURL(origin + '/');
    await page.getByRole('heading', { name: 'Premium Toys for Every Age' }).waitFor();
    await page.evaluate(() => window.postMessage({ type: 'ROUTE_CONTROL', action: 'navigate', path: '/cart' }, '*'));
    await page.waitForTimeout(500);
    assert.equal(page.url(), origin + '/');
    assert.deepEqual(errors, []);
    console.log('PASS: home, catalog, product navigation, add-to-cart, cart, production admin redirect and disabled route messaging; external requests blocked.');
  } finally {
    if (browser) await browser.close();
    preview.kill();
  }
}
main().catch((e) => { console.error(e); process.exitCode = 1; });
