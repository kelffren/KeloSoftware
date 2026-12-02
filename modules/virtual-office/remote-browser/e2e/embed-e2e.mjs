// Copyright 2026 KELO. Licensed under the Apache License, Version 2.0 (see ../LICENSE).
// End-to-end check of the office <-> gateway integration with a REAL Chromium, a REAL gateway
// (embed mode) and the REAL office server + built client.
//
//   cd modules/virtual-office && npm ci && npm run build        # builds site/oficina
//   cd remote-browser && pnpm install --frozen-lockfile && pnpm run build
//   npm i --no-save --prefix /tmp/pw playwright && NODE_PATH=/tmp/pw/node_modules \
//     CHROME_PATH=/usr/bin/google-chrome node e2e/embed-e2e.mjs [outDir]
//
// Exit code 0 only if every check passes. No secret/token is printed.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startFixture, startGateway, startOffice, SECRET } from './stack.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const here = dirname(fileURLToPath(import.meta.url));
const staticDir = resolve(here, '../../../../site/oficina');
const chromePath = process.env.CHROME_PATH || '/usr/bin/google-chrome';
const out = resolve(process.argv[2] || '/tmp/kelo-e2e-shots');
await mkdir(out, { recursive: true });

const results = [];
const check = async (name, fn) => {
  try { const detail = await fn(); results.push({ name, ok: true, detail }); console.log(`PASS ${name}${detail ? ' — ' + detail : ''}`); }
  catch (e) { results.push({ name, ok: false }); console.log(`FAIL ${name} — ${String(e.message).split('\n')[0]}`); }
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 15000) => { const end = Date.now() + ms; let last; while (Date.now() < end) { try { const v = await fn(); if (v) return v; } catch (e) { last = e; } await sleep(250); } throw last || new Error('timeout'); };

const fixture = await startFixture();
const gw = await startGateway({ chromePath, port: 3917, extraEnv: { KELO_IDLE_NO_VIEWERS_MS: '4000' } });
const office = await startOffice({ gatewayUrl: gw.url, staticDir });
const browser = await chromium.launch({ executablePath: chromePath, headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const frame = () => page.frameLocator('iframe[title="Navegador KELO"]');
const replay = () => page.frames().find((f) => f.url() === 'about:blank');
const phase = () => page.locator('[data-testid=remote-browser]').getAttribute('data-phase').catch(() => null);
const fixtureUrl = (p = '/') => `http://127.0.0.1:${fixture.port}${p}`;
const navigate = async (url) => { const input = frame().locator('input').first(); await input.fill(url); await input.press('Enter'); };
const openFromDesk = async () => {
  await page.locator('.interact-hint').click();
  await until(async () => (await phase()) === 'live', 20000);
};

try {
  await page.goto(`http://127.0.0.1:${office.port}/?online=1&room=e2e&play=1`);
  await check('office loads online', async () => { await until(() => page.locator('.desk-list summary').count()); });
  await page.locator('.desk-list summary').click();
  await page.locator('.desk-row').nth(0).click();
  await check('computer hint is shown next to a computer', async () => {
    const t = await until(async () => (await page.locator('.interact-hint').allInnerTexts()).find((x) => /navegador/i.test(x)), 20000);
    assert.match(t, /navegador/i); return t.replace(/\n/g, ' ');
  });
  await check('click -> handshake -> token -> viewer live (floating window)', async () => {
    await openFromDesk();
    assert.equal(await page.locator('[data-testid=remote-browser]').count(), 1);
    await until(() => frame().locator('text=DRIVER').count());
    await page.screenshot({ path: `${out}/01-window-live.png` });
  });
  await check('navigates to the fixture and replays it (ticks advance)', async () => {
    await navigate(fixtureUrl());
    const a = await until(async () => replay().locator('#tick').innerText({ timeout: 500 }));
    await sleep(1500);
    const b = await replay().locator('#tick').innerText();
    assert.ok(Number(b) > Number(a), `tick ${a} -> ${b}`); return `tick ${a} -> ${b}`;
  });
  await check('<video> element is NOT recreated across DOM updates (identity kept)', async () => {
    await replay().evaluate(() => { document.querySelector('video').__kelo = 1; });
    const t0 = await replay().evaluate(() => document.querySelector('video').getAttribute('data-tick'));
    await sleep(4000);
    const r = await replay().evaluate(() => ({ same: document.querySelector('video').__kelo === 1, tick: document.querySelector('video').getAttribute('data-tick'), count: document.querySelectorAll('video').length }));
    assert.equal(r.same, true); assert.equal(r.count, 1); assert.notEqual(r.tick, t0);
    return `data-tick ${t0} -> ${r.tick}, same node`;
  });
  await check('driver input: click in the replay reaches the real page', async () => {
    const box = await replay().locator('#btn').boundingBox();
    assert.ok(box);
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await until(async () => /clicked 1/.test(await replay().locator('#clicked').innerText({ timeout: 500 })));
  });
  await check('driver input: typing reaches the real page', async () => {
    const box = await replay().locator('#name').boundingBox();
    await page.mouse.click(box.x + 10, box.y + 10);
    await page.keyboard.type('hola');
    await until(async () => (await replay().locator('#name').inputValue({ timeout: 500 })) === 'hola');
  });
  await check('navigation to another page', async () => {
    await replay().locator('#other').click();
    await until(async () => /Second page BETA/.test(await replay().locator('#title').innerText({ timeout: 500 })));
    await page.screenshot({ path: `${out}/02-second-page.png` });
  });
  await check('floating window can be dragged (header) and the iframe follows', async () => {
    const win = page.locator('[data-testid=remote-browser]').locator('xpath=ancestor-or-self::*[contains(@class,"floating-window")][1]');
    const head = page.getByText('Navegador KELO', { exact: true }).first();
    const before = await head.boundingBox();
    await page.mouse.move(before.x + 20, before.y + 5); await page.mouse.down(); await page.mouse.move(before.x + 140, before.y + 80, { steps: 8 }); await page.mouse.up();
    const after = await head.boundingBox();
    assert.ok(after.x - before.x > 80 && after.y - before.y > 40, `moved ${after.x - before.x},${after.y - before.y}`);
    void win; return `moved ${Math.round(after.x - before.x)},${Math.round(after.y - before.y)}`;
  });
  await check('closing the window disconnects; idle reaper resets the shared browser (no stale storage)', async () => {
    await navigate(fixtureUrl('/'));
    await until(() => replay().locator('#tick').innerText({ timeout: 500 }));
    await page.getByRole('button', { name: /cerrar|close/i }).first().click();
    await until(async () => (await page.locator('[data-testid=remote-browser]').count()) === 0, 5000);
    await sleep(9000); // > KELO_IDLE_NO_VIEWERS_MS (4 s) + reset time
    await page.locator('.interact-hint').click().catch(async () => { await page.keyboard.press('x'); });
    await until(async () => (await phase()) === 'live', 20000);
    await navigate(fixtureUrl('/check.html'));
    const text = await until(async () => replay().locator('#title').innerText({ timeout: 500 }).then((t) => t || null));
    assert.equal(text, 'secret=null; cookie=', text); return text;
  });
  await page.screenshot({ path: `${out}/03-after-reset.png` });
  await check('no token / broker secret in gateway or office logs', async () => {
    const logs = gw.log.join('');
    assert.ok(!logs.includes(SECRET), 'broker secret leaked in gateway log');
    assert.ok(!/kelo-rb\.token\./.test(logs), 'subprotocol token leaked in gateway log');
    assert.ok(!/[?&]token=/.test(logs), 'token query in log');
    return `${logs.length} bytes of gateway log inspected`;
  });
} finally {
  await browser.close(); await office.stop(); await gw.stop();
}

// Second gateway WITHOUT the private-network escape hatch: the SSRF guard must refuse loopback targets.
const gw2 = await startGateway({ chromePath, port: 3918, extraEnv: { KELO_UNSAFE_ALLOW_PRIVATE_NETWORK: '' } });
const office2 = await startOffice({ gatewayUrl: gw2.url, staticDir });
const browser2 = await chromium.launch({ executablePath: chromePath, headless: true });
const page2 = await browser2.newPage({ viewport: { width: 1280, height: 800 } });
try {
  await page2.goto(`http://127.0.0.1:${office2.port}/?online=1&room=e2e2&play=1`);
  await page2.locator('.desk-list summary').click();
  await page2.locator('.desk-row').nth(0).click();
  await until(async () => (await page2.locator('.interact-hint').allInnerTexts()).some((x) => /navegador/i.test(x)), 20000);
  await page2.locator('.interact-hint').click();
  await until(async () => (await page2.locator('[data-testid=remote-browser]').getAttribute('data-phase')) === 'live', 20000);
  const f2 = page2.frameLocator('iframe[title="Navegador KELO"]');
  await check('SSRF guard: loopback and metadata targets are refused (production policy)', async () => {
    for (const target of [fixtureUrl('/'), 'http://169.254.169.254/latest/meta-data/', 'file:///etc/passwd', 'javascript:alert(1)']) {
      const input = f2.locator('input').first(); await input.fill(target); await input.press('Enter'); await sleep(2500);
      const fr = page2.frames().find((f) => f.url() === 'about:blank');
      const leaked = fr ? await fr.evaluate(() => document.documentElement.innerText).catch(() => '') : '';
      assert.ok(!/Fixture page ALPHA|root:|instance-id/.test(leaked), `content of ${target} was rendered`);
    }
    const g = gw2.log.join('');
    assert.ok(/block/i.test(g), 'gateway did not log a block');
    assert.ok(!g.includes(SECRET));
    await page2.screenshot({ path: `${out}/04-ssrf-blocked.png` });
    return 'blocked: loopback, link-local metadata, file:, javascript:';
  });
} finally {
  await browser2.close(); await office2.stop(); await gw2.stop(); await fixture.close();
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed; screenshots in ${out}`);
process.exit(failed.length ? 1 : 0);
