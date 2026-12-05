// KeloLingo sounds. Defaults for correct, wrong and finish are the original Lingo files
// (sanidhyy/duolingo-clone, MIT; owner-approved 2026-12-05). Kenney CC0 covers heart-lost and tap,
// and is the fallback if a Lingo file cannot play. After that, synthesised tones from getSoundEffect().
// Character cards play the original es_*.mp3 clips; everything else uses the browser voice.
import { getSoundEffect } from '../shared/kelo-visual/src/theme.js';
import { playSound, VOICES } from '../shared/kelo-visual/src/audio.js';
import { playSpeech, unlockAudio } from '../shared/kelo-visual/src/speech.js';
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
  if (win?.document) {
    const once = () => unlockAudio(win);
    for (const ev of ['pointerdown', 'touchstart', 'click', 'keydown']) win.document.addEventListener(ev, once, { once: true, capture: true });
  }
  const synth = id => { const fx = getSoundEffect(id); return tones(win, fx.notes, fx.type); };
  const play = (audioId, fallbackAudioId, fallbackSynthId) => {
    if (muted() || !win) return false;
    playSound(audioId, { win, fallback: fallbackAudioId }).then(ok => { if (!ok && fallbackSynthId) synth(fallbackSynthId); });
    return true;
  };
  const characters = new Set(VOICES);
  return {
    correct: () => play('lingo.sfx.correct', 'kelo.sfx.correct', 'lingo.sfx.correct'),
    wrong: () => play('lingo.sfx.wrong', 'kelo.sfx.wrong', 'lingo.sfx.wrong'),
    finish: () => play('lingo.sfx.finish', 'kelo.sfx.finish', 'lingo.sfx.finish'),
    heartLost: () => play('kelo.sfx.heart-lost', null, 'lingo.sfx.wrong'),
    tap: () => play('kelo.sfx.tap', null, null),
    /** Character clip when `image` is man/woman/boy/girl/robot/zombie; otherwise the browser voice. */
    speak(text, lang = 'en-US', image) {
      if (muted() || !win) return false;
      unlockAudio(win);
      if (image && characters.has(image)) return play('lingo.voice.' + image, null, null);
      playSpeech(text, lang, { win }).then(ok => {
        if (ok || !win.speechSynthesis || !win.SpeechSynthesisUtterance) return;
        try { win.speechSynthesis.cancel(); const u = new win.SpeechSynthesisUtterance(text); u.lang = lang; u.rate = 0.85; win.speechSynthesis.speak(u); } catch {}
      });
      return true;
    },
  };
}
