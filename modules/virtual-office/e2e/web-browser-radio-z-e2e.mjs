// Live z-order check of the web browser window against the radio, the TV and the remote browser.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const [url, outDir] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', headless: true });
const page = await (await browser.newContext({ viewport: { width: 1360, height: 860 }, locale: 'es-ES' })).newPage();
const z = (l) => l.evaluate((el) => Number(getComputedStyle(el).zIndex));
const out = {};
try {
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.locator('button.kelo-radio-button').waitFor({ timeout: 20000 });
  const open = (sel) => page.locator(sel).evaluate((e) => e.click());
  await open('button.kelo-radio-button');
  const radio = page.locator('section[role=region][aria-label^="Radio KELO"]');
  await radio.waitFor({ timeout: 10000 });
  await open('button.kelo-browser-button');
  const remote = page.locator('section[role=region][aria-label="Navegador KELO"]');
  await remote.waitFor({ timeout: 10000 });
  await open('button.kelo-webproxy-button');
  const web = page.locator('section[role=region][aria-label="Navegador web"]');
  await web.waitFor({ timeout: 10000 });
  const tv = page.locator('section[role=region]:has([data-testid=kelo-source])');
  await page.locator('[data-object-id="489f12f9"]').first().click({ force: true, timeout: 10000 });
  await tv.waitFor({ timeout: 10000 });
  const drag = async (loc, x, y) => { const h = await loc.locator('header strong').first().boundingBox(); await page.mouse.move(h.x + 20, h.y + h.height / 2); await page.mouse.down(); await page.mouse.move(x, y, { steps: 8 }); await page.mouse.up(); };
  await drag(web, 500, 300); await drag(radio, 520, 330); await drag(tv, 60, 80); await drag(remote, 900, 500);
  const read = async () => ({ web: await z(web), radio: await z(radio), tv: await z(tv), remote: await z(remote) });
  out.opened = await read();
  await web.locator('[data-layer=front]').evaluate((e) => e.click()); await page.waitForTimeout(200);
  out.front = await read();
  assert.ok(out.front.web > Math.max(out.front.radio, out.front.tv, out.front.remote), 'front ' + JSON.stringify(out.front));
  await page.screenshot({ path: outDir + '/live-13-radio-web-front.png' });
  await web.locator('[data-layer=back]').evaluate((e) => e.click()); await page.waitForTimeout(200);
  out.back = await read();
  assert.ok(out.back.web < Math.min(out.back.radio, out.back.tv, out.back.remote), 'back ' + JSON.stringify(out.back));
  await page.screenshot({ path: outDir + '/live-14-radio-web-back.png' });
  // click the title of the web window on a visible point
  const b = await web.locator('header').boundingBox();
  let clicked = false;
  for (let x = b.x + 10; x < b.x + b.width - 10 && !clicked; x += 12) {
    const ok = await page.evaluate(([px, py]) => document.elementFromPoint(px, py)?.closest('section[role=region]')?.getAttribute('aria-label') === 'Navegador web', [x, b.y + 20]);
    if (ok) { await page.mouse.click(x, b.y + 20); clicked = true; }
  }
  await page.waitForTimeout(200);
  out.click = await read(); out.clickedVisiblePoint = clicked;
  assert.ok(clicked && out.click.web > Math.max(out.click.radio, out.click.tv, out.click.remote), 'click ' + JSON.stringify(out.click));
  await page.screenshot({ path: outDir + '/live-15-radio-web-click-raises.png' });
  out.ok = true;
} catch (e) { out.ok = false; out.error = String(e.message).split('\n')[0]; await page.screenshot({ path: outDir + '/live-13-radio-FAIL.png' }).catch(() => {}); }
console.log(JSON.stringify(out, null, 1));
fs.writeFileSync(outDir + '/live-radio-z-results.json', JSON.stringify(out, null, 1));
await browser.close();
process.exit(out.ok ? 0 : 1);
