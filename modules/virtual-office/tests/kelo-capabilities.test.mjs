// Office capabilities in the KELO Evergreen Engine: valid manifests, lazy loading, real execution, crash isolation.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateManifest } from '../../../packages/kelo-core/src/index.js';
import { OFFICE_CAPABILITIES } from '../src/capabilities/manifests.ts';
import { createOfficeKelo } from '../src/capabilities/officeKelo.ts';
import { shouldInjectFault } from '../src/tools/fault.ts';

test('office manifests are valid, unique and nothing is loaded at startup', () => {
  for (const m of OFFICE_CAPABILITIES) assert.deepEqual(validateManifest(m), [], m.id);
  assert.equal(new Set(OFFICE_CAPABILITIES.map(m => m.id)).size, OFFICE_CAPABILITIES.length);
  const kelo = createOfficeKelo();
  assert.equal(kelo.stats().registered, OFFICE_CAPABILITIES.length);
  assert.equal(kelo.stats().loaded, 0);
});

test('office.web.normalize-url uses the address bar parser', async () => {
  const kelo = createOfficeKelo();
  const ok = await kelo.execute('office.web.normalize-url@^1', { input: 'example.com/a#x' });
  assert.deepEqual(ok.data, { ok: true, url: 'https://example.com/a', kind: 'url' });
  const bad = await kelo.execute('office.web.normalize-url', { input: 'javascript:alert(1)' });
  assert.deepEqual(bad.data, { ok: false, reason: 'scheme' });
  assert.equal(kelo.stats().loaded, 1);
});

test('office.tv.channels filters the IPTV catalog', async () => {
  const r = await createOfficeKelo().execute('office.tv.channels', { country: 'do' });
  assert.ok(r.ok);
  assert.ok(r.data.total >= 1 && r.data.channels.every(c => c.country === 'DO'));
});

test('office.radio.search goes through the Radio Browser client (fetch stubbed, no network)', async () => {
  const original = globalThis.fetch;
  const urls = [];
  globalThis.fetch = async (url) => { urls.push(String(url)); return new Response(JSON.stringify([{ stationuuid: 'u1', name: 'Salsa FM', url_resolved: 'https://s.example/live', countrycode: 'do', tags: 'salsa,tropical', codec: 'mp3', bitrate: 128 }]), { headers: { 'content-type': 'application/json' } }); };
  try {
    const kelo = createOfficeKelo();
    const r = await kelo.execute('office.radio.search', { tag: 'salsa', limit: 5 });
    assert.equal(r.ok, true, JSON.stringify(r.error));
    assert.equal(r.data.stations[0].name, 'Salsa FM');
    assert.match(urls[0], /\/json\/stations\/search\?.*tag=salsa/);
    const denied = await kelo.execute('office.radio.search', { tag: 'salsa' }, { permissions: [] });
    assert.equal(denied.error.code, 'PERMISSION_DENIED');
  } finally { globalThis.fetch = original; }
});

test('office.tool.open dispatches the open event, and fails safely without a window', async () => {
  const kelo = createOfficeKelo();
  const noWindow = await kelo.execute('office.tool.open', { tool: 'radio' });
  assert.equal(noWindow.ok, false);
  const target = new EventTarget();
  const seen = [];
  target.addEventListener('kelo:open-tool', e => seen.push(e.detail));
  globalThis.window = target;
  try {
    const r = await kelo.execute('office.tool.open', { tool: 'tv', televisionId: '489f12f9' });
    assert.equal(r.ok, true);
    assert.deepEqual(seen, [{ tool: 'tv', televisionId: '489f12f9' }]);
    assert.equal((await kelo.execute('office.tool.open', { tool: 'printer' })).error.code, 'INVALID_INPUT');
  } finally { delete globalThis.window; }
});

test('fault injection only with ?kelo-fault and floating tools are lazy + boundary-wrapped in App', () => {
  assert.equal(shouldInjectFault('radio', ''), false);
  assert.equal(shouldInjectFault('radio', '?kelo-fault=radio'), true);
  assert.equal(shouldInjectFault('tv', '?kelo-fault=radio,web'), false);
  assert.equal(shouldInjectFault('web', '?kelo-fault=all'), true);
  const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
  for (const tool of ['tv', 'radio', 'web', 'remote-browser']) assert.match(app, new RegExp(`<ToolSlot toolId="${tool}"`));
  assert.doesNotMatch(app, /import \{ (KeloTv|RadioWindow|WebBrowserWindow) \}/, 'heavy tools must not be imported statically');
});
