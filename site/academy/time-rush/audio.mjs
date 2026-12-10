// KELO Time Rush · Sound Engine. One Web Audio graph for the whole game:
//   voice  → peak-normalise (per clip) → voiceGain → compressor → limiter ┐
//   music  → musicBus (ducked to 0 while the voice speaks)                ├→ master → destination
//   sfx    → sfxBus  (rising combo notes, impacts)                        ┘
// LOW-VOLUME FIX (see docs/KELO-TIME-RUSH.md §Volumen): the prototypes used speechSynthesis (no gain control, quieter on iOS
// while an AudioContext plays, music on top). Here the voice is the pre-generated gTTS clip of kelo-visual (same files as
// the Academy), decoded into an AudioBuffer, normalised to −1 dBFS peak, +6 dB of make-up gain into a compressor and a
// limiter, with the music ducked to silence while it plays. iOS: navigator.audioSession.type = 'playback' (ignores the
// silent switch on Safari 16.4+) and the context is unlocked on the first touch. Browser voice only if no clip exists.
import { getSpeechClip, getSpeechUrl } from '../../shared/kelo-visual/src/speech.js';
import { sfx as academySfx } from '../sfx.mjs';

let ctx = null, master, musicBus, sfxBus, voiceIn, speaking = 0, musicOn = true, soundOn = true, voiceOn = true, nextBeat = 0, beat = 0, tier = 0;
const buffers = new Map();
const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760];

export function setPrefs(p) { ({ music: musicOn = musicOn, sound: soundOn = soundOn, voice: voiceOn = voiceOn } = p); if (musicBus) musicBus.gain.value = musicOn && !speaking ? 0.5 : 0; }
export const isSpeaking = () => speaking > 0;

/** Must run inside a user gesture (first tap). Safe to call many times. */
export function unlock() {
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
  if (!ctx) {
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) return null;
    ctx = new AC({ latencyHint: 'interactive' });
    master = ctx.createGain(); master.gain.value = 1; master.connect(ctx.destination);
    const comp = ctx.createDynamicsCompressor(); Object.assign(comp, {}); comp.threshold.value = -20; comp.knee.value = 8; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.2;
    const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -1.5; limit.knee.value = 0; limit.ratio.value = 20; limit.attack.value = 0.001; limit.release.value = 0.08;
    voiceIn = ctx.createGain(); voiceIn.gain.value = 2.0; // +6 dB make-up after normalisation; compressor + limiter keep it clean
    voiceIn.connect(comp).connect(limit).connect(master);
    musicBus = ctx.createGain(); musicBus.gain.value = musicOn ? 0.5 : 0; musicBus.connect(master);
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
  buffers.set(text, p); return p;
}
/** Preloads the clips of upcoming items so listening questions start instantly. */
export function preload(texts) { if (ctx) texts.forEach(t => getSpeechClip(t, 'en-US') && load(t)); }
const duck = on => { if (!musicBus) return; musicBus.gain.cancelScheduledValues(ctx.currentTime); musicBus.gain.setTargetAtTime(on || !musicOn ? 0 : 0.5, ctx.currentTime, 0.03); };

/** Speaks `text` (voice has priority over music and sfx). Resolves {ok, via:'clip'|'browser'|'none'}. */
export async function say(text, { rate = 1 } = {}) {
  if (!voiceOn) return { ok: false, via: 'off' };
  unlock();
  const clip = getSpeechClip(text, 'en-US') ? await load(text) : null;
  speaking++; duck(true);
  const done = () => { speaking = Math.max(0, speaking - 1); if (!speaking) duck(false); };
  if (clip && ctx) return new Promise(res => {
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = clip.buf; s.playbackRate.value = rate; g.gain.value = clip.norm;
    s.connect(g).connect(voiceIn); s.onended = () => { done(); res({ ok: true, via: 'clip' }); }; s.start();
  });
  const synth = globalThis.speechSynthesis;
  if (!synth || !globalThis.SpeechSynthesisUtterance) { done(); return { ok: false, via: 'none' }; }
  return new Promise(res => {
    try { synth.cancel(); } catch {}
    const u = new SpeechSynthesisUtterance(text); u.lang = 'en-US'; u.rate = 0.9 * rate; u.volume = 1;
    const v = synth.getVoices().filter(x => /^en[-_]US$/i.test(x.lang)); u.voice = v.find(x => /premium|enhanced|natural|samantha/i.test(x.name)) || v[0] || null;
    const end = ok => { clearTimeout(t); done(); res({ ok, via: 'browser' }); };
    const t = setTimeout(() => end(false), Math.max(4000, text.length * 160));
    u.onend = () => end(true); u.onerror = () => end(false); synth.speak(u);
  });
}

const urlBuffers = new Map();
/** Plays an arbitrary clip URL (KELO Audio Library) through the same voice bus as say(). Resolves {ok, via}. */
export async function playClipUrl(url) {
  if (!voiceOn || !url) return { ok: false, via: 'off' };
  unlock(); if (!ctx) return { ok: false, via: 'none' };
  if (!urlBuffers.has(url)) {
    urlBuffers.set(url, fetch(url).then(r => r.arrayBuffer()).then(a => new Promise((ok, no) => ctx.decodeAudioData(a, ok, no))).then(buf => {
      let peak = 0; const d = buf.getChannelData(0); for (let i = 0; i < d.length; i += 2) { const v = Math.abs(d[i]); if (v > peak) peak = v; }
      return { buf, norm: Math.min(4, 0.89 / Math.max(peak, 0.05)) };
    }).catch(() => null));
  }
  const clip = await urlBuffers.get(url);
  if (!clip) return { ok: false, via: 'none' };
  speaking++; duck(true);
  return new Promise(res => {
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = clip.buf; g.gain.value = clip.norm;
    s.connect(g).connect(voiceIn); s.onended = () => { speaking = Math.max(0, speaking - 1); if (!speaking) duck(false); res({ ok: true, via: 'library' }); }; s.start();
  });
}

/** Browser-voice fallback in a specific language ('en' delegates to say(), which prefers pre-generated clips). */
export async function sayIn(text, lang = 'en') {
  if (lang === 'en') return say(text);
  if (!voiceOn) return { ok: false, via: 'off' };
  unlock(); speaking++; duck(true);
  const done = () => { speaking = Math.max(0, speaking - 1); if (!speaking) duck(false); };
  const synth = globalThis.speechSynthesis;
  if (!synth || !globalThis.SpeechSynthesisUtterance) { done(); return { ok: false, via: 'none' }; }
  return new Promise(res => {
    try { synth.cancel(); } catch {}
    const u = new SpeechSynthesisUtterance(text); u.lang = 'es-ES'; u.rate = 0.95; u.volume = 1;
    const v = synth.getVoices().filter(x => /^es([-_]|$)/i.test(x.lang)); u.voice = v.find(x => /premium|enhanced|natural|mónica|monica|paulina/i.test(x.name)) || v[0] || null;
    const end = ok => { clearTimeout(t); done(); res({ ok, via: 'browser' }); };
    const t = setTimeout(() => end(false), Math.max(4000, text.length * 170));
    u.onend = () => end(true); u.onerror = () => end(false); synth.speak(u);
  });
}

/**
 * LECTURA ACTIVA AL ACIERTO (reading.mjs decide texto/idioma/URL): library
 * clip if present, TTS fallback in the right language otherwise.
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
export function play(event, data = {}) {
  if (!soundOn || !ctx || speaking) return;
  switch (event) {
    case 'correct': { const k = Math.min(PENTA.length - 1, (data.combo || 1) - 1); note(PENTA[k], { dur: 0.16, vol: 0.22 }); note(PENTA[k] * 2, { dur: 0.1, vol: 0.06, type: 'sine', when: 0.02 }); break; } // Candy-Crush-style rising pitch per combo
    case 'wrong': academySfx('kelo.sfx.wrong'); break;
    case 'combo': [0, 2, 4, 7].forEach((s, i) => note(PENTA[Math.min(9, s + (data.fire || 0))], { dur: 0.18, vol: 0.16, when: i * 0.06 })); break;
    case 'recovered': note(392, { dur: 0.12, vol: 0.18, type: 'square' }); note(784, { dur: 0.3, vol: 0.14, when: 0.08, slide: 1.5 }); break;
    case 'supernova': for (let i = 0; i < 8; i++) note(PENTA[i], { dur: 0.22, vol: 0.12, when: i * 0.045 }); note(60, { dur: 0.5, vol: 0.3, type: 'sine', slide: 0.5 }); break;
    case 'boss': note(80, { dur: 0.35, vol: 0.35, type: 'sawtooth', slide: 0.5 }); break;
    case 'mastery': [0, 4, 7, 9].forEach((s, i) => note(PENTA[s], { dur: 0.4, vol: 0.12, type: 'sine', when: i * 0.09 })); break;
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
