// Drives the office television in headless Chromium: IPTV | YouTube tabs, pasted link, lite player, drag and z-index.
// Usage: PLAYWRIGHT_PATH=<path to playwright> node e2e/tv-youtube-e2e.mjs <url> <outDir> [expectSearch=off|on]
// Works against a local build (http://127.0.0.1:PORT/?play=1) and against the live Pages site.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const [url, outArg = '/tmp/kelo-tv-shots', expectSearch = 'off'] = process.argv.slice(2);
const out = resolve(outArg); await mkdir(out, { recursive: true });
const tag = (process.env.SHOT_TAG || 'tv').replace(/[^a-z0-9-]/gi, '');
const ID = 'dQw4w9WgXcQ';
let failed = 0;
const pass = async (name, fn) => { try { const detail = await fn(); console.log(`PASS ${name}${detail ? ' — ' + detail : ''}`); } catch (e) { failed++; console.log(`FAIL ${name} — ${String(e.message).split('\n')[0]}`); } };

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'es-ES' });
const page = await context.newPage();
const errors = []; page.on('pageerror', (e) => errors.push(e.message));
const tvWindow = page.locator('section[role=region]:has([data-testid=kelo-source])');
try {
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await pass('office loads and the wall television can be opened', async () => {
    const tv = page.locator('[data-object-id="489f12f9"]').first();
    await tv.waitFor({ state: 'attached', timeout: 60000 });
    await tv.click({ force: true, timeout: 10000 });
    await page.locator('[data-testid=kelo-source]').waitFor({ timeout: 10000 });
    await page.evaluate(() => { window.__iptv = document.querySelector('video[data-kelo-video]'); });
    await page.screenshot({ path: `${out}/${tag}-1-tv-iptv.png` });
    return `tabs: ${(await page.locator('[data-testid=kelo-source] button').allInnerTexts()).join(' | ')}`;
  });
  await pass('IPTV tab is selected first and the <video> node exists', async () => {
    assert.equal(await page.locator('[data-source=iptv]').getAttribute('aria-selected'), 'true');
    assert.equal(await page.evaluate(() => !!window.__iptv && window.__iptv.isConnected), true);
  });
  await pass('switching to YouTube keeps the window and the same <video> node (paused/hidden, not removed)', async () => {
    const box1 = await tvWindow.boundingBox();
    await page.locator('[data-source=youtube]').click();
    await page.locator('[data-testid=kelo-yt-panel]').waitFor({ timeout: 5000 });
    assert.equal(await page.locator('[data-source=youtube]').getAttribute('aria-selected'), 'true');
    await page.waitForFunction(() => window.__iptv.paused, null, { timeout: 5000 });
    const same = await page.evaluate(() => { const v = document.querySelector('video[data-kelo-video]'); return { same: v === window.__iptv, connected: window.__iptv.isConnected, hidden: getComputedStyle(window.__iptv).display === 'none' || !!window.__iptv.closest('[hidden]'), paused: window.__iptv.paused }; });
    assert.deepEqual(same, { same: true, connected: true, hidden: true, paused: true }, JSON.stringify(same));
    const box2 = await tvWindow.boundingBox();
    assert.ok(Math.abs(box1.x - box2.x) < 2 && Math.abs(box1.y - box2.y) < 2, 'window did not move');
    return `video hidden=${same.hidden} paused=${same.paused}`;
  });
  await pass('IPTV stays paused and muted on the YouTube tab (2 s later, and even if something calls play())', async () => {
    await page.waitForTimeout(2000);
    assert.deepEqual(await page.evaluate(() => ({ paused: window.__iptv.paused, muted: window.__iptv.muted })), { paused: true, muted: true });
    await page.evaluate(() => { window.__iptv.play().catch(() => {}); });
    await page.waitForFunction(() => window.__iptv.paused, null, { timeout: 3000 });
    await page.waitForTimeout(500);
    assert.equal(await page.evaluate(() => window.__iptv.paused), true);
  });
  await pass(`text search is ${expectSearch} (data-search)`, async () => {
    assert.equal(await page.locator('[data-testid=kelo-yt-panel]').getAttribute('data-search'), expectSearch);
    const placeholder = await page.locator('.kelo-yt-form input').getAttribute('placeholder');
    return `placeholder="${placeholder}"`;
  });
  await pass('bad input shows a clear Spanish message (and plain words explain search is off)', async () => {
    const input = page.locator('.kelo-yt-form input');
    await input.fill('https://evil.example/watch?v=' + ID); await page.locator('.kelo-yt-form button').click();
    await page.getByText('Ese enlace no es de YouTube', { exact: false }).waitFor({ timeout: 3000 });
    await input.fill('abc'); await page.locator('.kelo-yt-form button').click();
    const msg = await page.locator('.kelo-yt-panel, [data-testid=kelo-yt-panel] .kelo-tv-error').innerText();
    if (expectSearch === 'off') assert.match(msg, /búsqueda por texto no está activada/);
    assert.equal(await page.locator('[data-testid=kelo-yt-player]').count(), 0);
    return msg.replace(/\n/g, ' ').slice(0, 120);
  });
  await pass('pasting a YouTube link mounts the lite player (thumbnail, no iframe yet)', async () => {
    await page.locator('.kelo-yt-form input').fill(`https://www.youtube.com/watch?v=${ID}&t=5`);
    await page.locator('.kelo-yt-form button').click();
    const player = page.locator('[data-testid=kelo-yt-player]');
    await player.waitFor({ timeout: 5000 });
    assert.equal(await player.getAttribute('data-video-id'), ID);
    assert.equal(await player.locator('iframe').count(), 0, 'iframe is created only on click');
    assert.ok(await player.locator('.yt-lite').count() === 1);
    await page.screenshot({ path: `${out}/${tag}-2-youtube-thumb.png` });
  });
  await pass('clicking play mounts the youtube-nocookie.com iframe with the ID', async () => {
    await page.locator('[data-testid=kelo-yt-player] .yt-lite').click();
    const iframe = page.locator('[data-testid=kelo-yt-player] iframe');
    await iframe.waitFor({ timeout: 5000 });
    const src = await iframe.getAttribute('src');
    assert.match(src, new RegExp(`^https://www\\.youtube-nocookie\\.com/embed/${ID}\\?`));
    assert.doesNotMatch(src, /^https:\/\/www\.youtube\.com/);
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${out}/${tag}-3-youtube-iframe.png` });
    return `src=${src}`;
  });
  await pass('dragging the window with the YouTube player active moves it; iframe does not steal the pointer', async () => {
    const header = tvWindow.locator('header').first();
    const before = await tvWindow.boundingBox(); const hb = await header.boundingBox();
    const iframeBox = await page.locator('[data-testid=kelo-yt-player] iframe').boundingBox();
    await page.mouse.move(hb.x + 40, hb.y + hb.height / 2); await page.mouse.down();
    await page.mouse.move(hb.x + 140, hb.y + hb.height / 2 + 60, { steps: 6 });
    const during = await page.evaluate(() => { const s = document.querySelector('section[role=region][data-dragging]'); const f = s?.querySelector('iframe'); return { dragging: !!s, pe: f ? getComputedStyle(f).pointerEvents : null }; });
    // pass over the iframe area while dragging
    await page.mouse.move(iframeBox.x + iframeBox.width / 2, iframeBox.y + iframeBox.height / 2, { steps: 8 });
    await page.mouse.up();
    await page.waitForTimeout(400);
    const after = await tvWindow.boundingBox();
    const flag = await page.evaluate(() => document.querySelectorAll('[data-dragging]').length);
    assert.equal(during.dragging, true, 'data-dragging set during drag'); assert.equal(during.pe, 'none', 'iframe pointer-events none during drag');
    assert.equal(flag, 0, 'data-dragging cleared after drop');
    assert.ok(Math.abs(after.x - before.x) > 30 || Math.abs(after.y - before.y) > 30, `moved ${before.x},${before.y} -> ${after.x},${after.y}`);
    await page.screenshot({ path: `${out}/${tag}-4-dragged.png` });
    return `moved by ${Math.round(after.x - before.x)},${Math.round(after.y - before.y)}; pointer-events during drag=${during.pe}`;
  });
  await pass('iframe works again after the drag (pointer-events restored)', async () => {
    assert.equal(await page.locator('[data-testid=kelo-yt-player] iframe').evaluate((el) => getComputedStyle(el).pointerEvents), 'auto');
  });
  await pass('z-index: another floating window opens, then clicking the television raises it above', async () => {
    const z = (loc) => loc.evaluate((el) => Number(getComputedStyle(el).zIndex) || 0);
    const button = page.locator('button[aria-label="Abrir navegador KELO"]');
    await button.click({ timeout: 10000 });
    const browserWin = page.locator('section[role=region]:has([data-testid=remote-browser])');
    await browserWin.waitFor({ timeout: 10000 });
    const zBrowser = await z(browserWin); const zTvBefore = await z(tvWindow);
    assert.ok(zBrowser > zTvBefore, `browser window opens on top (${zBrowser} > ${zTvBefore})`);
    const tb = await tvWindow.boundingBox();
    await page.mouse.click(tb.x + tb.width - 40, tb.y + tb.height - 40);
    const zTvAfter = await z(tvWindow);
    assert.ok(zTvAfter > zBrowser, `television raised (${zTvAfter} > ${zBrowser})`);
    await page.screenshot({ path: `${out}/${tag}-5-zindex.png` });
    return `tv ${zTvBefore} -> ${zTvAfter}, browser ${zBrowser}`;
  });
  await pass('back to IPTV: same <video> node, resumes, YouTube iframe stays out of the way', async () => {
    await page.locator('[data-source=iptv]').click();
    const info = await page.evaluate(() => { const v = document.querySelector('video[data-kelo-video]'); return { same: v === window.__iptv, visible: getComputedStyle(v).display !== 'none' && !v.closest('[hidden]') }; });
    assert.equal(info.same, true); assert.equal(info.visible, true);
    await page.waitForFunction(() => !window.__iptv.paused, null, { timeout: 5000 });
    assert.equal(await page.evaluate(() => window.__iptv.muted), false, 'sound restored');
    await page.screenshot({ path: `${out}/${tag}-6-back-iptv.png` });
  });
  await pass('no uncaught page errors', async () => { assert.deepEqual(errors, []); });
} finally { await browser.close(); }
process.exit(failed ? 1 : 0);
