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

test('layout 720p: banner y QR no pisan subtítulos (abajo centro) ni avatar (arriba derecha)', () => {
  const L = layout(1280, 720);
  assert.ok(L.banner.y + L.banner.h <= 560, 'banner por encima de la 1ª línea de subtítulos de narración (~580 en 720p, Día 6)');
  assert.ok(L.banner.y >= 470, 'banner en zona de torsos, bajo caras y chip de decisión');
  assert.ok(L.banner.x < 100, 'banner a la izquierda');
  assert.ok(L.qrCard.x > 1000 && L.qrCard.y > 400, 'QR abajo a la derecha, lejos del avatar');
  assert.ok(L.banner.x + L.banner.w < L.qrCard.x, 'banner y QR no se solapan');
});

test('filtro y alimentador: con capa entra el QR; sin capa, como siempre', () => {
  const spec = { banner: datosBanner(vid('a', { titulo: 'Hola', fecha: hace(1) }), AHORA), qrPng: '/tmp/qr.png' };
  spec.filtro = filtroOverlay({ w: 1280, h: 720, fps: 30 }, spec, '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf');
  assert.match(spec.filtro, /overlay=x=\d+:y=\d+:shortest=1/);
  assert.match(spec.filtro, /ESTRENO/);
  const con = feederVideoArgs('/v/x.mp4', 'horizontal720', spec).join(' ');
  assert.match(con, /-loop 1 .* -i \/tmp\/qr\.png/);
  assert.match(con, /-filter_complex/);
  const sin = feederVideoArgs('/v/x.mp4', 'horizontal720').join(' ');
  assert.doesNotMatch(sin, /filter_complex/);
  assert.match(sin, /-re -i \/v\/x\.mp4/);
});

test('prepararOverlay cachea el PNG y elige destino', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kelo-overlay-'));
  const videos = [vid('a', { youtube: 'https://youtu.be/abc', fecha: hace(3), titulo: 'Nuevo' })];
  const s1 = prepararOverlay({ dataDir: dir, videos, actual: videos[0], ahora: AHORA });
  assert.equal(s1.tipo, 'impulso');
  assert.ok(fs.existsSync(s1.qrPng));
  const s2 = prepararOverlay({ dataDir: dir, videos, actual: videos[0], ahora: AHORA });
  assert.equal(s1.qrPng, s2.qrPng);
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
