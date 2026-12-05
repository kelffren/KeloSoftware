// Academy sound effects through the visual engine. correct, wrong and finish use the original Lingo files
// (MIT, owner-approved 2026-12-05); Kenney CC0 and then a synthesised tone are the fallback.
// Shares KeloLingo's mute switch (kelo-lingo-v2.muted). Sounds load on first play.
import { playSound } from '../shared/kelo-visual/src/audio.js';
import { getSoundEffect } from '../shared/kelo-visual/src/theme.js';
const PRIMARY = { 'kelo.sfx.correct': 'lingo.sfx.correct', 'kelo.sfx.wrong': 'lingo.sfx.wrong', 'kelo.sfx.finish': 'lingo.sfx.finish' };
const FALLBACK = { 'kelo.sfx.correct': 'lingo.sfx.correct', 'kelo.sfx.wrong': 'lingo.sfx.wrong', 'kelo.sfx.finish': 'lingo.sfx.finish' };
export function isMuted(storage = globalThis.localStorage) { try { return JSON.parse(storage.getItem('kelo-lingo-v2') || '{}').muted === true; } catch { return false; } }
let ctx;
function tone(win, id) {
  try {
    const fx = getSoundEffect(id); ctx ??= new (win.AudioContext || win.webkitAudioContext)();
    let t = ctx.currentTime + 0.01;
    for (const [f, d, g = 0.1] of fx.notes) { const o = ctx.createOscillator(), v = ctx.createGain(); o.type = fx.type; o.frequency.value = f; v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(v).connect(ctx.destination); o.start(t); o.stop(t + d + 0.02); t += d * 0.85; }
  } catch {}
}
export function sfx(id, { win = globalThis.window, storage } = {}) {
  if (!win || isMuted(storage ?? win.localStorage)) return false;
  const primary = PRIMARY[id] || id, fallback = PRIMARY[id] ? id : undefined;
  playSound(primary, { win, fallback }).then(ok => { if (!ok && FALLBACK[id]) tone(win, FALLBACK[id]); });
  return true;
}
