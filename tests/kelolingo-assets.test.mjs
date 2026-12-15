// KeloLingo v6 · recursos visuales y de sonido: cableado de efectos, elenco SVG, mapa y movimiento reducido.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SOUND_NAMES, EXTRA_SOUND_NAMES, ALL_SOUND_NAMES, SOUND_EVENTS, createSounds } from '../site/lingo/sounds.mjs';
import { characterHTML, chestHTML, MOODS, moodFor, CAST } from '../site/lingo/cast.mjs';
import { confettiBurst, starSounds, xpTicks } from '../site/lingo/fx.mjs';
import * as R from '../site/lingo/render.mjs';
import * as E from '../site/lingo/engine.mjs';
import { COURSE } from '../site/lingo/content.mjs';

const read = p => readFileSync(new URL('../site/lingo/' + p, import.meta.url), 'utf8');
const css = read('juice.css'), main = read('main.mjs'), fx = read('fx.mjs'), html = read('index.html');
const mem = { getItem: () => null, setItem: () => {} };

test('sonidos: 14 originales + 7 nuevos, todos con evento documentado y función', () => {
  assert.equal(SOUND_NAMES.length, 14); assert.equal(EXTRA_SOUND_NAMES.length, 7); assert.equal(ALL_SOUND_NAMES.length, 21);
  const s = createSounds(null);
  for (const n of ALL_SOUND_NAMES) { assert.equal(typeof s[n], 'function', n); assert.ok(SOUND_EVENTS[n], 'sin evento: ' + n); s[n](2); }
});
test('sonidos: todos suenan con senos (parciales aditivos), respetan mute y no lanzan sin WebAudio completo', () => {
  const osc = []; let made = 0;
  class Ctx { constructor() { made++; this.currentTime = 0; this.state = 'running'; this.destination = {}; }
    createOscillator() { const o = { type: '', frequency: { value: 0 }, connect() {}, start() {}, stop() {} }; osc.push(o); return o; }
    createGain() { return { gain: { value: 1, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }; } resume() {} }
  const s = createSounds({ AudioContext: Ctx });
  for (const n of ALL_SOUND_NAMES) { const before = osc.length; s[n](3); assert.ok(osc.length > before, n + ' no produjo notas'); }
  assert.ok(osc.every(o => o.type === 'sine'));
  const m = createSounds({ AudioContext: class { constructor() { throw new Error('no debe crearse'); } } }, { muted: () => true });
  for (const n of ALL_SOUND_NAMES) m[n]();
  assert.ok(made >= 1);
});
test('sonidos: cada efecto nuevo está cableado a un evento real (main.mjs / fx.mjs)', () => {
  for (const m of ['sounds.correct(session.combo - 1)', 'sounds.unlock()', 'installPressSounds(root, sounds)', 'starSounds(root, sounds)', 'xpTicks(sounds', 'onOpen: () => sounds.chest()']) assert.ok(main.includes(m), 'main sin ' + m);
  for (const m of ['sounds.press()', 'sounds.release()', 'sounds.locked()', 'sounds.star(i)', 'sounds.xpTick(i)', 'sounds?.pop?.()', 'sounds?.gem?.()']) assert.ok(fx.includes(m), 'fx sin ' + m);
});
test('elenco: Kelito, Chispa y Cofre con todos sus estados y aria-label', () => {
  assert.deepEqual(Object.keys(CAST).sort(), ['chispa', 'cofre', 'kelito']);
  for (const m of MOODS) { const h = characterHTML('kelito', { mood: m }); assert.match(h, new RegExp('data-mood="' + m + '"')); assert.match(h, /role="img" aria-label="Tu guía/); assert.match(h, /<img class="kc-svg kc-img kc-body" src="[^"]+guia-[a-z]+\.webp"/); assert.ok(css.includes('.kc[data-mood=' + m + ']') || m === 'idle' || css.includes('data-mood=' + m)); }
  for (const m of ['idle', 'cheer', 'sad']) assert.match(characterHTML('chispa', { mood: m }), /Chispa/);
  for (const st of ['locked', 'ready', 'open']) { assert.match(chestHTML(st), new RegExp('data-mood="' + st + '"')); assert.ok(css.includes('.kc-cofre[data-mood=' + st + ']')); }
  assert.equal(moodFor('wrong'), 'sad'); assert.equal(moodFor('correct'), 'cheer'); assert.equal(characterHTML('nope'), '');
  for (const name of Object.keys(CAST)) assert.ok(CAST[name], name + ' no existe');
});
test('mapa: zigzag en seno, curva conectora, nodos 3D, guía Kelito y cofre al final de cada unidad', () => {
  const pts = R.mapPoints(8); assert.equal(pts.length, 8);
  assert.ok(pts.every(p => p.x >= 20 && p.x <= 80), 'los nodos se salen del mapa');
  assert.ok(new Set(pts.map(p => p.x)).size > 4, 'no serpentea');
  assert.match(R.trailPath(pts), /^M [\d.]+ [\d.]+ C /);
  const state = E.loadState(mem); const page = R.pathHTML(state, COURSE);
  assert.ok(page.includes('kl-map') && page.includes('kl-map-trail') && page.includes('kl-trail-bg'));
  assert.equal((page.match(/class="kl-chest-node/g) || page.match(/kl-chest-node/g)).length >= 6, true, 'un cofre por unidad');
  assert.ok(page.includes('class="kl-guide') && page.includes('data-char="kelito"'));
  assert.ok(page.includes('is-locked') && page.includes('kl-node-bubble'));
  for (const m of ['.kl-map .kl-node.is-current', '.kl-map .kl-node:not(:disabled):active', '@keyframes kl-node-bounce', '@keyframes kl-unlock', '.kl-trail-bg']) assert.ok(css.includes(m), m);
});
test('retroalimentación y resultado: Kelito reacciona (ok=cheer, error=sad), racha con Chispa', () => {
  const ex = { id: 'x', say: 'hello' };
  assert.match(R.feedbackHTML({ ok: true, combo: 1 }, ex), /data-char="kelito" data-mood="cheer"/);
  assert.match(R.feedbackHTML({ ok: false, combo: 0 }, ex), /data-char="kelito" data-mood="sad"/);
  const state = E.loadState(mem);
  const res = R.resultHTML(state, { lessonId: 'u1l1', xp: 50, gems: 5, accuracy: 100, errors: [], perfect: true });
  assert.ok(res.includes('kl-cast-row') && res.includes('data-char="chispa"') && res.includes('data-mood="cheer"'));
  assert.match(R.noHeartsHTML(state), /data-char="kelito" data-mood="sad"/);
});
test('movimiento reducido: juice.css apaga animaciones y fx.mjs no anima', () => {
  const rm = css.slice(css.lastIndexOf('@media (prefers-reduced-motion: reduce)'));
  for (const m of ['.kc *', '.kl-map .kl-node.is-current', '.kl-fx-layer', '.kl-chest-stage', 'animation:none!important']) assert.ok(rm.includes(m), m);
  assert.equal(confettiBurst({ document: { body: { animate() {} } }, matchMedia: () => ({ matches: true }) }), 0);
});
test('fx: estrellas y tictac de XP programan un sonido por elemento', () => {
  const calls = []; const root = { querySelectorAll: () => [1, 2, 3] };
  assert.equal(starSounds(root, { star: i => calls.push(i) }, fn => fn()), 3); assert.deepEqual(calls, [0, 1, 2]);
  const t = []; assert.equal(xpTicks({ xpTick: i => t.push(i) }, 4, fn => fn()), 4); assert.deepEqual(t, [0, 1, 2, 3]);
});
test('index.html carga juice.css y la versión nueva; peso de los recursos nuevos', () => {
  assert.ok(html.includes('juice.css') && html.includes('main.mjs?v=retention-1'));
  const kb = f => readFileSync(new URL('../site/lingo/' + f, import.meta.url)).length / 1024;
  assert.ok(kb('sounds.mjs') + kb('cast.mjs') + kb('fx.mjs') + kb('juice.css') < 60, 'recursos v6 + sonidos v9 demasiado pesados');
});
