import missionClips from './misiones-clips.mjs';
// El curso carga solo el índice. Cada MP3 se solicita al tocar, sin esperar otra petición.
import { getSpeechUrl } from '../shared/kelo-visual/src/speech.js';
import clips from './ganar-mas-clips.mjs?v=1';
import clipsVoces from './ganar-mas-clips-voces.mjs?v=1';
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
// Madera: marimba y arpa grabadas de KELO. Los toques se mezclan por debajo de la voz.
let lastCue = '', cueNumber = 0;
const sounds = createSounds(win, {
  muted: () => !soundOn,
  volume: () => ['press', 'release', 'tap', 'tab', 'clickNav'].includes(lastCue) ? .42
    : lastCue === 'wrong' ? .72 : .92,
});
let fallbackCtx = null;
function synthChime(name, streakIdx = 0) {
  if (!soundOn || !win) return;
  try {
    const AC = win.AudioContext || win.webkitAudioContext;
    if (!AC) return;
    fallbackCtx ??= new AC();
    if (fallbackCtx.state === 'suspended') fallbackCtx.resume?.().catch?.(() => {});
    const vol = ['press', 'release', 'tap', 'tab', 'clickNav'].includes(name) ? 0.05 : name === 'wrong' ? 0.08 : 0.1;
    const step = Math.pow(2, [0, 2, 4, 5, 7][Math.min(Math.max(0, streakIdx), 4)] / 12);
    const notes =
      name === 'correct' ? [[523.25 * step, 0.075, 'triangle'], [659.25 * step, 0.11, 'sine']] :
      name === 'wrong' ? [[311.13, 0.08, 'sine'], [246.94, 0.13, 'sine']] :
      name === 'chest' ? [[523.25, 0.065, 'triangle'], [659.25, 0.065, 'triangle'], [783.99, 0.075, 'triangle'], [1046.5, 0.18, 'sine']] :
      name === 'shadow' ? [[587.33, 0.065, 'triangle'], [880.0, 0.12, 'sine']] :
      ['finish', 'levelUp', 'streak'].includes(name) ? [[523.25, 0.075, 'triangle'], [659.25, 0.075, 'triangle'], [783.99, 0.15, 'sine']] :
      name === 'release' || name === 'tokenRemove' ? [[360, 0.038, 'sine']] :
      [[520, 0.042, 'triangle']];
    let t = fallbackCtx.currentTime + 0.004;
    for (const [freq, dur, type] of notes) {
      const osc = fallbackCtx.createOscillator(), g = fallbackCtx.createGain();
      osc.type = type; osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g); g.connect(fallbackCtx.destination);
      osc.start(t); osc.stop(t + dur + 0.015);
      t += dur * 0.78;
    }
  } catch {}
}

// Un gesto, un sonido. Si el control ya dio una respuesta (p. ej. acierto),
// no se añade otro clic. Esperar al click evita sonar al desplazar en iOS.
export function wireCourseButtons(root) {
  let before;
  root.addEventListener('click', () => { before = cueNumber; }, true);
  root.addEventListener('click', event => {
    const button = event.target.closest?.('button,summary');
    if (!button || before !== cueNumber || button.disabled ||
        button.closest('.gm-narrator-controls,.gm30-rec,.gm-mute,.gme-mute,.gme-switch,.gm30-listen,.gm30-slow:not(.gm-blind-btn),.gm30-block,.gme-speak,.gme-narrate,.gme-outline-btn,.gme-part-row,.gm-obj,.gm-director')) return;
    sfx(button.matches('summary,.gm-blind-btn') ? 'release' : 'press');
  });
}

export function setEffects(enabled) {
  soundOn = enabled;
  if (!enabled) { quietUntil = 0; sounds.stop(); }
}
export function warmEffects() {
  if (soundOn) sounds.preload();
  combo = 0;
}
// Sonido por acción (kelo-sfx.mjs): un timbre propio por acción. Si el módulo nuevo
// está cargado, los efectos pasan por él; si no, sigue el sistema de marimba/arpa.
const KGM_SFX = { correct: 'acierto', wrong: 'fallo', streak: 'combo', chest: 'cofre', levelUp: 'nivel', finish: 'fin', unlock: 'desbloquear', buy: 'compra' };
let kgmSfxLoading = false;
function kgmSfxReady() {
  if (win?.kgmSfx) return true;
  if (!kgmSfxLoading && win) { kgmSfxLoading = true; import('./kelo-sfx.mjs?v=sonido-1').catch(() => {}); }
  return false;
}
export function sfx(id) {
  if (!soundOn) return;
  const name = id.replace('kelo.sfx.', '');
  if (kgmSfxReady()) {
    cueNumber++;
    lastCue = name;
    if (name === 'correct') combo++; else if (name === 'wrong' || name === 'finish') combo = 0;
    // Combo: a partir de 3 aciertos seguidos suena el timbre de combo.
    if (name === 'correct' && combo >= 3) { win.kgmSfx('combo'); }
    else win.kgmSfx(KGM_SFX[name] || (['press', 'release', 'tap', 'tab', 'clickNav', 'tokenPlace', 'tokenRemove', 'pop', 'gem', 'shadow', 'matchOk', 'modalClose', 'locked'].includes(name) ? 'tocar' : name));
    if (['correct','wrong','finish','levelUp','streak'].includes(name))
      quietUntil = Date.now() + (name === 'finish' || name === 'levelUp' ? 1050 : name === 'streak' ? 750 : 440);
    return;
  }
  cueNumber++;
  lastCue = name;
  const beforeLog = sounds.log.length;
  const idx = name === 'correct' ? combo++ : (name === 'streak' ? ++combo : (name === 'wrong' || name === 'finish' ? (combo = 0) : 0));
  if (name === 'correct') sounds.correct(idx);
  else sounds[name]?.();
  // Si el archivo de marimba/arpa aún está cargando (sin registro 'file' inmediato), sonar al instante con Web Audio.
  const entry = sounds.log.length > beforeLog ? sounds.log[sounds.log.length - 1] : null;
  if (!entry || entry.via !== 'file') synthChime(name, idx);
  if (['correct','wrong','finish','levelUp','streak'].includes(name))
    quietUntil = Date.now() + (name === 'finish' || name === 'levelUp' ? 1050 : name === 'streak' ? 750 : 440);
}
const normText = (text) => String(text).trim().replace(/[’]/g, "'").replace(/\s+/g, ' ');
/* Arreglo de voces mezcladas (2026-12-17): el índice genérico se grabó con UNA sola voz
 * de mujer para todos los personajes (Piper en_US-ljspeech + Aria de la biblioteca), así
 * que el vendedor joven sonaba «como la anciana» y el mentor sonaba a robot Piper, no a
 * la Voz 1. Ahora cada línea puede traer su personaje (speaker: 'hombre' | 'mujer' |
 * 'mujer-mayor' | 'kelffren') y el clip POR PERSONAJE de ganar-mas-clips-voces.mjs manda
 * sobre el genérico. Sin clip por personaje se usa el genérico de siempre (la migración
 * de clips va día a día; el Día 1, el reportado, ya está completo). */
export const clipFor = (text, lang = 'en', speaker) => {
  const key = normText(text);
  if (speaker) {
    const own = clipsVoces[lang + '@' + speaker + ':' + key];
    if (own) return own;
  }
  return clips[lang + ':' + key] || missionClips[lang + ':' + key];
};
function emitVoiceState(playing, speaker) {
  try {
    win?.dispatchEvent(new win.CustomEvent('kelo:voice-state', { detail: { playing: !!playing, speaker: speaker || '' } }));
  } catch {}
}
export function stopCourseVoice(owner) {
  if (owner && current?.owner !== owner) return;
  serial++;
  current?.finish(false);
  emitVoiceState(false, '');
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

/* Respaldo de voz del dispositivo SIN trampa silenciosa (2026-12-17): antes se tomaba la
 * PRIMERA voz del idioma en la lista del sistema — el orden cambia por teléfono y por eso
 * un personaje salía con la voz del otro. Ahora la elección es determinista: primero las
 * voces del idioma cuyo nombre coincide con el género del personaje (listas fijas en
 * orden), luego el idioma exacto y al final cualquier voz del idioma. El tono separa más:
 * el vendedor suena grave de hombre joven y Mrs. Johnson, mujer mayor pausada. */
const VOICE_NAMES = {
  hombre: ['aaron', 'david', 'daniel', 'george', 'arthur', 'ryan', 'christopher', 'guy', 'eric', 'fred'],
  mujer: ['samantha', 'zira', 'aria', 'victoria', 'karen', 'moira', 'tessa', 'fiona', 'ava', 'jenny'],
  'mujer-mayor': ['samantha', 'zira', 'aria', 'victoria', 'karen', 'moira', 'tessa', 'fiona', 'ava', 'jenny'],
  kelffren: ['jorge', 'pablo', 'diego', 'carlos', 'miguel', 'javier', 'alejandro', 'raúl', 'raul'],
};
const VOICE_PITCH = { hombre: 0.88, mujer: 1.05, 'mujer-mayor': 0.95, kelffren: 0.95 };
function deviceVoice(exactLang, lang, speaker) {
  const inLang = voices.filter(v => (v.lang || '').replace('_', '-').startsWith(lang));
  const names = VOICE_NAMES[speaker] || [];
  for (const n of names) {
    const hit = inLang.find(v => (v.name || '').toLowerCase().includes(n));
    if (hit) return hit;
  }
  return voices.find(v => v.lang === exactLang) || inLang[0] || null;
}

// La promesa termina al acabar la frase, para no superponer las líneas de la escena.
export async function courseVoice(text, { lang = 'en', rate = 1, owner = 'phrase', host, onPlaying, automatic = false, speaker } = {}) {
  if (!win || !text) return false;
  stopCourseVoice();
  const id = serial;
  current = { owner, finish: () => { current = null; } };
  const delay = quietUntil - Date.now();
  if (automatic && delay > 0) await new Promise(resolve => setTimeout(resolve, delay));
  if (serial !== id) return false;
  const path = clipFor(text, lang, speaker) || getSpeechUrl(text, lang === 'en' ? 'en-US' : 'es-MX');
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
      emitVoiceState(false, speaker);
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
        utterance.rate = speaker === 'mujer-mayor' ? rate * 0.94 : rate;
        if (!voices.length) refreshVoices();
        const voice = deviceVoice(utterance.lang, lang, speaker);
        if (voice) utterance.voice = voice;
        utterance.pitch = VOICE_PITCH[speaker] ?? 1;
        utterance.onstart = () => { if (!done) { onPlaying?.(true); emitVoiceState(true, speaker); } };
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
      /* PRO v2 (fundador 2026-12-27): el audio de la lección NUNCA muestra el
       * reproductor nativo gris del sistema, ni siquiera cuando un módulo pasa
       * host: el elemento vive oculto y mandan los botones propios de KELO
       * (Escuchar / Más lento / Oír explicación). La lógica de reproducción
       * (onplaying/onended/fail) no cambia. */
      player.hidden = true;
      player.controls = false;
      player.style.cssText = 'display:none';
      player.setAttribute('aria-label', 'Reproductor de la lección');
      player.src = new URL(path, import.meta.url).href;
      player.muted = false;
      player.defaultPlaybackRate = player.playbackRate = rate;
      player.onended = () => finish(true);
      player.onpause = () => { if (player.paused) { onPlaying?.(false); emitVoiceState(false, speaker); } };
      player.onplaying = () => {
        clearTimeout(timer);
        onPlaying?.(true);
        emitVoiceState(true, speaker);
        if (!host) timer = setTimeout(fail, 4000 + (player.duration || 25) * 1000 / rate);
      };
      player.onerror = device;
      timer = setTimeout(device, 5000);
      player.play()?.catch(device);
    } catch { device(); }
  });
}
