// KeloLingo sounds. Real files come from the visual engine (@kelo/visual audio.js: Kenney Interface Sounds, CC0),
// lazy-loaded on first play. Upstream correct.wav / incorrect.wav / finish.mp3 stay in quarantine/visual (per-file
// licence unknown: Freesound / ElevenLabs). If a file cannot play, the synthesised notes of getSoundEffect() are the fallback.
import { getSoundEffect } from '../shared/kelo-visual/src/theme.js';
import { playSound } from '../shared/kelo-visual/src/audio.js';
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
  const synth = id => { const fx = getSoundEffect(id); return tones(win, fx.notes, fx.type); };
  /** Plays the engine file; on failure falls back to the synthesised tone (or nothing for UI ticks). */
  const play = (audioId, fallbackId) => {
    if (muted() || !win) return false;
    playSound(audioId, { win }).then(ok => { if (!ok && fallbackId) synth(fallbackId); });
    return true;
  };
  return {
    correct: () => play('kelo.sfx.correct', 'lingo.sfx.correct'),
    wrong: () => play('kelo.sfx.wrong', 'lingo.sfx.wrong'),
    finish: () => play('kelo.sfx.finish', 'lingo.sfx.finish'),
    heartLost: () => play('kelo.sfx.heart-lost', 'lingo.sfx.wrong'),
    tap: () => play('kelo.sfx.tap', null),
    speak(text, lang = 'en-US') {
      if (muted() || !win?.speechSynthesis || !win.SpeechSynthesisUtterance) return false;
      try { win.speechSynthesis.cancel(); const u = new win.SpeechSynthesisUtterance(text); u.lang = lang; u.rate = 0.85; win.speechSynthesis.speak(u); return true; } catch { return false; }
    },
  };
}
