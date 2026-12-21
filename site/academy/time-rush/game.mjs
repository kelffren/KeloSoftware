// KELO Time Rush · UI glue. State lives in session.mjs/memory.mjs; this file only renders and routes learning events
// to the Impact Engine (fx.mjs) and the Sound Engine (audio.mjs). The clock runs on performance.now() and never pauses.
import { createGame, ask, answer, finish, left, MULT, NEED, TIERS, MODES, DURATION } from './session.mjs';
import { createMemory, isMastered } from './memory.mjs';
import * as audio from './audio.mjs';
import * as fx from './fx.mjs?v=guard1';
import * as sp from './soundpack.mjs'; // AV polish: Sound Pack + adaptive music on the same engine graph
import { roll } from './ui.mjs';
import { createEtico } from './modes/etico.mjs';
import { createDark } from './modes/dark.mjs';
import { createMetrics, recordSession, recordOneMore, recordVisit, rates, ROWS } from './modes/metrics.mjs';
import { resolveReading, resolveListen, estimateReadingMs, loadManifest } from './reading.mjs';
import { BUCLE_KEY, proposito, leerBucle, comboMeta, casiLogro, misionDelDia, registrarRonda, rachaTexto, cruzadoHoy, encendidasOficiales, etiquetaEncendidas } from './rush-loop.mjs';
import { mountKelffren, kelffrenEvent, kelffrenSet, kelffrenPreload, kelffrenSay, kelffrenWarm, kelffrenCompanion, kfGreeting, kfResultComment } from './kelffren.mjs'; // Kelffren animado: reacciona a eventos reales y acompaña (Modo Compañero)

const $ = id => document.getElementById(id);
const KEY = 'kelo.timerush.v1', COLORS = ['#7854C8', '#237EAA', '#B66A36', '#A84979'];
const FIRE = ['#FFFFFF', '#FFD46A', '#FF9B36', '#FF5B25', '#FF3859', '#8CCFFF'];
const MSG = [[], ['¡Bien!', '¡Eso es!'], ['¡Vamos!', '¡Imparable!'], ['¡En llamas!', '¡Brutal!'], ['¡Inferno!', '¡Nadie te para!'], ['¡SUPERNOVA!', '¡Leyenda!']];
let visit = {}, corpus = [], saved = {}, memory, g = null, raf = 0, token = 0, locked = false, layers = {}, mode = null, metrics, libraryManifest = null;
// Same learning engine in both modes; only the reward layer changes (modes/etico.mjs, modes/dark.mjs).
const MKEY = 'kelo.timerush.metrics.v1', DKEY = 'kelo.timerush.dark.v1', MODEKEY = 'kelo.timerush.mode';
const params = new URLSearchParams(location.search), seed = Number(params.get('semilla'));
const rnd = seed ? (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(seed) : Math.random; // ?semilla=N → reproducible (tests)
const readJSON = k => { try { return JSON.parse(localStorage.getItem(k) || '{}'); } catch { return {}; } };
const writeJSON = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

function load() { try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { saved = {}; } memory = createMemory(saved.memory); }
function persist() { try { localStorage.setItem(KEY, JSON.stringify({ memory, best: saved.best || 0, prefs: prefs(), lastVisit: Date.now() })); } catch {} }
const prefs = () => ({ voice: $('pVoice').checked, music: $('pMusic').checked, sound: $('pSound').checked, fx: $('pFx').checked });
function applyPrefs() { const p = prefs(); audio.setPrefs(p); fx.setFx(p.fx); persist(); }
let bucle = leerBucle(null);
let crossHoy = { encendidas: 0, encendidasHoy: 0, puntosHoy: 0 };
/** Estado del Árbol en solo lectura: para restar la raíz del conteo oficial. */
const leerArbolRaw = () => { try { return localStorage.getItem('kelo-arbol-v1'); } catch { return null; } };
const encOficialesAhora = () => { try { return encendidasOficiales(window.KeloArbolBus?.estado?.() || {}, leerArbolRaw()); } catch { return 0; } };
function pintarProposito() {
  const mastered = corpus.filter(c => isMastered(memory, c.id)).length;
  // Estado real del bus del Árbol (solo su API): encendidas en cualquier juego KELO.
  let busEstado = {}; try { busEstado = window.KeloArbolBus?.estado?.() || {}; } catch {}
  const antes = JSON.stringify(bucle.bus || null);
  const cz = cruzadoHoy(bucle, busEstado, undefined, leerArbolRaw()); bucle = cz.estado; crossHoy = cz;
  if (JSON.stringify(bucle.bus) !== antes) { try { localStorage.setItem(BUCLE_KEY, JSON.stringify(bucle)); } catch {} }
  const p = proposito({ best: saved.best || 0, mastered, total: corpus.length || 139, rondas: bucle.rondas, encendidas: cz.encendidas });
  if ($('rlPropositoT')) { $('rlPropositoT').textContent = p.titulo; $('rlPropositoD').textContent = p.detalle; }
  const mision = misionDelDia(bucle, undefined, cz);
  if ($('rlMision')) $('rlMision').textContent = mision.texto;
  pintarMetaJuego(mision, cz.encendidas);
  if ($('rlRacha')) $('rlRacha').textContent = rachaTexto(bucle);
}
/** Ciclo 14 · meta visible en juego: el tercio inferior trabaja, no espera. */
function pintarMetaJuego(mision, enc) {
  const el = $('rlMeta'); if (!el) return;
  const m = mision || misionDelDia(bucle, undefined, crossHoy);
  el.textContent = `🎯 Misión de hoy ${m.progreso}/${m.meta}${m.completa ? ' ✅' : ''} · 🌳 ${etiquetaEncendidas(enc ?? encOficialesAhora())}`;
}
function progressLine() { pintarProposito();
  const seen = Object.keys(memory.items).filter(id => corpus.some(c => c.id === id)).length, mastered = corpus.filter(c => isMastered(memory, c.id)).length;
  $('progress').textContent = `${corpus.length} palabras y frases · vistas ${seen} · dominadas ${mastered}`;
  // Portada: el «X de N» y la barra cuentan lo encendido en el Árbol (cruzado)
  // o dominado aquí, lo mayor: con BE encendida jugando Word jamás dice «0 de 139».
  if ($('portadaProgCount')) {
    const enc = crossHoy.encendidas || 0;
    $('portadaProgCount').textContent = `${mastered} de ${corpus.length} dominadas`;
    $('portadaVistas').textContent = `${seen} vistas aquí`;
    $('portadaDominadas').textContent = `🌳 ${etiquetaEncendidas(enc)}`;
    $('portadaBarFill').style.width = (corpus.length ? mastered / corpus.length * 100 : 0) + '%';
    $('portadaBar').setAttribute('aria-label', 'Frases dominadas en Time Rush');
    $('portadaBar').setAttribute('aria-valuemax', corpus.length);
    $('portadaBar').setAttribute('aria-valuenow', mastered);
  }
}

/**
 * Portada (diseño del fundador) visible solo en Modo Ético + estado intro.
 * Los nodos reales (#modeBtn, #bestWrap, #start, .tr-prefs + #voiceNote) se
 * MUEVEN entre la portada y la intro clásica: un solo DOM, cero IDs
 * duplicados, handlers y datos intactos. En Dark/partida/final manda la
 * intro clásica de siempre (con dkIntro en Dark).
 */
function applyPortada() {
  const on = document.body.dataset.mode === 'etico' && $('app').dataset.state === 'intro';
  document.body.classList.toggle('portada-on', on);
  $('portada').hidden = !on;
  if (on) $('intro').hidden = true;
  else if ($('app').dataset.state === 'intro') $('intro').hidden = false;
  const move = (el, slot) => { if (el && slot && el.parentElement !== slot) slot.append(el); };
  move($('modeBtn'), $(on ? 'modeSlotPortada' : 'modeSlotHeader'));
  move($('bestWrap'), $(on ? 'bestSlotPortada' : 'bestSlotHeader'));
  move($('start'), $(on ? 'startSlotPortada' : 'startSlotClasico'));
  const prefsSlot = $(on ? 'prefsSlotPortada' : 'prefsSlotClasico');
  move(document.querySelector('.tr-prefs'), prefsSlot);
  move($('voiceNote'), prefsSlot);
  if (!on) { $('portadaPrefs').hidden = true; $('portadaToast').hidden = true; $('portadaGear').setAttribute('aria-expanded', 'false'); }
}

/** Campana y engranaje de la portada. No hay sistema de notificaciones:
 *  la campana dice la verdad («Sin avisos nuevos»). El engranaje despliega
 *  el panel con las prefs reales; cierra con toque fuera o Esc. */
function wirePortada() {
  let toastT = 0;
  $('portadaBell').onclick = () => {
    const t = $('portadaToast'); t.hidden = false;
    clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 2600);
  };
  $('portadaGear').onclick = () => {
    const p = $('portadaPrefs'), open = p.hidden;
    p.hidden = !open; $('portadaGear').setAttribute('aria-expanded', String(open));
  };
  document.addEventListener('pointerdown', e => {
    const p = $('portadaPrefs');
    if (!p.hidden && !p.contains(e.target) && !$('portadaGear').contains(e.target)) {
      p.hidden = true; $('portadaGear').setAttribute('aria-expanded', 'false');
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !$('portadaPrefs').hidden) {
      $('portadaPrefs').hidden = true; $('portadaGear').setAttribute('aria-expanded', 'false');
    }
  });
}

/**
 * Hace sonar el inglés de un ítem con la mejor fuente disponible:
 * clip real de la KELO Audio Library si su ficha lo tiene «generated»
 * (reading.mjs lo resuelve), y si no, la cadena de audio.say (clip gTTS
 * por texto → voz robusta del equipo). El toque del jugador ES el gesto:
 * se llama síncronamente desde el handler, sin awaits previos.
 */
function hearItem(item) {
  const r = resolveListen(item, libraryManifest);
  if (r.url) audio.readAloud(r); else audio.say(item.en);
}
/** Aviso cuando el equipo de verdad no da voz (audio.mjs solo avisa entonces):
 *  persistente hasta que el jugador lo descarta con un toque; no reaparece en la sesión. */
let voiceNoteDismissed = false;
function showVoiceNote() {
  if (voiceNoteDismissed) return;
  for (const id of ['voiceNote', 'voiceNoteG']) { const el = $(id); if (el) el.hidden = false; }
}
function wireVoiceNotes() {
  for (const id of ['voiceNote', 'voiceNoteG']) { const el = $(id); if (!el) continue;
    el.onclick = () => { voiceNoteDismissed = true; for (const i2 of ['voiceNote', 'voiceNoteG']) if ($(i2)) $(i2).hidden = true; }; }
}
let qStart = 0, slowDone = false, midDone = false, arbolNuevas = 0, arbolPalabras = [], encInicioRonda = 0; // 🌳 palabras nuevas esta partida // compañero: instante de la pregunta, compañía por tardanza (1 vez), comentario de mitad (1 vez)
let lastTick = 99;
/** Kelffren animado reacciona en la zona de juego con CLIPS y pools
 * (kelffren.mjs): acierto normal → pool acierto; rápido o en racha → pool
 * combo; fallo → triste la primera vez y luego rota. Nunca burla. */
function buddyReact(cls) {
  if (cls === 'cheer') kelffrenEvent('correct', { combo: g ? g.streak : 0, fast: qStart ? (performance.now() - qStart) < 2000 : false });
  else kelffrenEvent('wrong');
}


/** Ciclo 12 · Guardián de la Cara para el toast del bus del Árbol.
 * El bus crea su toast (fixed, role=status) y lo posiciona por variable CSS:
 * eso tapaba la cara de Kelffren en el resultado. Aquí se observa su
 * aparición y se recoloca en el primer carril libre: nunca sobre la cara
 * (tercio superior de cada retrato visible / cara del hero de portada) ni
 * sobre botones tocables. Se reevalúa al hacer scroll o girar. */
function montarDockResultado() {
  const dock = $('rlDock'); if (!dock) return;
  if ($('rlMapa')) dock.append($('rlMapa'));
  if ($('again')) dock.append($('again'));
}
function rectCara(el, frac = 0.38) {
  if (!el || el.offsetParent === null && getComputedStyle(el).position !== 'fixed') return null;
  const r = el.getBoundingClientRect();
  if (r.width < 8 || r.height < 8 || r.bottom < 0 || r.top > innerHeight) return null;
  // cara real: franja central del retrato, tercio superior
  return { left: r.left + r.width * 0.27, right: r.right - r.width * 0.27,
    top: r.top, bottom: r.top + r.height * frac };
}
function rectsProtegidos() {
  const out = [];
  for (const id of ['trBuddy', 'trEndBuddy', 'trHero']) { const r = rectCara($(id)); if (r) out.push(r); }
  const hero = document.querySelector('.portada-hero');
  if (hero && document.body.classList.contains('portada-on')) {
    const r = hero.getBoundingClientRect(); // cara del hero: derecha, tercio superior
    out.push({ left: r.left + r.width * 0.55, right: r.right, top: r.top, bottom: r.top + r.height * 0.62 });
  }
  // botones tocables + textos que no deben quedar tapados ni un instante
  for (const sel of ['#again', '#rlMapa', '#stop', '#start', '#rlCasi', '#rlArbol',
      '#trEndLine', '#trBuddyLine', '.tr-hud', '.portada-title']) {
    const el = document.querySelector(sel); if (!el || el.hidden) continue;
    const r = el.getBoundingClientRect();
    if (r.width > 8 && r.height > 8 && r.bottom > 0 && r.top < innerHeight)
      out.push({ left: r.left, right: r.right, top: r.top, bottom: r.bottom });
  }
  return out;
}
function colocarToastBus(el) {
  if (!el) return; // colocar aunque esté en transición de opacidad: el bus reutiliza el mismo nodo
  el._keloObs?.disconnect(); // medir carriles muta el estilo: que no se re-dispare a sí mismo
  try { colocarToastBusInner(el); } finally {
    el._keloObs?.observe(el, { attributes: true, attributeFilter: ['style'] });
  }
}
function colocarToastBusInner(el) {
  const prot = rectsProtegidos();
  const W = Math.min(innerWidth * 0.92, 430);
  // carriles: centro bajo cabecera, laterales junto al retrato, sobre el dock
  const carriles = [
    { x: (innerWidth - W) / 2, y: 64, w: W },
    { x: 10, y: 104, w: 142 }, { x: innerWidth - 152, y: 104, w: 142 },
    { x: (innerWidth - W) / 2, y: innerHeight - 170, w: W },
    { x: 10, y: 220, w: 142 }, { x: innerWidth - 152, y: 220, w: 142 },
    { x: (innerWidth - W) / 2, y: 120, w: W },
  ];
  for (const c of carriles) {
    if (el.style.maxWidth !== c.w + 'px') el.style.maxWidth = c.w + 'px';
    if (el.style.width !== 'max-content') el.style.width = 'max-content';
    const h = el.offsetHeight || 56;
    if (c.y < 8 || c.y + h > innerHeight - 8) continue;
    const libre = !prot.some(r => r.right > c.x && r.left < c.x + c.w && r.bottom > c.y && r.top < c.y + h);
    if (!libre) continue;
    const top = c.y + 'px', left = c.x + 'px';
    if (el.style.top !== top || el.style.left !== left) {
      el.style.top = top; el.style.left = left; el.style.bottom = 'auto';
      el.style.transform = 'none'; el.style.margin = '0';
    }
    return;
  }
  if (el.style.top !== '-240px') { el.style.top = '-240px'; el.style.bottom = 'auto'; } // sin carril libre: fuera, nunca sobre la cara
}
let toastBusEl = null;
const recolocarToastBus = () => { if (toastBusEl) requestAnimationFrame(() => colocarToastBus(toastBusEl)); };
function vigilarToastBus() {
  let toast = null;
  const enganchar = el => {
    if (!el || el === toast) return; toast = el; toastBusEl = el;
    toast._keloObs = new MutationObserver(() => colocarToastBus(toast));
    toast._keloObs.observe(toast, { attributes: true, attributeFilter: ['style'] });
    // el bus reutiliza el nodo: si solo cambia el texto (sin mutación de
    // estilo) también hay que recolocarlo en la pantalla actual
    new MutationObserver(() => recolocarToastBus()).observe(toast, { childList: true, characterData: true, subtree: true });
    colocarToastBus(toast);
  };
  new MutationObserver(muts => {
    for (const m of muts) for (const n of m.addedNodes) {
      if (n.nodeType !== 1 || n.getAttribute?.('role') !== 'status') continue;
      if (getComputedStyle(n).position === 'fixed') enganchar(n);
    }
  }).observe(document.body, { childList: true });
  addEventListener('scroll', () => colocarToastBus(toast), { passive: true });
  addEventListener('resize', () => colocarToastBus(toast));
}

async function boot() {
  montarDockResultado(); vigilarToastBus();
  wirePortada(); wireVoiceNotes();
  load();
  const s = saved.prefs || {}; for (const [k, id] of [['voice', 'pVoice'], ['music', 'pMusic'], ['sound', 'pSound'], ['fx', 'pFx']]) if (k in s) $(id).checked = s[k];
  fx.mountFx($('fx'), $('stage')); fx.setFaceGuard([$('trHero'), $('trBuddy'), $('trEndBuddy')]); // Guardián de la Cara
  // Kelffren animado en los tres espacios del PR #193: portada, compañero de partida y pantalla final.
  // Portada y final llevan burbuja persistente (sticky): ahí Kelffren saluda
  // con memoria y comenta el resultado con datos reales (Modo Compañero).
  mountKelffren($('trHero'), { lineEl: $('trHeroLine'), sticky: true });
  mountKelffren($('trBuddy'), { lineEl: $('trBuddyLine') });
  mountKelffren($('trEndBuddy'), { lineEl: $('trEndLine'), sticky: true });
  kelffrenEvent('enter'); // saludo o idle, por pool
  kelffrenSay(kfGreeting({ first: !(saved.best > 0) && !saved.lastVisit,
    daysAway: saved.lastVisit ? Math.round((new Date().setHours(0, 0, 0, 0) - new Date(saved.lastVisit).setHours(0, 0, 0, 0)) / 86400000) : 0,
    hour: new Date().getHours(), best: saved.best || 0 }));
  document.addEventListener('pointerdown', () => kelffrenPreload(), { once: true }); // el resto de clips baja tras el primer toque
  bucle = leerBucle(localStorage.getItem(BUCLE_KEY));
  metrics = createMetrics(readJSON(MKEY));
  layers = { etico: createEtico(), dark: createDark({ $, audio, fx, rnd, load: () => readJSON(DKEY), save: st => writeJSON(DKEY, st), memory: () => memory, corpus: () => corpus, isMastered, startOneMore: auto => { recordOneMore(metrics, 'dark', auto); writeJSON(MKEY, metrics); start(); } }) };
  const q = params.get('modo'), want = q === 'dark' ? 'dark' : q === 'etico' || q === 'clasico' ? 'etico' : localStorage.getItem(MODEKEY) === 'dark' ? 'dark' : 'etico';
  setMode(want);
  $('modeBtn').onclick = () => { sp.play('nav'); if (g?.running) end(false); setMode(mode.id === 'dark' ? 'etico' : 'dark'); showIntro(); };
  const c = await fetch('./corpus.json').then(r => r.json()); corpus = c.items;
  loadManifest().then(m => { libraryManifest = m; }); // KELO Audio Library: clips reales antes que la voz del equipo
  audio.setVoiceFailHandler(showVoiceNote); // si el equipo no da voz, aviso visible: nunca silencio mudo
  $('best').textContent = saved.best || 0; progressLine(); applyPrefs(); mode.intro();
  ['pVoice', 'pMusic', 'pSound', 'pFx'].forEach(id => $(id).addEventListener('change', applyPrefs));
  $('testVoice').onclick = async () => { audio.unlock(); const r = await audio.say('Hello! Can you hear me clearly?'); if (!r.ok) showVoiceNote(); };
  $('start').onclick = start; $('again').onclick = () => { recordOneMore(metrics, 'etico'); writeJSON(MKEY, metrics); start(); }; $('stop').onclick = () => end(false);
  // Tocar la pregunta SIEMPRE la hace sonar: escucha (EN), traducción EN→ES (EN) o ES→EN (la frase en español).
  $('prompt').onclick = () => { if (!g?.q) return; if (g.q.mode === 1) audio.readAloud(resolveReading(g.q.item, 0, libraryManifest)); else hearItem(g.q.item); };
  document.addEventListener('visibilitychange', () => { if (document.hidden && g?.running) end(false); else if (!document.hidden) progressLine(); }); // al volver de otro juego, la portada refleja el bus
  window.addEventListener('kelo-arbol:cambio', () => progressLine()); // el bus avisa: progreso cruzado en vivo
  document.body.dataset.ready = '1';
}

function setMode(id) {
  mode?.leave(); mode = layers[id]; try { localStorage.setItem(MODEKEY, id); } catch {}
  document.body.classList.toggle('mode-dark', id === 'dark'); document.body.dataset.mode = id;
  document.querySelector('meta[name=theme-color]').content = mode.theme;
  $('modeBtn').innerHTML = id === 'dark' ? 'Modo Dark <span class="portada-chev">⌄</span>' : 'Modo ético <span class="portada-chev">⌄</span>';
  $('modeBtn').setAttribute('aria-label', id === 'dark' ? 'Modo Dark activo. Cambiar a Ético' : 'Modo Ético activo. Cambiar a Dark');
  document.querySelector('.tr-intro .tr-kicker').textContent = id === 'dark' ? 'Modo Dark · experimental' : '45 segundos · inglés de verdad';
  mode.enter(); applyPortada();
}
function showIntro() { kelffrenSet('idle'); mode.stop(); $('game').hidden = true; $('end').hidden = true; $('intro').hidden = false; $('app').dataset.state = 'intro'; mode.intro(); applyPortada(); }
function start() {
  window.scrollTo(0, 0); // otra ronda nace arriba, sin heredar el scroll del resultado
  audio.unlock(); applyPrefs(); if (mode.canStart && !mode.canStart()) return; token++; mode.stop();
  lastTick = 99; sp.play('start'); sp.music.setScene('anticipation'); // Sound Pack: inicio + música que anticipa la partida
  midDone = false; slowDone = false; arbolNuevas = 0; arbolPalabras = []; encInicioRonda = encOficialesAhora(); kelffrenCompanion(true); kelffrenWarm(['fallo', 'timeout', 'victoria', 'logro']);
  g = createGame(corpus, memory, { now: performance.now(), audio: $('pVoice').checked, rnd });
  g.mode = mode.id; recordVisit(metrics, visit, mode.id, Date.now(), 'start'); mode.start(g);
  $('intro').hidden = true; $('end').hidden = true; $('game').hidden = false; $('app').dataset.state = 'play'; applyPortada(); recolocarToastBus();
  renderFire(); render(); nextQuestion(); loop();
}
function loop() {
  cancelAnimationFrame(raf);
  const tick = () => {
    if (!g?.running) return;
    const ms = left(g, performance.now()), s = ms / 1000;
    $('time').textContent = s.toFixed(1);
    const col = s > 15 ? 'var(--ok)' : s > 5 ? 'var(--warn, #FFD166)' : 'var(--bad)'; $('time').style.color = col; $('bar').style.color = col;
    $('bar').style.transform = `scaleX(${ms / DURATION})`;
    sp.music.setTension(ms <= 10000); // capa de tensión en los últimos 10 s
    if (s <= 3.05 && s > 0) { const cs = Math.ceil(s); if (cs !== lastTick) { lastTick = cs; sp.play('countdown'); } } // cuenta atrás 3·2·1
    if (ms <= DURATION * 0.25) kelffrenEvent('lowtime'); // recta final: Kelffren apura hasta que respondas
    if (!midDone && ms <= DURATION * 0.5) { midDone = true; // mitad de partida, una sola vez: según vaya de verdad
      kelffrenEvent('mid', { well: !g.total || (g.hits / g.total) >= 0.6 }); }
    if (!slowDone && qStart && performance.now() - qStart > 3500) { slowDone = true; // tardas en esta: compañía suave, cero presión
      kelffrenEvent('slow'); }
    audio.music(true, g.fire); mode.tick(g, performance.now());
    if (ms <= 0) { end(true); return; }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
}
function nextQuestion() {
  if (!g?.running) return; locked = false;
  const q = ask(g, performance.now()), it = q.item;
  try{arbolNuevas+=window.KeloArbolBus?.registrarVista(it.en,'Time Rush')?.nuevas||0}catch(e){} // 🌳 verla la descubre (Nivel 1)
  qStart = performance.now(); slowDone = false; // para la compañía por tardanza y el acierto rápido
  // Kelffren reacciona al tipo real de pregunta: escucha → pool escucha;
  // dorada → pool nueva; normal → pool pregunta (o celebra si el combo va alto)
  if (q.mode === 2) kelffrenEvent('listen');
  else if (q.golden) kelffrenEvent('new');
  else kelffrenEvent('question', { combo: g.streak });
  $('mode').textContent = (q.golden ? '✦ RETO DORADO · ' : q.recovery ? '↺ RECUPERA · ' : '') + MODES[q.mode];
  $('mode').classList.toggle('gold', q.golden);
  $('prompt').textContent = q.mode === 2 ? '🔊 Escucha' : q.mode === 1 ? it.es : it.en;
  $('prompt').lang = q.mode === 1 ? 'es' : 'en';
  $('answers').replaceChildren(...q.options.map((o, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = q.mode === 1 ? o.en : o.es; b.style.background = `var(--a${i}, ${COLORS[i]})`; b.dataset.i = i;
    b.addEventListener('pointerdown', e => { e.preventDefault(); pick(i, b); }); b.addEventListener('click', () => pick(i, b)); // pointerdown = instant on iPhone
    return b;
  }));
  $('prompt').dataset.item = it.id; $('answers').dataset.answer = q.answer; $('answers').dataset.mode = q.mode;
  if (q.mode === 2) hearItem(it);
  audio.preload(q.options.map(x => x.en));
  audio.preloadClips(q.options.map(x => resolveListen(x, libraryManifest).url));
}
function pick(i, b) {
  if (!g?.running || locked) return; locked = true;
  const t = performance.now(), q = g.q, r = answer(g, i, t);
  if (!g.running) { end(true); return; }
  mode.answer(g, q, r, b, t); // reward layer reacts on top; learning feedback below is identical in both modes
  const right = $('answers').children[q.answer];
  let nextDelay = r.delay;
  if (r.ok) { if (!arbolPalabras.includes(q.item.en)) arbolPalabras.push(q.item.en);
    try{arbolNuevas+=window.KeloArbolBus.registrarAcierto(q.item.en,'Time Rush',15).nuevas}catch(e){} // 🌳 contra reloj +15
    b.classList.add('ok'); [...$('answers').children].forEach(x => x !== b && x.classList.add('dim'));
    // LECTURA ACTIVA AL ACIERTO (regla del fundador 2026-12-09): leer la respuesta correcta en voz alta
    // mientras queda resaltada con pulso, y compensar el reloj con el tiempo de escucha: oír no castiga.
    right.classList.add('reading');
    const reading = resolveReading(q.item, q.mode, libraryManifest);
    audio.readAloud(reading);
    const listenMs = estimateReadingMs(reading.text);
    g.end += listenMs; nextDelay = Math.max(r.delay, listenMs);
    buddyReact('cheer');
    const tierUp = r.events.some(e => e.type === 'combo.up');
    fx.burst(b, $('score'), { count: 10 + g.fire * 6 }); fx.floatText(b, '+' + r.points, FIRE[Math.max(1, g.fire)]);
    if (g.fire >= 2) fx.fireFx(b, g.fire, $('time')); // Fire Combo: la energía del nivel vuela al cronómetro
    audio.play('correct', { combo: g.hits ? g.streak + g.fire * 3 : 1 }); audio.haptic(12);
    let msg = '¡Correcto!';
    for (const e of r.events) {
      if (e.type === 'answer.perfect') msg = 'PERFECT STRIKE';
      if (e.type === 'memory.review') msg = 'LO RECORDASTE · +30';
      if (e.type === 'memory.recovered') { msg = '¡RECUPERADA! · ESCUDO'; audio.play('recovered'); fx.shockwave($('multi'), '#6FD3FF'); }
      if (e.type === 'reward.lucky') { msg += ' · ×2 SUERTE'; fx.shockwave(b, '#FFE27A'); }
      if (e.type === 'reward.golden') { msg += ' · ORO ×2'; sp.play('timeGain'); }
      if (e.type === 'reward.triple') { msg = 'TRIPLE: ES · EN · OÍDO +300'; fx.rain(30); sp.play('reward'); }
      if (e.type === 'reward.supernova') { msg = 'SUPERNOVA +500'; audio.play('supernova'); fx.rain(80); fx.shake(4); audio.haptic([20, 40, 20]); }
      if (e.type === 'boss.hit') fx.shake(1);
      if (e.type === 'mastery.earned') kelffrenEvent('logro'); // palabra dominada: corazón/orgullo/campeón
      if (e.type === 'boss.defeated') kelffrenEvent('win'); // jefe derrotado a mitad de partida: a celebrar
      if (e.type === 'boss.defeated') { msg = '¡JEFE DERROTADO! +500'; audio.play('boss'); fx.rain(90); fx.shake(5); }
      if (e.type === 'mastery.earned') { msg = 'DOMINADA: ' + e.item.en; audio.play('mastery'); sp.play('mastery'); fx.rain(50); }
    }
    if (tierUp) { audio.play('combo', { fire: g.fire }); sp.play('combo', { fire: g.fire }); fx.fireFx(b, g.fire, $('score')); fx.shake(g.fire); const m = MSG[g.fire]; renderFire(m[Math.floor(Math.random() * m.length)]); $('multi').classList.remove('pop'); void $('multi').offsetWidth; $('multi').classList.add('pop'); }
    else renderFire();
    feedback(msg, 'ok');
  } else { try{window.KeloArbolBus?.registrarFallo(q.item.en,'Time Rush')}catch(e){}
    b.classList.add('bad'); right.classList.add('ok'); audio.play('wrong'); sp.play('wrong'); audio.haptic(30);
    feedback(q.item.en + ' = ' + q.item.es, 'bad'); renderFire(r.events.some(e => e.type === 'shield.used') ? 'ESCUDO USADO' : 'SIGUE');
    hearItem(q.item); // correction + pronunciation, clock keeps running
    buddyReact('shake');
  }
  if (r.events.some(e => e.type === 'boss.appeared')) { feedback('¡APARECE EL JEFE! Cada acierto le quita vida', 'ok'); audio.play('boss'); kelffrenEvent('boss'); }
  render(); persist(); pintarMetaJuego();
  const tk = token; setTimeout(() => { if (tk === token && g?.running) { feedback('', ''); nextQuestion(); } }, nextDelay);
}
function feedback(text, cls) { $('feedback').textContent = text; $('feedback').className = 'tr-feedback ' + cls; }
function renderFire(msg) {
  const c = FIRE[g.fire]; $('multi').textContent = '×' + MULT[g.fire]; $('multi').dataset.fire = g.fire; $('multi').style.color = c; $('multi').style.textShadow = `0 0 ${g.fire * 10 + 4}px ${c}`;
  $('hype').textContent = msg || TIERS[g.fire];
  if ($('rlCombo')) $('rlCombo').textContent = comboMeta(g.fire, g.streak, NEED, MULT);
  sp.music.setFire(g.fire); // la música adaptativa sigue al nivel de combo real
}
function render() {
  $('score').textContent = g.score; $('acc').textContent = g.total ? Math.round(g.hits / g.total * 100) + '%' : '—';
  $('energy').style.width = g.energy * 10 + '%'; $('energyL').textContent = `SUPERNOVA ${g.energy}/10`;
  document.querySelectorAll('.tr-reels span').forEach((s, i) => s.classList.toggle('lit', g.reels[i]));
  $('shield').hidden = !g.shield; $('boss').hidden = !g.boss; $('hp').style.width = g.boss + '%';
}
function end(timeUp) {
  if (!g) return; window.scrollTo(0, 0); token++; cancelAnimationFrame(raf);
  const played = Math.min(DURATION, performance.now() - g.start), s = finish(g); audio.play('finish');
  // 🌳 Sin toast duplicado al terminar: la tarjeta rlArbol ya dice «+N palabras
  // nuevas · M encendidas» con el botón Ver mi Árbol; el toast del bus lo tapaba.
  bucle = registrarRonda(bucle, { hits: s.hits, score: s.score });
  try { localStorage.setItem(BUCLE_KEY, JSON.stringify(bucle)); } catch {}
  recordSession(metrics, g.mode, s, played); recordVisit(metrics, visit, g.mode, Date.now(), 'end'); writeJSON(MKEY, metrics);
  const newRecord = s.score > (saved.best || 0);
  if (newRecord) { saved.best = s.score; $('endKicker').textContent = '¡NUEVO RÉCORD!'; } // la lluvia va tras mostrar el final: la zona de exclusión necesita el retrato visible else $('endKicker').textContent = timeUp ? 'Tiempo' : 'Sesión terminada';
  persist(); $('best').textContent = saved.best || 0;
  $('endScore').dataset.v = 0; roll($('endScore'), s.score, { ms: 700 });
  $('stats').replaceChildren(...[[s.hits + '/' + s.total, 'aciertos'], [Math.round(s.accuracy * 100) + '%', 'precisión'], [s.recovered, 'errores recuperados'], [s.reviews, 'repasos recordados'], [s.newSeen, 'nuevas vistas'], [s.mastered, 'dominadas hoy']]
    .map(([v, l]) => { const li = document.createElement('li'); li.innerHTML = '<b></b>'; li.firstChild.textContent = v; li.append(l); return li; }));
  $('retained').textContent = s.retainedPerMin > 0
    ? `Memoria demostrada: ${s.retainedPerMin} por minuto (recuperadas + repasos + dominadas).`
    : 'Cada acierto quedó guardado en tu memoria: lo que falles vuelve hasta que lo recuerdes.';
  if ($('rlCasi')) { $('rlCasi').hidden = false;
    $('rlCasi').textContent = casiLogro({ score: s.score, best: newRecord ? 0 : (saved.best || 0),
      rondas: bucle.rondas, mastered: corpus.filter(c => isMastered(memory, c.id)).length }); }
  if ($('rlArbol')) { const enc = encOficialesAhora();
    const nuevasOficiales = Math.max(0, enc - encInicioRonda);
    $('rlArbol').hidden = !arbolPalabras.length;
    $('rlArbolT').textContent = nuevasOficiales > 0
      ? `🌳 +${nuevasOficiales} encendida${nuevasOficiales === 1 ? '' : 's'} nueva${nuevasOficiales === 1 ? '' : 's'} · ${etiquetaEncendidas(enc)}`
      : `🌳 Tu Árbol suma puntos · ${etiquetaEncendidas(enc)}`;
    const chips = arbolPalabras.slice(0, 8).map(w => {
      const c = document.createElement('span'); c.textContent = '✦ ' + w; return c; });
    if (arbolPalabras.length > chips.length) { // honesto: lo que no se muestra se cuenta
      const mas = document.createElement('span');
      mas.textContent = `+${arbolPalabras.length - chips.length} frases más`; chips.push(mas);
    }
    $('rlPalabras').replaceChildren(...chips); }
  renderCompare(g.mode);
  // Kelffren cierra la sesión contigo: récord o precisión ≥60% = victoria
  // (pool victoria: campeón/baile); si no, pool derrota. Y comenta el
  // resultado con lo que pasó DE VERDAD (aciertos, mejor racha, remontada)
  // más la despedida con gancho de regreso y su récord real.
  kelffrenCompanion(false);
  const won = (newRecord && s.score > 0) || s.accuracy >= 0.6;
  sp.music.setTension(false); if (newRecord && s.score > 0) sp.play('record'); if (!won) sp.play('defeat');
  sp.music.setScene(won ? 'win' : 'menu'); // resolución: victoria suena y la música vuelve al menú contenido
  const ev = kelffrenEvent(won ? 'win' : 'lose');
  const comment = kfResultComment({ ok: s.hits, bad: s.total - s.hits, best: g.best, early: !won })
    + (s.recovered > 0 ? ' Recuperaste ' + s.recovered + (s.recovered === 1 ? ' palabra' : ' palabras') + ' que habías fallado: eso es no rendirse.' : '')
    + ' Mañana seguimos: tu récord es ' + (saved.best || 0) + '. A romperlo.';
  kelffrenSay(comment, ev.state);
  $('game').hidden = true; $('end').hidden = false; $('app').dataset.state = 'end'; applyPortada(); progressLine(); recolocarToastBus();
  if (newRecord && s.score > 0) fx.rain(100); // celebración alrededor de Kelffren, nunca sobre su cara
  const playedMode = g.mode; g = null; if (layers[playedMode] === mode) mode.end(null, s, saved.best || 0, { timeUp, played });
}
function renderCompare(cur) {
  const e = rates(metrics.etico), d = rates(metrics.dark), head = document.createElement('thead');
  head.innerHTML = '<tr><th></th><th>ÉTICO</th><th>DARK</th></tr>';
  const body = document.createElement('tbody');
  for (const [k, label, f] of ROWS) {
    const tr = document.createElement('tr'); tr.innerHTML = '<td></td><td></td><td></td>';
    tr.children[0].textContent = label; tr.children[1].textContent = f(e[k]); tr.children[2].textContent = f(d[k]);
    tr.children[cur === 'dark' ? 2 : 1].className = 'cur'; body.append(tr);
  }
  $('compare').replaceChildren(head, body);
}
boot();
