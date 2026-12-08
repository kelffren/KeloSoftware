// KELO Landing Engine · one audio channel for the whole page (no overlapping clips). Uses the pre-generated, validated
// gTTS clips of kelo-visual (same files as the Academy lessons); the browser voice is only a fallback when no clip exists.
import { getSpeechClip, getSpeechUrl } from '../../shared/kelo-visual/src/speech.js';

let audio = null, current = null;
export function stop() { if (audio) { audio.pause(); audio.onended = null; } try { globalThis.speechSynthesis?.cancel(); } catch {} const c = current; current = null; c?.done?.(); }
export const playing = () => current?.key || null;
/** Plays `text`; resolves when it ends or is stopped. rate 0.7 = «Lenta». */
export function say(text, { lang = 'en-US', rate = 1, key = text, onEnd } = {}) {
  stop();
  return new Promise(resolve => {
    const done = () => { if (current?.key === key) current = null; onEnd?.(); resolve(); };
    current = { key, done };
    if (getSpeechClip(text, lang)) {
      audio ||= new Audio();
      audio.src = getSpeechUrl(text, lang); audio.playbackRate = rate; audio.preservesPitch = true;
      audio.onended = done; audio.onerror = done;
      audio.play().catch(done);
      return;
    }
    const synth = globalThis.speechSynthesis;
    if (!synth || !globalThis.SpeechSynthesisUtterance) { done(); return; }
    const u = new SpeechSynthesisUtterance(text); u.lang = lang; u.rate = rate; u.onend = done; u.onerror = done; synth.speak(u);
  });
}
export const hasClip = (text, lang = 'en-US') => !!getSpeechClip(text, lang);
