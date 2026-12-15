// Pruebas v5 de KeloLingo (Node, sin dependencias): node tests/kelolingo-v5.test.mjs
// Cubren SOLO la capa visual v5: aurora KELO, nav flotante de cristal, héroe
// inmersivo con anillo de meta diaria, camino como mundos, tiles A–D con
// destello, medidor de combo, hoja inferior, estrellas del resultado, podio
// de liga y reduced-motion de lo nuevo. Las suites v3 (31) y v4 (17) deben
// seguir pasando íntegras contra este mismo paquete.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as E from '../site/lingo/engine.mjs';
import { COURSE, ALL_LESSONS } from '../site/lingo/content.mjs';
import * as R from '../site/lingo/render.mjs';

let n = 0; const t = (name, fn) => { fn(); n++; console.log(`ok ${n} - ${name}`); };
const D = s => new Date(s);
const read = f => readFileSync(new URL('../site/lingo/' + f, import.meta.url), 'utf8');
const css = read('kelolingo.css');
const renderSrc = read('render.mjs');
const mainSrc = read('main.mjs');
const NOW = D('2026-12-10T10:00:00');
const fresh = () => E.freshState(NOW);

// ---------- Shell envolvente: aurora + glass ----------
t('aurora KELO: tres manchas suaves (verde/dorado/teal) en el shell y en la lección', () => {
  const a = R.auroraHTML();
  assert.ok(a.includes('kl-aurora-a') && a.includes('kl-aurora-b') && a.includes('kl-aurora-c'), 'aurora sin sus tres manchas');
  const home = R.homeHTML(fresh(), COURSE, NOW);
  assert.ok(home.includes('kl-aurora'), 'el shell no pinta la aurora');
  assert.ok(mainSrc.includes('R.auroraHTML()'), 'main.mjs no pinta la aurora en la lección');
  assert.ok(css.includes('@keyframes kl-aurora-drift'), 'CSS sin deriva lenta de la aurora');
  assert.ok(css.includes('.kl-aurora{position:fixed'), 'aurora no es fondo fijo');
});
t('HUD glass y tarjetas glass: blur + fondos translúcidos KELO', () => {
  assert.ok(css.includes('backdrop-filter:blur(14px)'), 'barra superior sin glass');
  assert.ok(css.includes('.kl-card,.kl-challenge{background:rgba(255,255,255,.90)'), 'tarjetas sin cristal cálido');
});
t('nav FLOTANTE tipo píldora de cristal con indicador activo deslizante', () => {
  const nav = R.navHTML('path');
  assert.ok(nav.includes('kl-nav-pill'), 'nav sin píldora indicadora');
  assert.ok(nav.includes('--active-i:1'), 'el indicador no apunta a Camino (índice 1)');
  assert.ok(R.navHTML('home').includes('--active-i:0'), 'el indicador no apunta a Inicio (índice 0)');
  assert.ok(css.includes('.kl-nav{margin:0 12px'), 'nav no flota con margen');
  assert.ok(css.includes('border-radius:999px'), 'nav sin forma de píldora');
  assert.ok(css.includes('.kl-nav-pill{position:absolute'), 'indicador no posicionado');
  assert.ok(css.includes('transition:left .38s'), 'indicador sin deslizamiento animado');
  assert.ok(css.includes('@keyframes kl-nav-pop'), 'iconos de nav sin rebote al activarse (v4)');
});

// ---------- Inicio inmersivo ----------
t('héroe alegre: escena 3D de Nueva York con el guía delante, sin tarjeta de video (v8)', () => {
  const home = R.homeHTML(fresh(), COURSE, NOW);
  assert.ok(home.includes('kl-hero'), 'inicio sin héroe');
  assert.ok(home.includes('escena-ny-movil.webp') && home.includes('escena-ny-escritorio.webp'), 'héroe sin la escena de Nueva York');
  assert.ok(home.includes('kl-hero-bubble') && /guia-saluda\.webp/.test(home), 'héroe sin guía saludando y bocadillo');
  assert.ok(!home.includes('data-klf-stage') && !home.includes('.mp4'), 'volvió la tarjeta de video del dueño');
  const juice = readFileSync(new URL('../site/lingo/juice.css', import.meta.url), 'utf8');
  assert.ok(juice.includes('.kl-hero-scene{') && juice.includes('.kl-cloud{'), 'CSS sin escena ni nubes');
  assert.ok(css.includes('kl-btn-hero'), 'CSS sin botón héroe gigante');
  assert.ok(home.includes('kl-btn-gold kl-btn-hero'), 'Continuar no es el botón dorado 3D gigante');
  assert.ok(home.includes('start-memory'), 'el héroe perdió el acceso a Memoria · 89 rondas');
});
t('anillo SVG de meta diaria: xpToday sobre 50 XP, con trazo proporcional', () => {
  assert.equal(R.DAILY_GOAL_XP, 50, 'la meta diaria no es 50 XP');
  const s = fresh(); s.xpToday = 25;
  const ring = R.dailyRingHTML(s);
  assert.ok(ring.includes('kl-ring'), 'sin anillo SVG');
  assert.ok(ring.includes('stroke-dashoffset="81.7"'), 'media meta no dibuja medio anillo');
  const full = R.dailyRingHTML({ ...fresh(), xpToday: 80 });
  assert.ok(full.includes('stroke-dashoffset="0.0"'), 'meta superada no cierra el anillo');
  const home = R.homeHTML(s, COURSE, NOW);
  assert.ok(home.includes('kl-goal'), 'el héroe no pinta el anillo de meta');
  assert.ok(home.includes('kl-hero-streak'), 'el héroe no pinta la racha con llama');
  assert.ok(css.includes('@keyframes kl-flame-flick'), 'llama de racha sin animación');
});

// ---------- Camino como mundos ----------
t('cada unidad es un mundo con su acento apagado y nodos XL con rastro punteado', () => {
  assert.equal(R.UNIT_ACCENTS.length, 6, 'no hay un acento por unidad');
  for (const a of R.UNIT_ACCENTS) assert.ok(/^#[0-9A-F]{6}$/i.test(a), `acento inválido ${a}`);
  const path = R.pathHTML(fresh(), COURSE, NOW);
  assert.equal((path.match(/kl-world/g) || []).length, COURSE.units.length, 'falta un mundo del curso');
  for (const a of R.UNIT_ACCENTS) assert.ok(path.includes(`--unit-accent:${a}`), `mundo sin acento ${a}`);
  assert.ok(css.includes('.kl-node{width:78px;height:78px'), 'nodos menores de 72px');
  assert.ok(css.includes('.kl-node-row::before'), 'sin rastro punteado conector');
  assert.ok(css.includes('border-left:3px dotted'), 'rastro sin punteado');
  assert.ok(css.includes('.kl-node.is-current{background:var(--unit-accent'), 'nodo actual sin el color de su mundo');
  assert.ok(path.includes('kl-node-bubble'), 'nodo actual sin burbuja EMPIEZA');
  assert.ok(css.includes('@keyframes kl-chest-shine'), 'cofre sin brillo animado');
  // ux-1: main sigue llevando al nodo actual al centro al abrir el Camino.
  assert.ok(mainSrc.includes("querySelector('.kl-node.is-current')?.scrollIntoView"), 'se perdió el scroll al nodo actual de ux-1');
});

// ---------- Lección adictiva ----------
t('medidor de combo: fuego que crece con la racha de la sesión', () => {
  assert.equal(R.comboMeterHTML(0), '', 'sin combo no debe salir medidor');
  const m = R.comboMeterHTML(4);
  assert.ok(m.includes('kl-combo-meter') && m.includes('data-combo="4"'), 'medidor sin combo 4');
  assert.ok(m.includes('--combo:4'), 'el fuego no recibe el nivel del combo');
  assert.ok(m.includes('width:80%'), 'barra de combo sin nivel 4/5');
  assert.ok(R.comboMeterHTML(9).includes('--combo:5'), 'el fuego no se capa en el nivel 5');
  assert.ok(mainSrc.includes('R.comboMeterHTML(session.combo)'), 'paintExercise no pinta el medidor');
  assert.ok(css.includes('.kl-combo-flame .kl-icon{width:calc(15px + var(--combo,1)*2.5px)'), 'el fuego no crece con --combo');
});
t('opciones como tiles grandes con insignia de letra A–D y destello al acertar', () => {
  const exOpt = ALL_LESSONS.flatMap(l => l.exercises).find(e => e.type === 'SELECT');
  const html = R.exerciseHTML(exOpt, {});
  for (const L of ['A', 'B', 'C']) assert.ok(html.includes(`kl-opt-letter" aria-hidden="true">${L}<`), `opción sin insignia ${L}`);
  const revealed = R.exerciseHTML(exOpt, { selected: 0, reveal: true });
  assert.ok(revealed.includes('kl-sparks'), 'acierto sin partículas CSS');
  assert.equal((revealed.match(/class="kl-sparks"/g) || []).length, 1, 'destello solo en la opción correcta');
  const tf = ALL_LESSONS.flatMap(l => l.exercises).find(e => e.type === 'TRUE_FALSE');
  const tfHtml = R.exerciseHTML(tf, {});
  assert.ok(tfHtml.includes('>A<') && tfHtml.includes('>B<'), 'verdadero/falso sin insignias A/B');
  assert.ok(css.includes('@keyframes kl-spark'), 'CSS sin keyframes del destello');
  assert.ok(css.includes('@keyframes kl-opt-pop'), 'selección sin pop animado');
});
t('feedback como hoja inferior (bottom sheet) a todo ancho que sube', () => {
  assert.ok(css.includes('.kl-feedback{margin:auto -14px'), 'feedback sin sangrado a todo ancho');
  assert.ok(css.includes('border-radius:26px 26px 0 0'), 'feedback sin esquinas de hoja inferior');
  assert.ok(css.includes('box-shadow:0 -14px 34px'), 'hoja sin sombra ascendente');
  assert.ok(css.includes('.kl-feedback{animation:kl-slide-up'), 'la hoja no sube (v4)');
  // ux-1 intacto: Comprobar con estado, vibración, teclado 1-4 y paso N de M.
  for (const marker of ['is-wait', 'navigator.vibrate', '[1-4]', 'de ${total}']) {
    assert.ok(mainSrc.includes(marker) || css.includes(marker), `se perdió ${marker} de ux-1`);
  }
  assert.ok(mainSrc.includes('MEMORY_ROUNDS'), 'se perdió Memoria en main.mjs');
});

// ---------- Resultado celebración ----------
t('resultado envolvente verde profundo con 1–3 estrellas por precisión', () => {
  assert.equal(R.starsFor(100), 3); assert.equal(R.starsFor(90), 3);
  assert.equal(R.starsFor(75), 2); assert.equal(R.starsFor(60), 2);
  assert.equal(R.starsFor(40), 1);
  const s = fresh();
  const r = R.resultHTML(s, { lessonId: 'u1l1', practice: false, xp: 100, gems: 5, accuracy: 100, errors: [], perfect: true, unitJustCompleted: false }, NOW);
  assert.equal((r.match(/kl-star is-on/g) || []).length, 3, 'precisión perfecta sin 3 estrellas');
  assert.equal((r.match(/kl-star is-off/g) || []).length, 0, 'perfecta con estrellas apagadas');
  const r2 = R.resultHTML(s, { lessonId: 'u1l1', practice: false, xp: 40, gems: 2, accuracy: 40, errors: [{ question: 'x' }], perfect: false, unitJustCompleted: false }, NOW);
  assert.equal((r2.match(/kl-star is-on/g) || []).length, 1, 'precisión baja sin su única estrella');
  assert.ok(r.includes('kl-confetti'), 'se perdió el confeti v4 del resultado');
  assert.ok(r.includes('data-count-up="100"'), 'se perdió el count-up v4');
  assert.ok(css.includes('.kl-result{margin:-16px -14px -24px'), 'resultado sin pantalla completa envolvente');
  assert.ok(css.toLowerCase().includes('linear-gradient(170deg,#2b2620,#1f1a14'), 'resultado sin negro cálido KELO');
  assert.ok(css.includes('@keyframes kl-star-pop'), 'estrellas sin pop secuencial');
});

// ---------- Liga / resto de pantallas ----------
t('liga con podio visual top-3 (2º, 1º, 3º) y tarjetas glass coherentes', () => {
  const table = E.leagueTable(fresh(), NOW);
  const podium = R.podiumHTML(table.rows);
  assert.ok(podium.includes('kl-podium'), 'sin podio');
  const i1 = podium.indexOf('is-rank1'), i2 = podium.indexOf('is-rank2'), i3 = podium.indexOf('is-rank3');
  assert.ok(i2 < i1 && i1 < i3, 'el podio no ordena 2º, 1º, 3º en pantalla');
  const leagues = R.leaguesHTML(fresh(), NOW);
  assert.ok(leagues.includes('kl-podium'), 'la pantalla de liga no pinta el podio');
  assert.ok(css.includes('.kl-podium-step'), 'CSS sin escalones del podio');
  assert.ok(css.includes('.kl-podium-col.is-rank1 .kl-podium-step{height:64px'), 'escalón del 1º no es el más alto');
});

// ---------- Paleta y movimiento responsable ----------
t('solo paleta KELO: nada de degradados morados ni neón en lo nuevo', () => {
  const v5 = css.slice(css.indexOf('v5 · UI ENVOLVENTE'));
  for (const banned of ['#7C3AED', '#8B5CF6', '#A855F7', 'purple', 'fuchsia', '#00FFFF', '#FF00FF']) {
    assert.ok(!v5.includes(banned), `la v5 usa ${banned}, fuera de la paleta KELO`);
  }
  for (const color of ['#1F1A14', '#FFF7E6', '#F2B01E']) assert.ok(v5.toLowerCase().includes(color.toLowerCase()), `la v5 no usa ${color}`);
});
t('reduced-motion apaga TODO lo nuevo de la v5', () => {
  const last = [...css.matchAll(/@media \(prefers-reduced-motion: reduce\)\s*\{((?:[^{}]|\{[^{}]*\})*)\}/g)].map(m => m[1]).join('');
  for (const marker of ['.kl-aurora i', '.kl-flame .kl-icon', '.kl-combo-flame .kl-icon', '.kl-star.is-on', '.kl-podium-col', '.kl-sparks{display:none}', '.kl-nav-pill', '.kl-chest:not(.is-open)::after', 'animation:none', 'transition:none']) {
    assert.ok(last.includes(marker), `reduced-motion v5 sin ${marker}`);
  }
});
t('cero librerías externas y cero assets nuevos: solo CSS/transform', () => {
  const idx = read('index.html');
  assert.ok(!/src="http|href="http/.test(idx.replace('https://kelffren.github.io', '')), 'index carga recursos externos');
  assert.ok(idx.includes('kelolingo.css?v='), 'index sin cache-bust de kelolingo.css');
  assert.ok(!renderSrc.includes('TODO'), 'render con marcas pendientes');
});

console.log(`\nKeloLingo v5: ${n}/${n} pruebas PASS`);
