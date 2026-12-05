// Raster 3D-style course illustrations (generated for KELO, own; see NOTICE.md). Transparent WebP, ≤ 360 px, ~13–24 KB each.
// They are never inlined into a JS bundle: callers get a URL (or a lazy <img>) and the browser fetches the file on demand.
export const ART = Object.freeze({
  headset: 'Auriculares con micrófono y burbuja de chat',
  megaphone: 'Megáfono con estrellas',
  robot: 'Robot amable con visor',
  marketing: 'Gráfico de barras creciente con diana',
  economy: 'Hucha con monedas',
  code: 'Portátil con código',
  data: 'Panel de datos con lupa',
});
export const artNames = () => Object.keys(ART);
/** Absolute URL of an illustration file. `base` defaults to the art/ folder beside this module. */
export function artUrl(name, base = new URL('./art/', import.meta.url)) {
  if (!Object.hasOwn(ART, name)) throw new RangeError(`Unknown art: ${name}`);
  return new URL(`${name}.webp`, base).href;
}
/** Lazy, async-decoded <img>. Decorative by default (alt=""); pass alt when the picture carries meaning. */
export function artImage(name, { alt = '', size = 180, doc = globalThis.document } = {}) {
  const img = doc.createElement('img');
  img.src = artUrl(name);
  img.alt = alt;
  img.loading = 'lazy';
  img.decoding = 'async';
  img.width = size;
  img.height = size;
  img.className = 'kelo-art';
  img.draggable = false;
  return img;
}
