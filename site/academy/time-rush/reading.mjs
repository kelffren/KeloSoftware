// KELO Time Rush · Resolución de audio por ítem (biblioteca primero, TTS después).
// ============================================================================
// GUÍA RÁPIDA
// ----------------------------------------------------------------------------
// Este módulo decide QUÉ suena cuando el jugador pulsa para escuchar un ítem
// o acierta una respuesta, y DESDE DÓNDE suena. No reproduce nada (eso es
// audio.mjs) ni pinta nada (eso es game.mjs / pvp.mjs). Es lógica pura y
// testeable: tests/time-rush-reading.test.mjs.
//
// Orden de preferencia para escuchar el inglés de un ítem:
//   1. KELO Audio Library (site/kelo-audio/, 721 palabras «generated»):
//      · palabra suelta → clip natural EN de su ficha (en/<slug>.mp3);
//      · oración que coincide EXACTA con la frase-ejemplo de una ficha →
//        clip de frase EN de esa ficha (en/<slug>-phrase.mp3).
//   2. Clip gTTS por texto exacto de kelo-visual (lo resuelve audio.mjs).
//   3. TTS robusto del dispositivo en el idioma correcto (audio.mjs).
//
// Lectura activa al acierto (regla del fundador, 2026-12-09 23:38): al
// acertar se lee la respuesta correcta en voz alta en ese instante.
//   · Modo 1 (ES→EN): la respuesta está en inglés → clip EN de la biblioteca.
//   · Modos 0 y 2: la respuesta está en español → clip ES de la biblioteca.
//   · Sin clip de biblioteca, audio.mjs cae al TTS en el idioma correcto.
//
// Ejemplo:
//   const r = resolveListen({ en: 'name', es: 'nombre' }, manifest);
//   // → { text: 'name', lang: 'en', slug: 'name',
//   //     url: '../../kelo-audio/en/name.mp3', via: 'library' }
//
// Pruebas: node --test tests/time-rush-reading.test.mjs
// ============================================================================

/** Ruta de la biblioteca desde site/academy/time-rush/ (dos niveles arriba). */
export const LIBRARY_BASE = '../../kelo-audio/';

/**
 * Slug de biblioteca solo si el texto EN es UNA palabra: la biblioteca se
 * indexa por palabra (en/<slug>.mp3). Devuelve null para frases o textos
 * con dígitos/símbolos, que no tienen ficha propia.
 */
export function slugifyWord(text) {
  const t = String(text || '').trim().toLowerCase().replace(/[.!?¡!¿"“”]/g, '');
  return /^[a-z][a-z'-]*$/.test(t) ? t : null;
}

/** Entrada «generated» de la ficha de un slug, o null (sin ficha o pendiente). */
function generatedEntry(manifest, slug) {
  const entry = slug && manifest?.words ? manifest.words[slug] : null;
  return entry?.audio ? entry : null;
}

/** URL de biblioteca para un campo de audio ('en' | 'enPhrase' | 'es') si está generated. */
function clipUrl(entry, field) {
  const clip = entry?.audio?.[field];
  return clip && clip.status === 'generated' && clip.path ? LIBRARY_BASE + clip.path : null;
}

/**
 * Resuelve cómo se escucha el INGLÉS de un ítem (pregunta de escucha,
 * toque sobre la palabra/oración, corrección tras un fallo).
 * @param {{en: string, es: string}} item  ítem del corpus (o del duelo).
 * @param {object|null} manifest  manifiesto de la KELO Audio Library.
 * @returns {{text: string, lang: 'en', slug: string|null, url: string|null, via: 'library'|'tts'}}
 *   url != null → reproducir ese MP3; url == null → audio.mjs usa su cadena
 *   clip gTTS por texto → TTS robusto.
 */
export function resolveListen(item, manifest) {
  const text = String(item?.en || '');
  const slug = slugifyWord(text);
  const entry = generatedEntry(manifest, slug);
  let url = clipUrl(entry, 'en');
  if (!url && manifest?.words) {
    // Oración del corpus que ES la frase-ejemplo de una ficha: su clip de frase.
    const wanted = text.trim().toLowerCase();
    for (const [word, e] of Object.entries(manifest.words)) {
      if (String(e?.phrase || '').trim().toLowerCase() === wanted) { url = clipUrl(e, 'enPhrase'); if (url) break; }
    }
  }
  return { text, lang: 'en', slug, url, via: url ? 'library' : 'tts' };
}

/**
 * Resuelve la lectura de la RESPUESTA CORRECTA de una pregunta (lectura
 * activa al acierto). El idioma depende del modo: en el modo 1 la respuesta
 * correcta está en inglés; en los modos 0 y 2, en español.
 * @param {{en: string, es: string}} item  ítem del corpus (o del duelo).
 * @param {0|1|2} mode  0 EN→ES · 1 ES→EN · 2 escucha (igual que session.mjs).
 * @param {object|null} manifest  manifiesto de la KELO Audio Library.
 * @returns {{text: string, lang: 'en'|'es', slug: string|null, url: string|null, via: 'library'|'tts'}}
 */
export function resolveReading(item, mode, manifest) {
  const lang = mode === 1 ? 'en' : 'es';
  const text = mode === 1 ? String(item?.en || '') : String(item?.es || '');
  const slug = slugifyWord(item?.en);
  const entry = generatedEntry(manifest, slug);
  const url = clipUrl(entry, lang === 'en' ? 'en' : 'es');
  return { text, lang, slug, url, via: url ? 'library' : 'tts' };
}

/**
 * Duración estimada de una lectura (ms). Se usa para (a) mantener resaltada
 * la respuesta mientras suena y (b) COMPENSAR el reloj de la sesión:
 * escuchar no castiga (hallazgo de Word Rush). Acotada para no frenar el
 * ritmo Rush: mínimo 700 ms, máximo 2600 ms.
 */
export function estimateReadingMs(text) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean).length || 1;
  return Math.min(2600, Math.max(700, 350 + words * 420));
}

let manifestPromise = null;
/** Carga el manifiesto de la biblioteca una sola vez; null si falla (todo cae a la cadena de audio.mjs). */
export function loadManifest(fetchFn = fetch) {
  if (!manifestPromise) {
    manifestPromise = fetchFn(LIBRARY_BASE + 'manifest.json')
      .then(r => (r.ok ? r.json() : null))
      .catch(() => null);
  }
  return manifestPromise;
}
