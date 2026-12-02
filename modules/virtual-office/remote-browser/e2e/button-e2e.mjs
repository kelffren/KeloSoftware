// Copyright 2026 KELO. Licensed under the Apache License, Version 2.0 (see ../LICENSE).
// Clicks the visible "Abrir navegador KELO" button of an office URL (local or live) in headless Chromium
// and checks the floating window. Usage:
//   NODE_PATH=/tmp/pw/node_modules node e2e/button-e2e.mjs <url> <demo|live|either> <outDir> [bundleBaseUrl]
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const [url, expect = 'either', outArg = '/tmp/kelo-button-shots'] = process.argv.slice(2);
const out = resolve(outArg); await mkdir(out, { recursive: true });
const tag = (process.env.SHOT_TAG || expect).replace(/[^a-z0-9-]/gi, '');
const log = (ok, name, detail = '') => console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`);
let failed = 0;
const step = async (name, fn) => { try { log(true, name, (await fn()) || ''); } catch (e) { failed++; log(false, name, String(e.message).split('\n')[0]); } };

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = []; page.on('pageerror', (e) => errors.push(e.message));
try {
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  const button = page.locator('button[aria-label="Abrir navegador KELO"]');
  await step('button "Abrir navegador KELO" is visible in the office toolbar', async () => {
    await button.waitFor({ state: 'visible', timeout: 60000 });
    await page.screenshot({ path: `${out}/${tag}-1-button.png` });
    return `class=${await button.getAttribute('class')}`;
  });
  await step('click opens the floating window', async () => {
    await button.click();
    await page.locator('[data-testid=remote-browser]').waitFor({ timeout: 10000 });
    assert.equal(await page.getByText('Navegador KELO', { exact: true }).first().isVisible(), true);
  });
  await step(`window reaches the "${expect}" state`, async () => {
    const root = page.locator('[data-testid=remote-browser]');
    const deadline = Date.now() + 45000; let phase;
    while (Date.now() < deadline) { phase = await root.getAttribute('data-phase'); if (phase === 'demo' || phase === 'live') break; await page.waitForTimeout(300); }
    assert.ok(phase === 'demo' || phase === 'live', `phase=${phase}`);
    if (expect !== 'either') assert.equal(phase, expect);
    if (phase === 'demo') {
      assert.equal((await page.locator('[data-testid=remote-browser-demo-label]').innerText()).trim().toLowerCase(), 'modo demo');
      const demo = page.frameLocator('iframe[title="Página de demostración"]');
      await demo.locator('#demo-title').waitFor({ timeout: 10000 });
      const t0 = await demo.locator('#tick').innerText(); await page.waitForTimeout(2200);
      const t1 = await demo.locator('#tick').innerText();
      assert.ok(Number(t1) > Number(t0), `tick ${t0}->${t1}`);
    } else {
      await page.frameLocator('iframe[title="Navegador KELO"]').locator('text=DRIVER').first().waitFor({ timeout: 20000 });
    }
    await page.screenshot({ path: `${out}/${tag}-2-window-${phase}.png` });
    return `phase=${phase}`;
  });
  await step('no uncaught page errors', async () => { assert.deepEqual(errors, []); });
} finally { await browser.close(); }
process.exit(failed ? 1 : 0);
