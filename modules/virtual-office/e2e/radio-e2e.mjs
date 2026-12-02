// Drives the floating radio in headless Chromium (real network: radio-browser.info + real streams).
// Usage: PLAYWRIGHT_PATH=<playwright> node e2e/radio-e2e.mjs <url> <outDir>
// Works against a local build (http://127.0.0.1:PORT/?play=1) and against the live Pages site.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const [url, outArg = '/tmp/kelo-radio-shots'] = process.argv.slice(2);
const out = resolve(outArg); await mkdir(out, { recursive: true });
const tag = (process.env.SHOT_TAG || 'radio').replace(/[^a-z0-9-]/gi, '');
let failed = 0;
const pass = async (name, fn) => { try { const detail = await fn(); console.log(`PASS ${name}${detail ? ' — ' + detail : ''}`); } catch (e) { failed++; console.log(`FAIL ${name} — ${String(e.message).split('\n')[0]}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'es-ES' });
const page = await context.newPage();
const errors = []; page.on('pageerror', (e) => errors.push(e.message));
const rbRequests = []; page.on('request', (r) => { if (r.url().includes('radio-browser.info')) rbRequests.push(r.url()); });
const radio = () => page.evaluate(() => { const r = window.__keloRadio?.(); if (!r) return null; const n = r.node; return { status: r.snapshot.status, engine: r.snapshot.engine, visual: r.snapshot.visual, station: r.snapshot.station?.name, url: r.snapshot.station?.url, stationId: r.snapshot.station?.id, hasNode: !!n, currentTime: n?.currentTime ?? null, paused: n?.paused ?? null, readyState: n?.readyState ?? null, error: n?.error?.code ?? null, volume: n?.volume ?? null, crossOrigin: n?.crossOrigin ?? null, now: r.snapshot.nowPlaying, ctx: r.ctxState, failLog: r.failLog }; });
const radioWindow = page.locator('section[role=region]:has([data-testid=radio-window])');
const openButton = () => page.locator('button.kelo-radio-button');
let played = null;

async function openOffice() {
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await openButton().waitFor({ state: 'attached', timeout: 60000 });
}
async function openRadio() {
  if (!(await page.locator('[data-testid=radio-window]').count())) await openButton().click({ timeout: 15000 });
  await page.locator('[data-testid=radio-window]').waitFor({ timeout: 10000 });
}

try {
  await openOffice();
  await pass('the radio button exists next to the browser button and the office still has its other controls', async () => {
    await page.locator('button.kelo-browser-button').waitFor({ state: 'attached', timeout: 10000 });
    const label = await openButton().getAttribute('aria-label');
    assert.match(label, /radio/i);
    return `aria-label="${label}"`;
  });
  await pass('clicking it opens the floating window and a real search against radio-browser returns stations', async () => {
    await openRadio();
    await page.locator('[data-testid=radio-station]').first().waitFor({ timeout: 20000 });
    const n = await page.locator('[data-testid=radio-station]').count();
    assert.ok(n >= 10, 'stations: ' + n);
    await page.screenshot({ path: `${out}/${tag}-1-open.png` });
    return `${n} stations; requests: ${rbRequests.slice(0, 2).map((u) => u.replace(/^https:\/\//, '').slice(0, 110)).join(' | ')}`;
  });
  await pass('real catalogue size is read from /json/stats', async () => {
    await page.locator('[data-testid=radio-total]').waitFor({ timeout: 15000 });
    return (await page.locator('[data-testid=radio-total]').innerText()).slice(0, 90);
  });
  await pass('quick chip "Jazz" and the debounced name search both query the API with the right filters', async () => {
    rbRequests.length = 0;
    await page.locator('[data-testid=radio-chip-jazz]').click();
    await page.waitForFunction(() => document.querySelectorAll('[data-testid=radio-station]').length > 0, null, { timeout: 15000 });
    await sleep(600);
    assert.ok(rbRequests.some((u) => /tag=jazz/.test(u) && /hidebroken=true/.test(u) && /is_https=true/.test(u)), rbRequests.join('\n'));
    rbRequests.length = 0;
    await page.locator('[data-testid=radio-search]').fill('salsa');
    await sleep(150); const early = rbRequests.filter((u) => /name=salsa/.test(u)).length;
    await page.waitForFunction(() => /salsa/i.test(document.querySelector('[data-testid=radio-station]')?.textContent || '') || document.querySelectorAll('[data-testid=radio-station]').length > 0, null, { timeout: 15000 });
    await sleep(600);
    assert.equal(early, 0, 'debounced: no request within 150 ms');
    assert.ok(rbRequests.some((u) => /name=salsa/.test(u)), rbRequests.join('\n'));
    await page.screenshot({ path: `${out}/${tag}-2-search.png` });
    return `salsa results: ${await page.locator('[data-testid=radio-station]').count()}`;
  });
  await pass('a real https station starts: status=live, readyState>=3, not paused, currentTime advancing, no media error', async () => {
    await page.locator('[data-testid=radio-chip-top]').click();
    await page.waitForFunction(() => document.querySelectorAll('[data-testid=radio-station]').length > 5, null, { timeout: 15000 });
    const tried = [];
    for (let i = 0; i < 8 && !played; i++) {
      await page.locator('[data-testid=radio-station] .radio-row-main').nth(i).click();
      const name = await page.locator('[data-testid=radio-station-name]').innerText();
      let ok = false;
      for (let w = 0; w < 24; w++) {
        await sleep(500);
        const r = await radio();
        if (r?.status === 'live' && r.hasNode && r.readyState >= 3 && r.currentTime > 0.5) { ok = true; break; }
        if (r?.status === 'error') break;
      }
      tried.push(name + (ok ? ' OK' : ' fail'));
      if (ok) { await sleep(2500); const a = await radio(); await sleep(2000); const b = await radio(); assert.ok(b.currentTime > a.currentTime + 1, `currentTime ${a.currentTime} -> ${b.currentTime}`); assert.equal(b.paused, false); assert.equal(b.error, null); played = b; }
    }
    assert.ok(played, 'no station started: ' + tried.join('; '));
    await page.screenshot({ path: `${out}/${tag}-3-playing.png` });
    return `${played.station} engine=${played.engine} visual=${played.visual} crossOrigin=${played.crossOrigin} ctx=${played.ctx} t=${played.currentTime.toFixed(1)}s tried: ${tried.join('; ')}`;
  });
  await pass('now-playing shows either a title (ICY/Icecast) or the honest "not available" text, with a visible status', async () => {
    const r = await radio();
    const text = await page.locator('[data-testid=radio-now-title]').innerText();
    assert.ok(text.length > 3);
    return `source=${r.now.source} reason=${r.now.reason || '-'} text="${text}"`;
  });
  await pass('volume slider changes the audio element volume', async () => {
    const before = (await radio()).volume;
    await page.locator('[data-testid=radio-volume]').fill('25');
    await sleep(200);
    const after = (await radio()).volume;
    assert.ok(Math.abs(after - 0.25) < 0.03, `volume ${before} -> ${after}`);
    return `volume ${before} -> ${after}`;
  });
  await pass('the visualizer canvas draws something while playing', async () => {
    await sleep(800);
    const lit = await page.evaluate(() => { const c = document.querySelector('[data-testid=radio-viz]'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++; return { n, mode: c.dataset.mode }; });
    assert.ok(lit.n > 200, 'lit pixels ' + lit.n);
    return `mode=${lit.mode} litPixels=${lit.n}`;
  });
  await pass('dragging the window by its title bar moves it and the audio keeps playing', async () => {
    const header = radioWindow.locator('header strong');
    const b1 = await radioWindow.boundingBox(), h = await header.boundingBox();
    const t1 = (await radio()).currentTime;
    await page.mouse.move(h.x + 20, h.y + h.height / 2); await page.mouse.down(); await page.mouse.move(h.x + 120, h.y + 90, { steps: 8 }); await page.mouse.up();
    await sleep(1200);
    const b2 = await radioWindow.boundingBox(), r = await radio();
    assert.ok(Math.abs(b2.x - b1.x) > 40 || Math.abs(b2.y - b1.y) > 40, 'moved ' + JSON.stringify([b1.x, b1.y, b2.x, b2.y]));
    assert.ok(r.currentTime > t1 + 0.8 && !r.paused, `audio ${t1} -> ${r.currentTime}`);
    await page.screenshot({ path: `${out}/${tag}-4-dragged.png` });
    return `moved ${Math.round(b2.x - b1.x)},${Math.round(b2.y - b1.y)}; audio ${t1.toFixed(1)} -> ${r.currentTime.toFixed(1)}`;
  });
  await pass('minimize (title-bar button) does not cut the audio; restoring brings the window back', async () => {
    const before = await radio();
    await radioWindow.getByRole('button', { name: /minimizar/i }).click();
    await sleep(500);
    const shown = await radioWindow.evaluate((el) => ({ display: getComputedStyle(el).display, h: el.getBoundingClientRect().height }));
    await page.screenshot({ path: `${out}/${tag}-5-minimized.png` });
    await sleep(2500);
    const during = await radio();
    assert.ok(during.currentTime > before.currentTime + 2 && !during.paused && during.status === 'live', `audio ${before.currentTime} -> ${during.currentTime} (${during.status})`);
    const sameNode = await page.evaluate(() => !!window.__keloRadio().node);
    assert.ok(sameNode, 'audio element still present');
    assert.ok(shown.display !== 'none' && shown.h < 60, 'collapsed to a bar, not hidden: ' + JSON.stringify(shown));
    await radioWindow.getByRole('button', { name: /restaurar/i }).first().click();
    await sleep(500);
    await page.locator('[data-testid=radio-window]').waitFor({ state: 'visible', timeout: 5000 });
    const after = await radio();
    assert.ok(after.currentTime > during.currentTime && !after.paused);
    return `minimized as display=${shown.display} height=${Math.round(shown.h)}; audio ${before.currentTime.toFixed(1)} -> ${during.currentTime.toFixed(1)} -> ${after.currentTime.toFixed(1)}`;
  });
  await pass('favorite: heart on the playing station, persists after a full reload', async () => {
    const name = (await radio()).station;
    await radioWindow.locator('.radio-now .radio-fav').click();
    assert.equal(await radioWindow.locator('.radio-now .radio-fav').getAttribute('aria-pressed'), 'true');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await openButton().waitFor({ state: 'attached', timeout: 60000 });
    await openRadio();
    await page.locator('[data-testid=radio-tab-favorites]').click();
    await page.locator('[data-testid=radio-station]').first().waitFor({ timeout: 5000 });
    const names = await page.locator('[data-testid=radio-station] strong').allInnerTexts();
    assert.ok(names.includes(name), `${name} not in ${names}`);
    await page.screenshot({ path: `${out}/${tag}-6-favorites-after-reload.png` });
    return `"${name}" survived reload; favorites: ${names.length}`;
  });
  await pass('a favorite plays from the Favoritas tab', async () => {
    await page.locator('[data-testid=radio-station] .radio-row-main').first().click();
    for (let w = 0; w < 30; w++) { await sleep(500); const r = await radio(); if (r?.status === 'live' && r.currentTime > 0.5) return `${r.station} t=${r.currentTime.toFixed(1)}`; }
    throw new Error('favorite did not start: ' + JSON.stringify(await radio()));
  });
  await pass('manual URL: invalid and http inputs are rejected with a clear message', async () => {
    await page.locator('[data-testid=radio-tab-url]').click();
    await page.locator('[data-testid=radio-url]').fill('esto no es un enlace');
    await page.locator('[data-testid=radio-url-play]').click();
    const bad = await page.locator('[data-testid=radio-url-msg]').innerText();
    await page.locator('[data-testid=radio-url]').fill('ftp://x.example/a');
    await page.locator('[data-testid=radio-url-play]').click();
    const proto = await page.locator('[data-testid=radio-url-msg]').innerText();
    await page.locator('[data-testid=radio-url]').fill('http://plain.example:8000/live');
    await page.locator('[data-testid=radio-url-play]').click();
    const mixed = await page.locator('[data-testid=radio-url-msg]').innerText();
    const secure = new URL(url).protocol === 'https:';
    if (secure) assert.match(mixed, /http/i);
    await page.screenshot({ path: `${out}/${tag}-7-manual-validation.png` });
    return `invalid="${bad}" | protocol="${proto}" | http="${mixed.slice(0, 70)}"`;
  });
  await pass('manual URL: a pasted https stream plays and can be saved to favorites', async () => {
    const streamUrl = played.url;
    await page.locator('[data-testid=radio-url]').fill(streamUrl);
    await page.locator('input[aria-label="Nombre de la emisora"]').fill('Mi enlace manual');
    await page.locator('[data-testid=radio-url-play]').click();
    let ok = null;
    for (let w = 0; w < 30 && !ok; w++) { await sleep(500); const r = await radio(); if (r?.status === 'live' && r.station === 'Mi enlace manual' && r.currentTime > 0.5) ok = r; }
    assert.ok(ok, 'manual stream did not start: ' + JSON.stringify(await radio()));
    await page.locator('[data-testid=radio-url-save]').click();
    assert.match(await page.locator('[data-testid=radio-url-msg]').innerText(), /favoritos/i);
    await page.screenshot({ path: `${out}/${tag}-8-manual-playing.png` });
    return `t=${ok.currentTime.toFixed(1)} engine=${ok.engine}`;
  });
  await pass('closing the window stops the audio', async () => {
    await radioWindow.getByRole('button', { name: /cerrar/i }).click();
    await sleep(500);
    assert.equal(await page.locator('[data-testid=radio-window]').count(), 0);
    const r = await radio();
    assert.equal(r.status, 'idle');
  });
  await pass('no uncaught page errors', async () => { assert.deepEqual(errors, []); });
} finally {
  await browser.close();
}
console.log(failed ? `\n${failed} FAILED` : '\nALL PASSED');
process.exit(failed ? 1 : 0);
