// KeloLingo sounds. The reference's correct.wav / incorrect.wav / finish.mp3 and voice mp3s were not imported
// (unreviewed rights), so cues are synthesised with Web Audio and words are spoken with the browser's speech synthesis.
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
    correct: () => play([[660, 0.12], [990, 0.22]]),
    wrong: () => play([[220, 0.18, 0.1], [180, 0.26, 0.1]], 'triangle'),
    finish: () => play([[523, 0.14], [659, 0.14], [784, 0.14], [1047, 0.4]]),
    speak(text, lang = 'en-US') {
      if (muted() || !win?.speechSynthesis || !win.SpeechSynthesisUtterance) return false;
      try { win.speechSynthesis.cancel(); const u = new win.SpeechSynthesisUtterance(text); u.lang = lang; u.rate = 0.85; win.speechSynthesis.speak(u); return true; } catch { return false; }
    },
  };
}
