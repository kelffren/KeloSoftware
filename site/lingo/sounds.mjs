// KeloLingo · sounds.mjs (v11 · familia KELO original: acierto tripleta elegida por el fundador 2026-12-15 + error/toque/racha/nivel/corazón/desbloqueo/tick; resto pack v9)
// v9: cada evento reproduce un archivo de assets/sfx/ (capas de muestras reales CC0 de Kenney, afinadas a Do mayor y
// masterizadas offline; ver NOTICE.md y scripts/lingo-sfx/). Si el archivo no carga o no decodifica, cae al
// sintetizador de abajo (v6), que sigue intacto. API pública sin cambios (se añaden eventos nuevos).
//
// KeloLingo · sounds.mjs (v6 · "KELO Chime")
// Efectos de sonido ORIGINALES de KeloLingo, sintetizados con WebAudio (0 bytes de audio
// descargado, sin muestras con derechos). Firma sonora KELO: marimba cálida + campanas de
// cristal (un guiño al diamante KELO) sobre la escala pentatónica de Do mayor.
// Cada efecto va atado a un evento real de la app (ver main.mjs) y respeta el mute.
// Todo se construye con osciladores senoidales (parciales aditivos) y, si el navegador lo
// permite, ráfagas de ruido filtrado para el "clic" y el "swoosh"; con ataque de 4 ms y caída
// exponencial para que suenen nítidos. Pasa por un compresor suave: volumen contenido.

let ctx = null, bus = null;
function audioCtx(win) {
  try { ctx ??= new (win.AudioContext || win.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  catch { return null; }
}
/** Salida común: ganancia maestra → compresor (si existe) → altavoces. */
function out(ac) {
  if (bus && bus.ac === ac) return bus.node;
  const master = ac.createGain(); try { master.gain.value = 0.9; } catch {}
  let last = master;
  try { if (ac.createDynamicsCompressor) { const c = ac.createDynamicsCompressor(); master.connect(c); last = c; } } catch {}
  last.connect(ac.destination);
  bus = { ac, node: master };
  return master;
}

const SEMI = n => Math.pow(2, n / 12);
const MARIMBA = [[1, 1, 1], [3.9, 0.3, 0.22], [9.2, 0.08, 0.1]];            // [razón, amplitud, decaimiento relativo]
const BELL = [[1, 1, 1], [2.01, 0.42, 0.7], [3.0, 0.22, 0.45], [4.24, 0.12, 0.3]];
const PLUCK = [[1, 1, 1], [2, 0.35, 0.4]];

/** Un parcial: seno con ataque de 4 ms, caída exponencial y glissando opcional. */
function partial(ac, o, { f, t, dur, gain, glide }) {
  const osc = ac.createOscillator(), g = ac.createGain();
  osc.type = 'sine'; osc.frequency.value = f;
  if (glide) { try { osc.frequency.setValueAtTime?.(f, t); osc.frequency.exponentialRampToValueAtTime?.(glide, t + dur); } catch {} }
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(gain, 0.0002), t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g); g.connect(o);
  osc.start(t); osc.stop(t + dur + 0.03);
}
function note(ac, o, t, f, dur, gain, parts, glide) {
  for (const [ratio, amp, dec] of parts) partial(ac, o, { f: f * ratio, t, dur: Math.max(0.04, dur * dec), gain: gain * amp, glide: glide ? glide * ratio : undefined });
}
/** Ráfaga de ruido filtrado (clic, swoosh). Sin WebAudio completo cae a un tono breve. */
function noise(ac, o, t, dur, gain, { f0 = 3000, f1 = f0, q = 1.2, type = 'bandpass' } = {}) {
  try {
    if (!ac.createBuffer || !ac.createBufferSource || !ac.createBiquadFilter) throw 0;
    const n = Math.max(1, Math.floor(ac.sampleRate * dur)), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = ac.createBufferSource(), flt = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = buf; flt.type = type; flt.Q.value = q;
    flt.frequency.setValueAtTime(f0, t); flt.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + Math.min(0.012, dur / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(flt); flt.connect(g); g.connect(o); src.start(t); src.stop(t + dur + 0.02);
  } catch { note(ac, o, t, f1 || f0, dur, gain * 0.6, [[1, 1, 1]]); }
}
const marimba = (ac, o, t, f, g = 0.07, d = 0.34) => note(ac, o, t, f, d, g, MARIMBA);
const bell = (ac, o, t, f, g = 0.05, d = 0.7) => note(ac, o, t, f, d, g, BELL);
const thud = (ac, o, t, g = 0.09, f = 150) => partial(ac, o, { f, t, dur: 0.13, gain: g, glide: f * 0.4 });
const click = (ac, o, t, g = 0.05, f = 3200) => noise(ac, o, t, 0.022, g, { f0: f, f1: f * 0.7, q: 2 });
const sparkle = (ac, o, t, base, n, step, g) => { for (let i = 0; i < n; i++) bell(ac, o, t + i * step, base * SEMI([0, 4, 7, 12, 16, 19, 24][i % 7] + 12 * Math.floor(i / 7)), g * (1 - i / (n * 1.6)), 0.5); };
const C5 = 523.25, E5 = 659.25, G5 = 783.99, C6 = 1046.5, E6 = 1318.5, G6 = 1568, C7 = 2093;


const TRIM = { tap: 9, select: 5.5, tokenPlace: 2.9, tokenRemove: 3.5, matchOk: 2.5, correct: 1.9, wrong: 3.1, heartLost: 2.3, finish: 1.65, chest: 2, levelUp: 1.4, streak: 1.8, gem: 3, clickNav: 7.5, press: 7, release: 20, unlock: 2, star: 3, xpTick: 6, pop: 5.5, locked: 4 };

/** Los 14 efectos originales de la v4 (el orden y los nombres no cambian). */
export const SOUND_NAMES = ['tap', 'select', 'tokenPlace', 'tokenRemove', 'matchOk', 'correct', 'wrong', 'heartLost', 'finish', 'chest', 'levelUp', 'streak', 'gem', 'clickNav'];
/** Efectos añadidos en la v6. */
export const EXTRA_SOUND_NAMES = ['press', 'release', 'unlock', 'star', 'xpTick', 'pop', 'locked'];
/** Efectos añadidos en la v9 (pack profesional). */
export const NEW_SOUND_NAMES = ['deselect', 'check', 'noHearts', 'chestShake', 'coin', 'tab', 'modalOpen', 'modalClose', 'dailyStreak', 'goalReached', 'onboardingDone', 'offer'];
export const ALL_SOUND_NAMES = [...SOUND_NAMES, ...EXTRA_SOUND_NAMES];                  // los 21 de siempre (sin cambios)
export const EVERY_SOUND_NAMES = [...ALL_SOUND_NAMES, ...NEW_SOUND_NAMES];             // + los 12 de la v9
/** Evento -> archivo(s) de assets/sfx/ (sin extensión; hay .ogg y .m4a). Las listas son variantes (índice = n). */
export const SFX_FILES = {
  press: ['press'], release: ['release'], tap: ['tap'], select: ['select'], deselect: ['deselect'], tokenPlace: ['tokenPlace'], tokenRemove: ['tokenRemove'],
  matchOk: ['matchOk'], check: ['check'], correct: ['correct_0', 'correct_1', 'correct_2', 'correct_3', 'correct_4'], wrong: ['wrong'], heartLost: ['heartLost'],
  noHearts: ['noHearts'], streak: ['streak'], xpTick: ['xp'], star: ['star_1', 'star_2', 'star_3'], finish: ['finish'], levelUp: ['levelUp'],
  chestShake: ['chestShake'], chest: ['chestOpen'], gem: ['gem'], coin: ['coin'], unlock: ['unlock'], pop: ['pop'], locked: ['locked'], clickNav: ['clickNav'],
  tab: ['tab'], modalOpen: ['modalOpen'], modalClose: ['modalClose'], dailyStreak: ['dailyStreak'], goalReached: ['goalReached'], onboardingDone: ['onboardingDone'], offer: ['offer'],
};
export const SFX_ALL_FILES = [...new Set(Object.values(SFX_FILES).flat())];
export const SFX_VERSION = '2';
export const SFX_FILE_GAIN = 0.36;                  // v10: -40 % respecto a la v9 (0.6); los archivos van masterizados fuertes y aquí se bajan a nivel de app
export const SFX_JINGLE_TRIM = 0.8;                 // los jingles largos (-14 LUFS) sobresalen más que la UI: otro -20 %
const JINGLE_FILES = new Set(['finish', 'levelUp', 'chestOpen', 'dailyStreak', 'goalReached', 'onboardingDone']);
/** Ganancia final de un archivo (pura, testeable). */
export const sfxGainFor = (file, volume = 1) => SFX_FILE_GAIN * (JINGLE_FILES.has(file) ? SFX_JINGLE_TRIM : 1) * Math.max(0, Math.min(1, Number(volume) || 0));
const STREAK_STEPS = [0, 2, 4, 5, 7];              // más allá de la 5ª variante el acierto sigue subiendo de tono (diatónico, hasta +7)
const XP_STEPS = [0, 2, 4, 7, 9, 12, 14, 16];      // pentatónica de Do
const LEAD_AFTER_CHECK = 0.11;                     // el resultado entra justo tras el "comprobar"
const PRIORITY = ['press', 'release', 'tap', 'select', 'correct_0', 'wrong', 'check', 'clickNav', 'tokenPlace', 'tokenRemove', 'matchOk', 'heartLost', 'correct_1', 'correct_2', 'correct_3', 'correct_4', 'xp', 'star_1', 'star_2', 'star_3', 'finish', 'levelUp'];
const LOAD_ORDER = [...new Set([...PRIORITY, ...SFX_ALL_FILES])];
/** Qué evento de la app dispara cada efecto (documentación + test de cableado). */
export const SOUND_EVENTS = {
  press: 'pointerdown en botón/nodo', release: 'pointerup en botón/nodo', tap: 'siguiente / escuchar', select: 'elegir opción, iniciar lección',
  tokenPlace: 'palabra colocada', tokenRemove: 'palabra retirada', matchOk: 'pareja correcta', correct: 'acierto (sube de tono con el combo)',
  wrong: 'error sin perder corazón', heartLost: 'corazón perdido', streak: 'combo de 3+', xpTick: 'XP que sube', star: 'estrellas del resultado',
  finish: 'lección completa con errores', levelUp: 'lección perfecta / unidad completa', chest: 'abrir cofre', gem: 'gemas ganadas', unlock: 'nodo desbloqueado',
  pop: 'aparición de personaje / burbuja', clickNav: 'navegar', locked: 'nodo bloqueado',
  deselect: 'quitar la selección de una pareja', check: 'pulsar Comprobar', noHearts: 'sin corazones: lección no completada', chestShake: 'cofre que se sacude',
  coin: 'comprar con gemas (recargar corazones)', tab: 'cambiar de pestaña', modalOpen: 'se abre el cofre RPG', modalClose: 'se cierra un cofre / modal',
  dailyStreak: 'la racha diaria sube (llama)', goalReached: 'meta diaria cumplida', onboardingDone: 'onboarding completado', offer: 'clic en la oferta / CTA',
};

/** Fábrica de efectos respetando el mute guardado en el estado. */
function createSynth(win, { muted = () => false } = {}) {
  // Cada efecto pasa por su propio volumen (TRIM), medido con render offline para que todos queden a un nivel parecido (picos 0.1–0.42).
  const play = (name, fn, n) => { if (muted() || !win) return; const ac = audioCtx(win); if (!ac) return; try { const g = ac.createGain(); try { g.gain.value = TRIM[name] ?? 1; } catch {} g.connect(out(ac)); fn(ac, g, ac.currentTime + 0.01, n); } catch {} };
  const run = (fn, name) => () => play(name, fn);
  const runN = (fn, name) => (n = 0) => play(name, fn, Math.max(0, Math.min(12, Number(n) || 0)));
  return {
    press: run((ac, o, t) => { thud(ac, o, t, 0.035, 220); click(ac, o, t, 0.03, 2200); }, 'press'),                 // el botón se hunde
    release: run((ac, o, t) => { click(ac, o, t, 0.035, 4200); }, 'release'),                                          // el botón rebota
    tap: run((ac, o, t) => { click(ac, o, t, 0.05, 3000); marimba(ac, o, t, 880, 0.025, 0.1); }, 'tap'),
    select: run((ac, o, t) => { marimba(ac, o, t, E5, 0.06, 0.28); click(ac, o, t, 0.03); }, 'select'),
    tokenPlace: run((ac, o, t) => { marimba(ac, o, t, 587.33, 0.05, 0.16); marimba(ac, o, t + 0.05, 880, 0.055, 0.2); }, 'tokenPlace'),
    tokenRemove: run((ac, o, t) => { marimba(ac, o, t, 880, 0.045, 0.14); marimba(ac, o, t + 0.05, 587.33, 0.045, 0.18); }, 'tokenRemove'),
    matchOk: run((ac, o, t) => { bell(ac, o, t, C6, 0.05, 0.5); bell(ac, o, t + 0.06, E6, 0.05, 0.6); }, 'matchOk'),
    // Acierto: arpegio brillante; con cada acierto seguido sube un semitono (hasta +7).
    correct: runN((ac, o, t, n) => { const k = SEMI(n); marimba(ac, o, t, G5 * k, 0.07, 0.3); marimba(ac, o, t + 0.07, C6 * k, 0.07, 0.34); bell(ac, o, t + 0.14, E6 * k, 0.06, 0.8); bell(ac, o, t + 0.14, G6 * k, 0.03, 0.8); }, 'correct'),
    // Error: "bonk" grave y amable + segundo tono que cae, un poco desafinado para sonar a "uy".
    wrong: run((ac, o, t) => { thud(ac, o, t, 0.1, 160); note(ac, o, t, 277.18, 0.22, 0.06, [[1, 1, 1], [1.5, 0.4, 0.6]], 233.08); note(ac, o, t + 0.13, 220, 0.3, 0.06, [[1, 1, 1], [1.5, 0.4, 0.6]], 174.6); }, 'wrong'),
    heartLost: run((ac, o, t) => { click(ac, o, t, 0.07, 1800); note(ac, o, t, 660, 0.42, 0.06, [[1, 1, 1], [2, 0.3, 0.5]], 196); thud(ac, o, t + 0.28, 0.1, 120); }, 'heartLost'),
    streak: run((ac, o, t) => { noise(ac, o, t, 0.32, 0.05, { f0: 500, f1: 5000, q: 0.8 }); bell(ac, o, t + 0.16, G6, 0.06, 0.6); bell(ac, o, t + 0.22, C7, 0.06, 0.8); }, 'streak'),
    xpTick: runN((ac, o, t, n) => { marimba(ac, o, t, 1318.5 * SEMI(n), 0.04, 0.12); }, 'xpTick'),
    star: runN((ac, o, t, n) => { const f = [C6, E6, G6][n % 3]; bell(ac, o, t, f, 0.06, 0.9); thud(ac, o, t, 0.05, 260); sparkle(ac, o, t + 0.04, f, 3, 0.05, 0.02); }, 'star'),
    // Lección completa (con errores): fanfarria corta + acorde de campanas.
    finish: run((ac, o, t) => { [C5, E5, G5, C6].forEach((f, i) => marimba(ac, o, t + i * 0.075, f, 0.065, 0.3)); [C6, E6, G6].forEach(f => bell(ac, o, t + 0.34, f, 0.05, 1.1)); sparkle(ac, o, t + 0.4, C6, 5, 0.06, 0.03); }, 'finish'),
    // Lección perfecta / unidad completa: fanfarria grande con barrido y destellos.
    levelUp: run((ac, o, t) => { noise(ac, o, t, 0.3, 0.04, { f0: 400, f1: 4500, q: 0.8 }); [C5, E5, G5, C6, E6, G6].forEach((f, i) => marimba(ac, o, t + i * 0.065, f, 0.06, 0.3)); [C6, E6, G6, C7].forEach(f => bell(ac, o, t + 0.42, f, 0.05, 1.4)); sparkle(ac, o, t + 0.5, G6, 8, 0.07, 0.035); }, 'levelUp'),
    // Cofre: crujido de la tapa, "pop" y lluvia de destellos.
    chest: run((ac, o, t) => { note(ac, o, t, 140, 0.34, 0.035, [[1, 1, 1], [1.97, 0.6, 0.8]], 230); note(ac, o, t + 0.04, 145, 0.3, 0.025, [[1, 1, 1]], 90); thud(ac, o, t + 0.36, 0.09, 190); bell(ac, o, t + 0.38, C6, 0.06, 1.0); bell(ac, o, t + 0.38, G6, 0.04, 1.0); sparkle(ac, o, t + 0.45, E6, 9, 0.065, 0.04); }, 'chest'),
    gem: run((ac, o, t) => { bell(ac, o, t, 2637, 0.035, 0.4); bell(ac, o, t + 0.07, 3136, 0.035, 0.55); bell(ac, o, t + 0.14, 4186, 0.02, 0.6); }, 'gem'),
    unlock: run((ac, o, t) => { click(ac, o, t, 0.06, 2500); thud(ac, o, t + 0.04, 0.06, 200); [G5, C6, E6].forEach((f, i) => bell(ac, o, t + 0.12 + i * 0.07, f, 0.05, 0.7)); }, 'unlock'),
    pop: run((ac, o, t) => { partial(ac, o, { f: 420, t, dur: 0.12, gain: 0.07, glide: 1100 }); click(ac, o, t + 0.09, 0.03, 4000); }, 'pop'),
    locked: run((ac, o, t) => { thud(ac, o, t, 0.07, 180); marimba(ac, o, t + 0.05, 311.13, 0.04, 0.16); }, 'locked'),
    clickNav: run((ac, o, t) => { click(ac, o, t, 0.04, 3600); marimba(ac, o, t, 740, 0.028, 0.1); }, 'clickNav'),
  };
}

// Sintetizador de respaldo para los eventos nuevos (misma firma que los de la v6).
const SYNTH_ALIAS = { deselect: 'tokenRemove', check: 'tap', noHearts: 'heartLost', chestShake: 'locked', coin: 'gem', tab: 'clickNav', modalOpen: 'pop', modalClose: 'tokenRemove', dailyStreak: 'streak', goalReached: 'levelUp', onboardingDone: 'levelUp', offer: 'matchOk' };

/** Elige el formato: ogg/opus donde el navegador lo reproduce, m4a (AAC) en el resto (Safari antiguo). */
export function pickSfxExt(win) {
  try { const a = new win.Audio(); return a.canPlayType('audio/ogg; codecs="opus"') ? 'ogg' : 'm4a'; } catch { return 'm4a'; }
}
/** Qué archivo y velocidad de reproducción corresponden a un evento con índice n. Pura y testeable. */
export function resolveSfx(name, n = 0) {
  const list = SFX_FILES[name]; if (!list) return null;
  n = Math.max(0, Math.min(12, Number(n) || 0));
  if (name === 'correct') { const i = Math.min(n, 4); return { file: list[i], rate: n > 4 ? SEMI(STREAK_STEPS[Math.min(n - 4, 4)]) : 1 }; }
  if (name === 'star') return { file: list[Math.min(n, 2)], rate: 1 };
  if (name === 'xpTick') return { file: list[0], rate: SEMI(XP_STEPS[Math.min(n, XP_STEPS.length - 1)]) };
  return { file: list[0], rate: 1 };
}

/**
 * Fábrica pública. Reproduce los archivos del pack (precargados con fetch + decodeAudioData tras el primer gesto)
 * y cae al sintetizador v6 si falta el archivo, no ha cargado aún o falla la decodificación.
 * Opciones: muted() · volume() (0..1) · base (URL de assets/sfx/, para pruebas) · fetchImpl.
 */
export function createSounds(win, { muted = () => false, volume = () => 1, base, fetchImpl } = {}) {
  const synth = createSynth(win, { muted });
  const buffers = new Map(), failed = new Set(); let loading = false, ext = null, lastCheck = -1e9, unlocked = false;
  const log = [], stats = { loaded: 0, failed: 0, files: 0, fromFile: 0, fromSynth: 0 };
  const doFetch = fetchImpl || (win && typeof win.fetch === 'function' ? win.fetch.bind(win) : null);
  const root = base || (() => { try { return new URL('./assets/sfx/', import.meta.url).href; } catch { return './assets/sfx/'; } })();
  const decode = (ac, ab) => new Promise((res, rej) => { try { const p = ac.decodeAudioData(ab, res, rej); p?.then?.(res, rej); } catch (e) { rej(e); } });
  const fetchBuf = async (file, e) => { const r = await doFetch(root + file + '.' + e + '?v=' + SFX_VERSION); if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); };

  async function loadOne(ac, file) {
    for (const e of [ext, ext === 'ogg' ? 'm4a' : 'ogg']) {
      try { const buf = await decode(ac, await fetchBuf(file, e)); buffers.set(file, buf); stats.loaded++; return; } catch {}
    }
    failed.add(file); stats.failed++;
  }
  function preload() {
    if (loading || !doFetch || !win) return false;
    const ac = audioCtx(win); if (!ac || !ac.decodeAudioData) return false;
    loading = true; ext = pickSfxExt(win); stats.files = LOAD_ORDER.length;
    const queue = [...LOAD_ORDER];
    const worker = async () => { while (queue.length) await loadOne(ac, queue.shift()); };
    Promise.all(Array.from({ length: 6 }, worker)).catch(() => {});
    return true;
  }
  /** Desbloqueo de audio (iOS/Chrome): crea el contexto dentro de un gesto, lo reanuda y reproduce un búfer mudo; luego precarga. */
  function unlock() {
    if (!win) return false;
    const ac = audioCtx(win); if (!ac) return false;
    try { if (!unlocked && ac.createBuffer && ac.createBufferSource) { const b = ac.createBuffer(1, 1, 22050), s = ac.createBufferSource(); s.buffer = b; s.connect(ac.destination); s.start(0); } } catch {}
    unlocked = true; preload();
    return ac.state !== 'suspended';
  }
  if (win && typeof win.addEventListener === 'function') {
    const evs = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'];
    const h = () => { if (unlock()) evs.forEach(t => win.removeEventListener(t, h, true)); };
    evs.forEach(t => { try { win.addEventListener(t, h, true); } catch {} });
  }

  function playFile(name, n) {
    const r = resolveSfx(name, n); if (!r) return false;
    const buf = buffers.get(r.file); if (!buf) return false;
    const ac = audioCtx(win); if (!ac || !ac.createBufferSource) return false;
    try {
      const src = ac.createBufferSource(), g = ac.createGain();
      src.buffer = buf; try { src.playbackRate.value = r.rate; } catch {}
      try { g.gain.value = sfxGainFor(r.file, volume()); } catch {}
      src.connect(g); g.connect(out(ac));
      const lead = name === 'check' ? 0 : (Date.now() - lastCheck < 350 && (name === 'correct' || name === 'wrong' || name === 'heartLost') ? LEAD_AFTER_CHECK : 0);
      if (name === 'check') lastCheck = Date.now();
      src.start(ac.currentTime + 0.005 + lead);
      return true;
    } catch { return false; }
  }

  const api = {};
  for (const name of EVERY_SOUND_NAMES) {
    const fallback = synth[name] || synth[SYNTH_ALIAS[name]];
    api[name] = (n = 0) => {
      if (muted() || !win) return;
      let via = 'synth';
      if (playFile(name, n)) { via = 'file'; stats.fromFile++; } else { stats.fromSynth++; try { fallback(n); } catch {} }
      if (log.length >= 200) log.shift();
      log.push({ name, via, file: resolveSfx(name, n)?.file, n, at: Date.now() });
    };
  }
  api.unlockAudio = unlock; api.preload = preload; api.log = log; api.stats = () => ({ ...stats, ext, buffers: buffers.size, failed: [...failed] });
  return api;
}

