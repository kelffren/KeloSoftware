// Auditor cinematográfico + acompañamiento de «Inglés para Ganar Más» (órdenes del fundador
// 2026-12-10: «¿y dónde está lo cinematográfico, la experiencia envolvente?», «en cada página
// una breve explicación con voz en español… mi avatar ahí explicando» y «que se sienta que
// acompaña siempre… la app viva, alguien contigo»). Verifica: guion de escena de los 30 días,
// escenario envolvente persistente, Kelffren de escena fija explicando en voz+texto en cada
// pantalla, inglés nativo/español en español, silencio persistente, repetir y cero solapes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SCRIPT, LOCATIONS, THEMES, EPISODES, TIPS, tipFor } from '../site/academy/ganar-mas-cine.mjs';
import { createNarrator, normalizeSegments, EXPLAIN_KEY } from '../site/academy/ganar-mas-voz.mjs';

const player = readFileSync(new URL('../site/academy/ganar-mas-player.mjs', import.meta.url), 'utf8');
const ui = readFileSync(new URL('../site/academy/ganar-mas-ui.mjs', import.meta.url), 'utf8');
const css = readFileSync(new URL('../site/academy/ganar-mas-premium.css', import.meta.url), 'utf8');
const layer = css.slice(css.indexOf('EXPERIENCIA CINEMATOGRÁFICA ENVOLVENTE'));
const index = readFileSync(new URL('../site/academy/index.html', import.meta.url), 'utf8');

test('guion de escena: 30 días × 5 líneas con quién habla y acotación', () => {
  assert.equal(Object.keys(SCRIPT).length, 30);
  for (let n = 1; n <= 30; n++) {
    assert.match(SCRIPT[n].who, /^[TO]{5}$/, 'día ' + n);
    assert.equal(SCRIPT[n].beats.length, 5, 'día ' + n);
    assert.ok(SCRIPT[n].beats.every(b => b.length > 12), 'acotaciones reales día ' + n);
    assert.ok(LOCATIONS[EPISODES[n].theme], 'localización día ' + n);
  }
  for (const theme of Object.keys(THEMES)) assert.ok(LOCATIONS[theme].ambience, theme);
  assert.equal(SCRIPT[1].who[3], 'O'); // «I am looking for a gift» lo dice Mrs. Johnson
});

test('consejos motivadores rotan sin loro genérico', () => {
  for (const kind of ['animo', 'acierto', 'fallo', 'reloj']) assert.ok(TIPS[kind].length >= 2, kind);
  assert.notEqual(tipFor('animo', 1), tipFor('animo', 2));
  assert.match(player, /cheer\('acierto'\)/);
  assert.match(player, /cheer\('fallo'\)/);
});

test('escenario envolvente persistente: barras, cámara, figuras, subtítulos, ambiente', () => {
  for (const marker of ['gm-stage', 'gm-bar--top', 'gm-bar--bot', 'gm-fig--char', 'gm-fig--you',
    'gm-stage-subs', 'gm-freeze', 'gm-rec-chip', 'gm-stage-clock', 'startAmbience', 'gm-mute',
    'createKelffrenScene', 'kelffren-escena/', 'playScene', 'gm-credits', 'gm-next-poster',
    'Empezar el episodio', 'navigator.vibrate'])
    assert.ok(player.includes(marker), marker);
  for (const cam of ['open', 'scene', 'freeze', 'turn', 'decide', 'exam', 'credits'])
    assert.ok(css.includes(`data-camera="${cam}"`) || player.includes(`'${cam}'`), cam);
  assert.ok(index.includes('kelffren-escena/scene-player.css'));
  assert.ok(!layer.includes('var(--ac-panel'), 'sin blanco-sobre-crema en la capa envolvente');
  assert.match(layer, /\.gm-narrator-btn\{[^}]*min-height:48px/);
  assert.match(layer, /\.gm-mute\{[^}]*min-height:48px/);
  assert.match(layer, /prefers-reduced-motion:reduce/);
});

/* ——— Narrador: voz español + inglés nativo, silencio, repetir, sin solapes ——— */
globalThis.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
function fakeSynth() {
  const spoken = [];
  return {
    spoken, cancelled: 0,
    getVoices: () => [{ lang: 'es-MX', name: 'Español' }, { lang: 'en-US', name: 'English' }],
    speak(u) { spoken.push(u); setTimeout(() => u.onend?.(), 1); },
    cancel() { this.cancelled++; },
  };
}
function fakeStorage() {
  const map = new Map();
  return { getItem: k => map.get(k) ?? null, setItem: (k, v) => map.set(k, v), map };
}

test('sin gesto previo no suena nada (iOS); tras desbloquear, español e inglés nativo en orden', async () => {
  const synth = fakeSynth(), storage = fakeStorage();
  const n = createNarrator({ storage, bubble: null, synth });
  await n.explain([['es', 'Escucha tu frase:'], ['en', 'Hello! How can I help you today?']]);
  assert.equal(synth.spoken.length, 0, 'antes del primer toque solo texto');
  n.unlock();
  await n.explain([['es', 'Escucha tu frase:'], ['en', 'Hello! How can I help you today?'], ['es', 'Ahora tú.']]);
  assert.deepEqual(synth.spoken.map(u => u.lang), ['es-MX', 'en-US', 'es-MX']);
  assert.equal(synth.spoken[0].voice.lang, 'es-MX');
  assert.equal(synth.spoken[1].voice.lang, 'en-US');
});

test('silenciar explicación persiste y deja solo texto; repetir vuelve a sonar', async () => {
  const synth = fakeSynth(), storage = fakeStorage();
  const n = createNarrator({ storage, bubble: null, synth });
  n.unlock();
  await n.explain([['es', 'Primera explicación.']]);
  assert.equal(synth.spoken.length, 1);
  assert.equal(n.toggle(), false);
  assert.equal(storage.map.get(EXPLAIN_KEY), 'off');
  await n.explain([['es', 'Esto solo se lee.']]);
  assert.equal(synth.spoken.length, 1, 'silenciado no suena');
  const n2 = createNarrator({ storage, bubble: null, synth }); // otra sesión/pantalla
  assert.equal(n2.enabled, false, 'la preferencia persiste');
  n2.unlock();
  await n2.explain([['es', 'En la nueva pantalla esto solo se lee.']]);
  assert.equal(synth.spoken.length, 1, 'sigue silenciado en la nueva pantalla');
  assert.equal(n2.toggle(), true);
  await new Promise(r => setTimeout(r, 10));
  assert.ok(synth.spoken.length >= 2, 'al reactivar repite la explicación en voz');
});

test('nunca dos voces encima: una explicación nueva cancela la anterior', async () => {
  const synth = fakeSynth(); synth.speak = function (u) { this.spoken.push(u); }; // nunca termina sola
  const n = createNarrator({ storage: fakeStorage(), bubble: null, synth });
  n.unlock();
  const first = n.explain([['es', 'Explicación larga que se interrumpe.'], ['es', 'Segundo segmento.']]);
  await new Promise(r => setTimeout(r, 5));
  n.cancel();
  await first;
  assert.equal(synth.spoken.length, 1, 'el segundo segmento nunca sonó');
  assert.ok(synth.cancelled >= 1);
  assert.deepEqual(normalizeSegments(['hola', ['en', 'hello']]), [['es', 'hola'], ['en', 'hello']]);
});

test('Kelffren acompaña en cada pantalla: mapa, portada y todos los pasos del episodio', () => {
  assert.match(ui, /function companion\(/);
  assert.match(ui, /companion\(storage,'saludo'/);       // portada
  assert.match(ui, /companion\(storage,doneDays/);        // mapa del curso
  assert.match(player, /narratorControls\(narrator/);     // controles en el episodio
  assert.match(player, /defaultExplain/);                 // explicación por paso
  assert.match(player, /Congelo el momento\. Esta frase significa/); // deconstrucción hablada
  const voz = readFileSync(new URL('../site/academy/ganar-mas-voz.mjs', import.meta.url), 'utf8');
  assert.match(voz, /Silenciar explicación/);
  assert.match(voz, /Repetir explicación/);
  assert.match(voz, /EXPLAIN_KEY/);
});
