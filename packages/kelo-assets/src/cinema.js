// KeloVisualAssets — raster art for the Dark Connect login. ART ONLY: no text, no UI is baked into any file; every
// word, field and button on the login is a real DOM element. Provenance: src/cinema/PROVENANCE.json.
// Formats: AVIF → WebP → JPG fallback for the backgrounds (via <picture>), a ~400-byte LQIP shown first and the hi-res
// file swapped in after it decodes (lazy hi-res). Fog and K glow are transparent WebP.

export const CINEMA_BASE = new URL('./cinema/', import.meta.url);

/** Background plates. `spots` = where the lights sit, in percent of the image box (used by KeloLightingEngine). */
export const BACKDROPS = Object.freeze({
  portrait: Object.freeze({
    width: 1080, height: 1920, ratio: 9 / 16,
    spots: Object.freeze({
      k: [{ x: 50, y: 11.4, size: 15 }, { x: 50, y: 28.9, size: 15 }],
      screens: [{ x: 0, y: 8, w: 29, h: 30 }, { x: 72, y: 9, w: 28, h: 16 }],
    }),
  }),
  desktop: Object.freeze({
    width: 1920, height: 1080, ratio: 16 / 9,
    spots: Object.freeze({
      k: [{ x: 71.1, y: 19.1, size: 7.5 }, { x: 71.4, y: 50.7, size: 7.5 }],
      screens: [{ x: 38, y: 13, w: 22, h: 50 }, { x: 83, y: 12, w: 17, h: 30 }],
    }),
  }),
});

/** URLs for one backdrop: { avif, webp, jpg, lqip }. */
export function backdropSources(kind, base = CINEMA_BASE) {
  if (!Object.hasOwn(BACKDROPS, kind)) throw new RangeError(`Unknown backdrop: ${kind}`);
  const u = ext => new URL(`bg-${kind}${ext}`, base).href;
  return { avif: u('.avif'), webp: u('.webp'), jpg: u('.jpg'), lqip: u('-lqip.webp') };
}

/** Transparent overlay textures. */
export const CINEMA_LAYERS = Object.freeze(['fog-drift', 'fog-cloud', 'fog-wisp', 'k-glow']);
