// Pruebas v4 de KeloLingo (Node, sin dependencias): node tests/kelolingo-v4.test.mjs
// Cubren SOLO lo nuevo de la v4: icons.mjs (set SVG KELO), sounds.mjs
// (14 efectos), las animaciones del CSS y el cableado en main.mjs.
// La suite v3 íntegra vive en tests/kelolingo.test.mjs y debe seguir pasando.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ICONS, ICON_NAMES, icon } from '../site/lingo/icons.mjs';
import { SOUND_NAMES, createSounds } from '../site/lingo/sounds.mjs';
import * as E from '../site/lingo/engine.mjs';
import { COURSE } from '../site/lingo/content.mjs';
import * as R from '../site/lingo/render.mjs';

let n = 0; const t = (name, fn) => { fn(); n++; console.log(`ok ${n} - ${name}`); };
const D = s => new Date(s);
const read = f => readFileSync(new URL('../site/lingo/' + f, import.meta.url), 'utf8');
const renderSrc = read('render.mjs');
const css = read('kelolingo.css');
const mainSrc = read('main.mjs');

// ---------- Iconos ----------
t('icons.mjs exporta los 19 iconos canónicos del set KELO', () => {
  assert.deepEqual(ICON_NAMES, ['home', 'map', 'review', 'trophy', 'target', 'shop', 'flame', 'bolt', 'gem', 'heart', 'heartEmpty', 'lock', 'check', 'star', 'play', 'chest', 'speaker', 'close', 'book']);
  for (const name of ICON_NAMES) assert.ok(typeof ICONS[name] === 'string' && ICONS[name].length > 40, `falta el icono ${name}`);
});
t('cada icono es un SVG inline de 24px con trazo redondeado y currentColor', () => {
  for (const name of ICON_NAMES) {
    const svg = ICONS[name];
    assert.ok(svg.startsWith('<svg class="kl-icon" viewBox="0 0 24 24"'), `${name} sin cabecera SVG 24px`);
    assert.ok(svg.includes('currentColor'), `${name} no hereda color`);
    assert.ok(svg.endsWith('</svg>'), `${name} sin cierre`);
  }
  // Los de trazo (no rellenos) declaran el estilo redondeado KELO.
  for (const name of ['home', 'map', 'trophy', 'lock', 'speaker', 'book']) {
    assert.ok(ICONS[name].includes('stroke-linecap="round"'), `${name} sin trazo redondeado`);
    assert.ok(ICONS[name].includes('stroke-width="2"'), `${name} sin trazo de 2px`);
  }
});
t('icon() resuelve alias de UI y devuelve vacío ante un nombre desconocido', () => {
  assert.equal(icon('path'), ICONS.map);
  assert.equal(icon('league'), ICONS.trophy);
  assert.equal(icon('missions'), ICONS.target);
  assert.equal(icon('store'), ICONS.shop);
  assert.equal(icon('streak'), ICONS.flame);
  assert.equal(icon('fire'), ICONS.flame);
  assert.equal(icon('xp'), ICONS.bolt);
  assert.equal(icon('no-existe'), '');
});
t('corazón lleno y vacío comparten contorno pero difieren en relleno', () => {
  assert.ok(ICONS.heart.includes('fill="currentColor"'), 'corazón lleno sin relleno');
  assert.ok(!ICONS.heartEmpty.includes('fill="currentColor" stroke="none"'), 'corazón vacío viene relleno');
});

// ---------- Render sin emojis de UI ----------
const UI_EMOJIS = ['🔥', '⚡', '◆', '♥', '⌂', '🗺', '🏆', '◎', '🔒', '▶', '🎁', '🔊', '✕', '↺', '✓'];
t('render.mjs ya no contiene NINGÚN emoji de UI de la lista v3', () => {
  for (const e of UI_EMOJIS) assert.ok(!renderSrc.includes(e), `render.mjs aún contiene ${e}`);
});
t('render.mjs importa icons.mjs y pinta SVG en barra, nav, nodos y escucha', () => {
  assert.ok(renderSrc.includes("from './icons.mjs'"), 'render no importa icons.mjs');
  const s = E.freshState(D('2026-12-10T10:00:00'));
  const home = R.homeHTML(s, COURSE, D('2026-12-10T10:00:00'));
  const path = R.pathHTML(s, COURSE, D('2026-12-10T10:00:00'));
  for (const [name, html] of [['home', home], ['path', path]]) {
    assert.ok(html.includes('<svg class="kl-icon"'), `${name} sin iconos SVG pintados`);
    for (const e of UI_EMOJIS) assert.ok(!html.includes(e), `${name} pinta el emoji ${e}`);
  }
  assert.ok(home.includes('kl-nav-icon'), 'nav sin contenedor de icono');
  const lesson = R.lessonHeadHTML(s, 40);
  assert.ok(lesson.includes('<svg class="kl-icon"'), 'cabecera de lección sin SVG (cerrar/corazones)');
});
t('nodo actual del Camino: icono play + burbuja EMPIEZA; hecho=check, bloqueado=lock', () => {
  const s = E.freshState(D('2026-12-10T10:00:00'));
  const path = R.pathHTML(s, COURSE, D('2026-12-10T10:00:00'));
  assert.ok(path.includes('kl-node-bubble'), 'sin burbuja del nodo actual');
  assert.ok(path.includes('>EMPIEZA<'), 'la burbuja no dice EMPIEZA');
  assert.equal((path.match(/kl-node-bubble/g) || []).length, 1, 'la burbuja debe salir solo en el nodo actual');
  E.completeLesson(s, COURSE.units[0].lessons[0], { now: D('2026-12-10T10:00:00') });
  const path2 = R.pathHTML(s, COURSE, D('2026-12-10T11:00:00'));
  assert.ok(path2.includes('is-done'), 'sin nodo hecho tras completar');
});
t('resultado: confeti SOLO en resultHTML, con piezas y contadores count-up', () => {
  const s = E.freshState(D('2026-12-10T10:00:00'));
  const perfect = R.resultHTML(s, { lessonId: 'u1l1', practice: false, xp: 100, gems: 5, accuracy: 100, errors: [], perfect: true, unitJustCompleted: false }, D('2026-12-10T10:00:00'));
  const withErr = R.resultHTML(s, { lessonId: 'u1l1', practice: false, xp: 60, gems: 5, accuracy: 60, errors: [{ question: 'x' }], perfect: false, unitJustCompleted: false }, D('2026-12-10T10:00:00'));
  assert.equal((perfect.match(/<i style="--x:/g) || []).length, 24, 'perfecto sin sus 24 piezas de confeti');
  assert.equal((withErr.match(/<i style="--x:/g) || []).length, 12, 'con errores sin sus 12 piezas de confeti');
  assert.ok(perfect.includes('data-count-up="100"'), 'XP sin data-count-up');
  assert.ok(perfect.includes('data-count-up="5"'), 'gemas sin data-count-up');
  for (const other of [R.homeHTML(s, COURSE, D('2026-12-10T10:00:00')), R.pathHTML(s, COURSE, D('2026-12-10T10:00:00')), R.reviewHTML(s, COURSE, D('2026-12-10T10:00:00')), R.missionsHTML(s, D('2026-12-10T10:00:00'))]) {
    assert.ok(!other.includes('kl-confetti'), 'confeti fuera de la pantalla de resultado');
  }
});

// ---------- Sonidos ----------
t('sounds.mjs exporta exactamente los 14 efectos de la v4', () => {
  assert.deepEqual(SOUND_NAMES, ['tap', 'select', 'tokenPlace', 'tokenRemove', 'matchOk', 'correct', 'wrong', 'heartLost', 'finish', 'chest', 'levelUp', 'streak', 'gem', 'clickNav']);
  const sounds = createSounds(null); // sin ventana: nunca debe lanzar
  for (const name of SOUND_NAMES) {
    assert.equal(typeof sounds[name], 'function', `createSounds no devuelve ${name}`);
    sounds[name]();
  }
});
t('createSounds respeta el mute: con muted() no toca WebAudio', () => {
  let created = 0;
  const fakeWin = { AudioContext: class { constructor() { created++; } } };
  const sounds = createSounds(fakeWin, { muted: () => true });
  for (const name of SOUND_NAMES) sounds[name]();
  assert.equal(created, 0, 'con mute se creó un AudioContext');
});
t('los efectos suenan a través de WebAudio con notas senoidales suaves', () => {
  const played = [];
  class FakeCtx {
    constructor() { this.currentTime = 0; this.state = 'running'; this.destination = {}; }
    createOscillator() { const o = { type: '', frequency: { value: 0 }, connect: () => o, start: () => {}, stop: () => {} }; played.push(o); return o; }
    createGain() { return { gain: { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} }, connect: () => ({}) }; }
    resume() {}
  }
  const sounds = createSounds({ AudioContext: FakeCtx });
  sounds.correct(); sounds.finish(); sounds.heartLost(); sounds.levelUp();
  assert.ok(played.length >= 10, `muy pocas notas sintetizadas: ${played.length}`);
  assert.ok(played.every(o => o.type === 'sine'), 'algún efecto no es senoidal suave');
});

// ---------- Animaciones CSS ----------
t('CSS v4: botones 3D KELO (sombra 4px, active baja 2px y sombra 2px)', () => {
  assert.ok(css.includes('.kl-btn{box-shadow:0 4px 0'), 'botón base sin sombra 3D de 4px');
  assert.ok(css.includes('.kl-btn:active{transform:translateY(2px);box-shadow:0 2px 0'), 'active del botón no baja 2px');
  assert.ok(css.includes('.kl-btn-gold{box-shadow:0 4px 0'), 'botón dorado sin sombra 3D');
  assert.ok(css.includes('.kl-option{box-shadow:0 4px 0'), 'opciones sin sombra 3D');
  assert.ok(css.includes('.kl-token{box-shadow:0 3px 0'), 'tokens sin sombra 3D');
});
t('CSS v4: nodo actual con anillo pulsante y burbuja EMPIEZA que rebota', () => {
  assert.ok(css.includes('.kl-node.is-current::after'), 'sin anillo del nodo actual');
  assert.ok(css.includes('@keyframes kl-ring'), 'sin keyframes del anillo');
  assert.ok(css.includes('.kl-node-bubble'), 'sin estilo de burbuja');
  assert.ok(css.includes('@keyframes kl-bubble-bounce'), 'sin rebote de burbuja');
  assert.ok(css.includes('box-shadow:0 6px 0'), 'nodos sin profundidad 3D');
});
t('CSS v4: confeti, slide-up, shake, corazón perdido, pop, stagger, brillo y transición de pantalla', () => {
  for (const marker of ['.kl-confetti', '@keyframes kl-confetti-fall', '@keyframes kl-slide-up', '@keyframes kl-shake', '@keyframes kl-heart-lost', '@keyframes kl-pop', '@keyframes kl-rise', '@keyframes kl-shine', '@keyframes kl-screen-in', '.kl-node-row{animation:kl-rise', 'animation-delay:calc(var(--delay,0)*70ms)', '#app.kl-enter .kl-main']) {
    assert.ok(css.includes(marker), `CSS sin ${marker}`);
  }
  assert.ok(css.includes('.kl-feedback{animation:kl-slide-up'), 'feedback no sube con slide-up');
  assert.ok(css.includes('.kl-feedback.is-bad{animation:kl-slide-up .38s ease both,kl-shake'), 'feedback de fallo sin shake suave');
});
t('CSS v4: prefers-reduced-motion apaga también TODAS las animaciones nuevas', () => {
  const lastBlock = [...css.matchAll(/@media \(prefers-reduced-motion: reduce\)\s*\{((?:[^{}]|\{[^{}]*\})*)\}/g)].map(m => m[1]).join('');
  for (const marker of ['.kl-confetti{display:none}', '.kl-node-bubble', '.kl-bar span::after', '.kl-heart.is-lost', 'animation:none', 'transition:none']) {
    assert.ok(lastBlock.includes(marker), `reduced-motion v4 sin ${marker}`);
  }
});

// ---------- Cableado en main.mjs ----------
t('main.mjs conecta cada sonido a su evento real', () => {
  for (const marker of ['sounds.clickNav()', 'sounds.select()', 'sounds.tokenPlace()', 'sounds.tokenRemove()', 'sounds.matchOk()', 'sounds.heartLost()', 'sounds.chest()', 'sounds.gem()', 'sounds.streak()', 'sounds.levelUp()']) {
    assert.ok(mainSrc.includes(marker), `main.mjs no llama ${marker}`);
  }
  // El corazón perdido suena solo si el motor reporta heartLost.
  assert.ok(mainSrc.includes('if (result.heartLost) sounds.heartLost();'), 'heartLost no está condicionado al motor');
  // Y la animación del corazón perdido se marca tras pintar el feedback.
  assert.ok(mainSrc.includes("classList.add('is-lost')"), 'main no marca el corazón perdido para la animación CSS');
});
t('main.mjs: count-up de resultado, confeti por render y transición al mostrar', () => {
  assert.ok(mainSrc.includes('export function countUp'), 'sin función countUp exportada');
  assert.ok(mainSrc.includes('animateCounts()'), 'finishSession no dispara el count-up');
  assert.ok(mainSrc.includes("querySelectorAll('[data-count-up]')"), 'count-up no busca los contadores del resultado');
  assert.ok(mainSrc.includes("root.classList.add('kl-enter')"), 'show() no reaplica la transición de pantalla');
});

console.log(`\nKeloLingo v4: ${n}/${n} pruebas PASS`);
