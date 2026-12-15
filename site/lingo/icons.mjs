// KeloLingo · icons.mjs (v4)
// Set de iconos SVG inline ORIGINAL estilo KELO: trazo redondeado de 2px,
// rejilla de 24px, esquinas suaves, sin assets de terceros. Sustituye a los
// emojis de UI de la v3 (racha, XP, gemas, corazones, navegación, nodos…).
// Uso: icon('flame') → cadena <svg class="kl-icon kl-icon-flame" …> lista
// para inyectar en el HTML de render.mjs. El color lo hereda (currentColor),
// así cada contexto (chip dorado, nodo verde, nav) tiñe su icono con CSS.

const S = (paths, filled = false) =>
  `<svg class="kl-icon" viewBox="0 0 24 24" ${filled ? 'fill="currentColor" stroke="none"' : 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"'} aria-hidden="true" focusable="false">${paths}</svg>`;

export const ICONS = {
  // Casa: techo en pico y puerta centrada.
  home: S('<path d="M4 11.5 12 4l8 7.5"/><path d="M6.5 9.8V20h11V9.8"/><path d="M10 20v-5h4v5"/>'),
  // Mapa plegado con ruta y pin: el Camino de unidades.
  map: S('<path d="M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6 9 4Z"/><path d="M9 4v14"/><path d="M15 6v14"/><path d="M7 14.5c2.5 0 2.5-3 5-3"/>'),
  // Flechas girando: repaso espaciado.
  review: S('<path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20.5 3.5v4h-4"/>'),
  // Trofeo de liga.
  trophy: S('<path d="M8 4h8v5a4 4 0 0 1-8 0V4Z"/><path d="M8 5.5H4.5a3.5 3.5 0 0 0 3.6 3.5"/><path d="M16 5.5h3.5a3.5 3.5 0 0 1-3.6 3.5"/><path d="M12 13v3.5"/><path d="M8.5 20h7"/><path d="M10 16.5h4l.6 3.5H9.4L10 16.5Z"/>'),
  // Diana de misiones: tres anillos y centro.
  target: S('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.8"/><circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none"/>'),
  // Bolsa de tienda con asa.
  shop: S('<path d="M5 8h14l-1.2 11a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8L5 8Z"/><path d="M8.8 10.5V6.8a3.2 3.2 0 0 1 6.4 0v3.7"/>'),
  // Llama de racha: contorno de llama con gota interior.
  flame: S('<path d="M12 3.2c.6 3.2-1 4.9-2.3 6.4C8.4 11.1 7.4 12.6 7.4 14.6a4.6 4.6 0 0 0 9.2 0c0-1.5-.6-2.6-1.3-3.7-.4 1-.9 1.6-1.7 2.1.3-2.7-.3-5.7-1.6-7.8Z"/><path d="M10.2 17.8a2 2 0 0 0 3.6 0c-.5-1-1.1-1.7-1.8-2.6-.7.9-1.3 1.6-1.8 2.6Z"/>'),
  // Rayo de XP.
  bolt: S('<path d="M13 2.8 5.2 13.4h5L9.6 21.2l7.8-10.6h-5L13 2.8Z"/>'),
  // Gema KELO: rombo facetado.
  gem: S('<path d="M7.2 4h9.6L20 9.2 12 20 4 9.2 7.2 4Z"/><path d="M4 9.2h16"/><path d="M9.4 9.2 12 20l2.6-10.8"/><path d="m7.2 4 2.2 5.2L12 4l2.6 5.2L16.8 4"/>'),
  // Corazón lleno.
  heart: S('<path d="M12 20.2C6.4 16.6 3.6 13.2 3.6 9.7A4.6 4.6 0 0 1 12 6.6a4.6 4.6 0 0 1 8.4 3.1c0 3.5-2.8 6.9-8.4 10.5Z"/>', true),
  // Corazón vacío: mismo contorno, sin relleno.
  heartEmpty: S('<path d="M12 20.2C6.4 16.6 3.6 13.2 3.6 9.7A4.6 4.6 0 0 1 12 6.6a4.6 4.6 0 0 1 8.4 3.1c0 3.5-2.8 6.9-8.4 10.5Z"/>'),
  // Candado de nodo bloqueado.
  lock: S('<rect x="5.2" y="10.5" width="13.6" height="9.3" rx="2.4"/><path d="M8.4 10.5V7.8a3.6 3.6 0 0 1 7.2 0v2.7"/><circle cx="12" cy="15.2" r="1.3" fill="currentColor" stroke="none"/>'),
  // Marca de hecho.
  check: S('<path d="m4.8 12.6 4.7 4.7L19.2 7.4"/>'),
  // Estrella de nodo actual / logro.
  star: S('<path d="m12 3.4 2.6 5.4 5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8L3.5 9.6l5.9-.8L12 3.4Z"/>'),
  // Triángulo de reproducción (nodo actual).
  play: S('<path d="M8 5.2v13.6c0 .9 1 1.5 1.8 1L19 13a1.2 1.2 0 0 0 0-2L9.8 4.2C9 3.7 8 4.3 8 5.2Z"/>', true),
  // Cofre del tesoro de unidad.
  chest: S('<path d="M4 10.2C4 7 7.6 4.8 12 4.8s8 2.2 8 5.4"/><path d="M4 10.2h16V18a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7.8Z"/><path d="M3.6 13.6h16.8"/><rect x="10.2" y="11.6" width="3.6" height="4" rx="1"/>'),
  // Altavoz de escucha.
  speaker: S('<path d="M4 9.6v4.8h3.4L12 18.6V5.4L7.4 9.6H4Z"/><path d="M15.4 9.2a4.2 4.2 0 0 1 0 5.6"/><path d="M18 6.8a7.6 7.6 0 0 1 0 10.4"/>'),
  // Cerrar.
  close: S('<path d="M6 6l12 12"/><path d="M18 6 6 18"/>'),
  // Libro abierto (biblioteca / lección).
  book: S('<path d="M12 6.2C10.2 4.7 7.6 4.2 4.5 4.6v13.6c3.1-.4 5.7.1 7.5 1.6 1.8-1.5 4.4-2 7.5-1.6V4.6c-3.1-.4-5.7.1-7.5 1.6Z"/><path d="M12 6.2v13.6"/>'),
};

// Alias con los nombres de uso en la UI (mismo trazo, dos puertas de entrada).
ICONS.path = ICONS.map;
ICONS.league = ICONS.trophy;
ICONS.missions = ICONS.target;
ICONS.store = ICONS.shop;
ICONS.streak = ICONS.flame;
ICONS.fire = ICONS.flame;
ICONS.speakerOff = S('<path d="M4 9.6v4.8h3.4L12 18.6V5.4L7.4 9.6H4Z"/><path d="M16 9.4l5 5.2"/><path d="M21 9.4l-5 5.2"/>');
ICONS.xp = ICONS.bolt;

/** Nombres canónicos del set (sin alias). */
export const ICON_NAMES = ['home', 'map', 'review', 'trophy', 'target', 'shop', 'flame', 'bolt', 'gem', 'heart', 'heartEmpty', 'lock', 'check', 'star', 'play', 'chest', 'speaker', 'close', 'book'];

/** Devuelve el SVG inline de un icono; nombre desconocido → cadena vacía. */
export function icon(name) {
  return ICONS[name] || '';
}
