// KELO Time Rush · Sound Pack + Adaptive Music (AV polish layer).
// Built ON the central Sound Engine (audio.mjs): it borrows the ONE shared
// Web Audio graph via audio.graph() — same sfxBus / musicBus, same limiter,
// same voice ducking (musicBus is ducked to 0 while the voice speaks, so
// every layer here respects it automatically). No parallel AudioContext,
// no audio files, no AI credits: the whole family is procedural synthesis.
//
// Sound family identity (one family, every event distinguishable):
// warm percussion (filtered noise thump) + bells (sine + inharmonic partial)
// + metal (short square ticks) + electronic (soft saw/sine sweeps), all
// voiced from the KELO pentatonic motif C–E–G–A (same family as Word Rush).
// Anti-monotony jitter (detune/duration/gain) follows the kelo-sound pattern.
//
// Quick start:
//   import * as sp from './soundpack.mjs';
//   sp.play('correct', { fire: 2, streak: 5 });  // one-shot event
//   sp.music.setScene('play'); sp.music.setFire(3); sp.music.setTension(true);
// Tests: node --check soundpack.mjs; audible check in the local preview
// (gear panel → volume sliders; events fire while playing a classic game).
import { graph, soundEnabled } from './audio.mjs';

const MOTIF = [523.25, 659.25, 783.99, 880.0, 1046.5]; // C5 E5 G5 A5 C6
const jit = (v, amt) => v * (1 + (Math.random() * 2 - 1) * amt);
let noiseBuf = null;

function noise(ctx) {
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return noiseBuf;
}
/** Bell/marimba voice: fundamental + quiet 4x harmonic, fast exponential decay. */
function bell(g, freq, { when = 0, dur = 0.18, vol = 0.16, bus } = {}) {
  const { ctx } = g, t = ctx.currentTime + when;
  const o = ctx.createOscillator(), o2 = ctx.createOscillator(), gn = ctx.createGain(), g2 = ctx.createGain();
  o.type = 'sine'; o.frequency.value = freq; o.detune.value = Math.random() * 24 - 12;
  o2.type = 'sine'; o2.frequency.value = freq * 4; o2.detune.value = o.detune.value; g2.gain.value = 0.16;
  gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(jit(vol, 0.1), t + 0.008);
  gn.gain.exponentialRampToValueAtTime(0.0001, t + jit(dur, 0.12));
  o.connect(gn); o2.connect(g2); g2.connect(gn); gn.connect(bus || g.sfxBus);
  o.start(t); o2.start(t); o.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
}
/** Metal tick: very short square blip (UI metal family). */
function metal(g, freq, { when = 0, dur = 0.045, vol = 0.07 } = {}) {
  const { ctx } = g, t = ctx.currentTime + when;
  const o = ctx.createOscillator(), gn = ctx.createGain();
  o.type = 'square'; o.frequency.value = freq;
  gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(vol, t + 0.004);
  gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(gn).connect(g.sfxBus); o.start(t); o.stop(t + dur + 0.02);
}
/** Warm percussion: band-passed noise thump (wood/skin family). */
function perc(g, { when = 0, dur = 0.12, vol = 0.2, freq = 900, q = 1.1 } = {}) {
  const { ctx } = g, t = ctx.currentTime + when;
  const s = ctx.createBufferSource(); s.buffer = noise(ctx);
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  const gn = ctx.createGain();
  gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(vol, t + 0.006);
  gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(gn).connect(g.sfxBus); s.start(t); s.stop(t + dur + 0.02);
}
/** Electronic sweep (rises for gains/records, falls for the clock tension). */
function sweep(g, f1, f2, { when = 0, dur = 0.3, vol = 0.08, type = 'sine', bus } = {}) {
  const { ctx } = g, t = ctx.currentTime + when;
  const o = ctx.createOscillator(), gn = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t + dur);
  gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(gn).connect(bus || g.sfxBus); o.start(t); o.stop(t + dur + 0.02);
}

/** One-shot Sound Pack events. Every event is distinguishable, one family. */
export function play(event, data = {}) {
  const g = graph(); if (!g || !soundEnabled()) return;
  const fire = Math.max(0, Math.min(5, data.fire || 0));
  switch (event) {
    case 'nav': metal(g, 1250, { vol: 0.045 }); break; // navigation: soft metal tap
    case 'select': bell(g, 587.33, { dur: 0.09, vol: 0.1 }); metal(g, 1760, { when: 0.015, vol: 0.04 }); break;
    case 'start': perc(g, { vol: 0.22, freq: 700 }); bell(g, MOTIF[0], { when: 0.02, dur: 0.16, vol: 0.15 }); bell(g, MOTIF[2], { when: 0.09, dur: 0.2, vol: 0.15 }); break;
    case 'countdown': metal(g, 950, { dur: 0.06, vol: 0.1 }); bell(g, 440, { dur: 0.1, vol: 0.08 }); break; // 3·2·1 ticks
    case 'go': perc(g, { vol: 0.26, freq: 800 }); bell(g, MOTIF[3], { dur: 0.26, vol: 0.18 }); sweep(g, 500, 1500, { dur: 0.22, vol: 0.05 }); break;
    case 'correct': { // rises with streak AND fire level (fire adds a metal spark layer)
      const base = MOTIF[Math.min(4, 1 + Math.floor((data.streak || 1) / 3))];
      bell(g, base, { dur: 0.16, vol: 0.2 }); bell(g, base * 1.5, { when: 0.045, dur: 0.13, vol: 0.11 });
      if (fire >= 2) metal(g, 2100 + fire * 220, { when: 0.03, vol: 0.05 });
      if (fire >= 4) sweep(g, 900, 2400, { dur: 0.16, vol: 0.04 });
      break; }
    case 'wrong': bell(g, 311.13, { dur: 0.17, vol: 0.11 }); bell(g, 369.99, { when: 0.07, dur: 0.22, vol: 0.09 }); break; // soft, invites — never punishing
    case 'timeGain': sweep(g, 620, 1560, { dur: 0.24, vol: 0.09 }); bell(g, MOTIF[4], { when: 0.1, dur: 0.2, vol: 0.1 }); break; // energy flies to the clock
    case 'combo': [0, 1, 2, 3].forEach((s, i) => bell(g, MOTIF[Math.min(4, s + Math.min(2, fire))], { when: i * 0.055, dur: 0.17, vol: 0.15 }));
      if (fire >= 3) perc(g, { when: 0.05, vol: 0.16, freq: 500 + fire * 160 });
      if (fire >= 5) sweep(g, 700, 2600, { when: 0.08, dur: 0.3, vol: 0.06 }); break; // blue-electric lift at level 5
    case 'record': [783.99, 987.77, 1174.66, 1567.98, 2093].forEach((f, i) => bell(g, f, { when: i * 0.06, dur: 0.26, vol: 0.14 })); perc(g, { when: 0.02, vol: 0.18, freq: 650 }); break;
    case 'victory': MOTIF.concat([1046.5, 1318.51]).forEach((f, i) => bell(g, f, { when: i * 0.055, dur: 0.24, vol: 0.15 })); sweep(g, 500, 1500, { when: 0.05, dur: 0.4, vol: 0.045 }); break;
    case 'defeat': [392, 329.63, 261.63].forEach((f, i) => bell(g, f, { when: i * 0.11, dur: 0.24, vol: 0.1 })); break; // gentle close, no shame
    case 'reward': [440, 493.88, 587.33].forEach((f, i) => bell(g, f, { when: i * 0.085, dur: 0.13, vol: 0.11 }));
      MOTIF.forEach((f, i) => bell(g, f, { when: 0.4 + i * 0.07, dur: 0.22, vol: 0.15 })); bell(g, 1046.5, { when: 0.72, dur: 0.38, vol: 0.12 }); break; // chest-style anticipation → payoff
    case 'mastery': [0, 2, 3, 4].forEach((s, i) => bell(g, MOTIF[s], { when: i * 0.09, dur: 0.38, vol: 0.12 })); break; // word mastered: calm gold
    case 'tick': metal(g, 980, { dur: 0.04, vol: 0.075 }); break; // last-seconds clock tick
  }
}

// --- Adaptive modular music -------------------------------------------------
// Layers over the engine's existing rhythm loop (audio.music): a soft chord
// pad is the base; scene/fire/tension add or remove layers with crossfades
// (every note has its own attack/release envelope on musicBus, and the bus
// itself is ducked by the voice and capped by the engine limiter).
const CHORDS = [[261.63, 329.63, 392.0], [220.0, 261.63, 329.63], [174.61, 220.0, 261.63], [196.0, 246.94, 293.66]]; // C Am F G
let scene = 'off', fireLevel = 0, tension = false, musicWanted = true, timer = 0, stepN = 0;
function padNote(g, freq, dur, vol) {
  const { ctx } = g, t = ctx.currentTime;
  const o = ctx.createOscillator(), gn = ctx.createGain();
  o.type = 'triangle'; o.frequency.value = freq;
  gn.gain.setValueAtTime(0.0001, t); gn.gain.linearRampToValueAtTime(vol, t + 0.35);
  gn.gain.setValueAtTime(vol, t + Math.max(0.36, dur - 0.4)); gn.gain.linearRampToValueAtTime(0.0001, t + dur);
  o.connect(gn).connect(g.musicBus); o.start(t); o.stop(t + dur + 0.05);
}
function step() {
  timer = 0;
  const g = graph();
  if (scene === 'off' || !musicWanted) return;
  if (!g) { timer = setTimeout(step, 800); return; } // context not unlocked yet: retry quietly, no polling storm
  const chord = CHORDS[stepN % CHORDS.length];
  if (scene === 'menu' || scene === 'play') chord.forEach(f => padNote(g, f, 2.5, scene === 'menu' ? 0.028 : 0.034));
  if (scene === 'play') {
    if (fireLevel >= 2) { const f = chord[stepN % 3] * 2; bell(g, f, { dur: 0.3, vol: 0.035, bus: g.musicBus }); bell(g, f * 1.5, { when: 0.3, dur: 0.3, vol: 0.025, bus: g.musicBus }); } // combo arp layer
    if (fireLevel >= 4) { percHat(g, 0); percHat(g, 0.6); percHat(g, 1.2); percHat(g, 1.8); } // extra rhythm layer
    if (tension) { padNote(g, 110, 0.5, 0.06); padNote(g, 110, 0.5, 0.05); metal(g, 1180, { dur: 0.03, vol: 0.03 }); } // low pulse under the pad
  }
  stepN++;
  timer = setTimeout(step, 2400);
}
function percHat(g, when) { // closed hat from the same noise family, on the music bus
  const { ctx } = g, t = ctx.currentTime + when;
  const s = ctx.createBufferSource(); s.buffer = noise(ctx);
  const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 6500;
  const gn = ctx.createGain();
  gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(0.016, t + 0.004);
  gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
  s.connect(f).connect(gn).connect(g.musicBus); s.start(t); s.stop(t + 0.08);
}
export const music = {
  /** Scenes: 'menu' (contained) → 'anticipation' (one rising figure, then 'play') → 'play' (rhythm + layers) → 'win' (resolution, then menu). */
  setScene(next) {
    if (next === scene && next !== 'anticipation') return;
    if (next === 'anticipation') { const g = graph(); if (g && soundEnabled()) [0, 1, 2].forEach((s, i) => bell(g, MOTIF[s] * 0.5, { when: i * 0.09, dur: 0.2, vol: 0.07, bus: g.musicBus })); scene = 'play'; }
    else scene = next;
    if (next === 'win') { play('victory'); scene = 'menu'; }
    clearTimeout(timer); timer = 0; stepN = 0;
    if (scene !== 'off') step();
  },
  setFire(f) { fireLevel = Math.max(0, Math.min(5, f || 0)); },
  setTension(on) { tension = !!on; },
  setEnabled(on) { musicWanted = !!on; if (!musicWanted) { clearTimeout(timer); timer = 0; } else if (scene !== 'off' && !timer) step(); },
  get scene() { return scene; },
};
