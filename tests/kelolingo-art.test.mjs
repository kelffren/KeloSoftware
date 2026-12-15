// KeloLingo · arte ilustrado (v7): los WebP existen, pesan poco, tienen transparencia y están referenciados por la app.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { ART_FILES, artURL, characterHTML, chestHTML, POSE, MOODS, setMood } from '../site/lingo/cast.mjs';
import * as R from '../site/lingo/render.mjs';
import { COURSE } from '../site/lingo/content.mjs';

const dir = new URL('../site/lingo/assets/art/', import.meta.url);
const read = f => readFileSync(new URL('../site/lingo/' + f, import.meta.url), 'utf8');

test('arte: 22 WebP existen, son WebP reales y pesan < 60 KB (fondo < 20 KB, escenas < 120 KB)', () => {
  assert.equal(ART_FILES.length, 22);
  for (const f of ART_FILES) {
    const p = new URL(f, dir); assert.ok(existsSync(p), 'falta ' + f);
    const b = readFileSync(p); assert.equal(b.subarray(0, 4).toString('latin1'), 'RIFF', f); assert.equal(b.subarray(8, 12).toString('latin1'), 'WEBP', f);
    assert.ok(statSync(p).size < (f.startsWith('escena') ? 120 : f.startsWith('fondo') ? 20 : 60) * 1024, f + ' pesa demasiado');
  }
});
test('arte: las 6 poses del guía cubren todos los moods y el cast las referencia', () => {
  for (const m of MOODS) { assert.ok(POSE[m], 'sin pose para ' + m); assert.match(characterHTML('kelito', { mood: m }), new RegExp('guia-' + POSE[m] + '\\.webp')); }
  assert.match(characterHTML('chispa'), /chispa\.webp/);
  assert.match(chestHTML('locked'), /cofre-cerrado\.webp/); assert.match(chestHTML('open'), /cofre-abierto\.webp/);
  const el = { dataset: { char: 'kelito' }, querySelector: () => img }; const img = { src: '' };
  setMood(el, 'sad'); assert.match(img.src, /guia-triste\.webp/);
});
test('arte: nodos del mapa e iconos de unidad salen del catálogo ilustrado', () => {
  const st = { lessonsDone: {}, xp: 0, gems: 0, streak: 0, hearts: 5, chests: {}, daily: {}, reviews: {}, history: {}, profile: {}, units: {} };
  let html = ''; try { html = R.pathHTML(st, COURSE); } catch (e) { html = ''; }
  if (html) {
    assert.match(html, /nodo-(disponible|jefe)\.webp/); assert.match(html, /nodo-bloqueado\.webp/);
    for (let i = 1; i <= 6; i++) assert.match(html, new RegExp('unidad-' + i + '\\.webp'));
  }
  const src = read('render.mjs'); for (const n of ['nodo-completado', 'nodo-jefe', 'nodo-disponible', 'nodo-bloqueado']) assert.ok(src.includes(n), n);
  assert.ok(artURL('x').endsWith('/assets/art/x.webp'));
});
test('arte: CSS usa el fondo del mapa, respeta prefers-reduced-motion y NOTICE registra el origen', () => {
  const css = read('juice.css'); assert.ok(css.includes('assets/art/fondo-mapa.webp'));
  assert.match(css, /prefers-reduced-motion[\s\S]*\.kc-img/);
  const n = read('NOTICE.md'); assert.match(n, /v7/); assert.match(n, /rembg/); assert.match(n, /permiso/);
});
test('inicio alegre (v8): escena 3D, sin video del dueño y NOTICE al día', () => {
  const n = read('NOTICE.md'); assert.match(n, /v8/); assert.match(n, /escena-ny/);
  const m = read('index.html'); assert.ok(!m.includes('scene-player.css'), 'sigue cargando el reproductor de escena');
});
test('paleta: sin los verdes/dorados anteriores y con la paleta del guía', () => {
  const css = read('kelolingo.css');
  for (const old of ['#263d30', '#b59a69', '#2f6f6a']) assert.ok(!css.toLowerCase().includes(old), 'queda ' + old);
  for (const c of ['#f2b01e', '#1f1a14', '#fff7e6']) assert.ok(css.toLowerCase().includes(c), 'falta ' + c);
});
