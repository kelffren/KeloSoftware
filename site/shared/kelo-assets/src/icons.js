// Icon registry. Harvested geometry (icons.generated.js) plus a few KELO-drawn glyphs the references lack.
// Everything is 24×24, stroke="currentColor". Names starting with `t-` are the Tabler-style set from EmbedPDF.
import { ICON_GEOMETRY, ICON_ORIGIN } from './icons.generated.js';

const KELO_OWN = Object.freeze({
  compass: '<path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H4v1a4 4 0 0 0 4 4"/><path d="M16 6h4v1a4 4 0 0 1-4 4"/><path d="M12 13v4M8 21h8M9 17h6"/>',
  flame: '<path d="M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-6 1-9z"/>',
  medal: '<path d="M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12z"/><path d="M8.5 14L7 21l5-3 5 3-1.5-7"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  bolt: '<path d="M13 2L5 14h6l-1 8 8-12h-6z"/>',
  play: '<path d="M6 4l14 8-14 8z"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.5-4M4 13a8 8 0 0 0 14.5 4M5 3v4h4M19 21v-4h-4"/>',
  cap: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v6l6 3 6-3v-6"/>',
  inbox: '<path d="M4 13l2-8h12l2 8M4 13v6h16v-6M4 13h5l1 2h4l1-2h5"/>',
  users: '<path d="M16 20v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 18.5V20"/><circle cx="10" cy="8" r="3.5"/><path d="M20 20v-1.5a3.5 3.5 0 0 0-2.5-3.35M15.5 4.6a3.5 3.5 0 0 1 0 6.8"/>',
  heart: '<path d="M12 20s-7-4.4-9-9a4.8 4.8 0 0 1 9-3 4.8 4.8 0 0 1 9 3c-2 4.6-9 9-9 9z"/>',
  crown: '<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/><path d="M5 19h14"/>',
  shop: '<path d="M4 9l1.5-5h13L20 9"/><path d="M4 9h16v2a3 3 0 0 1-5.3 2 3 3 0 0 1-5.4 0A3 3 0 0 1 4 11z"/><path d="M5 13v7h14v-7"/><path d="M10 20v-4h4v4"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>',
  'volume-2': '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>',
  sparkles: '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
  video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3"/>',
});

const ALIASES = Object.freeze({
  explore: 'compass', learning: 'book-open', review: 'refresh', achievements: 'trophy', author: 'pen-line', media: 'film', tutor: 'messages-square', ia: 'sparkles',
  done: 't-circleCheck', locked: 't-lock', unlocked: 't-unlock', next: 't-chevronRight', previous: 't-chevronLeft', search: 't-search', user: 'user-round', alert: 'triangle-alert',
});

export const ICONS = Object.freeze({ ...ICON_GEOMETRY, ...KELO_OWN });
export const iconNames = () => [...Object.keys(ALIASES), ...Object.keys(ICONS)];
/** Where an icon came from: 'lucide', 'tabler/embedpdf' or 'kelo'. */
export const iconOrigin = name => { const key = ALIASES[name] ?? name; return ICON_ORIGIN[key] ?? (Object.hasOwn(KELO_OWN, key) ? 'kelo' : null); };
/** Inner SVG markup (whitelisted geometry only) for an icon name or alias; null when unknown. */
export function iconMarkup(name) {
  const key = ALIASES[name] ?? name;
  return Object.hasOwn(ICONS, key) ? ICONS[key] : null;
}
/**
 * Decorative SVG element (aria-hidden) using currentColor. Unknown names render a dot, never throw.
 * @param {string} name
 * @param {{ size?: number; doc?: Document }} [options]
 */
export function svgIcon(name, { size = 18, doc = globalThis.document } = {}) {
  const svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
  for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', focusable: 'false', class: 'kelo-icon' })) svg.setAttribute(k, String(v));
  svg.innerHTML = iconMarkup(name) ?? '<path d="M12 12h.01"/>';
  return svg;
}
