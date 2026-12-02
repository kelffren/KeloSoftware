// Text search on the television against a local office server with a simulated provider (no network to YouTube).
// Usage: PLAYWRIGHT_PATH=<path> node e2e/tv-youtube-search-e2e.mjs <outDir>
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { startServer } from '../server/index.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const out = resolve(process.argv[2] || '/tmp/kelo-tv-search'); await mkdir(out, { recursive: true });
const ID = (n) => String(n).padStart(11, 'b');
let failing = false; let failed = 0;
const provider = { name: 'fake', async search(q) { if (failing) throw new Error('provider down'); return Array.from({ length: 12 }, (_, i) => ({ id: ID(i + 1), title: `${q} #${i + 1}`, channel: 'Canal de prueba', duration: '3:2' + i })); } };
const dataDir = await mkdtemp(join(tmpdir(), 'tv-search-'));
const server = await startServer({ port: 0, dataDir, staticDir: resolve(import.meta.dirname, '../../../site/oficina'), ytSearch: { enabled: true, providers: [provider], perIpPerMinute: 50 } });
const base = `http://127.0.0.1:${server.port}`;
const pass = async (name, fn) => { try { const d = await fn(); console.log(`PASS ${name}${d ? ' — ' + d : ''}`); } catch (e) { failed++; console.log(`FAIL ${name} — ${String(e.message).split('\n')[0]}`); } };
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'es-ES' });
const page = await context.newPage(); const errors = []; page.on('pageerror', (e) => errors.push(e.message));
try {
  await page.goto(`${base}/?online=1&room=tvsearch&play=1`, { waitUntil: 'domcontentloaded' });
  await page.locator('[data-object-id="489f12f9"]').first().click({ force: true, timeout: 60000 });
  await page.locator('[data-source=youtube]').click();
  await pass('server advertises search: data-search=on', async () => { assert.equal(await page.locator('[data-testid=kelo-yt-panel]').getAttribute('data-search'), 'on'); });
  await pass('typing words searches; at most 10 results with i.ytimg.com thumbnails', async () => {
    await page.locator('.kelo-yt-form input').fill('lofi beats'); await page.locator('.kelo-yt-form button').click();
    const items = page.locator('[data-testid=kelo-yt-results] li'); await items.first().waitFor({ timeout: 5000 });
    assert.equal(await items.count(), 10);
    assert.match(await items.first().locator('img').getAttribute('src'), /^https:\/\/i\.ytimg\.com\/vi\/[\w-]{11}\//);
    await page.screenshot({ path: `${out}/search-1-results.png` });
    return `${await items.count()} results`;
  });
  await pass('choosing a result mounts the lite player with its ID', async () => {
    await page.locator('[data-testid=kelo-yt-results] li').nth(2).locator('button').click();
    const player = page.locator('[data-testid=kelo-yt-player]'); await player.waitFor({ timeout: 5000 });
    assert.equal(await player.getAttribute('data-video-id'), ID(3));
    await player.locator('.yt-lite').click();
    assert.match(await player.locator('iframe').getAttribute('src'), new RegExp(`^https://www\\.youtube-nocookie\\.com/embed/${ID(3)}\\?`));
    await page.screenshot({ path: `${out}/search-2-player.png` });
  });
  await pass('a pasted link still works without calling search', async () => {
    await page.locator('.kelo-yt-form input').fill('https://youtu.be/dQw4w9WgXcQ'); await page.locator('.kelo-yt-form button').click();
    await page.locator('[data-testid=kelo-yt-player][data-video-id=dQw4w9WgXcQ]').waitFor({ timeout: 5000 });
  });
  await pass('when the provider fails the UI says so and degrades to link/ID only (data-search=off)', async () => {
    failing = true;
    for (let i = 0; i < 1; i++) { await page.locator('.kelo-yt-form input').fill('otra busqueda'); await page.locator('.kelo-yt-form button').click(); }
    await page.getByText('La búsqueda no está disponible ahora', { exact: false }).waitFor({ timeout: 5000 });
    assert.equal(await page.locator('[data-testid=kelo-yt-panel]').getAttribute('data-search'), 'off');
    assert.match(await page.locator('.kelo-yt-form input').getAttribute('placeholder'), /^Pega un enlace de YouTube o el ID/);
    await page.screenshot({ path: `${out}/search-3-degraded.png` });
  });
  await pass('no uncaught page errors', async () => { assert.deepEqual(errors, []); });
} finally { await browser.close(); await server.close(); await rm(dataDir, { recursive: true, force: true }); }
process.exit(failed ? 1 : 0);
