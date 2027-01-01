// kelo-sfx — sonido por acción y música suave por barrio para «Inglés para Ganar Más».
// Todo sintetizado con Web Audio (sin archivos, sin librerías). Construido encima de
// ganar-mas-audio.mjs: respeta su preferencia de efectos (kelo-ganar-mas-cine-sound).
// API pública:
//   window.kgmSfx(nombre, opts?)  -> tocar | acierto | fallo | combo | moneda | cofre |
//                                   nivel | fin | desbloquear | compra   (acepta alias en inglés)
//   window.kgmMusica.{activar,desactivar,alternar,barrio,estado}
//   window.kgmSonidoEstado()

const win = typeof window !== 'undefined' ? window : null;
const FX_KEY = 'kelo-ganar-mas-cine-sound';      // efectos (sistema previo)
const MUSIC_KEY = 'kelo-ganar-mas-musica-v1';    // música por barrio: 'on' | 'off'

const ALIAS = {
  tap: 'tocar', tocar: 'tocar', press: 'tocar', click: 'tocar',
  correct: 'acierto', acierto: 'acierto', ok: 'acierto',
  wrong: 'fallo', fallo: 'fallo', error: 'fallo',
  combo: 'combo', streak: 'combo',
  coin: 'moneda', coins: 'moneda', moneda: 'moneda', monedas: 'moneda',
  chest: 'cofre', cofre: 'cofre',
  levelup: 'nivel', 'level-up': 'nivel', level: 'nivel', nivel: 'nivel', 'subida-nivel': 'nivel',
  finish: 'fin', findia: 'fin', 'fin-dia': 'fin', fin: 'fin', complete: 'fin',
  unlock: 'desbloquear', desbloquear: 'desbloquear',
  buy: 'compra', purchase: 'compra', compra: 'compra', shop: 'compra',
};

let ctx = null;
let fxBus = null, musicBus = null;
const stats = { llamadas: 0, sonados: 0, ultimo: null, contextoCreado: false };

function ls(key) { try { return win.localStorage.getItem(key); } catch { return null; } }
function lsSet(key, v) { try { win.localStorage.setItem(key, v); } catch {} }

export function efectosActivos() { return ls(FX_KEY) !== 'off'; }
function esMovil() {
  try { return win.matchMedia('(pointer: coarse)').matches || Math.min(win.innerWidth, win.innerHeight) < 820 && win.matchMedia('(hover: none)').matches; } catch { return true; }
}
export function musicaActiva() {
  const v = ls(MUSIC_KEY);
  if (v === 'on') return true;
  if (v === 'off') return false;
  return !esMovil(); // por defecto apagada en móvil (batería)
}

function audio() {
  if (!win) return null;
  if (ctx) return ctx;
  const AC = win.AudioContext || win.webkitAudioContext;
  if (!AC) return null;
  try {
    ctx = new AC();
    stats.contextoCreado = true;
    fxBus = ctx.createGain(); fxBus.gain.value = 0.9;
    const comp = ctx.createDynamicsCompressor();
    fxBus.connect(comp); comp.connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = 0;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800;
    musicBus.connect(lp); lp.connect(ctx.destination);
  } catch { ctx = null; }
  return ctx;
}
function resume() { try { if (ctx && ctx.state === 'suspended') ctx.resume?.().catch?.(() => {}); } catch {} }

// --- utilidades de síntesis -------------------------------------------------
function tone(freq, t, dur, { type = 'sine', vol = 0.12, glide = null, attack = 0.006, dest = null } = {}) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (glide) o.frequency.exponentialRampToValueAtTime(glide, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(dest || fxBus);
  o.start(t); o.stop(t + dur + 0.03);
}
function noise(t, dur, { vol = 0.08, freq = 3000, q = 1, type = 'bandpass' } = {}) {
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate), ch = buf.getChannelData(0);
  for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(fxBus);
  src.start(t);
}
const N = (m) => 440 * Math.pow(2, (m - 69) / 12); // MIDI -> Hz

const SONIDOS = {
  tocar(t) { tone(880, t, 0.05, { type: 'triangle', vol: 0.05, glide: 1180 }); },
  acierto(t) { tone(N(76), t, 0.11, { type: 'triangle', vol: 0.13 }); tone(N(81), t + 0.08, 0.2, { type: 'sine', vol: 0.13 }); tone(N(88), t + 0.08, 0.22, { type: 'sine', vol: 0.05 }); },
  fallo(t) { tone(220, t, 0.16, { type: 'sine', vol: 0.11, glide: 165 }); tone(196, t + 0.1, 0.2, { type: 'triangle', vol: 0.06, glide: 150 }); },
  combo(t) { [72, 76, 79, 84].forEach((m, i) => tone(N(m), t + i * 0.055, 0.14, { type: 'square', vol: 0.035 })); [72, 76, 79, 84].forEach((m, i) => tone(N(m), t + i * 0.055, 0.16, { type: 'triangle', vol: 0.08 })); },
  moneda(t) { tone(N(83), t, 0.07, { type: 'square', vol: 0.035 }); tone(N(88), t + 0.06, 0.26, { type: 'square', vol: 0.03 }); tone(N(88), t + 0.06, 0.26, { type: 'sine', vol: 0.08 }); },
  cofre(t) {
    noise(t, 0.18, { vol: 0.06, freq: 900, q: 0.8 });
    tone(140, t, 0.12, { type: 'sine', vol: 0.12, glide: 90 });
    [72, 76, 79, 84, 88].forEach((m, i) => tone(N(m), t + 0.16 + i * 0.07, 0.3, { type: 'triangle', vol: 0.08 }));
    noise(t + 0.18, 0.5, { vol: 0.018, freq: 7000, q: 0.7, type: 'highpass' });
  },
  nivel(t) {
    [60, 64, 67, 72].forEach((m, i) => { tone(N(m), t + i * 0.1, 0.22, { type: 'triangle', vol: 0.1 }); tone(N(m + 12), t + i * 0.1, 0.22, { type: 'sine', vol: 0.04 }); });
    [72, 76, 79, 84].forEach((m) => tone(N(m), t + 0.42, 0.7, { type: 'triangle', vol: 0.06, attack: 0.02 }));
  },
  fin(t) {
    [[60, 64, 67], [65, 69, 72], [67, 71, 74], [72, 76, 79, 84]].forEach((ch, i) => ch.forEach((m) => tone(N(m), t + i * 0.16, i === 3 ? 0.9 : 0.26, { type: 'triangle', vol: 0.06, attack: 0.012 })));
  },
  desbloquear(t) { tone(520, t, 0.05, { type: 'square', vol: 0.04 }); noise(t, 0.05, { vol: 0.05, freq: 2500 }); tone(N(79), t + 0.09, 0.12, { type: 'triangle', vol: 0.09 }); tone(N(84), t + 0.18, 0.3, { type: 'sine', vol: 0.1 }); },
  compra(t) { tone(N(86), t, 0.06, { type: 'square', vol: 0.03 }); tone(N(91), t + 0.05, 0.08, { type: 'square', vol: 0.03 }); tone(N(86), t + 0.12, 0.22, { type: 'sine', vol: 0.08 }); tone(N(79), t + 0.12, 0.22, { type: 'triangle', vol: 0.05 }); },
};

export function kgmSfx(nombre, opts = {}) {
  stats.llamadas++;
  const key = ALIAS[String(nombre || '').replace(/^kelo\.sfx\./, '').toLowerCase()];
  if (!key || !win) return false;
  if (!efectosActivos() && !opts.forzar) return false;
  const c = audio(); if (!c) return false;
  resume();
  try { SONIDOS[key](c.currentTime + 0.005 + (opts.retraso || 0)); stats.sonados++; stats.ultimo = key; return true; } catch { return false; }
}

// --- música generativa por barrio -------------------------------------------
// Cada unidad: progresión de acordes (MIDI), tempo de cambio, timbre y brillo propios.
const BARRIOS = {
  1: { nombre: 'El Bronx · La Esquina', acordes: [[57, 60, 64, 67], [53, 57, 60, 64], [48, 55, 59, 64], [55, 59, 62, 65]], paso: 6.0, tipo: 'triangle', corte: 1400, melodia: [76, 79, 81, 84] },
  2: { nombre: 'Queens · El Metro', acordes: [[50, 57, 60, 65], [46, 53, 57, 62], [53, 57, 60, 64], [48, 55, 58, 64]], paso: 7.0, tipo: 'sine', corte: 1100, melodia: [74, 77, 81, 82] },
  3: { nombre: 'Brooklyn · El Puente', acordes: [[55, 59, 62, 66], [52, 55, 59, 62], [48, 52, 55, 59], [50, 54, 57, 62]], paso: 6.5, tipo: 'triangle', corte: 1600, melodia: [79, 83, 86, 88] },
  4: { nombre: 'Midtown · Central Park', acordes: [[53, 57, 60, 64], [50, 53, 57, 60], [58, 62, 65, 69], [48, 52, 55, 60]], paso: 7.5, tipo: 'sine', corte: 1300, melodia: [77, 81, 84, 86] },
  5: { nombre: 'Manhattan · Skyline', acordes: [[48, 55, 62, 64], [45, 52, 59, 64], [53, 60, 64, 67], [55, 62, 65, 71]], paso: 8.0, tipo: 'sine', corte: 2000, melodia: [84, 86, 88, 91] },
};
const MUSIC_VOL = 0.045;
let music = null; // { barrio, timer, voces: [], filtro }
let barrioActual = 1;
let gestoHecho = false;

function padChord(b, notas, t, dur) {
  const voces = [];
  notas.forEach((m, i) => {
    for (const det of [-4, 4]) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = i === 0 ? 'sine' : b.tipo;
      o.frequency.value = N(m); o.detune.value = det;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(i === 0 ? 0.5 : 0.28, t + dur * 0.35);
      g.gain.setValueAtTime(i === 0 ? 0.5 : 0.28, t + dur * 0.75);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 1.2);
      o.connect(g); g.connect(music.filtro);
      o.start(t); o.stop(t + dur + 1.3);
      voces.push(o);
    }
  });
  // nota de melodía suave, ocasional
  if (Math.random() < 0.7) {
    const m = b.melodia[Math.floor(Math.random() * b.melodia.length)];
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = N(m);
    const t0 = t + 0.8 + Math.random() * (dur * 0.4);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.12, t0 + 0.4);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.6);
    o.connect(g); g.connect(music.filtro);
    o.start(t0); o.stop(t0 + 2.8);
  }
}

function pasoMusica(idx) {
  if (!music) return;
  const b = BARRIOS[music.barrio] || BARRIOS[1];
  const t = ctx.currentTime + 0.05;
  try { padChord(b, b.acordes[idx % b.acordes.length], t, b.paso); } catch {}
  music.timer = win.setTimeout(() => pasoMusica(idx + 1), b.paso * 1000);
}

export function iniciarMusica() {
  if (!win || music || !musicaActiva() || !gestoHecho || win.document.hidden) return false;
  const c = audio(); if (!c) return false;
  resume();
  const filtro = c.createBiquadFilter(); filtro.type = 'lowpass';
  const b = BARRIOS[barrioActual] || BARRIOS[1];
  filtro.frequency.value = b.corte;
  filtro.connect(musicBus);
  music = { barrio: barrioActual, timer: 0, filtro };
  musicBus.gain.cancelScheduledValues(c.currentTime);
  musicBus.gain.setValueAtTime(musicBus.gain.value, c.currentTime);
  musicBus.gain.linearRampToValueAtTime(MUSIC_VOL, c.currentTime + 2.5);
  pasoMusica(0);
  emitir();
  return true;
}
export function pararMusica() {
  if (!music || !ctx) return;
  win.clearTimeout(music.timer);
  const m = music; music = null;
  try {
    musicBus.gain.cancelScheduledValues(ctx.currentTime);
    musicBus.gain.setValueAtTime(musicBus.gain.value, ctx.currentTime);
    musicBus.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.6);
    win.setTimeout(() => { try { m.filtro.disconnect(); } catch {} }, 900);
  } catch {}
  emitir();
}
export function setMusica(on) {
  lsSet(MUSIC_KEY, on ? 'on' : 'off');
  gestoHecho = true;
  if (on) iniciarMusica(); else pararMusica();
  emitir();
  return !!on;
}
export function setBarrio(n) {
  n = Math.min(5, Math.max(1, Number(n) || 1));
  if (n === barrioActual) return;
  barrioActual = n;
  if (music) { pararMusica(); win.setTimeout(() => iniciarMusica(), 700); }
  emitir();
}
function emitir() {
  try { win.dispatchEvent(new win.CustomEvent('kgm:sonido', { detail: estado() })); } catch {}
}
function estado() {
  return { efectos: efectosActivos(), musica: musicaActiva(), sonando: !!music, barrio: barrioActual, contexto: ctx ? ctx.state : 'none', ...stats };
}

function detectarBarrio() {
  try {
    const d = win.document;
    const tablero = d.querySelector('.kgm-ny-board[data-unit]');
    if (tablero && tablero.getClientRects().length) return Number(tablero.dataset.unit);
    const player = d.querySelector('.gm30-player');
    if (player) {
      const txt = (player.querySelector('.gm30-chip')?.textContent || '') + ' ' + (player.getAttribute('aria-label') || '');
      const m = txt.match(/D[ií]a\s+(\d+)/);
      if (m) return Math.min(5, Math.floor((Number(m[1]) - 1) / 6) + 1);
    }
    const head = d.querySelector('.kgm-ny-unit-head[data-unit], [data-unit]');
    if (head) return Number(head.dataset.unit);
  } catch {}
  return barrioActual;
}

function instalar() {
  if (!win || win.__kgmSfxInstalado) return;
  win.__kgmSfxInstalado = true;
  win.kgmSfx = kgmSfx;
  win.kgmSonidoEstado = estado;
  win.kgmMusica = { activar: () => setMusica(true), desactivar: () => setMusica(false), alternar: () => setMusica(!musicaActiva()), barrio: setBarrio, estado };

  const gesto = () => {
    gestoHecho = true;
    if (ctx) resume();
    barrioActual = detectarBarrio();
    iniciarMusica();
  };
  win.addEventListener('pointerdown', gesto, { capture: true, passive: true });
  win.addEventListener('keydown', gesto, { capture: true, passive: true });
  win.document.addEventListener('visibilitychange', () => { if (win.document.hidden) pararMusica(); else if (gestoHecho) iniciarMusica(); });

  // Monedas que vuelan -> sonido de moneda (cofre si salen de un cofre)
  const envolverMonedas = () => {
    const orig = win.kgmFlyCoins;
    if (typeof orig !== 'function' || orig.__kgmSfx) return;
    const wrapped = function (fromEl, n, target) {
      try {
        const deCofre = !!(fromEl && fromEl.closest && fromEl.closest('.kgm-ny-chest, .gm-secret-chest, [class*="chest"], [class*="cofre"]'));
        // ganar-mas-efectos.mjs ya suena 'coin' dentro de kgmFlyCoins; aquí solo el cofre.
        if (deCofre) kgmSfx('cofre');
      } catch {}
      return orig.apply(this, arguments);
    };
    wrapped.__kgmSfx = true;
    win.kgmFlyCoins = wrapped;
  };
  envolverMonedas();

  // Fin de día -> sonido de fin de día
  const envolverFin = () => {
    const orig = win.kgmRenderFinDeDia;
    if (typeof orig !== 'function' || orig.__kgmSfx) return;
    const wrapped = function () { try { kgmSfx('fin'); } catch {} return orig.apply(this, arguments); };
    wrapped.__kgmSfx = true;
    win.kgmRenderFinDeDia = wrapped;
  };
  envolverFin();
  let ticks = 0;
  const iv = win.setInterval(() => {
    envolverMonedas(); envolverFin();
    const b = detectarBarrio(); if (b) setBarrio(b);
    if (++ticks > 40 && win.kgmFlyCoins && win.kgmRenderFinDeDia) { /* seguir vigilando el barrio */ }
  }, 1500);

  // Toque suave en botones del curso fuera de la lección (la lección ya suena con wireCourseButtons)
  win.document.addEventListener('click', (e) => {
    const b = e.target.closest?.('button, [role="button"], summary, a.gml-btn');
    if (!b || b.disabled) return;
    if (b.closest('.gm30-player')) return;
    if (!b.closest('.gmj-shell, .gmj-page, .gme-tabbar, .gms-onboard, .kgm-ny-map, .gme-cover-scene, [class*="gmj-"], [class*="kgm-"]')) return;
    if (b.matches('.gm30-sound, .kgm-snd-switch')) return;
    kgmSfx('tocar');
  }, true);

  // Cofre del mapa (sin tocar ganar-mas-mapa-ny): el clic abre el cofre
  win.document.addEventListener('click', (e) => {
    const c = e.target.closest?.('.kgm-ny-chest.is-ready .kgm-ny-chest-btn, .kgm-ny-chest.is-ready button');
    if (c && typeof win.kgmFlyCoins !== 'function') kgmSfx('cofre');
  }, true);
}
instalar();

// Interruptores de «Yo»: música del barrio y efectos de sonido (filas abiertas, estilo kh-toggle).
export function renderSonidoToggles() {
  const doc = win.document;
  const frag = doc.createDocumentFragment();
  const fila = (titulo, etiqueta, leer, escribir, clase) => {
    const row = doc.createElement('div');
    row.className = 'kh-toggle-row kgm-snd-row';
    const text = doc.createElement('div'); text.className = 'kh-toggle-copy';
    const strong = doc.createElement('strong'); strong.textContent = titulo;
    text.append(strong);
    const sw = doc.createElement('button');
    sw.type = 'button'; sw.className = 'kh-toggle kgm-snd-switch ' + clase;
    sw.setAttribute('role', 'switch'); sw.setAttribute('aria-label', etiqueta);
    const knob = doc.createElement('span'); knob.className = 'kh-toggle-knob'; knob.setAttribute('aria-hidden', 'true');
    const st = doc.createElement('span'); st.className = 'kh-toggle-state';
    sw.append(knob, st);
    const paint = () => { const on = leer(); sw.setAttribute('aria-checked', String(on)); sw.classList.toggle('is-on', on); st.textContent = on ? 'Sí' : 'No'; };
    sw.addEventListener('click', () => { escribir(!leer()); paint(); });
    win.addEventListener('kgm:sonido', paint);
    paint();
    row.append(text, sw);
    return row;
  };
  frag.append(
    fila('Música de fondo', 'Música suave del barrio', musicaActiva, (on) => setMusica(on), 'kgm-snd-music'),
    fila('Efectos de sonido', 'Efectos de sonido', efectosActivos, (on) => {
      lsSet(FX_KEY, on ? 'on' : 'off');
      import('./ganar-mas-audio.mjs?v=habito-1').then((m) => m.setEffects(on)).catch(() => {});
      if (on) kgmSfx('acierto', { forzar: true });
      emitir();
    }, 'kgm-snd-fx'),
  );
  return frag;
}
if (win) win.kgmRenderSonidoToggles = renderSonidoToggles;
