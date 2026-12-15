// KeloLingo · audio.mjs
// Audio real de KeloLingo (ruta destino: site/lingo/audio.mjs).
// 1) KELO Audio Library: intenta el manifiesto de site/kelo-audio/ (audios Aria
//    generados del proyecto) y reproduce el archivo de la palabra si existe.
// 2) Respaldo TTS robusto con el patrón corregido en Word Rush (PR #187):
//    precarga de voces (voiceschanged), elección de voz por idioma (pickVoice),
//    sin doble fallback que se cancele, y aviso visible si el equipo no da voz.
// Nada de esto usa APIs de pago: archivos propios del repo + voz del dispositivo.

let manifestPromise = null;
let manifestMap = null;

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
      manifestMap = parsed;
      return parsed;
    } catch { return null; }
  })();
  return manifestPromise;
}

const slugify = text => String(text || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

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

let currentAudio = null;

/**
 * Lee un texto en inglés (o español) en voz alta.
 * Devuelve Promise<boolean>: true si sonó algo (archivo o TTS).
 * onUnavailable: callback para mostrar el aviso visible si no hay voz (regla PR #187).
 */
export async function speak(win, text, { lang = 'en-US', rate = 0.95, onUnavailable } = {}) {
  if (!win || !text) return false;
  // 1) Archivo real de la KELO Audio Library (palabras y frases en inglés que existan en el manifiesto).
  if (lang.startsWith('en')) {
    const parsed = await loadManifest(win);
    const file = lookupAudio(parsed, text);
    if (file) {
      try {
        currentAudio?.pause?.();
        currentAudio = new win.Audio(new URL('../kelo-audio/' + file, import.meta.url).href);
        currentAudio.playbackRate = rate / 0.95;
        await currentAudio.play();
        return true;
      } catch { /* cae al TTS */ }
    }
  }
  // 2) TTS robusto.
  if (!win.speechSynthesis || !win.SpeechSynthesisUtterance) { onUnavailable?.(); return false; }
  ensureVoices(win);
  return new Promise(resolve => {
    try {
      win.speechSynthesis.cancel();
      const u = new win.SpeechSynthesisUtterance(text);
      u.lang = lang; u.rate = rate;
      const v = pickVoice(win, lang); if (v) u.voice = v;
      let done = false;
      u.onend = () => { if (!done) { done = true; resolve(true); } };
      u.onerror = () => { if (!done) { done = true; onUnavailable?.(); resolve(false); } };
      win.speechSynthesis.speak(u);
      // Safari a veces no dispara eventos si no hay voz: red de seguridad.
      win.setTimeout(() => { if (!done) { done = true; resolve(!!v); if (!v) onUnavailable?.(); } }, 4000);
    } catch { onUnavailable?.(); resolve(false); }
  });
}

/** Desbloquea el audio en el primer gesto del usuario (política de Safari/Chrome). */
export function unlockAudio(win) {
  try { win.speechSynthesis?.resume?.(); } catch {}
  ensureVoices(win);
}
