// KELO Time Rush · Sound Engine. One Web Audio graph for the whole game:
//   voice  → peak-normalise (per clip) → voiceGain → compressor → limiter ┐
//   music  → musicBus (ducked to 0 while the voice speaks)                ├→ master → destination
//   sfx    → sfxBus  (rising combo notes, impacts)                        ┘
// LOW-VOLUME FIX (see docs/KELO-TIME-RUSH.md §Volumen): the prototypes used speechSynthesis (no gain control, quieter on iOS
// while an AudioContext plays, music on top). Here the voice is the pre-generated gTTS clip of kelo-visual (same files as
// the Academy), decoded into an AudioBuffer, normalised to −1 dBFS peak, +6 dB of make-up gain into a compressor and a
// limiter, with the music ducked to silence while it plays. iOS: navigator.audioSession.type = 'playback' (ignores the
// silent switch on Safari 16.4+) and the context is unlocked on the first touch. Browser voice only if no clip exists.
// AUDIO FIX (2026-12-10, founder report «no se escuchan los audios en inglés al pulsar»): three stacked causes —
// (1) the KELO Audio Library wiring from PR #188 (reading.mjs + playClipUrl) had been silently reverted out of main,
// so library clips were never tried; (2) the gTTS index only covers 55/139 corpus items by exact text, so 84/139 fell
// to the browser voice; (3) that fallback was fragile on iOS: getVoices() read synchronously (empty on first call),
// cancel() immediately before speak() (utterance dropped), errors swallowed with no visible notice. This engine now:
// library clip first (playClipUrl/readAloud, resolved by reading.mjs), then gTTS clip, then a ROBUST TTS (voices
// preloaded + voiceschanged, explicit per-language voice, cancel-then-brief-delay, watchdog) that REPORTS failure
// through setVoiceFailHandler so the UI can show «este equipo no dio voz» instead of mute silence.
import { getSpeechClip, getSpeechUrl } from '../../shared/kelo-visual/src/speech.js';
import { sfx as academySfx } from '../sfx.mjs';

// --- Robust browser voice (TTS) ---------------------------------------------
// Voices arrive ASYNC on iOS/Android: getVoices() is empty until the
// 'voiceschanged' event. We cache them from module load and from unlock().
let voicesCache = [];
const voiceWaiters = [];
function refreshVoices() {
  try {
    const v = globalThis.speechSynthesis?.getVoices?.() || [];
    if (v.length) { voicesCache = v; voiceWaiters.splice(0).forEach(f => f()); }
  } catch {}
}
try { refreshVoices(); globalThis.speechSynthesis?.addEventListener?.('voiceschanged', refreshVoices); } catch {}
/** Explicit voice for a language ('en' → en-US first, 'es' → any es), or null to let the OS pick by lang. */
export function pickVoice(lang) {
  const vs = voicesCache.length ? voicesCache : (() => { try { return globalThis.speechSynthesis?.getVoices?.() || []; } catch { return []; } })();
  if (!vs.length) return null;
  const want = lang === 'es' ? /^es/i : /^en[-_]US$/i;
  const inLang = vs.filter(x => want.test(x.lang));
  return inLang.find(x => /premium|enhanced|natural|samantha|mónica|monica|paulina/i.test(x.name)) || inLang[0]
    || vs.filter(x => (lang === 'es' ? /^es/i : /^en/i).test(x.lang))[0] || null;
}
let voiceFailHandler = null;
/**
 * ¿Merece aviso visible? Solo cuando de verdad no hay voz: sin speechSynthesis
 * o sin ninguna voz en el equipo tras esperar la lista. Una interrupción
 * (cancel al tocar otra palabra, error 'interrupted'/'canceled') o un timeout
 * con voces presentes NO avisa: en iPhone real hay voces y el aviso estorbaba.
 */
export function shouldNotifyVoiceFail({ hasSynth = true, voices = 0, error = '' } = {}) {
  if (!hasSynth) return true;
  if (/interrupt|cancel/i.test(error || '')) return false;
  return voices === 0;
}
/** The UI registers here to show a visible notice when the device gives no voice at all (never mute silence). */
export function setVoiceFailHandler(fn) { voiceFailHandler = typeof fn === 'function' ? fn : null; }
function notifyVoiceFail() { try { voiceFailHandler?.(); } catch {} }
/** Waits up to `ms` for the async voice list; resolves immediately if voices are already cached. */
function voicesReady(ms = 350) {
  if (voicesCache.length || !globalThis.speechSynthesis) return Promise.resolve();
  return new Promise(res => { const t = setTimeout(res, ms); voiceWaiters.push(() => { clearTimeout(t); res(); }); });
}
/**
 * Speaks with the browser voice in `lang` ('en'|'es'), robustly:
 * waits briefly for voices, picks an explicit voice, and if the synth was
 * busy it cancels and waits a beat before speaking (calling speak() in the
 * same tick as cancel() drops the utterance on iOS). Resolves
 * {ok, via:'browser'|'none'} and notifies the UI handler on total failure.
 */
export async function speakTTS(text, lang = 'en', rate = 1) {
  const synth = globalThis.speechSynthesis;
  if (!synth || !globalThis.SpeechSynthesisUtterance) { if (shouldNotifyVoiceFail({ hasSynth: false })) notifyVoiceFail(); return { ok: false, via: 'none' }; }
  await voicesReady(900); // la lista de voces iOS llega async: esperar antes de declarar «sin voz»
  const speakNow = () => new Promise(res => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang === 'es' ? 'es-ES' : 'en-US'; u.rate = (lang === 'es' ? 0.95 : 0.9) * rate; u.volume = 1;
    u.voice = pickVoice(lang);
    const end = (ok, error = '') => { clearTimeout(t); res({ ok, via: 'browser', error }); };
    const t = setTimeout(() => end(false, 'timeout'), Math.max(4000, String(text).length * 160));
    u.onend = () => end(true); u.onerror = e => end(false, e?.error || 'error');
    try { synth.speak(u); } catch { end(false); }
  });
  let out;
  try {
    if (synth.speaking || synth.pending) { synth.cancel(); out = await new Promise(r => setTimeout(r, 60)).then(speakNow); }
    else out = await speakNow();
  } catch { out = { ok: false, via: 'none' }; }
  if (!out.ok && shouldNotifyVoiceFail({ voices: voicesCache.length, error: out.error })) notifyVoiceFail();
  return out;
}

let ctx = null, master, musicBus, sfxBus, voiceIn, speaking = 0, musicOn = true, soundOn = true, voiceOn = true, nextBeat = 0, beat = 0, tier = 0, musicVol = 0.5;
const buffers = new Map();
const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760];

export function setPrefs(p) { ({ music: musicOn = musicOn, sound: soundOn = soundOn, voice: voiceOn = voiceOn } = p); if (musicBus) musicBus.gain.value = musicOn && !speaking ? musicVol : 0; }
export const isSpeaking = () => speaking > 0;

/** Must run inside a user gesture (first tap). Safe to call many times. */
export function unlock() {
  refreshVoices(); // a gesture is also a good moment to warm the async voice list
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
  if (!ctx) {
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) return null;
    ctx = new AC({ latencyHint: 'interactive' });
    master = ctx.createGain(); master.gain.value = 1; master.connect(ctx.destination);
    const comp = ctx.createDynamicsCompressor(); Object.assign(comp, {}); comp.threshold.value = -20; comp.knee.value = 8; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.2;
    const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -1.5; limit.knee.value = 0; limit.ratio.value = 20; limit.attack.value = 0.001; limit.release.value = 0.08;
    voiceIn = ctx.createGain(); voiceIn.gain.value = 2.0; // +6 dB make-up after normalisation; compressor + limiter keep it clean
    voiceIn.connect(comp).connect(limit).connect(master);
    musicBus = ctx.createGain(); musicBus.gain.value = musicOn ? musicVol : 0; musicBus.connect(master);
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.42; sfxBus.connect(master);
    const b = ctx.createBuffer(1, 1, 22050), s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.start(0); // iOS unlock
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
  return ctx;
}
async function load(text) {
  if (buffers.has(text)) return buffers.get(text);
  const url = getSpeechUrl(text, 'en-US'); if (!url || !ctx) return null;
  const p = fetch(url).then(r => r.arrayBuffer()).then(a => new Promise((ok, no) => ctx.decodeAudioData(a, ok, no))).then(buf => {
    let peak = 0; for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); for (let i = 0; i < d.length; i += 2) { const v = Math.abs(d[i]); if (v > peak) peak = v; } }
    return { buf, norm: Math.min(4, 0.89 / Math.max(peak, 0.05)) }; // → −1 dBFS peak before make-up gain
  }).catch(() => null);
  buffers.set(text, p);
  p.then(v => { if (!v && buffers.get(text) === p) buffers.delete(text); }); // a failed load must not mute that text for the whole session: next tap retries
  return p;
}
/** Preloads the clips of upcoming items so listening questions start instantly. */
export function preload(texts) { if (ctx) texts.forEach(t => getSpeechClip(t, 'en-US') && load(t)); }
const duck = on => { if (!musicBus) return; musicBus.gain.cancelScheduledValues(ctx.currentTime); musicBus.gain.setTargetAtTime(on || !musicOn ? 0 : musicVol, ctx.currentTime, 0.03); };

/** Speaks `text` (voice has priority over music and sfx). Resolves {ok, via:'clip'|'browser'|'none'}. */
export async function say(text, { rate = 1 } = {}) {
  if (!voiceOn) return { ok: false, via: 'off' };
  unlock();
  const clip = getSpeechClip(text, 'en-US') ? await load(text) : null;
  speaking++; duck(true);
  const done = () => { speaking = Math.max(0, speaking - 1); if (!speaking) duck(false); };
  if (clip && ctx) {
    if (ctx.state === 'suspended') { try { await ctx.resume(); } catch {} } // a source started on a suspended context is never heard
    return new Promise(res => {
      const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = clip.buf; s.playbackRate.value = rate; g.gain.value = clip.norm;
      s.connect(g).connect(voiceIn); s.onended = () => { done(); res({ ok: true, via: 'clip' }); }; s.start();
    });
  }
  const r = await speakTTS(text, 'en', rate); // robust browser voice; notifies the UI if the device gives no voice
  done();
  return r;
}

const urlBuffers = new Map();
/**
 * Plays an arbitrary clip URL (KELO Audio Library) through the same voice
 * bus as say(), peak-normalised like the gTTS clips. Resolves {ok, via}.
 * A failed fetch/decode is NOT cached: the next tap retries.
 */
function loadUrlClip(url) {
  if (!urlBuffers.has(url)) {
    const p = fetch(url).then(r => { if (!r.ok) throw new Error('http ' + r.status); return r.arrayBuffer(); })
      .then(a => new Promise((ok, no) => ctx.decodeAudioData(a, ok, no))).then(buf => {
        let peak = 0; const d = buf.getChannelData(0); for (let i = 0; i < d.length; i += 2) { const v = Math.abs(d[i]); if (v > peak) peak = v; }
        return { buf, norm: Math.min(4, 0.89 / Math.max(peak, 0.05)) };
      }).catch(() => null);
    urlBuffers.set(url, p);
    p.then(v => { if (!v && urlBuffers.get(url) === p) urlBuffers.delete(url); });
  }
  return urlBuffers.get(url);
}
export async function playClipUrl(url) {
  if (!voiceOn || !url) return { ok: false, via: 'off' };
  unlock(); if (!ctx) return { ok: false, via: 'none' };
  const clip = await loadUrlClip(url);
  if (!clip) return { ok: false, via: 'none' };
  if (ctx.state === 'suspended') { try { await ctx.resume(); } catch {} }
  speaking++; duck(true);
  return new Promise(res => {
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = clip.buf; g.gain.value = clip.norm;
    s.connect(g).connect(voiceIn); s.onended = () => { speaking = Math.max(0, speaking - 1); if (!speaking) duck(false); res({ ok: true, via: 'library' }); }; s.start();
  });
}
/** Preloads library clips (URLs from reading.mjs) so listening questions start instantly. */
export function preloadClips(urls) { if (ctx) (urls || []).forEach(u => { if (u) loadUrlClip(u); }); }
/**
 * Browser-voice fallback in a specific language. 'en' delegates to say()
 * (which prefers pre-generated clips); 'es' goes straight to robust TTS.
 */
export async function sayIn(text, lang = 'en') {
  if (lang === 'en') return say(text);
  if (!voiceOn) return { ok: false, via: 'off' };
  unlock(); speaking++; duck(true);
  const r = await speakTTS(text, 'es');
  speaking = Math.max(0, speaking - 1); if (!speaking) duck(false);
  return r;
}
/**
 * Reads a resolved item aloud (reading.mjs decides text/lang/URL):
 * library clip if present, robust TTS in the right language otherwise.
 */
export async function readAloud({ text, lang, url }) {
  if (url) { const r = await playClipUrl(url); if (r.ok) return r; }
  return sayIn(text, lang);
}

function note(freq, { dur = 0.14, vol = 0.18, type = 'triangle', bus = sfxBus, when = 0, slide = 0 } = {}) {
  if (!ctx || !bus) return;
  const t = ctx.currentTime + when, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(bus); o.start(t); o.stop(t + dur + 0.02);
}
/** Sound reactions to learning events. The dk.* cases belong only to the experimental Modo Dark (slot-machine sounds). */
// Sonidos principales: archivos reales de la familia oficial (misma fuente
// que PvP/KeloLingo, site/lingo/assets/sfx). Cero osciladores nuevos; los
// atmosféricos de combate (jefe) y la música quedan como están, esperando
// el oído del fundador.
const SFX_BASE = '../../lingo/assets/sfx/', SFX_V = '?v=2';
const SFX_EXT = (() => { try { return new Audio().canPlayType('audio/ogg; codecs="opus"') ? 'ogg' : 'm4a'; } catch { return 'm4a'; } })();
const sfxBufs = {};
function sfxFile(name, vol = 0.7) {
  if (!ctx || !sfxBus) return;
  sfxBufs[name] ??= fetch(SFX_BASE + name + '.' + SFX_EXT + SFX_V)
    .then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
    .then(b => ctx.decodeAudioData(b)).catch(() => null);
  sfxBufs[name].then(buf => { if (!buf || !soundOn) return;
    const src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = buf; g.gain.value = vol; src.connect(g).connect(sfxBus); src.start(); });
}
export function play(event, data = {}) {
  if (!soundOn || !ctx || speaking) return;
  switch (event) {
    case 'correct': sfxFile('correct_' + Math.min(4, Math.max(0, (data.combo || 1) - 1)), 0.8); break; // sube con la racha, archivo oficial
    case 'wrong': academySfx('kelo.sfx.wrong'); break;
    case 'combo': sfxFile('streak', 0.85); break;
    case 'recovered': sfxFile('matchOk', 0.8); break;
    case 'supernova': sfxFile('goalReached', 0.9); break;
    case 'boss': note(80, { dur: 0.35, vol: 0.35, type: 'sawtooth', slide: 0.5 }); break;
    case 'mastery': sfxFile('unlock', 0.9); break;
    case 'finish': academySfx('kelo.sfx.finish'); break;
    case 'dk.spin': for (let i = 0; i < 6; i++) note(1400 + (i % 2) * 300, { dur: 0.03, vol: 0.05, type: 'square', when: i * 0.07 }); break; // reel clicks
    case 'dk.coins': for (let i = 0; i < (data.n || 5); i++) note([2093, 2637, 3136, 2349][i % 4], { dur: 0.09, vol: 0.09, type: 'triangle', when: 0.5 + i * 0.055 }); break; // coin cascade
    case 'dk.near': note(880, { dur: 0.5, vol: 0.14, type: 'sawtooth', when: 0.7, slide: 0.5 }); break; // «so close» wah
    case 'dk.jackpot': for (let i = 0; i < 16; i++) note(PENTA[i % 10] * (i > 9 ? 2 : 1), { dur: 0.12, vol: 0.1, type: 'square', when: 0.5 + i * 0.05 }); note(65, { dur: 0.8, vol: 0.3, type: 'sine', when: 0.5, slide: 0.5 }); break;
    case 'dk.suspense': for (let i = 0; i < 10; i++) note(500 + i * 90, { dur: 0.05, vol: 0.06, type: 'square', when: 0.1 + i * 0.075 }); break; // rising ticks while the 3rd reel hangs
    case 'dk.flash': [0, 4, 7, 9, 7, 9].forEach((k, i) => note(PENTA[k], { dur: 0.08, vol: 0.12, type: 'square', when: i * 0.05 })); break;
    case 'dk.chest': note(220, { dur: 0.3, vol: 0.2, type: 'sawtooth', slide: 3 }); [0, 2, 4, 5, 7, 9].forEach((k, i) => note(PENTA[k], { dur: 0.2, vol: 0.1, when: 0.3 + i * 0.07 })); break;
  }
}
/** Dynamic soundtrack: call every frame; tempo and layers follow the combo tier. Silent while the voice speaks. */
let tempo = 1;
/** Modo Dark frenzy (last 10 s) speeds the soundtrack up; Ético never calls it. */
export function setTempo(k = 1) { tempo = k; }
export function music(running, fire = 0) {
  if (!ctx || !running || !musicOn) return; tier = fire;
  const now = ctx.currentTime; if (now < nextBeat) return;
  const step = beat++ % 8, bpm = (104 + fire * 10) * tempo, dt = 60 / bpm / 2; nextBeat = now + dt;
  const bass = [110, 110, 165, 110, 130.8, 130.8, 98, 123.5][step];
  note(bass, { dur: dt * 0.9, vol: 0.12, type: 'sine', bus: musicBus });
  if (step % 2 === 0) note(2800, { dur: 0.03, vol: fire > 0 ? 0.03 : 0.015, type: 'square', bus: musicBus });
  if (fire >= 2) note(bass * 4 * [1, 1.25, 1.5, 2][step % 4], { dur: dt * 0.6, vol: 0.035, type: 'triangle', bus: musicBus });
  if (fire >= 4 && step % 4 === 0) note(55, { dur: 0.2, vol: 0.2, type: 'sine', slide: 0.6, bus: musicBus });
}
export function haptic(ms) { try { navigator.vibrate?.(ms); } catch {} }

// --- AV polish hooks (soundpack.mjs / av.mjs build ON this graph, never a parallel one) ---
/** The single shared graph: {ctx, sfxBus, musicBus, voiceIn} or null before unlock(). */
export function graph() { return ctx ? { ctx, sfxBus, musicBus, voiceIn } : null; }
export const soundEnabled = () => soundOn;
/** Independent bus volumes (0..1), persisted by the caller. Music keeps the ducking rule: voice wins. */
export function setVolumes({ music, sfx, voice } = {}) {
  if (music != null) { musicVol = music * 0.5; if (musicBus) musicBus.gain.setTargetAtTime(speaking ? 0 : musicVol, ctx.currentTime, 0.05); }
  if (sfx != null && sfxBus) sfxBus.gain.setTargetAtTime(sfx * 0.42, ctx.currentTime, 0.05);
  if (voice != null && voiceIn) voiceIn.gain.setTargetAtTime(0.5 + voice * 1.5, ctx.currentTime, 0.05);
}
