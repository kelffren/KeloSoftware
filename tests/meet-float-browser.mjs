import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync as exists } from 'node:fs';
import { createRequire } from 'node:module';
import { frameStats } from '../site/core/meet-float.js';

const require = createRequire(import.meta.url);
const playwrightPath = exists('/workspace/node_modules/playwright/index.js') ? '/workspace/node_modules/playwright/index.js' : '';
let chromium, webkit;
try {
  ({ chromium, webkit } = require('playwright'));
} catch {
  if (!playwrightPath) { console.log('playwright not installed; browser gesture test skipped'); process.exit(0); }
  ({ chromium, webkit } = require(playwrightPath));
}

const root = new URL('../site/', import.meta.url);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const shell = `<!doctype html><meta charset="utf-8"><title>shell</title><body><script>
addEventListener('message', e => {
  if (e.origin !== location.origin || e.source !== parent) return;
  if (e.data?.type === 'kelo-meet-mini') document.body.dataset.mini = String(!!e.data.value);
  if (e.data?.type === 'kelo-meet-end') document.body.dataset.ended = '1';
  parent.postMessage({type:'kelo-meet-state',v:1,mic:false,cam:true,joined:true,connected:true,peers:2,pip:false,name:'Cliente'}, location.origin);
});
</script>`;
const harness = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="/style.css"><body>
<div id="workspace"><nav class="enterprise-nav"></nav></div>
<script type="module">
import { mountMeetDock } from '/core/meet-float.js';
localStorage.clear();
window.meet = mountMeetDock({ parent: document.body, origin: location.origin, storage: localStorage });
window.meet.open({ src: '/shell.html', guest: 'https://example.test/guest' });
</script>`;
const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  if (url.pathname === '/harness.html') return res.writeHead(200, { 'content-type': 'text/html' }).end(harness);
  if (url.pathname === '/shell.html') return res.writeHead(200, { 'content-type': 'text/html' }).end(shell);
  const file = new URL('.' + decodeURIComponent(url.pathname), root);
  if (!file.pathname.startsWith(root.pathname)) return res.writeHead(403).end();
  try {
    const body = await readFile(file);
    const ext = file.pathname.slice(file.pathname.lastIndexOf('.'));
    res.writeHead(200, { 'content-type': types[ext] || 'text/plain' }).end(body);
  } catch { res.writeHead(404).end(); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const base = 'http://127.0.0.1:' + server.address().port;

async function exercise(name, browserType) {
  const browser = await browserType.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 800 }, hasTouch: true });
  const errors = [];
  page.on('pageerror', error => errors.push(String(error)));
  await page.goto(base + '/harness.html');
  await page.waitForSelector('.meet-dock.is-expanded iframe');
  const srcBefore = await page.locator('.meet-frame').getAttribute('src');
  assert.equal(srcBefore, '/shell.html');
  await page.evaluate(() => window.meet.minimize());
  await page.waitForSelector('.meet-dock.is-mini .meet-capture');
  const srcMini = await page.locator('.meet-frame').getAttribute('src');
  assert.equal(srcMini, '/shell.html', name + ' minimize keeps the call');

  const box = await page.locator('.meet-capture').boundingBox();
  const stampsPromise = page.evaluate(() => new Promise(resolve => {
    const stamps = [];
    const start = performance.now();
    const loop = t => {
      stamps.push(t);
      if (performance.now() - start < 320) requestAnimationFrame(loop);
      else resolve(stamps);
    };
    requestAnimationFrame(loop);
  }));
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(220);
  await page.mouse.move(24, 90, { steps: 12 });
  const stats = frameStats(await stampsPromise);
  await page.mouse.up();
  await page.waitForTimeout(400);
  const after = await page.evaluate(() => ({
    phase: document.querySelector('.meet-dock').dataset.phase,
    corner: localStorage.getItem('kelo-meet-corner'),
    src: document.querySelector('.meet-frame').getAttribute('src'),
    lifted: document.querySelector('.meet-dock').classList.contains('is-lifted')
  }));
  assert.equal(after.src, '/shell.html', name + ' drag keeps the call');
  assert.equal(after.phase, 'IDLE', name + ' phase ' + after.phase);
  assert.equal(after.corner, 'tl', name + ' corner ' + after.corner);
  assert.equal(after.lifted, false);
  assert.ok(stats.n >= 8, name + ' frames ' + stats.n);
  console.log(name, 'drag frames', JSON.stringify(stats));

  const mini = await page.locator('.meet-capture').boundingBox();
  await page.mouse.click(mini.x + mini.width / 2, mini.y + 30);
  await page.waitForTimeout(80);
  assert.equal(await page.locator('.meet-dock.show-controls').count(), 1, name + ' short press shows controls');
  await page.locator('[data-act=hide]').click();
  const hidden = await page.evaluate(() => ({
    src: document.querySelector('.meet-frame').getAttribute('src'),
    restore: !document.querySelector('.meet-restore').hidden,
    concealed: document.querySelector('.meet-dock').classList.contains('is-concealed')
  }));
  assert.equal(hidden.src, '/shell.html');
  assert.equal(hidden.restore, true);
  assert.equal(hidden.concealed, true);
  await page.locator('.meet-restore').click();
  await page.waitForSelector('.meet-dock.is-expanded');
  assert.equal(await page.locator('.meet-frame').getAttribute('src'), '/shell.html');

  await page.evaluate(() => window.meet.minimize());
  await page.keyboard.press('Tab');
  const dockFocused = await page.evaluate(() => document.activeElement?.classList.contains('meet-dock'));
  if (dockFocused) {
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowUp');
    const corner = await page.evaluate(() => localStorage.getItem('kelo-meet-corner'));
    assert.match(corner, /^(tl|tr|bl|br)$/);
  }
  page.once('dialog', dialog => dialog.accept());
  await page.evaluate(() => window.meet.expand());
  await page.locator('[data-act=end]').click();
  await page.waitForFunction(() => document.querySelector('.meet-frame').getAttribute('src') === 'about:blank');
  assert.equal(await page.evaluate(() => document.documentElement.classList.contains('kelo-call')), false);
  assert.deepEqual(errors, [], name + ' ' + errors.join('\n'));
  await browser.close();
  return stats;
}

const results = {};
for (const [name, type] of [['chromium', chromium], ['webkit', webkit]]) {
  try { results[name] = await exercise(name, type); }
  catch (error) {
    const text = String(error);
    if (/Missing libraries|Executable doesn't exist/.test(text)) {
      console.log(name, 'SKIPPED host browser unavailable');
      results[name] = { skipped: true };
    } else {
      console.error(name, 'FAILED', error);
      results[name] = { error: text };
    }
  }
}
server.close();
if (results.chromium?.error || results.webkit?.error) process.exit(1);
console.log('meet-float browser PASS');
