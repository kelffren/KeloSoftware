// Las rutas del curso se resuelven sin esperar a la red dentro del gesto de iOS.
import files from './voice-index.mjs?v=2';
let manifestPromise = null;


const slugOf = text => String(text || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const normPhrase = text => String(text || '').toLowerCase().replace(/[^a-z0-9']+/g, ' ').trim();

/**
 * Interpreta el manifiesto de la KELO Audio Library (puro, sin red).
 * Formato real: { words: { <slug>: { phrase, audio: { en:{path}, enSlow:{path}, enPhrase:{path} } } } }.
 * También acepta el formato antiguo en lista. Devuelve { words: Map(slug→archivo), phrases: Map(frase normalizada→archivo) }.
 */
export function parseManifest(data) {
  const words = new Map(), phrases = new Map();
  const src = Array.isArray(data) ? data : (data?.words ?? data?.entries ?? {});
  const entries = Array.isArray(src) ? src.map(e => [e.slug || e.word || e.id, e]) : Object.entries(src || {});
  for (const [key, e] of entries) {
    if (!e || typeof e !== 'object') continue;
    const slug = slugOf(key);
    const en = e.audio?.en?.path || e.en?.natural || e.enNatural || (typeof e.audio === 'string' ? e.audio : null) || e.file || e.path;
    if (slug && en) words.set(slug, en);
    const ph = e.audio?.enPhrase?.path;
    if (ph && e.phrase) phrases.set(normPhrase(e.phrase), ph);
  }
  return { words, phrases };
}

/** Busca el archivo de un texto: frase exacta del manifiesto o palabra/expresión por slug. */
export function lookupAudio(parsed, text) {
  if (!parsed) return null;
  return parsed.phrases.get(normPhrase(text)) || parsed.words.get(slugOf(text)) || null;
}

/** Carga perezosa del manifiesto de la KELO Audio Library. Nunca lanza. */
function loadManifest(win) {
  if (manifestPromise) return manifestPromise;
  manifestPromise = (async () => {
    try {
      const res = await win.fetch(new URL('../kelo-audio/manifest.json', import.meta.url));
      if (!res.ok) return null;
      const data = await res.json();
      const parsed = parseManifest(data);

      return parsed;
    } catch { return null; }
  })();
  return manifestPromise;
}

let voicesCache = null;
function ensureVoices(win) {
  if (!win.speechSynthesis) return;
  const grab = () => { try { voicesCache = win.speechSynthesis.getVoices(); } catch {} };
  grab();
  if (!voicesCache?.length) {
    try { win.speechSynthesis.addEventListener?.('voiceschanged', grab, { once: true }); } catch {}
    try { win.speechSynthesis.onvoiceschanged = grab; } catch {}
  }
}

/** Elige la mejor voz para un idioma (patrón pickVoice de Word Rush PR #187). */
export function pickVoice(win, lang = 'en-US') {
  if (!win.speechSynthesis) return null;
  if (!voicesCache?.length) ensureVoices(win);
  const voices = voicesCache || [];
  const base = lang.split('-')[0];
  return voices.find(v => v.lang === lang) || voices.find(v => v.lang?.startsWith(base + '-')) || voices.find(v => v.lang?.startsWith(base)) || null;
}

let player, request = 0, cancelPending;
export const courseAudio = text => files[normPhrase(text)] || null;

export function stopVoice(win) {
  request++;
  cancelPending?.();
  try { player?.pause(); } catch {}
  try { win.speechSynthesis?.cancel(); } catch {}
}

function startFile(win, url, rate, controlsAfter) {
  // Conservar el reproductor ya autorizado por el usuario entre ejercicios.
  if (!player) player = new win.Audio(url);
  else player.src = url;
  player.muted = false;
  player.controls = !!controlsAfter;
  player.hidden = !controlsAfter;
  if (controlsAfter) {
    player.style.cssText = 'display:block;width:100%;max-width:360px;margin:8px auto';
    player.setAttribute('aria-label', 'Reproductor de voz');
    controlsAfter.after(player);
  } else if (win.document && player.parentElement !== win.document.body) {
    // Un reproductor retirado durante el cambio de pantalla puede recibir
    // AbortError en Chrome. Conectarlo antes de play() evita ese silencio.
    player.style.display = 'none';
    win.document.body.append(player);
  }
  player.playbackRate = rate / 0.95;
  return new Promise(resolve => {
    let done = false;
    const finish = ok => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      cancelPending = null;
      player.onerror = player.onplaying = null;
      resolve(ok);
    };
    const timer = setTimeout(() => finish(false), 4000);
    const fail = () => finish(false);
    cancelPending = fail;
    player.onerror = fail;
    player.onplaying = () => finish(true);
    try {
      const playing = player.play();
      playing?.then(() => finish(true), fail);
    } catch { fail(); }
  });
}

/** Una petición por toque. Un reintento nunca debe cancelar la voz nueva. */
export async function speak(win, text, { lang = 'en-US', rate = 0.95, file, controlsAfter, onUnavailable } = {}) {
  if (!win || !text) return false;
  stopVoice(win);
  const id = request;
  if (!file && lang.startsWith('en')) {
    file = courseAudio(text);
    if (!file) {
      const path = lookupAudio(await loadManifest(win), text);
      if (id !== request) return false;
      if (path) file = '../kelo-audio/' + path;
    }
  }
  if (file) {
    try {
      const ok = await startFile(win, new URL(file, import.meta.url).href, rate, controlsAfter);
      if (id !== request) return false;
      if (ok) return true;
      player.pause();
      player.remove?.();
    } catch {}
  }

  const unavailable = () => { if (id === request) onUnavailable?.(); return false; };
  if (!win.speechSynthesis || !win.SpeechSynthesisUtterance) return unavailable();
  return new Promise(resolve => {
    const finish = ok => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      cancelPending = null;
      resolve(ok || unavailable());
    };
    let done = false;
    const timer = setTimeout(() => finish(false), 3500);
    cancelPending = () => finish(false);
    try {
      const u = new win.SpeechSynthesisUtterance(text);
      u.lang = lang; u.rate = rate;
      const v = pickVoice(win, lang); if (v) u.voice = v;
      u.onstart = u.onend = () => finish(true);
      u.onerror = () => finish(false);
      win.speechSynthesis.speak(u);
    } catch { finish(false); }
  });
}

/** iOS distingue el audio multimedia del audio ambiental (interruptor de silencio). */
export function unlockAudio(win) {
  try {
    const session = win.navigator?.audioSession;
    if (session && session.type !== 'playback') session.type = 'playback';
  } catch {}
  try { win.speechSynthesis?.resume?.(); } catch {}
  ensureVoices(win);
}
