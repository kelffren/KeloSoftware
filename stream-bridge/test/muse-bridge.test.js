'use strict';
// Muse controlador: manifiesto HTTPS, idempotente por id, sin red real.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { MuseBridge, parseManifest, mapModo } = require('../src/muse-bridge');
const { LiveQueue } = require('../src/queue');

const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'muse-bridge-'));

// fetch falso: manifiesto en /cola-muse.json, bytes de video en el resto.
function fakeFetch(items, videoBytes = Buffer.from('video-falso')) {
  const calls = [];
  const fn = async (url) => {
    calls.push(url);
    if (url.endsWith('cola-muse.json'))
      return { ok: true, status: 200, url, headers: { get: () => null },
        text: async () => JSON.stringify({ version: 1, items }) };
    return { ok: true, status: 200, url, headers: { get: () => String(videoBytes.length) },
      body: (async function* () { yield videoBytes; })() };
  };
  fn.calls = calls;
  return fn;
}
function makeBridge(items, extra = {}) {
  const got = { videos: [], commands: [], seen: null, logs: [] };
  const bridge = new MuseBridge({
    tmpDir: tmp(), fetchFn: fakeFetch(items, extra.bytes),
    onSeen: (ids) => { got.seen = ids; },
    onVideo: async (item, tmpPath) => { got.videos.push({ item, bytes: fs.readFileSync(tmpPath) }); fs.rmSync(tmpPath, { force: true }); },
    onCommand: async (item) => { got.commands.push(item.accion); },
    log: (l) => got.logs.push(l),
    ...extra.opts,
  });
  return { bridge, got };
}

test('parseManifest: acepta video/comando e ignora inválidos', () => {
  const { items, invalid } = parseManifest({ version: 1, items: [
    { id: 'a', tipo: 'video', url: 'https://x/v.mp4' },
    { id: 'b', tipo: 'comando', accion: 'iniciar' },
    { tipo: 'video', url: 'https://x/v.mp4' },
    { id: 'c', tipo: 'comando', accion: 'borrar' },
  ] });
  assert.deepEqual(items.map((i) => i.id), ['a', 'b']);
  assert.equal(invalid.length, 2);
  assert.throws(() => parseManifest({ version: 2, items: [] }), /versión/);
});

test('video: descarga, verifica sha256 y un id se ejecuta una sola vez', async () => {
  const bytes = Buffer.from('hola-video');
  const item = { id: 'v1', tipo: 'video', nombre: 'Ep.mp4', url: 'https://cdn.example/ep.mp4', sha256: sha(bytes), modo: 'bolsa' };
  const { bridge, got } = makeBridge([item], { bytes });
  await bridge.pollOnce();
  await bridge.pollOnce(); // el manifiesto repite el id: no se repite
  assert.equal(got.videos.length, 1);
  assert.deepEqual(got.videos[0].bytes, bytes);
  assert.deepEqual(got.seen, ['v1']);
  assert.match(got.logs.join('\n'), /Muse envió: Ep\.mp4 ✓/);
  assert.equal(bridge.status().lastSent.nombre, 'Ep.mp4');
});

test('rechaza http en manifiesto y en video, sin añadir nada', async () => {
  const item = { id: 'v-http', tipo: 'video', nombre: 'X.mp4', url: 'http://cdn.example/x.mp4' };
  const { bridge, got } = makeBridge([item]);
  await bridge.pollOnce();
  assert.equal(got.videos.length, 0);
  assert.match(bridge.status().lastError.mensaje, /solo se acepta HTTPS/);
  assert.deepEqual(got.seen, ['v-http']); // permanente: no reintenta cada minuto

  const bad = makeBridge([], { opts: { manifestUrl: 'http://example.com/cola-muse.json' } });
  const r = await bad.bridge.pollOnce();
  assert.equal(r.ok, false);
  assert.match(bad.bridge.status().lastError.mensaje, /solo se acepta HTTPS/);
});

test('sha256 que no cuadra: rechaza, no añade y queda registrado', async () => {
  const item = { id: 'v-sha', tipo: 'video', nombre: 'Y.mp4', url: 'https://cdn.example/y.mp4', sha256: '0'.repeat(64) };
  const { bridge, got } = makeBridge([item]);
  await bridge.pollOnce();
  await bridge.pollOnce();
  assert.equal(got.videos.length, 0);
  assert.match(bridge.status().lastError.mensaje, /sha256 no cuadra/);
  assert.deepEqual(got.seen, ['v-sha']);
});

test('modos bolsa/siguiente/ahora caen en la cola viva v3', () => {
  assert.equal(mapModo('bolsa'), 'cola');
  assert.equal(mapModo('siguiente'), 'siguiente');
  assert.equal(mapModo('ahora'), 'ahora');
  assert.equal(mapModo(undefined), 'cola');
  const q = new LiveQueue(['a'], { shuffle: false });
  q.start();
  q.add('b', mapModo('bolsa'));
  assert.equal(q.peek().next, 'b'); // en la bolsa: es el siguiente en salir
  q.add('c', mapModo('siguiente'));
  assert.equal(q.peek().next, 'c');
  q.add('d', mapModo('ahora'));
  assert.equal(q.peek().current, 'd'); // corta y entra ya
});

test('comando iniciar/detener idempotente por id', async () => {
  const items = [
    { id: 'cmd-1', tipo: 'comando', accion: 'iniciar' },
    { id: 'cmd-2', tipo: 'comando', accion: 'detener' },
  ];
  const { bridge, got } = makeBridge(items);
  await bridge.pollOnce();
  await bridge.pollOnce();
  assert.deepEqual(got.commands, ['iniciar', 'detener']);
  assert.deepEqual(got.seen.sort(), ['cmd-1', 'cmd-2']);
});

test('comando calidad: acepta perfiles válidos e ignora valores no válidos', () => {
  const { items, invalid } = parseManifest({ version: 1, items: [
    { id: 'q1', tipo: 'comando', accion: 'calidad', valor: 'horizontal' },
    { id: 'q2', tipo: 'comando', accion: 'calidad', valor: 'horizontal720' },
    { id: 'q3', tipo: 'comando', accion: 'calidad', valor: 'vertical' },
    { id: 'q4', tipo: 'comando', accion: 'calidad', valor: 'vertical720' },
    { id: 'q5', tipo: 'comando', accion: 'calidad', valor: '4k' },
    { id: 'q6', tipo: 'comando', accion: 'calidad' },
  ] });
  assert.deepEqual(items.map((i) => i.id), ['q1', 'q2', 'q3', 'q4']);
  assert.deepEqual(items.map((i) => i.valor), ['horizontal', 'horizontal720', 'vertical', 'vertical720']);
  assert.equal(invalid.length, 2);
});

test('comando calidad idempotente por id y queda en último envío', async () => {
  const item = { id: 'cmd-calidad-1', tipo: 'comando', accion: 'calidad', valor: 'horizontal720' };
  const { bridge, got } = makeBridge([item]);
  await bridge.pollOnce();
  await bridge.pollOnce();
  assert.deepEqual(got.commands, ['calidad']);
  assert.equal(bridge.status().lastSent.nombre, 'comando calidad horizontal720');
  assert.deepEqual(got.seen, ['cmd-calidad-1']);
});
