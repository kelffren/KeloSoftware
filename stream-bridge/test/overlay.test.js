'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { CANAL_YOUTUBE, youtubeValida, elegirDestinoQR, datosBanner,
  qrPng, layout, filtroOverlay, prepararOverlay } = require('../src/overlay');
const { feederVideoArgs } = require('../src/lib');
const { parseManifest } = require('../src/muse-bridge');
const { Station } = require('../src/engine');

const AHORA = Date.parse('2026-12-13T15:00:00Z');
const hace = (h) => new Date(AHORA - h * 3600e3).toISOString();
const vid = (id, extra = {}) => ({ id, name: `${id}.mp4`, ...extra });

test('QR: impulso 🔥 gana al que suena, y el canal es el último recurso', () => {
  const videos = [
    vid('viejo', { youtube: 'https://youtu.be/viejo', fecha: hace(24 * 20) }),
    vid('nuevo', { youtube: 'https://youtu.be/nuevo', fecha: hace(5), titulo: 'Estreno' }),
    vid('medio', { youtube: 'https://youtu.be/medio', fecha: hace(24 * 5) }),
  ];
  assert.deepEqual(elegirDestinoQR(videos, 'viejo', AHORA),
    { url: 'https://youtu.be/nuevo', tipo: 'impulso', titulo: 'Estreno' });
  // Sin impulso con enlace: el que suena.
  assert.equal(elegirDestinoQR([videos[0]], 'viejo', AHORA).tipo, 'actual');
  // Sin enlaces (items viejos): canal.
  assert.deepEqual(elegirDestinoQR([vid('a'), vid('b')], 'a', AHORA),
    { url: CANAL_YOUTUBE, tipo: 'canal', titulo: null });
  // Enlaces que no son YouTube nunca entran en el QR.
  assert.equal(youtubeValida('https://ejemplo.com/x'), null);
  assert.equal(youtubeValida('http://youtu.be/x'), null);
  assert.equal(elegirDestinoQR([vid('x', { youtube: 'https://ejemplo.com', fecha: hace(1) })], 'x', AHORA).url, CANAL_YOUTUBE);
});

test('banner: estreno, normal y genérico sin datos', () => {
  assert.deepEqual(datosBanner(vid('a', { titulo: 'El banco te estafa', fecha: hace(2) }), AHORA),
    { titulo: 'El banco te estafa', linea2: 'ESTRENO · Video completo en YouTube', estreno: true, peso: 3 });
  assert.equal(datosBanner(vid('a', { titulo: 'Doctor', fecha: hace(24 * 30) }), AHORA).linea2,
    'Video completo en YouTube');
  assert.deepEqual(datosBanner(vid('a'), AHORA),
    { titulo: 'KELO Academy', linea2: 'Inglés para Ganar Más · Video completo en YouTube', estreno: false, peso: 1 });
  assert.equal(datosBanner(null, AHORA).titulo, 'KELO Academy');
});

test('QR PNG: firma PNG, cuadrado y distinto según URL', () => {
  const a = qrPng('https://youtu.be/abc'), b = qrPng(CANAL_YOUTUBE);
  assert.deepEqual([...a.subarray(0, 8)], [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]);
  assert.equal(a.readUInt32BE(16), a.readUInt32BE(20)); // ancho = alto
  assert.notDeepEqual(a, b);
});

test('layout 720p: trío CTA arriba en el centro, sin pisar caras ni subtítulos', () => {
  const L = layout(1280, 720);
  assert.equal(L.cta.w, 264);
  assert.equal(L.cta.x, (1280 - 264) / 2, 'centrado entre título y contador');
  assert.ok(L.cta.y <= 12 && L.cta.y + L.cta.h < 100, 'franja superior, lejos de subtítulos');
  const conMeta = layout(1280, 720, { conMeta: true });
  assert.ok(conMeta.cta.y >= 58, 'con barra de meta baja debajo de ella');
  const V = layout(720, 1280);
  assert.equal(V.cta.w, Math.round(720 * 0.56));
  assert.ok(V.cta.y >= Math.round(1280 * 0.075), 'vertical en zona segura superior');
});

test('filtro y alimentador: con capa entra el trío CTA sin QR; sin capa, como siempre', () => {
  const spec = { banner: datosBanner(vid('a', { titulo: 'Hola', fecha: hace(1) }), AHORA), ctaAsset: '/tmp/cta-trio.mov' };
  spec.filtro = filtroOverlay({ w: 1280, h: 720, fps: 30 }, spec, '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf');
  assert.match(spec.filtro, /\[cta\]overlay=x=508:y=12:shortest=1/);
  assert.doesNotMatch(spec.filtro, /Escanea|video completo/);
  const con = feederVideoArgs('/v/x.mp4', 'horizontal720', spec).join(' ');
  assert.match(con, /-stream_loop -1 -i \/tmp\/cta-trio\.mov/);
  assert.match(con, /-filter_complex/);
  const sin = feederVideoArgs('/v/x.mp4', 'horizontal720').join(' ');
  assert.doesNotMatch(sin, /filter_complex/);
  assert.match(sin, /-re -i \/v\/x\.mp4/);
});

test('prepararOverlay siembra el trío CTA desde assets y nunca devuelve QR', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kelo-overlay-'));
  const videos = [vid('a', { youtube: 'https://youtu.be/abc', fecha: hace(3), titulo: 'Nuevo' })];
  const s1 = prepararOverlay({ dataDir: dir, videos, actual: videos[0], ahora: AHORA });
  assert.equal(s1.tipo, 'impulso');
  assert.equal(s1.qrPng, null);
  assert.ok(fs.existsSync(s1.ctaAsset), 'asset sembrado en data/overlay');
  assert.ok(fs.statSync(s1.ctaAsset).size > 100000, 'asset real, no vacío');
  const s2 = prepararOverlay({ dataDir: dir, videos, actual: videos[0], ahora: AHORA });
  assert.equal(s1.ctaAsset, s2.ctaAsset);
});

test('fallo de overlay no tumba la emisora: _specOverlay devuelve null y registra', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kelo-overlay-'));
  const archivo = path.join(dir, 'no-es-carpeta');
  fs.writeFileSync(archivo, 'x');
  const st = new Station(
    { id: 's1', name: 'Mi directo', profile: 'horizontal720', videoIds: ['a'], destinationIds: [] },
    { dataDir: archivo, secret: 'x'.repeat(20), getDestination: () => null,
      getVideo: () => vid('a', { youtube: 'https://youtu.be/abc', fecha: hace(1) }) });
  assert.equal(st._specOverlay(vid('a')), null);
  assert.match(st.logs.join(' '), /capa de pantalla falló, emito sin ella/);
  // Apagada desde el panel: ni se intenta.
  st.ctx.overlayEnabled = () => false;
  assert.equal(st._specOverlay(vid('a')), null);
  assert.deepEqual(st.overlayInfo, { enabled: false });
});

test('manifiesto: item actualizar válido, resto compatible', () => {
  const { items, invalid } = parseManifest({ version: 1, items: [
    { id: 'u1', tipo: 'actualizar', objetivo: 'kelo-dia03', youtube: 'https://youtu.be/x', titulo: 'T' },
    { id: 'v1', tipo: 'video', url: 'https://ejemplo.com/v.mp4', modo: 'bolsa' },
    { id: 'u2', tipo: 'actualizar' },
  ] });
  assert.deepEqual(items.map((i) => i.id), ['u1', 'v1']);
  assert.equal(invalid.length, 1);
});
