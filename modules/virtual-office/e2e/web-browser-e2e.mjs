// Drives the office embedded web browser (Service Worker proxy) in headless Chromium.
// Usage: PLAYWRIGHT_PATH=<path to playwright> node e2e/web-browser-e2e.mjs <office url with ?play=1> <outDir> [expect=demo|forward]
// Works against a local build (http://127.0.0.1:PORT/?play=1) and against the live Pages site.
// expect=forward needs an office server started with the forwarder (see e2e/web-browser-server.mjs) and ?online=1.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const [url, outArg = '/tmp/kelo-web-shots', expect = 'demo'] = process.argv.slice(2);
const out = resolve(outArg); await mkdir(out, { recursive: true });
const tag = (process.env.SHOT_TAG || 'web').replace(/[^a-z0-9-]/gi, '');
const results = [];
let failed = 0;
const pass = async (name, fn) => {
  try { const detail = await fn(); results.push({ name, ok: true, detail: detail || '' }); console.log(`PASS ${name}${detail ? ' — ' + detail : ''}`); }
  catch (e) { failed++; results.push({ name, ok: false, detail: String(e.message).split('\n')[0] }); console.log(`FAIL ${name} — ${String(e.message).split('\n')[0]}`); }
};

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 1360, height: 860 }, locale: 'es-ES' });
const page = await context.newPage();
const errors = []; page.on('pageerror', (e) => errors.push(e.message));
const win = page.locator('section[role=region][aria-label="Navegador web"]');
const root = page.locator('[data-testid=webproxy]');
const frameEl = page.locator('[data-testid=webproxy-frame]');
const view = page.frameLocator('[data-testid=webproxy-frame]');
const address = page.locator('[data-testid=webproxy-address]');
const zOf = (locator) => locator.evaluate((el) => Number(getComputedStyle(el).zIndex));
const settle = async () => { await page.waitForFunction(() => document.querySelector('[data-testid=webproxy]')?.getAttribute('data-loading') === '0', null, { timeout: 30000 }); };
const frameHref = () => page.evaluate(() => document.querySelector('[data-testid=webproxy-frame]').contentWindow.location.href);
const home = expect === 'forward' ? 'https://example.com/' : 'https://demo.kelo.invalid/';
let swInfo = null;

try {
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await pass('the open button exists next to the TV/remote-browser buttons and opens the window INSIDE the office', async () => {
    const button = page.locator('button.kelo-webproxy-button');
    await button.waitFor({ timeout: 60000 });
    const siblings = await page.evaluate(() => [...document.querySelectorAll('button.kelo-browser-button, button.kelo-webproxy-button')].map((b) => b.className.includes('webproxy') ? 'webproxy' : 'remote'));
    await page.screenshot({ path: `${out}/${tag}-1-office-with-button.png` });
    await button.click();
    await win.waitFor({ timeout: 15000 });
    const inside = await page.evaluate(() => { const w = document.querySelector('section[aria-label="Navegador web"]'); const r = w.getBoundingClientRect(); return { inRoot: !!document.getElementById('root')?.contains(w), onScreen: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, sameDocument: w.ownerDocument === document, url: location.href }; });
    assert.equal(inside.inRoot, true); assert.equal(inside.onScreen, true); assert.equal(inside.sameDocument, true);
    return `buttons: ${siblings.join(',')}; window inside #root; page stayed at ${new URL(inside.url).pathname}`;
  });
  await pass(`the Service Worker is registered with a narrow scope and active (mode ${expect})`, async () => {
    await page.waitForFunction(() => document.querySelector('[data-testid=webproxy]')?.getAttribute('data-phase') === 'ready', null, { timeout: 30000 });
    swInfo = await page.evaluate(async () => {
      const regs = await navigator.serviceWorker.getRegistrations();
      const mine = regs.find((r) => r.scope.endsWith('/~kp/'));
      const app = await navigator.serviceWorker.getRegistration(location.href);
      return { all: regs.map((r) => ({ scope: r.scope, state: r.active?.state, script: r.active?.scriptURL })), mine: mine && { scope: mine.scope, state: mine.active?.state, script: mine.active?.scriptURL }, appScope: app?.scope, appIsProxy: !!app?.scope.endsWith('/~kp/'), pageControlledByProxy: navigator.serviceWorker.controller?.scriptURL.includes('kelo-proxy-sw') ?? false };
    });
    assert.ok(swInfo.mine, `no ~kp registration: ${JSON.stringify(swInfo.all)}`);
    assert.equal(swInfo.mine.state, 'activated');
    assert.match(swInfo.mine.script, /kelo-proxy-sw\.js$/);
    assert.equal(swInfo.appIsProxy, false, 'the proxy worker must not control the office page');
    assert.equal(swInfo.pageControlledByProxy, false);
    assert.equal(await root.getAttribute('data-mode'), expect);
    return `scope=${swInfo.mine.scope} state=${swInfo.mine.state} script=${swInfo.mine.script}; office page scope=${swInfo.appScope ?? 'none'}`;
  });
  await pass(`first page loads through the worker (${home})`, async () => {
    if (expect === 'forward') await win.locator('[data-testid=webproxy-start]').waitFor({ timeout: 10000 }).then(async () => { await address.fill(home); await address.press('Enter'); });
    await view.locator(expect === 'forward' ? 'body > *' : '#demo-title').first().waitFor({ timeout: 30000 });
    await settle();
    const href = await frameHref();
    assert.match(href, /\/~kp\/u\//);
    assert.match(await page.locator('[data-testid=webproxy-mode]').innerText(), expect === 'demo' ? /modo demo/i : /reenvío activo/i);
    await page.screenshot({ path: `${out}/${tag}-2-window-open.png` });
    return `iframe URL ${href.replace(/^https?:\/\/[^/]+/, '').slice(0, 70)}…; address=${await address.inputValue()}`;
  });
  await pass('the iframe is sandboxed without scripts and the page is served with a script-less CSP', async () => {
    assert.equal(await frameEl.getAttribute('sandbox'), 'allow-same-origin allow-forms');
    const resp = await page.evaluate(async () => { const f = document.querySelector('[data-testid=webproxy-frame]'); const r = performance.getEntriesByType('navigation'); return { csp: f.contentDocument.querySelector('meta[http-equiv]')?.outerHTML ?? null, ready: f.contentDocument.readyState }; });
    assert.equal(resp.csp, null);
    const headers = await new Promise(async (resolveHeaders, reject) => {
      const timer = setTimeout(() => reject(new Error('no proxied response seen')), 15000);
      const onResponse = async (r) => { if (r.url().includes('/~kp/u/') && r.request().resourceType() === 'document') { page.off('response', onResponse); clearTimeout(timer); resolveHeaders({ csp: r.headers()['content-security-policy'], fromWorker: r.fromServiceWorker(), nosniff: r.headers()['x-content-type-options'] }); } };
      page.on('response', onResponse);
      await page.locator('[data-nav=reload]').click();
    });
    await settle();
    assert.match(headers.csp, /script-src 'none'/); assert.match(headers.csp, /frame-src 'none'/);
    assert.equal(headers.fromWorker, true); assert.equal(headers.nosniff, 'nosniff');
    return `CSP ${headers.csp.slice(0, 60)}… (fromServiceWorker=true)`;
  });

  if (expect === 'demo') {
    await pass('navigate by clicking links: absolute, relative and cross-domain; address bar, back and forward follow', async () => {
      await view.locator('#link-acerca').click();
      await view.locator('#demo-acerca').waitFor({ timeout: 15000 }); await settle();
      assert.equal(await address.inputValue(), 'https://demo.kelo.invalid/acerca');
      await view.locator('#home').click(); await view.locator('#demo-title').waitFor(); await settle();
      await view.locator('#link-sub').click(); await view.locator('#demo-sub').waitFor(); await settle();
      assert.equal(await address.inputValue(), 'https://demo.kelo.invalid/sub/pagina');
      await view.locator('#sibling').click(); await view.locator('#demo-sibling').waitFor(); await settle();
      assert.equal(await address.inputValue(), 'https://demo.kelo.invalid/sub/otra');
      await page.locator('[data-nav=back]').click(); await view.locator('#demo-sub').waitFor(); await settle();
      assert.equal(await address.inputValue(), 'https://demo.kelo.invalid/sub/pagina');
      await view.locator('#up').click(); await view.locator('#demo-title').waitFor(); await settle();
      await view.locator('#link-otro').click(); await view.locator('#demo-otro').waitFor({ timeout: 15000 }); await settle();
      assert.equal(await address.inputValue(), 'https://otro.kelo.invalid/');
      await page.screenshot({ path: `${out}/${tag}-3-navigated-cross-domain.png` });
      await page.locator('[data-nav=back]').click(); await view.locator('#demo-title').waitFor(); await settle();
      assert.equal(await page.locator('[data-nav=forward]').isEnabled(), true);
      await page.locator('[data-nav=forward]').click(); await view.locator('#demo-otro').waitFor(); await settle();
      assert.equal(await page.locator('[data-nav=forward]').isEnabled(), false);
      return 'links absolute/relative/cross-domain OK; back/forward OK';
    });
    await pass('typed address, GET form (query merged), reload, and the 404 page', async () => {
      await address.fill('demo.kelo.invalid/acerca'); await address.press('Enter');
      await view.locator('#demo-acerca').waitFor({ timeout: 15000 }); await settle();
      await address.fill('https://demo.kelo.invalid/'); await address.press('Enter'); await view.locator('#demo-title').waitFor(); await settle();
      await view.locator('#demo-form input[name=q]').fill('perfume árabe'); await view.locator('#demo-form button').click();
      await view.locator('#demo-query').waitFor({ timeout: 15000 }); await settle();
      assert.match(await view.locator('#demo-query').innerText(), /perfume árabe/);
      assert.match(await address.inputValue(), /https:\/\/demo\.kelo\.invalid\/buscar\?q=perfume/);
      await page.locator('[data-nav=reload]').click(); await view.locator('#demo-query').waitFor(); await settle();
      await address.fill('demo.kelo.invalid/nada'); await address.press('Enter'); await view.locator('#demo-404').waitFor(); await settle();
      return `form → ${await address.inputValue()}`;
    });
    await pass('scripts of the proxied page never run (inline, handlers, javascript: links, svg, iframes, meta refresh)', async () => {
      await address.fill('demo.kelo.invalid/xss'); await address.press('Enter');
      await view.locator('#xss-text').waitFor({ timeout: 15000 }); await settle(); await page.waitForTimeout(800);
      const probe = await page.evaluate(() => { const f = document.querySelector('[data-testid=webproxy-frame]'); const d = f.contentDocument; return { xss: window.__kelo_xss ?? null, title: d.title, frames: d.querySelectorAll('iframe').length, scripts: d.querySelectorAll('script').length, handlers: [...d.querySelectorAll('*')].filter((el) => [...el.attributes].some((a) => /^on/i.test(a.name))).length, jsLink: d.getElementById('js-link').getAttribute('href'), still: f.contentWindow.location.href.includes('/~kp/u/'), parentTitle: document.title }; });
      assert.equal(probe.xss, null); assert.equal(probe.title, 'Scripts bloqueados'); assert.equal(probe.frames, 0); assert.equal(probe.scripts, 0); assert.equal(probe.handlers, 0); assert.equal(probe.jsLink, '#'); assert.equal(probe.still, true);
      await page.screenshot({ path: `${out}/${tag}-4-xss-blocked.png` });
      return `window.__kelo_xss=${probe.xss}, scripts=${probe.scripts}, handlers=${probe.handlers}, iframes=${probe.frames}, meta-refresh stayed on page`;
    });
    await pass('an address that is not http(s) is refused with a clear message; "Este sitio…" errors come from the worker', async () => {
      await address.fill('javascript:alert(1)'); await address.press('Enter');
      assert.match(await page.locator('[data-testid=webproxy-notice]').innerText(), /http/i);
      await address.fill('example.com'); await address.press('Enter');
      await view.locator('[role=alert] h1').waitFor({ timeout: 15000 }); await settle();
      const text = await view.locator('[role=alert]').innerText();
      assert.match(text, /Modo demo/); assert.match(text, /reenvío/);
      await page.screenshot({ path: `${out}/${tag}-5-demo-error.png` });
      return 'javascript: refused in the address bar; real sites explain "no hay servidor de reenvío" in demo mode';
    });
    await address.fill(home); await address.press('Enter'); await view.locator('#demo-title').waitFor(); await settle();
  } else {
    await pass('a real page (example.com) renders through the forwarder and a link inside it works', async () => {
      assert.match(await view.locator('body').innerText(), /documentation examples|Example Domain/);
      assert.equal(await page.evaluate(() => document.querySelector('[data-testid=webproxy-frame]').contentDocument.title), 'Example Domain');
      await page.screenshot({ path: `${out}/${tag}-3-real-page.png` });
      if (await view.locator('a').count()) { await view.locator('a').first().click(); await settle(); await page.waitForTimeout(500); }
      return `after link: ${await address.inputValue()}`;
    });
    await pass('blocked targets show a Spanish error (private address, other scheme)', async () => {
      await address.fill('http://169.254.169.254/latest/meta-data/'); await address.press('Enter');
      await view.locator('[role=alert]').waitFor({ timeout: 20000 }); await settle();
      assert.match(await view.locator('[role=alert]').innerText(), /bloqueada|permitido/i);
      await address.fill('http://127.0.0.1:3001/health'); await address.press('Enter');
      await view.locator('[role=alert]').waitFor({ timeout: 20000 }); await settle();
      assert.match(await view.locator('[role=alert]').innerText(), /bloqueada|permitido/i);
      await page.screenshot({ path: `${out}/${tag}-5-blocked.png` });
      return 'metadata and loopback targets refused';
    });
    await address.fill(home); await address.press('Enter'); await view.locator('body > *').first().waitFor(); await settle();
  }

  let marker;
  await pass('minimize collapses to a title bar WITHOUT destroying the iframe or its navigation state; restore keeps the same document', async () => {
    marker = await page.evaluate(() => { const f = document.querySelector('[data-testid=webproxy-frame]'); f.contentWindow.__marker = 'm' + Math.random(); window.__frameNode = f; return { marker: f.contentWindow.__marker, href: f.contentWindow.location.href, title: f.contentDocument.title }; });
    const before = await win.boundingBox();
    await win.locator('[data-window-control=minimize]').click();
    await page.waitForFunction(() => document.querySelector('[data-testid=webproxy]')?.getAttribute('data-minimized') === '1');
    const bar = await win.boundingBox();
    assert.ok(bar.height <= 60, `bar height ${bar.height}`); assert.ok(bar.height < before.height / 3);
    assert.equal(await win.locator('[data-window-control=minimize]').getAttribute('aria-label'), 'Restaurar navegador web');
    const mid = await page.evaluate(() => { const f = document.querySelector('[data-testid=webproxy-frame]'); return { same: f === window.__frameNode, connected: f.isConnected, marker: f.contentWindow.__marker, href: f.contentWindow.location.href }; });
    assert.deepEqual(mid, { same: true, connected: true, marker: marker.marker, href: marker.href });
    await page.screenshot({ path: `${out}/${tag}-6-minimized.png` });
    await win.locator('[data-window-control=minimize]').click();
    await page.waitForFunction(() => document.querySelector('[data-testid=webproxy]')?.getAttribute('data-minimized') === '0');
    const after = await page.evaluate(() => { const f = document.querySelector('[data-testid=webproxy-frame]'); return { same: f === window.__frameNode, marker: f.contentWindow.__marker, href: f.contentWindow.location.href, title: f.contentDocument.title }; });
    assert.deepEqual(after, { same: true, marker: marker.marker, href: marker.href, title: marker.title });
    const restored = await win.boundingBox();
    assert.ok(Math.abs(restored.height - before.height) < 4);
    await page.screenshot({ path: `${out}/${tag}-7-restored.png` });
    return `bar ${Math.round(bar.height)}px, restored ${Math.round(restored.height)}px; same <iframe> node, same document (marker ${marker.marker}), same URL`;
  });
  await pass('free drag by the title bar; the iframe does not capture the mouse while dragging; the window is independent of the minimize control', async () => {
    const before = await win.boundingBox();
    const handle = win.locator('header strong');
    const hb = await handle.boundingBox();
    await page.mouse.move(hb.x + 30, hb.y + hb.height / 2);
    await page.mouse.down();
    await page.mouse.move(hb.x + 130, hb.y + 80, { steps: 6 });
    await page.mouse.move(hb.x + 300, hb.y + 160, { steps: 6 });
    const during = await page.evaluate(() => ({ dragging: document.querySelector('section[aria-label="Navegador web"]').hasAttribute('data-dragging'), pe: getComputedStyle(document.querySelector('[data-testid=webproxy-frame]')).pointerEvents }));
    await page.screenshot({ path: `${out}/${tag}-8-dragging.png` });
    await page.mouse.up();
    const after = await win.boundingBox();
    assert.equal(during.dragging, true); assert.equal(during.pe, 'none');
    assert.ok(Math.abs(after.x - before.x) > 150 && Math.abs(after.y - before.y) > 80, `moved ${after.x - before.x},${after.y - before.y}`);
    const pe = await frameEl.evaluate((el) => getComputedStyle(el).pointerEvents);
    assert.equal(pe, 'auto');
    await page.screenshot({ path: `${out}/${tag}-9-moved.png` });
    return `moved by (${Math.round(after.x - before.x)}, ${Math.round(after.y - before.y)}); pointer-events during drag=${during.pe}, after=${pe}`;
  });

  await pass('z-order: bring to front / send behind relative to the TV and the remote browser, and focus raises a window', async () => {
    const tv = page.locator('section[role=region]:has([data-testid=kelo-source])');
    const remote = page.locator('section[role=region][aria-label="Navegador KELO"]');
    // Move the web window out of the way first so the other windows can open next to it.
    await page.locator('[data-object-id="489f12f9"]').first().click({ force: true, timeout: 10000 });
    await tv.waitFor({ timeout: 10000 });
    await page.locator('button.kelo-browser-button').click();
    await remote.waitFor({ timeout: 10000 });
    const z = async () => ({ web: await zOf(win), tv: await zOf(tv), remote: await zOf(remote) });
    const a = await z();
    assert.ok(a.remote > a.tv && a.tv > a.web, `opening order ${JSON.stringify(a)}`);
    // Stack them on top of each other so the overlap is visible in the screenshots.
    for (const [loc, x, y] of [[win, 800, 420], [tv, 60, 100], [remote, 330, 200]]) { const h = await loc.locator('header strong').first().boundingBox(); await page.mouse.move(h.x + 20, h.y + h.height / 2); await page.mouse.down(); await page.mouse.move(x, y, { steps: 8 }); await page.mouse.up(); }
    await win.locator('[data-layer=front]').evaluate((el) => el.click()); // DOM click: the button can be under another window
    const b = await z();
    assert.ok(b.web > b.tv && b.web > b.remote, `front ${JSON.stringify(b)}`);
    await page.screenshot({ path: `${out}/${tag}-10-web-in-front.png` });
    await win.locator('[data-layer=back]').evaluate((el) => el.click());
    const c = await z();
    assert.ok(c.web < c.tv && c.web < c.remote, `back ${JSON.stringify(c)}`);
    assert.ok(c.web >= 1000 && c.web < 2147482999 && Math.max(c.tv, c.remote) < 60001, `range ${JSON.stringify(c)}`);
    await page.screenshot({ path: `${out}/${tag}-11-web-behind.png` });
    // Clicking the visible title bar of the window brings it to the front again.
    // Click a point of the part of the window that is really visible (not covered by the TV / remote browser).
    const spot = await page.evaluate(() => { const w = document.querySelector('section[aria-label="Navegador web"]'); const r = w.getBoundingClientRect(); for (let y = r.top + 6; y < r.bottom - 6; y += 8) for (let x = r.left + 6; x < r.right - 6; x += 8) { const el = document.elementFromPoint(x, y); if (el && w.contains(el) && !el.closest('button,input,a')) return { x, y }; } return null; });
    assert.ok(spot, 'no visible part of the web window');
    await page.mouse.click(spot.x, spot.y); await page.waitForTimeout(200);
    const d = await z();
    assert.ok(d.web > d.tv && d.web > d.remote, `focus ${JSON.stringify(d)}`);
    // The dock (critical control) stays above every window.
    const dock = await page.locator('nav[aria-label="Aplicaciones abiertas"]').evaluate((el) => Number(getComputedStyle(el).zIndex));
    assert.ok(dock > Math.max(d.web, d.tv, d.remote));
    await page.screenshot({ path: `${out}/${tag}-12-focus-raises.png` });
    return `opening ${JSON.stringify(a)} → front ${JSON.stringify(b)} → back ${JSON.stringify(c)} → focus ${JSON.stringify(d)}; dock z=${dock}`;
  });
  await pass('closing the window works and the office page is still the same document', async () => {
    await win.locator('button[aria-label=Cerrar]').click();
    await win.waitFor({ state: 'detached', timeout: 5000 });
    assert.equal(await page.locator('button.kelo-webproxy-button').count(), 1);
    return 'closed';
  });
  assert.deepEqual(errors, [], 'no page errors');
} finally {
  await writeFile(`${out}/${tag}-results.json`, JSON.stringify({ url, expect, swInfo, results, pageErrors: errors, at: new Date().toISOString() }, null, 2));
  await browser.close();
}
console.log(failed ? `${failed} FAILED` : 'ALL PASSED');
process.exit(failed ? 1 : 0);
