// KeloLingo sounds. Upstream correct.wav / incorrect.wav / finish.mp3 stay out of the repo:
// the visual engine marks them audio-license-unknown (Freesound / ElevenLabs, not the MIT of the code).
// The notes below come from getSoundEffect(), an original synthesised substitute.
import { getSoundEffect } from '../shared/kelo-visual/src/theme.js';
let ctx = null;
const audio = win => { try { ctx ??= new (win.AudioContext || win.webkitAudioContext)(); return ctx; } catch { return null; } };
function tones(win, notes, type = 'sine') {
  const ac = audio(win); if (!ac) return false;
  try { if (ac.state === 'suspended') ac.resume(); } catch {}
  let t = ac.currentTime + 0.01;
  for (const [freq, dur, gain = 0.12] of notes) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = freq; g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur + 0.02); t += dur * 0.85;
  }
  return true;
}
export function createSounds(win = globalThis.window, { muted = () => false } = {}) {
  const play = (notes, type) => (!muted() && win ? tones(win, notes, type) : false);
  return {
    correct: () => play(getSoundEffect('lingo.sfx.correct').notes, getSoundEffect('lingo.sfx.correct').type),
    wrong: () => play(getSoundEffect('lingo.sfx.wrong').notes, getSoundEffect('lingo.sfx.wrong').type),
    finish: () => play(getSoundEffect('lingo.sfx.finish').notes, getSoundEffect('lingo.sfx.finish').type),
    speak(text, lang = 'en-US') {
      if (muted() || !win?.speechSynthesis || !win.SpeechSynthesisUtterance) return false;
      try { win.speechSynthesis.cancel(); const u = new win.SpeechSynthesisUtterance(text); u.lang = lang; u.rate = 0.85; win.speechSynthesis.speak(u); return true; } catch { return false; }
    },
  };
}
