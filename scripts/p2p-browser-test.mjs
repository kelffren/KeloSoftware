// Real Chromium WebRTC and OPFS on loopback. This does NOT certify physical iOS/5G.
import express from 'express';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mountP2P} from '../src/p2p.mjs';

const app = express(); let signalingBytes = 0;
app.use('/p2p-api', (req, _res, next) => { req.on('data', b => { signalingBytes += b.length; }); next(); });
mountP2P(app, {ownerId: 'test-owner', lookupUser: async token => token === 'test-only' ? {id: 'test-owner', app_metadata: {kelo_admin: true}} : null});
app.use(express.static('site'));
app.get('/harness', (_req, res) => res.send('<!doctype html><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="/core/p2p-panel.css"><button id="open">KELO P2P</button>'));
const server = app.listen(0, '127.0.0.1'); await new Promise(r => server.once('listening', r));
const testBytes = Number(process.env.P2P_TEST_BYTES || 1048576);
assert.ok(Number.isSafeInteger(testBytes) && testBytes > 0 && testBytes <= 2 * 1024 ** 3);
let browser, progressTimer;
try {
  browser = await chromium.launch({headless: true, ...(process.env.P2P_BROWSER_PATH ? {executablePath: process.env.P2P_BROWSER_PATH} : {})});
  const a = await browser.newPage(), b = await browser.newPage({viewport: {width: 390, height: 844}});
  const errors = []; for (const page of [a, b]) page.on('pageerror', e => errors.push(e.message));
  const url = `http://127.0.0.1:${server.address().port}/harness`;
  for (const page of [a, b]) {
    await page.goto(url);
    await page.evaluate(async () => {
      const {mountP2PPanel} = await import('/core/p2p-panel.js');
      window.panel = mountP2PPanel({button: document.querySelector('#open'), isAllowed: () => true, openRemote: () => {}, request: async (path, body) => {
        const r = await fetch('/p2p-api/v1' + path, {method: 'POST', headers: {'Content-Type': 'application/json', Authorization: 'Bearer test-only'}, body: JSON.stringify(body)});
        const data = await r.json(); if (!r.ok) throw Error(data.error); return data;
      }});
      window.engine = panel.engine;
    });
    await page.click('#open');
  }
  const pair = await a.evaluate(() => engine.pairDevice());
  await b.evaluate(pair => engine.connectDevice(pair), pair);
  for (const page of [a, b]) await page.waitForFunction(() => engine.pc?.connectionState === 'connected' && engine.safetyCode, {timeout: 30000});
  assert.equal(await a.evaluate(() => engine.safetyCode), await b.evaluate(() => engine.safetyCode));
  for (const page of [a, b]) await page.click('[data-verify]');
  const received = await b.evaluate(async () => { const {createReceiveSink} = await import('/core/p2p-transfer.js'); window.sinkFactory = createReceiveSink; return Boolean(navigator.storage.getDirectory); });
  assert.equal(received, true);
  const before = signalingBytes;
  const id = await a.evaluate(async size => {
    // Virtual deterministic source: stress tests also avoid allocating a whole file.
    return engine.sendFile({name: 'browser-' + size + '.bin', size,
      slice(start, end) { return new Blob([Uint8Array.from({length: Math.min(end, size) - start}, (_, i) => (start + i) % 251)]); }});
  }, testBytes);
  await b.waitForFunction(id => engine.transfer?.items.has(id), id);
  assert.equal(await b.evaluate(id => engine.transfer.items.get(id).offset, id), 0);
  await b.getByRole('button', {name: 'Aceptar y guardar localmente'}).click();
  await b.waitForFunction(id => engine.transfer.items.get(id).state !== 'offered' || document.querySelector('[data-error]').textContent, id, {timeout: 15000});
  assert.equal(await b.locator('[data-error]').textContent(), '', 'receiver must report storage/permission failure promptly');
  const started = Date.now();
  if (testBytes > 1048576) progressTimer = setInterval(async () => {
    const progress = await a.evaluate(id => { const i = engine.transfer.items.get(id); return {state: i.state, offset: i.offset, error: i.error}; }, id).catch(() => null);
    console.log(JSON.stringify({elapsedSeconds: Math.round((Date.now() - started) / 1000), ...progress}));
  }, 30000);
  await a.waitForFunction(id => ['complete', 'cancelled', 'interrupted', 'rejected'].includes(engine.transfer.items.get(id).state), id, {timeout: 1800000});
  const final = await a.evaluate(id => { const i = engine.transfer.items.get(id); return {state: i.state, offset: i.offset, error: i.error}; }, id);
  assert.equal(final.state, 'complete', JSON.stringify(final));
  clearInterval(progressTimer);
  const actual = await b.evaluate(async id => {
    const file = await engine.transfer.items.get(id).sink.file();
    const reader = file.stream().getReader(); let offset = 0;
    while (true) {
      const {done, value} = await reader.read(); if (done) break;
      for (let i = 0; i < value.length; i++) if (value[i] !== (offset + i) % 251) throw Error('independent-byte-verification');
      offset += value.length;
    }
    return offset;
  }, id);
  assert.equal(actual, testBytes);
  assert.ok(signalingBytes - before < 1024 * 1024, 'file bytes must not enter signaling HTTP');
  for (const page of [a, b]) await page.evaluate(() => engine.measure());
  const metrics = await a.evaluate(() => engine.getConnectionMetrics());
  assert.ok(metrics.route.startsWith('direct-')); assert.ok(metrics.directBytes >= testBytes); assert.equal(metrics.relayBytes, 0);
  // A narrow mobile viewport is a layout test, not an iPhone test.
  assert.equal(await b.evaluate(() => document.querySelector('dialog').scrollWidth <= document.querySelector('dialog').clientWidth), true);
  if (process.env.P2P_SCREENSHOT) await b.screenshot({path: process.env.P2P_SCREENSHOT});
  await b.evaluate(() => engine.trustDevice('Test PC'));
  assert.equal(await b.evaluate(async () => (await engine.discoverDevices()).length), 1);
  assert.equal(await b.evaluate(() => engine.keys.privateKey.extractable), false);
  const persistentId = await b.evaluate(async () => {
    const {digest} = await import('/core/p2p-transfer.js'); return digest(await crypto.subtle.exportKey('spki', engine.keys.publicKey));
  });
  await a.evaluate(() => engine.revokeDevice());
  await b.waitForFunction(() => engine.closed, null, {timeout: 15000});
  assert.equal(await b.evaluate(() => engine.verified), false);
  await b.evaluate(() => panel.reset());
  await b.reload();
  const persisted = await b.evaluate(async () => {
    const {deviceStore} = await import('/core/p2p-identity.js'), {digest} = await import('/core/p2p-transfer.js');
    const store = deviceStore('local-owner'), keys = await store.identity(), devices = await store.list();
    const id = await digest(await crypto.subtle.exportKey('spki', keys.publicKey));
    for (const device of devices) await store.revoke(device.id);
    return {id, trusted: devices.length, remaining: (await store.list()).length};
  });
  assert.equal(persisted.id, persistentId); assert.equal(persisted.trusted, 1); assert.equal(persisted.remaining, 0);
  // Same facade, offline signaling exchange: no requests or STUN in LAN mode.
  const beforeLocal = signalingBytes;
  for (const page of [a, b]) await page.evaluate(async () => {
    const {P2PEngine} = await import('/core/p2p-engine.js');
    window.local = new P2PEngine({request: () => { throw Error('LAN-must-not-use-HTTP'); }});
  });
  const localOffer = await a.evaluate(() => local.createLocalOffer());
  const localAnswer = await b.evaluate(offer => local.acceptLocalOffer(offer), localOffer);
  await a.evaluate(answer => local.acceptLocalAnswer(answer), localAnswer);
  for (const page of [a, b]) {
    await page.waitForFunction(() => local.pc.connectionState === 'connected');
    assert.equal(await page.evaluate(() => local.pc.getConfiguration().iceServers.length), 0);
    await page.evaluate(() => local.verifyPeer());
  }
  assert.equal(await a.evaluate(() => local.safetyCode), await b.evaluate(() => local.safetyCode));
  const localId = await a.evaluate(() => local.sendFile(new File(['LAN-direct'], 'local.txt')));
  await b.waitForFunction(id => local.transfer.items.has(id), localId);
  await b.evaluate(id => { window.localText = ''; return local.receiveFile(id, {async write(data) { localText += new TextDecoder().decode(data); }, async close() {}, async abort() {}}); }, localId);
  await a.waitForFunction(id => local.transfer.items.get(id).state === 'complete', localId);
  assert.equal(await b.evaluate(() => localText), 'LAN-direct');
  for (const page of [a, b]) await page.evaluate(() => local.disconnectDevice());
  assert.equal(signalingBytes, beforeLocal);
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({test: 'Chromium loopback + OPFS', bytes: testBytes, integrity: 'every received byte independently verified', signalingBytes, metrics, physicalIPhone: 'NOT TESTED'}, null, 2));
} finally { clearInterval(progressTimer); await browser?.close(); server.closeAllConnections(); await new Promise(r => server.close(r)); }
