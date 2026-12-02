// Television window controls in headless Chromium: window MINIMIZE (title bar) vs IPTV FULLSCREEN (button over the picture).
// Usage: PLAYWRIGHT_PATH=<path to playwright> node e2e/tv-controls-e2e.mjs <url> <outDir>
// Works against a local build (http://127.0.0.1:PORT/?play=1) and against the live Pages site (add ?cb=<timestamp>).
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const [url, outArg = '/tmp/kelo-tv-controls'] = process.argv.slice(2);
const out = resolve(outArg); await mkdir(out, { recursive: true });
const tag = (process.env.SHOT_TAG || 'ctl').replace(/[^a-z0-9-]/gi, '');
let failed = 0;
const pass = async (name, fn) => { try { const d = await fn(); console.log(`PASS ${name}${d ? ' — ' + d : ''}`); } catch (e) { failed++; console.log(`FAIL ${name} — ${String(e.message).split('\n')[0]}`); } };

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', headless: true });
const errors = [];

async function openTv(page) {
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  const tv = page.locator('[data-object-id="489f12f9"]').first();
  await tv.waitFor({ state: 'attached', timeout: 60000 });
  await tv.click({ force: true, timeout: 10000 });
  await page.locator('[data-testid=kelo-source]').waitFor({ timeout: 10000 });
  const toWindow = page.getByRole('button', { name: 'Catálogo', exact: true });
  if (await toWindow.count()) await toWindow.click();                      // wall mode -> window with the picture inside
  await page.locator('.kelo-tv-screen video[data-kelo-video]').waitFor({ timeout: 10000 });
  await page.evaluate(() => { window.__iptv = document.querySelector('video[data-kelo-video]'); });
}

const win = (page) => page.locator('section[role=region]:has([data-testid=kelo-source])');
const fsBtn = (page) => page.locator('[data-testid=kelo-iptv-fullscreen]');
const minBtn = (page) => win(page).locator('header [data-window-control=minimize]');
const state = (page) => page.evaluate(() => { const v = document.querySelector('video[data-kelo-video]'); return { same: v === window.__iptv, connected: !!v && v.isConnected, paused: v?.paused, muted: v?.muted, fs: document.fullscreenElement ? document.fullscreenElement.className : null, overlay: !!document.querySelector('[data-video-only]') }; });
const box = async (page) => (await win(page).boundingBox());
const near = (a, b, n = 2) => Math.abs(a - b) <= n;

for (const mode of ['native', 'overlay']) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'es-ES' });
  if (mode === 'overlay') await context.addInitScript(() => { Element.prototype.requestFullscreen = undefined; Object.defineProperty(document, 'fullscreenEnabled', { value: false }); });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(`${mode}: ${e.message}`));
  const P = { paused: false };
  const T = (s) => `[${mode}] ${s}`;
  try {
    await pass(T('TV opens in a window with the IPTV picture'), async () => { await openTv(page); await page.waitForFunction(() => !window.__iptv.paused, null, { timeout: 8000 }).catch(() => {}); P.paused = await page.evaluate(() => window.__iptv.paused); await page.screenshot({ path: `${out}/${tag}-${mode}-1-window.png` }); });

    await pass(T('both controls exist, are different, and live in different places'), async () => {
      const m = minBtn(page), f = fsBtn(page);
      assert.equal(await m.count(), 1); assert.equal(await f.count(), 1);
      const ml = await m.getAttribute('aria-label'), fl = await f.getAttribute('aria-label');
      assert.equal(ml, 'Minimizar ventana de la tele'); assert.equal(fl, 'Pantalla completa del IPTV');
      assert.notEqual(await m.getAttribute('title'), await f.getAttribute('title'));
      const inHeader = await f.evaluate((el) => !!el.closest('header')); assert.equal(inHeader, false, 'fullscreen is not in the window bar');
      assert.equal(await f.evaluate((el) => !!el.closest('.kelo-tv-screen')), true, 'fullscreen is inside the IPTV screen');
      const [mi, fi] = [await m.innerHTML(), await f.innerHTML()]; assert.notEqual(mi, fi);
      return `"${ml}" (window bar) vs "${fl}" (over the picture)`;
    });

    await pass(T('fullscreen: IPTV only grows; window stays; same <video> node; button toggles'), async () => {
      const b0 = await box(page);
      await fsBtn(page).click();
      await page.waitForFunction((m) => m === 'overlay' ? !!document.querySelector('[data-video-only]') : !!document.fullscreenElement, mode, { timeout: 5000 });
      const s = await state(page);
      assert.equal(s.same, true); assert.equal(s.connected, true);
      if (mode === 'native') assert.match(s.fs, /kelo-tv-screen/); else assert.equal(s.overlay, true);
      const holds = await page.evaluate(() => { const h = document.fullscreenElement || document.querySelector('[data-video-only]'); return h.contains(window.__iptv); });
      assert.equal(holds, true, 'the fullscreen container holds the <video>');
      const r = await page.evaluate(() => { const h = document.fullscreenElement || document.querySelector('[data-video-only]'); const q = h.getBoundingClientRect(); return { w: q.width, h: q.height }; });
      assert.ok(r.w >= 1270 && r.h >= 790, `fills the viewport (${r.w}x${r.h})`);
      assert.equal(await fsBtn(page).getAttribute('aria-label'), 'Salir de la pantalla completa del IPTV');
      assert.equal(await fsBtn(page).getAttribute('aria-pressed'), 'true');
      await page.screenshot({ path: `${out}/${tag}-${mode}-2-fullscreen.png` });
      await fsBtn(page).click();
      await page.waitForFunction(() => !document.fullscreenElement && !document.querySelector('[data-video-only]'), null, { timeout: 5000 });
      const b1 = await box(page);
      assert.ok(near(b0.x, b1.x) && near(b0.y, b1.y) && near(b0.width, b1.width) && near(b0.height, b1.height), 'window geometry untouched');
      assert.equal((await state(page)).same, true);
      assert.equal(await fsBtn(page).getAttribute('aria-label'), 'Pantalla completa del IPTV');
      return `${r.w}x${r.h}, exited with the same button`;
    });

    await pass(T('fullscreen exits with Esc'), async () => {
      await fsBtn(page).click();
      await page.waitForFunction((m) => m === 'overlay' ? !!document.querySelector('[data-video-only]') : !!document.fullscreenElement, mode, { timeout: 5000 });
      await page.keyboard.press('Escape');
      let esc = true;
      try { await page.waitForFunction(() => !document.fullscreenElement && !document.querySelector('[data-video-only]'), null, { timeout: 2500 }); }
      catch { esc = false; }
      if (!esc && mode === 'native') {
        // Headless Chromium does not route a synthetic Esc to the browser's own fullscreen exit; exercise the same path the UI listens to.
        await page.evaluate(() => document.exitFullscreen());
        await page.waitForFunction(() => !document.fullscreenElement && !document.querySelector('[data-video-only]'), null, { timeout: 4000 });
        assert.equal(await fsBtn(page).getAttribute('aria-label'), 'Pantalla completa del IPTV', 'UI state follows fullscreenchange');
        return 'headless ignored synthetic Esc; exitFullscreen() (what the browser Esc does) restored the UI state';
      }
      assert.equal(esc, true, 'Esc exits');
      assert.equal(await fsBtn(page).getAttribute('aria-label'), 'Pantalla completa del IPTV');
      return 'Esc exits';
    });

    let before;
    await pass(T('minimize collapses to a bar; same <video> node, still playing, position kept'), async () => {
      before = { box: await box(page), s: await state(page) };
            await minBtn(page).click();
      await page.waitForFunction(() => { const s = [...document.querySelectorAll('section[role=region]')].find((x) => x.querySelector('[data-testid=kelo-source]')); return s && s.getBoundingClientRect().height <= 46; }, null, { timeout: 4000 });
      const b = await box(page); const s = await state(page);
      assert.ok(near(b.x, before.box.x) && near(b.y, before.box.y), 'bar kept the window position');
      assert.ok(b.width <= 282 && b.height <= 46, `bar ${b.width}x${b.height}`);
      assert.deepEqual([s.same, s.connected, s.paused], [true, true, P.paused]);
      assert.equal(await page.locator('[data-testid=kelo-source]').isVisible(), false, 'content hidden');
      assert.equal(await minBtn(page).getAttribute('aria-label'), 'Restaurar ventana de la tele');
      await page.screenshot({ path: `${out}/${tag}-${mode}-3-minimized.png` });
      return `bar ${Math.round(b.width)}x${Math.round(b.height)}, playing=${!s.paused}`;
    });

    await pass(T('the bar can be dragged and a click on it restores the window there'), async () => {
      const b0 = await box(page);
      const tb = { x: b0.x + 40, y: b0.y + 22 };
      await page.mouse.move(tb.x, tb.y); await page.mouse.down(); await page.mouse.move(tb.x + 120, tb.y + 80, { steps: 8 }); await page.mouse.up();
      await page.waitForTimeout(450); // let the release glide and the edge snapping settle
      const b1 = await box(page);
      assert.ok(b1.x - b0.x > 80 && b1.y - b0.y > 50, `moved by ${b1.x - b0.x},${b1.y - b0.y}`);
      assert.ok(b1.height <= 46, 'still a bar after the drag');
      assert.equal(await page.locator('[data-testid=kelo-source]').isVisible(), false, 'a drag does not restore');
      await page.mouse.click(b1.x + 40, b1.y + 22);
      await page.locator('[data-testid=kelo-source]').waitFor({ timeout: 4000 });
      const b2 = await box(page); const s = await state(page);
      assert.ok(near(b2.x, b1.x, 3) && near(b2.y, b1.y, 3), `restored where the bar was left (bar ${b1.x},${b1.y} -> window ${b2.x},${b2.y})`);
      assert.ok(b2.height > 200, 'full height again');
      assert.deepEqual([s.same, s.connected, s.paused], [true, true, P.paused]);
      await page.screenshot({ path: `${out}/${tag}-${mode}-4-restored.png` });
      return `bar moved ${Math.round(b1.x - b0.x)},${Math.round(b1.y - b0.y)}; restore by click on the bar; node identical, still playing`;
    });

    await pass(T('restore with the bar button, and z-index still raises the window'), async () => {
      await minBtn(page).click(); await page.waitForFunction(() => [...document.querySelectorAll('section[role=region]')].some((x) => x.querySelector('[data-testid=kelo-source]') && x.getBoundingClientRect().height <= 46), null, { timeout: 4000 });
      await minBtn(page).click(); await page.locator('[data-testid=kelo-source]').waitFor({ timeout: 4000 });
      const z = await win(page).evaluate((el) => Number(getComputedStyle(el).zIndex));
      assert.ok(z >= 2000, `z-index ${z}`);
      assert.deepEqual((({ same, connected, paused }) => [same, connected, paused])(await state(page)), [true, true, P.paused]);
    });

    await pass(T('no interference: minimizing while fullscreen leaves fullscreen first, window and IPTV intact'), async () => {
      await fsBtn(page).click();
      await page.waitForFunction((m) => m === 'overlay' ? !!document.querySelector('[data-video-only]') : !!document.fullscreenElement, mode, { timeout: 5000 });
      // The window bar is covered in fullscreen, so minimize the way the dock does: it flips the same state.
      await page.evaluate(() => document.querySelector('nav[aria-label="Aplicaciones abiertas"] button[aria-label^="Minimizar"]').click());
      await page.waitForFunction(() => !document.fullscreenElement && !document.querySelector('[data-video-only]'), null, { timeout: 5000 });
      await page.waitForFunction(() => [...document.querySelectorAll('section[role=region]')].some((x) => x.querySelector('[data-testid=kelo-source]') && x.getBoundingClientRect().height <= 46), null, { timeout: 4000 });
      let s = await state(page); assert.deepEqual([s.same, s.connected, s.paused, s.fs, s.overlay], [true, true, P.paused, null, false]);
      await minBtn(page).click(); await page.locator('[data-testid=kelo-source]').waitFor({ timeout: 4000 });
      s = await state(page); assert.deepEqual([s.same, s.connected, s.paused, s.fs, s.overlay], [true, true, P.paused, null, false]);
      assert.equal(await fsBtn(page).getAttribute('aria-label'), 'Pantalla completa del IPTV', 'button state not broken');
      await fsBtn(page).click();
      await page.waitForFunction((m) => m === 'overlay' ? !!document.querySelector('[data-video-only]') : !!document.fullscreenElement, mode, { timeout: 5000 });
      await fsBtn(page).click();
      await page.waitForFunction(() => !document.fullscreenElement && !document.querySelector('[data-video-only]'), null, { timeout: 5000 });
      return 'fullscreen again works after restore';
    });

    await pass(T('YouTube tab: no IPTV fullscreen button; minimize keeps the iframe node and restore finds it'), async () => {
      await page.locator('[data-source=youtube]').click();
      await page.locator('[data-testid=kelo-yt-panel]').waitFor({ timeout: 5000 });
      assert.equal(await fsBtn(page).count(), 0, 'no IPTV fullscreen on the YouTube tab');
      await page.locator('.kelo-yt-form input').fill('https://youtu.be/dQw4w9WgXcQ'); await page.locator('.kelo-yt-form button').click();
      await page.locator('[data-testid=kelo-yt-player]').waitFor({ timeout: 5000 });
      await page.locator('[data-testid=kelo-yt-player] button, [data-testid=kelo-yt-player] .lty-playbtn').first().click();
      const frame = page.locator('[data-testid=kelo-yt-player] iframe'); await frame.waitFor({ timeout: 8000 });
      await page.evaluate(() => { window.__yt = document.querySelector('[data-testid=kelo-yt-player] iframe'); });
      await minBtn(page).click();
      await page.waitForFunction(() => [...document.querySelectorAll('section[role=region]')].some((x) => x.querySelector('[data-testid=kelo-source]') && x.getBoundingClientRect().height <= 46), null, { timeout: 4000 });
      const mid = await page.evaluate(() => ({ ytSame: document.querySelector('[data-testid=kelo-yt-player] iframe') === window.__yt, ytConnected: window.__yt.isConnected, iptvPaused: window.__iptv.paused, iptvConnected: window.__iptv.isConnected }));
      assert.deepEqual(mid, { ytSame: true, ytConnected: true, iptvPaused: true, iptvConnected: true });
      await minBtn(page).click(); await page.locator('[data-testid=kelo-yt-panel]').waitFor({ timeout: 4000 });
      assert.equal(await page.evaluate(() => document.querySelector('[data-testid=kelo-yt-player] iframe') === window.__yt), true);
      await page.locator('[data-source=iptv]').click();
      await page.waitForFunction(() => !window.__iptv.paused, null, { timeout: 5000 });
      return 'iframe node kept; IPTV stays suspended on the YouTube tab, resumes on return';
    });
    await page.screenshot({ path: `${out}/${tag}-${mode}-5-final.png` });
  } finally { await context.close(); }
}
await pass('no uncaught page errors', async () => { assert.deepEqual(errors, []); });
await browser.close();
process.exit(failed ? 1 : 0);
