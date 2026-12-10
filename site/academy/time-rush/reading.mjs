// KELO Time Rush · Lectura activa al acierto (regla del fundador, 2026-12-09 23:38).
// ============================================================================
// GUÍA RÁPIDA
// ----------------------------------------------------------------------------
// Cuando el jugador ACIERTA, el juego lee la respuesta correcta en voz alta
// en ese instante: leer + escuchar a la vez fija la palabra mucho mejor que
// solo tocarla. Este módulo decide QUÉ se lee, en QUÉ idioma y DESDE DÓNDE
// suena; no reproduce nada (eso es audio.mjs) ni pinta nada (eso es game.mjs
// en solitario y pvp.mjs en el duelo). Es lógica pura y testeable.
//
//   · Modo 1 (ES→EN): la respuesta correcta está en inglés → audio natural
//     EN de la KELO Audio Library (site/kelo-audio/) si el manifiesto dice
//     «generated»; si no, TTS en-US de respaldo (lo hace audio.mjs).
//   · Modos 0 (EN→ES) y 2 (escucha): la respuesta correcta está en español →
//     audio ES de la biblioteca si existe; si no, TTS es de respaldo.
//   · La biblioteca se indexa por el slug de la palabra EN (en/<slug>.mp3,
//     es/<slug>.mp3), así que las frases no tienen clip de biblioteca: su
//     respaldo es el TTS/clip por texto que ya usa audio.mjs.
//
// Ejemplo:
//   const r = resolveReading({ en: 'because', es: 'porque' }, 1, manifest);
//   // → { text: 'because', lang: 'en', slug: 'because',
//   //     url: '../../kelo-audio/en/because.mp3', via: 'library' }
//
// Pruebas: tests/time-rush-reading.test.mjs (node --test).
// ============================================================================

/** Ruta de la biblioteca desde site/academy/time-rush/. */
export const LIBRARY_BASE = '../../kelo-audio/';

/** Slug de biblioteca solo si el texto EN es UNA palabra (la biblioteca es por palabra). */
export function slugifyWord(text) {
  const t = String(text || '').trim().toLowerCase().replace(/[.!?¡!¿"“”]/g, '');
  return /^[a-z][a-z'-]*$/.test(t) ? t : null;
}

/**
 * Resuelve la lectura de la respuesta correcta de una pregunta.
 * @param {{en: string, es: string}} item  ítem del corpus (o del duelo).
 * @param {0|1|2} mode  0 EN→ES · 1 ES→EN · 2 escucha (igual que session.mjs).
 * @param {object|null} manifest  manifiesto de la KELO Audio Library (o null si aún no cargó).
 * @returns {{text: string, lang: 'en'|'es', slug: string|null, url: string|null, via: 'library'|'tts'}}
 */
export function resolveReading(item, mode, manifest) {
  const lang = mode === 1 ? 'en' : 'es';
  const text = mode === 1 ? item.en : item.es;
  const slug = slugifyWord(item.en);
  const entry = slug && manifest?.words ? manifest.words[slug] : null;
  const clip = entry?.audio ? (lang === 'en' ? entry.audio.en : entry.audio.es) : null;
  const url = clip && clip.status === 'generated' && clip.path ? LIBRARY_BASE + clip.path : null;
  return { text, lang, slug, url, via: url ? 'library' : 'tts' };
}

/**
 * Duración estimada de la lectura (ms). Se usa para (a) mantener resaltada la
 * respuesta mientras suena y (b) COMPENSAR el reloj de la sesión: escuchar no
 * castiga (hallazgo de Word Rush). Acotada para no frenar el ritmo Rush.
 */
export function estimateReadingMs(text) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean).length || 1;
  return Math.min(2600, Math.max(700, 350 + words * 420));
}

let manifestPromise = null;
/** Carga el manifiesto de la biblioteca una sola vez; null si falla (todo cae a TTS). */
export function loadManifest(fetchFn = fetch) {
  if (!manifestPromise) {
    manifestPromise = fetchFn(LIBRARY_BASE + 'manifest.json')
      .then(r => (r.ok ? r.json() : null))
      .catch(() => null);
  }
  return manifestPromise;
}
