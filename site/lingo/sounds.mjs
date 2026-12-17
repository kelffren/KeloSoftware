// KeloLingo · Familia KELO «Madera» v3 (2026-12-16): marimba + arpa reales CC0,
// nada metálico (fuera el pack Kenney/steel). Acierto C elegido por el fundador.
let ctx = null, bus = null;
function audioCtx(win, resume = true) {
  try { ctx ??= new (win.AudioContext || win.webkitAudioContext)(); if (resume && ctx.state === 'suspended') ctx.resume()?.catch?.(() => {}); return ctx; }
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
export const SFX_VERSION = '3';
export const SFX_FILE_GAIN = 0.36;                  // v10: -40 % respecto a la v9 (0.6); los archivos van masterizados fuertes y aquí se bajan a nivel de app
export const SFX_JINGLE_TRIM = 0.8;                 // los jingles largos (-14 LUFS) sobresalen más que la UI: otro -20 %
const JINGLE_FILES = new Set(['finish', 'levelUp', 'chestOpen', 'dailyStreak', 'goalReached', 'onboardingDone']);
/** Ganancia final de un archivo (pura, testeable). */
export const sfxGainFor = (file, volume = 1) => SFX_FILE_GAIN * (JINGLE_FILES.has(file) ? SFX_JINGLE_TRIM : 1) * Math.max(0, Math.min(1, Number(volume) || 0));
const STREAK_STEPS = [0, 2, 4, 5, 7];              // más allá de la 5ª variante el acierto sigue subiendo de tono (diatónico, hasta +7)
const XP_STEPS = [0, 2, 4, 7, 9, 12, 14, 16];      // pentatónica de Do
const LEAD_AFTER_CHECK = 0.11;                     // el resultado entra justo tras el "comprobar"
const PRIORITY = ['correct_0', 'wrong', 'select', 'clickNav', 'check', 'tap', 'press', 'release', 'tokenPlace', 'tokenRemove', 'matchOk', 'heartLost', 'correct_1', 'correct_2', 'correct_3', 'correct_4', 'xp', 'star_1', 'star_2', 'star_3', 'finish', 'levelUp'];
const LOAD_ORDER = [...new Set([...PRIORITY, ...SFX_ALL_FILES])];
/** Qué evento de la app dispara cada efecto (documentación + test de cableado). */
export const SOUND_EVENTS = {
  press: 'pointerdown en botón/nodo', release: 'pointerup en botón/nodo', tap: 'siguiente / escuchar', select: 'elegir opción, iniciar lección',
  tokenPlace: 'palabra colocada', tokenRemove: 'palabra retirada', matchOk: 'pareja correcta', correct: 'acierto (sube de tono con el combo)',
  wrong: 'error sin perder corazón', heartLost: 'corazón perdido', streak: 'cada 3 aciertos', xpTick: 'XP que sube', star: 'estrellas del resultado',
  finish: 'lección completa con errores', levelUp: 'lección perfecta / unidad completa', chest: 'abrir cofre', gem: 'gemas ganadas', unlock: 'nodo desbloqueado',
  pop: 'aparición de personaje / burbuja', clickNav: 'navegar', locked: 'nodo bloqueado',
  deselect: 'quitar la selección de una pareja', check: 'pulsar Comprobar', noHearts: 'sin corazones: lección no completada', chestShake: 'cofre que se sacude',
  coin: 'comprar con gemas (recargar corazones)', tab: 'cambiar de pestaña', modalOpen: 'se abre el cofre RPG', modalClose: 'se cierra un cofre / modal',
  dailyStreak: 'la racha diaria sube (llama)', goalReached: 'meta diaria cumplida', onboardingDone: 'onboarding completado', offer: 'clic en la oferta / CTA',
};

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

export function createSounds(win, { muted = () => false, volume = () => 1, base, fetchImpl } = {}) {
  const pending = new Map(), active = new Set();
  let generation = 0;
  function stop() {
    generation++;
    for (const src of active) {
      try { src.stop ? src.stop() : src.pause(); } catch {}
    }
    active.clear();
  }
  const buffers = new Map(), failed = new Set(); let loading = false, ext = null, lastCheck = -1e9, unlocked = false;
  const log = [], stats = { loaded: 0, failed: 0, files: 0, fromFile: 0, dropped: 0 };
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
  function ensure(ac, file) {
    if (buffers.has(file) || failed.has(file)) return;
    if (!pending.has(file)) {
      pending.set(file, loadOne(ac, file).finally(() => pending.delete(file)));
    }
    return pending.get(file);
  }
  function preload() {
    if (loading || !doFetch || !win || muted()) return false;
    const ac = audioCtx(win, false); if (!ac || !ac.decodeAudioData) return false;
    loading = true; ext = pickSfxExt(win); stats.files = LOAD_ORDER.length;
    const queue = [...LOAD_ORDER];
    const worker = async () => { while (queue.length) await ensure(ac, queue.shift()); };
    Promise.all(Array.from({ length: 6 }, worker)).catch(() => {});
    return true;
  }
  /** Desbloqueo de audio (iOS/Chrome): crea el contexto dentro de un gesto, lo reanuda y reproduce un búfer mudo; completa la precarga si hace falta. */
  function unlock() {
    if (!win) return false;
    const ac = audioCtx(win); if (!ac) return false;
    try { if (!unlocked && ac.createBuffer && ac.createBufferSource) { const b = ac.createBuffer(1, 1, 22050), s = ac.createBufferSource(); s.buffer = b; s.connect(ac.destination); s.start(0); } } catch {}
    unlocked = true; if (!muted()) preload();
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
      src.onended = () => active.delete(src);
      active.add(src);
      src.start(ac.currentTime + 0.005 + lead);
      return true;
    } catch { return false; }
  }

  // Sin Web Audio también usamos el pack, con el reproductor del navegador.
  function playMedia(file, rate) {
    try {
      const sound = new win.Audio(root + file + '.' + pickSfxExt(win) + '?v=' + SFX_VERSION);
      sound.volume = sfxGainFor(file, volume());
      sound.playbackRate = rate;
      sound.onended = sound.onerror = () => active.delete(sound);
      active.add(sound);
      sound.play().catch(sound.onerror);
      return true;
    } catch { return false; }
  }

  const api = { stop };
  for (const name of EVERY_SOUND_NAMES) {
    api[name] = (n = 0) => {
      if (muted() || !win || !volume()) return;
      const { file, rate } = resolveSfx(name, n);
      const at = Date.now(), token = generation;
      const record = via => {
        if (via === 'dropped') stats.dropped++; else stats.fromFile++;
        if (log.length >= 200) log.shift();
        log.push({ name, via, file, n, at });
      };
      if (playFile(name, n)) return record('file');
      if (!loading && !preload()) return record(playMedia(file, rate) ? 'media' : 'dropped');
      // Dar prioridad al gesto sobre la cola. Nunca reproducir un clic tardío.
      const wait = ensure(audioCtx(win), file);
      if (!wait) return record('dropped');
      const limit = ['correct', 'wrong', 'heartLost', 'levelUp', 'finish'].includes(name) ? 420 : 125;
      wait.then(() => {
        const valid = token === generation && !muted() && Date.now() - at <= limit;
        record(valid && playFile(name, n) ? 'file' : 'dropped');
      });
    };
  }
  api.unlockAudio = unlock; api.preload = preload; api.log = log; api.stats = () => ({ ...stats, ext, buffers: buffers.size, failed: [...failed] });
  return api;
}

