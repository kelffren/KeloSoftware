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

/** Carga perezosa del manifiesto de la KELO Audio Library. Nunca lanza. */
function loadManifest(win) {
  if (manifestPromise) return manifestPromise;
  manifestPromise = (async () => {
    try {
      const res = await win.fetch(new URL('../kelo-audio/manifest.json', import.meta.url));
      if (!res.ok) return null;
      const data = await res.json();
      const map = new Map();
      const list = Array.isArray(data) ? data : (data.entries || data.words || []);
      for (const e of list) {
        const slug = String(e.slug || e.word || e.id || '').toLowerCase();
        const file = e.en?.natural || e.enNatural || e.audio || e.file || e.path;
        if (slug && file) map.set(slug, file);
      }
      manifestMap = map;
      return map;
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
  // 1) Archivo real de la KELO Audio Library (solo palabras sueltas en inglés).
  if (lang.startsWith('en') && !String(text).includes(' ')) {
    const map = await loadManifest(win);
    const file = map?.get(slugify(text));
    if (file) {
      try {
        currentAudio?.pause?.();
        currentAudio = new win.Audio(new URL('../kelo-audio/' + file, import.meta.url).href);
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
