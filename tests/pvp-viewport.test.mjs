// KELO Time Rush PvP — layout adaptativo al viewport (ronda del fundador
// 2026-12-10): batalla limpia arena → HP → pregunta → opciones, sin solapes
// dentro de la app Academy (iframe ~390×660) ni en página completa.
//
// Guía rápida: estas pruebas fijan el CONTRATO de layout (estructura DOM y
// reglas CSS clave) para que ningún paquete futuro vuelva a amontonar filas
// de estadísticas sobre la pregunta. La evidencia de píxeles (bounding boxes
// sin intersección a 390×844/660/560, duelo y carrera) se midió en Chromium
// headless contra el servidor PvP real; aquí se protege la estructura que
// hace posible esa medición.
// Ejecutar: node --test tests/pvp-viewport.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const pvp = readFileSync(new URL('../site/academy/time-rush/pvp.mjs', import.meta.url), 'utf8');
const css = readFileSync(new URL('../site/academy/time-rush/pvp.css', import.meta.url), 'utf8');

// Solo el HTML de la pantalla de batalla (screenBattle).
const battle = pvp.slice(pvp.indexOf('function screenBattle'), pvp.indexOf('function updateHud'));

test('jerarquía limpia: arena → HP → pregunta → opciones → poderes', () => {
  const order = ['data-stage', 'pvp-hp', 'data-question', 'data-powers', 'data-feedback', 'pvp-battlefoot'];
  const idx = order.map((s) => battle.indexOf(s));
  assert.ok(idx.every((i) => i >= 0), 'todas las zonas existen: ' + order.join(', '));
  assert.deepEqual([...idx].sort((a, b) => a - b), idx, 'orden de la columna: ' + order.join(' → '));
});

test('datos secundarios fuera de la vista principal de batalla', () => {
  for (const gone of ['data-rounds', 'data-hits', 'data-rival-pace', 'data-ping', 'data-my-title', 'data-my-bar', 'pvp-diffrow', 'pvp-meta']) {
    assert.ok(!battle.includes(gone), `sin ${gone} en la batalla (vive en resultados/feed SR)`);
  }
  // Una sola línea de estado discreta: diferencia · combo · conexión.
  assert.ok(battle.includes('pvp-statusline') && battle.includes('data-diff') && battle.includes('data-combo'));
  // Feed solo para lectores de pantalla y mini-objetivos ocultos.
  assert.ok(battle.includes('class="pvp-feed pvp-sr"'), 'feed visualmente retirado, presente para SR');
  assert.ok(battle.includes('class="pvp-goals" data-goals hidden'), 'mini-objetivos fuera de la vista');
});

test('arena elástica y resto de zonas con alto natural (sin desborde)', () => {
  assert.ok(/\.pvp-battlecard \.pvp-stage \{ flex: 1 1 auto; min-height: \d+px/.test(css),
    'solo la arena absorbe el alto sobrante/faltante');
  assert.ok(css.includes('.pvp-battlecard .pvp-hud { flex: none;'), 'HUD con alto natural');
  assert.ok(css.includes('.pvp-battlecard [data-question] { flex: none; }'), 'pregunta intocable');
  assert.ok(css.includes('.pvp-battlecard .pvp-arena {\n  height: 100%;'), 'arena llena su zona elástica');
});

test('burbujas en franja reservada sobre las cabezas, nunca sobre la cara', () => {
  assert.ok(css.includes('bottom: calc(100% + 3px)'), 'burbuja por encima del luchador');
  assert.ok(!css.includes('bottom: calc(100% - 34px)'), 'fuera la burbuja que tapaba la cara');
  assert.ok(/\.pvp-arena\.kind-vs, \.pvp-arena\.kind-lobby, \.pvp-arena\.kind-results \{ padding-top: 46px; \}/.test(css),
    'franja reservada también en lobby/VS/resultados');
  assert.ok(css.includes('.pvp-battlecard .pvp-arena.race .pvp-fighter-bubble { display: none; }'),
    'en Carrera no hay burbujas que se monten sobre las placas');
});

test('avisos como toast flotante que retira las burbujas mientras anuncia', () => {
  assert.ok(/\.pvp-battlecard \.pvp-overtake \{\n  position: absolute;/.test(css), 'toast absoluto sobre la arena');
  assert.ok(css.includes('pointer-events: none; transition: opacity'), 'el toast jamás capta toques');
  assert.ok(css.includes('.pvp-battlecard.toast-on .pvp-fighter-bubble { opacity: 0 !important; }'));
  assert.ok(pvp.includes("card?.classList.add('toast-on')"), 'warEvent activa el modo toast');
});

test('calor de la batalla por ambiente, no por texto', () => {
  assert.ok(pvp.includes("el.dataset.heat = diff > 200 ? 'win' : diff < -200 ? 'lose' : ''"),
    'el estado de la batalla alimenta el ambiente de la arena');
  assert.ok(css.includes('.pvp-stage[data-heat="win"] .pvp-arena'), 'brillo dorado al dominar');
  assert.ok(css.includes('.pvp-stage[data-heat="lose"] .pvp-arena'), 'resplandor cálido al perder');
  assert.ok(css.includes('@keyframes pvp-arena-pulse'), 'pulso en cuerpo a cuerpo');
});

test('poderes tocables en su franja y chips con nombre corto', () => {
  assert.ok(css.includes('.pvp-battlecard .pvp-powers {'), 'franja propia de poderes');
  assert.ok(pvp.includes("const SHORT = { segunda: 'SEGUNDA', comodin: 'COMODÍN', doble: '×2' };"),
    'chips cortos para que quepan sin scroll horizontal');
});

test('VS limpio: sin tarjetas emoji duplicando la arena', () => {
  const countdown = pvp.slice(pvp.indexOf('function screenCountdown'), pvp.indexOf('function screenBattle'));
  assert.ok(!countdown.includes('pvp-versus'), 'la cuenta atrás no duplica la escena');
  assert.ok(countdown.includes('data-count'), 'el número sigue presente');
});

test('alturas bajas: niveles de retirada sin tocar pregunta ni opciones', () => {
  assert.ok(css.includes('@media (max-height: 720px)'), 'nivel embebido en la app');
  assert.ok(css.includes('@media (max-height: 600px)'), 'nivel pantalla muy baja');
  // El bloque de la barra épica añade su propio nivel 600 al final del CSS:
  // se busca el nivel del viewport limpio, no el último del archivo.
  const vpBlock = css.slice(css.indexOf('VIEWPORT LIMPIO'));
  const low = vpBlock.slice(vpBlock.indexOf('@media (max-height: 600px)'));
  assert.ok(low.includes('.pvp-battlecard .pvp-reactions { display: none; }'),
    'las reacciones ceden antes que las opciones');
});
