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

test('office.voice.speak reads chat Markdown aloud through @kelo/voice and office.voice.stop silences it', async () => {
  const spoken = [];
  let pending = null;
  class Utterance { constructor(text) { this.text = text; } }
  const synth = {
    getVoices: () => [{ lang: 'es-ES', name: 'Lucía' }],
    speak(u) { spoken.push({ text: u.text, lang: u.lang, voice: u.voice?.name }); pending = u; if (!u.text.startsWith('Larga')) queueMicrotask(() => { pending = null; u.onend(); }); },
    cancel() { const u = pending; pending = null; u?.onerror({ error: 'interrupted' }); },
  };
  const restore = { speechSynthesis: globalThis.speechSynthesis, SpeechSynthesisUtterance: globalThis.SpeechSynthesisUtterance };
  Object.assign(globalThis, { speechSynthesis: synth, SpeechSynthesisUtterance: Utterance });
  try {
    const kelo = createOfficeKelo();
    const r = await kelo.execute('office.voice.speak', { text: '**Hola** equipo, mira [el plan](https://kelo.example/p).', lang: 'es' });
    assert.equal(r.ok, true, JSON.stringify(r.error));
    assert.deepEqual(r.data, { provider: 'browser-speech', chunks: 1, completed: true });
    assert.deepEqual(spoken, [{ text: 'Hola equipo, mira el plan.', lang: 'es', voice: 'Lucía' }]);
    const long = kelo.execute('office.voice.speak', { text: 'Larga lectura que se detiene.' });
    await new Promise(resolve => setTimeout(resolve, 10));
    const stop = await kelo.execute('office.voice.stop', {});
    assert.deepEqual(stop.data, { stopped: true });
    assert.equal((await long).data.completed, false);
    const denied = await createOfficeKelo().execute('office.voice.speak', { text: 'hola' }, { permissions: ['office:ui'] });
    assert.equal(denied.ok, false);
  } finally {
    Object.assign(globalThis, restore);
  }
});
