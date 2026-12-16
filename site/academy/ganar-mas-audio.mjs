// El curso carga solo el índice. Cada MP3 se solicita al tocar, sin esperar otra petición.
import { getSpeechUrl } from '../shared/kelo-visual/src/speech.js';
import clips from './ganar-mas-clips.mjs?v=1';
import { createSounds } from '../lingo/sounds.mjs?v=pack-12';

const win = globalThis.window;
let player, current, serial = 0, combo = 0, quietUntil = 0;
// Ciclo 56. Precargar voces y separar cancel() del siguiente speak() en iPhone.
let voices = [], cancelledAt = 0;
function refreshVoices() {
  try { voices = win.speechSynthesis.getVoices(); } catch {}
}
refreshVoices();
try { win.speechSynthesis.addEventListener('voiceschanged', refreshVoices); } catch {}
let soundOn = true;
try { soundOn = win.localStorage.getItem('kelo-ganar-mas-cine-sound') !== 'off'; } catch {}
// Mezclas propias de Academy. El resto del pack y el respaldo quedan compartidos.
async function effectFile(url) {
  const match = /\/((?:correct_[0-4]|wrong)\.(?:ogg|m4a))\?/.exec(url);
  if (match) {
    try {
      const response = await win.fetch(new URL('./assets/sfx/' + match[1], import.meta.url));
      if (response.ok) return response;
    } catch {}
  }
  return win.fetch(url);
}
const sounds = createSounds(win, { muted: () => !soundOn, fetchImpl: effectFile });
export function setEffects(enabled) {
  soundOn = enabled;
  if (!enabled) { quietUntil = 0; sounds.stop(); }
}
export function warmEffects() {
  if (soundOn) sounds.preload();
  combo = 0;
}
export function sfx(id) {
  if (!soundOn) return;
  const name = id.replace('kelo.sfx.', '');
  if (name === 'correct') sounds.correct(combo++);
  else {
    if (name === 'wrong' || name === 'finish') combo = 0;
    sounds[name]?.();
  }
  if (['correct','wrong','finish','levelUp'].includes(name))
    quietUntil = Date.now() + (name === 'finish' || name === 'levelUp' ? 1050 : 440);
}
export const clipFor = (text, lang = 'en') =>
  clips[lang + ':' + String(text).trim().replace(/[’]/g, "'").replace(/\s+/g, ' ')];
export function stopCourseVoice(owner) {
  if (owner && current?.owner !== owner) return;
  serial++;
  current?.finish(false);
  try { player?.pause(); } catch {}
  if (player) player.hidden = true;
}
export function leaveCourseAudio() {
  stopCourseVoice();
  sounds.stop();
  quietUntil = 0;
  player?.remove();
  player = null;
}
export function prepareMic() {
  stopCourseVoice();
  sounds.stop();
  try { if (win.navigator.audioSession) win.navigator.audioSession.type = 'auto'; } catch {}
}
function notice(message) {
  const status = win.document.querySelector('.gme-audio-status, .gm-audio-status');
  if (status) {
    status.textContent = message;
    status.classList.toggle('gm-voice-note', !!message);
    if (message) setTimeout(() => {
      if (status.textContent === message) { status.textContent = ''; status.classList.remove('gm-voice-note'); }
    }, 5000);
  }
}

// La promesa termina al acabar la frase, para no superponer las líneas de la escena.
export async function courseVoice(text, { lang = 'en', rate = 1, owner = 'phrase', host, onPlaying, automatic = false } = {}) {
  if (!win || !text) return false;
  stopCourseVoice();
  const id = serial;
  current = { owner, finish: () => { current = null; } };
  const delay = quietUntil - Date.now();
  if (automatic && delay > 0) await new Promise(resolve => setTimeout(resolve, delay));
  if (serial !== id) return false;
  const path = clipFor(text, lang) || getSpeechUrl(text, lang === 'en' ? 'en-US' : 'es-MX');
  try {
    if (win.navigator.audioSession) win.navigator.audioSession.type = 'playback';
  } catch {}
  notice('');
  return new Promise(resolve => {
    let timer, done = false, utterance;
    const finish = (ok, failed = false) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (player) {
        player.onended = player.onerror = player.onplaying = player.onpause = null;
        if (!ok) player.pause();
      }
      if (utterance && !ok) try { win.speechSynthesis.cancel(); cancelledAt = Date.now(); } catch {}
      current = null;
      onPlaying?.(false);
      if (failed) {
        if (player) player.hidden = true;
        notice('Tu teléfono no dio voz. Sube el volumen multimedia y toca de nuevo para escuchar.');
      }
      resolve(ok);
    };
    current = { owner, finish };
    const fail = () => finish(false, true);
    // Solo para personalizaciones, archivos ausentes o errores del reproductor.
    function device() {
      if (done || utterance) return;
      clearTimeout(timer);
      if (player) {
        player.onerror = player.onended = player.onplaying = player.onpause = null;
        player.pause();
        player.hidden = true;
      }
      try {
        const ss = win.speechSynthesis;
        if (!ss || !win.SpeechSynthesisUtterance) return fail();
        utterance = new win.SpeechSynthesisUtterance(text);
        utterance.lang = lang === 'en' ? 'en-US' : 'es-MX';
        utterance.rate = rate;
        if (!voices.length) refreshVoices();
        const voice = voices.find(v => v.lang === utterance.lang) || voices.find(v => v.lang.startsWith(lang));
        if (voice) utterance.voice = voice;
        utterance.onstart = () => { if (!done) onPlaying?.(true); };
        utterance.onend = () => finish(true);
        utterance.onerror = fail;
        timer = setTimeout(fail, Math.max(6500, text.length * 180 / rate));
        const go = () => {
          if (done || serial !== id) return;
          try { ss.resume?.(); ss.speak(utterance); } catch { fail(); }
        };
        const wait = cancelledAt + 90 - Date.now();
        if (wait > 0) setTimeout(go, wait); else go();
      } catch { fail(); }
    }
    if (!path) return device();
    try {
      player ??= new win.Audio();
      const parent = host || win.document.body;
      if (player.parentElement !== parent) parent.append(player);
      player.hidden = !host;
      player.controls = !!host;
      player.style.cssText = 'width:100%;max-width:100%;height:42px';
      player.setAttribute('aria-label', 'Reproductor de la lección');
      player.src = new URL(path, import.meta.url).href;
      player.muted = false;
      player.defaultPlaybackRate = player.playbackRate = rate;
      player.onended = () => finish(true);
      player.onpause = () => { if (player.paused) onPlaying?.(false); };
      player.onplaying = () => {
        clearTimeout(timer);
        onPlaying?.(true);
        if (!host) timer = setTimeout(fail, 4000 + (player.duration || 25) * 1000 / rate);
      };
      player.onerror = device;
      timer = setTimeout(device, 5000);
      player.play()?.catch(device);
    } catch { device(); }
  });
}
