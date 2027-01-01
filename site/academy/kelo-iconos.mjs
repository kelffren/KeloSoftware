// kelo-iconos — set propio de iconos SVG (trazo KELO) para «Inglés para Ganar Más».
// Sustituye los emojis de la interfaz por iconos inline al renderizar, sin tocar los datos
// (incluidos los emojis que vienen del contenido). Sin librerías.

const S = (body, fill = 'none') => '<svg class="ki-ico" viewBox="0 0 24 24" width="1em" height="1em" fill="' + fill + '" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + body + '</svg>';
const A = '#d9a514'; // dorado KELO

export const ICONOS = {
  pin: S('<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4" fill="' + A + '" stroke="none"/>'),
  reloj: S('<circle cx="12" cy="13" r="7.5"/><path d="M12 9.5V13l2.5 1.6M9.5 3h5"/>'),
  relojArena: S('<path d="M7 3h10M7 21h10M8 3c0 5 4 6 4 9s-4 4-4 9M16 3c0 5-4 6-4 9s4 4 4 9"/><path d="M9.5 18.5h5" stroke="' + A + '"/>'),
  rayo: S('<path d="M13 2.5 5 13.5h6l-1 8 8-11h-6z" fill="' + A + '" stroke="#b5850c"/>'),
  fuego: S('<path d="M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-3 2-4.6 2.8-7.3.9 1.2 1.4 2.3 1.6 3.4C11 8.6 11.6 5.8 13.2 3c.4 3 3.2 4.6 4.5 7.4.5 1.2.8 2.6.8 4.1 0 3.7-2.6 6.5-6.5 6.5z" fill="#f08a24" stroke="#c9621a"/><path d="M12 18.2c-1.6 0-2.7-1.1-2.7-2.6 0-1.4 1.2-2.1 1.6-3.4.9.8 1.3 1.4 1.6 2.2.3-.4.5-.9.6-1.4.9.8 1.6 1.6 1.6 2.7 0 1.4-1.1 2.5-2.7 2.5z" fill="#ffd45a" stroke="none"/>'),
  escudo: S('<path d="M12 3 5 5.8v5.4c0 4.4 2.9 8 7 9.8 4.1-1.8 7-5.4 7-9.8V5.8z" fill="#1d6fe0" stroke="#144f9f"/><path d="m9 12 2.2 2.2L15.4 10" stroke="#fff"/>'),
  cine: S('<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M3 7.2 5.2 3.5h14.6L21 7.2M8 3.6l-2 3.5M13 3.6l-2 3.5M18 3.6l-2 3.5"/><path d="m10.5 11 4 2.5-4 2.5z" fill="' + A + '" stroke="none"/>'),
  altavoz: S('<path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" fill="currentColor"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>'),
  silencio: S('<path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" fill="currentColor"/><path d="m16 9.5 5 5M21 9.5l-5 5"/>'),
  tienda: S('<path d="M4 10v10h16V10"/><path d="M3 10 4.5 4.5h15L21 10c0 1.4-1.1 2.3-2.3 2.3S16.5 11.4 16.5 10c0 1.4-1.1 2.3-2.3 2.3S12 11.4 12 10c0 1.4-1.1 2.3-2.3 2.3S7.5 11.4 7.5 10c0 1.4-1.1 2.3-2.3 2.3S3 11.4 3 10z" fill="' + A + '" stroke="#b5850c"/><path d="M9.5 20v-5h5v5"/>'),
  tortuga: S('<path d="M4 16.5c0-4 3.2-7 7.5-7s7.5 3 7.5 7z"/><path d="M19 14.5c1.6-.2 2.6.6 2.6 1.6 0 .8-.8 1.3-1.8 1.1M6.5 17.5v1.8M16.5 17.5v1.8M8 13.5l3.5-2 3.5 2-1.2 3h-4.6z"/>'),
  check: S('<path d="m5 12.5 4.5 4.5L19 7.5" stroke="#0e895f" stroke-width="2.6"/>'),
  repetir: S('<path d="M20 11a8 8 0 1 0-2.3 6.3"/><path d="M20 4.5V11h-6.5"/>'),
  musica: S('<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5" fill="currentColor"/><circle cx="16.5" cy="16" r="2.5" fill="currentColor"/>'),
  destello: S('<path d="M12 3c.6 4.6 2.4 6.4 7 7-4.6.6-6.4 2.4-7 7-.6-4.6-2.4-6.4-7-7 4.6-.6 6.4-2.4 7-7z" fill="' + A + '" stroke="#b5850c"/>'),
  estrella: S('<path d="m12 3 2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9l-5.4 2.9 1.1-6.1L3.2 9.4l6.1-.8z" fill="' + A + '" stroke="#b5850c"/>'),
  corona: S('<path d="M3.5 8.5 7.5 12 12 5.5 16.5 12l4-3.5-1.6 10H5.1z" fill="' + A + '" stroke="#b5850c"/>'),
  regalo: S('<rect x="3.5" y="9" width="17" height="4" rx="1" fill="' + A + '" stroke="#b5850c"/><path d="M5 13v7.5h14V13M12 9v11.5"/><path d="M12 9c-1.5-4-6-4.5-6-1.8C6 9 9.5 9 12 9zm0 0c1.5-4 6-4.5 6-1.8C18 9 14.5 9 12 9z"/>'),
  candado: S('<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 7.6-1.7"/>'),
  campana: S('<path d="M6 17h12l-1.5-2.2V10a4.5 4.5 0 0 0-9 0v4.8z" fill="' + A + '" stroke="#b5850c"/><path d="M10 19.5a2 2 0 0 0 4 0M12 3.5v1.5"/>'),
  alarma: S('<circle cx="12" cy="13" r="7.5"/><path d="M12 9.5V13l2.5 1.6M5 4.5 2.8 6.7M19 4.5l2.2 2.2"/>'),
  calendario: S('<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="M8 14h2M14 14h2M8 17h2" stroke="' + A + '"/>'),
  micro: S('<rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" stroke="none"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M9 21h6"/>'),
  trofeo: S('<path d="M7 4h10v5a5 5 0 0 1-10 0z" fill="' + A + '" stroke="#b5850c"/><path d="M7 6H4.5a2.5 2.5 0 0 0 2.7 3.5M17 6h2.5a2.5 2.5 0 0 1-2.7 3.5M12 14v3.5M8.5 20.5h7l-.7-3h-5.6z"/>'),
  medalla: S('<path d="m8 3 2.5 6M16 3l-2.5 6"/><circle cx="12" cy="15" r="5.5" fill="' + A + '" stroke="#b5850c"/><path d="m12 12.3.9 1.8 2 .3-1.4 1.4.3 2-1.8-1-1.8 1 .3-2-1.4-1.4 2-.3z" fill="#fff" stroke="none"/>'),
  diana: S('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.8" fill="#c9304a" stroke="none"/>'),
  foco: S('<path d="M9 17.5h6M10 20.5h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5.9 1.1 1 1.9h5c.1-.8.4-1.4 1-1.9A6 6 0 0 0 12 3z" fill="#ffe28a"/>'),
  birrete: S('<path d="m2.5 9.5 9.5-4.5 9.5 4.5-9.5 4.5z" fill="#102a4a"/><path d="M6.5 11.5v4.3c0 1.6 2.5 2.9 5.5 2.9s5.5-1.3 5.5-2.9v-4.3M21.5 9.5v5"/>'),
  libro: S('<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20v3H6.5"/><path d="M8 7.5h8M8 11h6" stroke="' + A + '"/>'),
  nube: S('<path d="M7 18.5a4 4 0 0 1-.6-8A5.5 5.5 0 0 1 17 9.2a4.6 4.6 0 0 1 .5 9.3z" fill="#dbeafe"/>'),
  chat: S('<path d="M4 5.5h16v10.5H9.5L5 20v-4H4z"/>'),
  hablar: S('<path d="M4 5h16v10H9l-4 3.5V15H4z"/><path d="M8 9h8M8 12h5" stroke="' + A + '"/>'),
  oido: S('<path d="M7 9a5 5 0 0 1 10 0c0 3-2.5 3.6-3 5.5-.4 1.7-1.2 3.5-3.2 3.5-1.6 0-2.6-1.1-2.6-2.5"/><path d="M10 9.2a2 2 0 0 1 4 0"/>'),
  fuerza: S('<path d="M4 13.5c0-2 1.2-3.5 3-3.5h2l2-3.5c.8-1.3 2.6-.6 2.2.8L12.5 10H18a2 2 0 0 1 2 2v1.5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z" fill="#e8b27a" stroke="#a8703f"/>'),
  moneda: S('<circle cx="12" cy="12" r="8.5" fill="' + A + '" stroke="#b5850c"/><circle cx="12" cy="12" r="5.8" stroke="#f6dc8a"/><path d="M12 8.5v7M10.3 10h2.6a1.3 1.3 0 0 1 0 2.6h-1.8a1.3 1.3 0 0 0 0 2.6h2.6" stroke="#7a5a08" stroke-width="1.4"/>'),
  dinero: S('<rect x="2.5" y="6" width="19" height="12" rx="2" fill="#d9f2e3" stroke="#0e895f"/><circle cx="12" cy="12" r="3" stroke="#0e895f"/><path d="M6 9.5v5M18 9.5v5" stroke="#0e895f"/>'),
  maletin: S('<rect x="3" y="7.5" width="18" height="12" rx="2"/><path d="M9 7.5V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5M3 12.5h18" /><path d="M10.5 12.5h3v2h-3z" fill="' + A + '" stroke="none"/>'),
  herramienta: S('<path d="M14.5 6.5a4 4 0 0 0 5 5L11 20a2.1 2.1 0 0 1-3-3l8.5-8.5a4 4 0 0 0-2-2z"/><path d="m4 4 4.5 4.5M4 4l-.5 3L6 8.5"/>'),
  plato: S('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5" stroke="' + A + '"/><path d="M2.5 3v6M4.5 3v6M3.5 9v12M21 3c-1.5 1-2 3-2 5.5s.5 2.5 1 3V21"/>'),
  bici: S('<circle cx="6" cy="16.5" r="3.8"/><circle cx="18" cy="16.5" r="3.8"/><path d="m6 16.5 4-7h5l3 7M10 9.5 8.8 7H7M13.5 9.5l-3.5 7h8"/>'),
  oso: S('<circle cx="7" cy="6.5" r="2.5"/><circle cx="17" cy="6.5" r="2.5"/><circle cx="12" cy="12.5" r="7.5" fill="#c99a62" stroke="#8a6236"/><ellipse cx="12" cy="15" rx="3" ry="2.2" fill="#f1dcc0" stroke="none"/><circle cx="9.3" cy="11" r="1" fill="#2b2118" stroke="none"/><circle cx="14.7" cy="11" r="1" fill="#2b2118" stroke="none"/>'),
  bus: S('<rect x="4" y="3.5" width="16" height="15" rx="2.5"/><path d="M4 12h16M8 18.5V21M16 18.5V21"/><circle cx="8" cy="15.3" r="1" fill="currentColor"/><circle cx="16" cy="15.3" r="1" fill="currentColor"/>'),
  cafe: S('<path d="M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M17 10.5h1.5a2.5 2.5 0 0 1 0 5H17M8 3.5c0 1 1 1.5 1 2.5M12 3.5c0 1 1 1.5 1 2.5"/>'),
  luna: S('<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" fill="#f3d77a" stroke="#b5850c"/>'),
  amanecer: S('<path d="M3 18h18M6.5 18a5.5 5.5 0 0 1 11 0M12 4v3M4.5 8.5l2 2M19.5 8.5l-2 2" stroke="#e08a1e"/>'),
  apretón: S('<path d="m3 9 3-2 4 1.5 4-1.5 3 2 4-1v7l-3 1-5 3-4-2-2 1-4-2z"/><path d="m10 8.5-2.5 2.5a1.4 1.4 0 0 0 2 2L12 10.5"/>'),
  familia: S('<circle cx="7" cy="7" r="2.6"/><circle cx="17" cy="7" r="2.6"/><circle cx="12" cy="12" r="2"/><path d="M2.5 19c0-3 2-5 4.5-5s4.5 2 4.5 5M12.5 19c0-3 2-5 4.5-5s4.5 2 4.5 5M9.5 20c0-1.8 1.1-3 2.5-3s2.5 1.2 2.5 3"/>'),
  libertad: S('<path d="M12 2.5v3M8 21h8M9 21l.8-8h4.4l.8 8M9.8 13 7 9l2.5-1M14.2 13 17 9l-2.5-1" stroke="#0e7c86"/><circle cx="12" cy="8" r="2.2" stroke="#0e7c86"/>'),
  lapiz: S('<path d="m4 20 1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19z"/><path d="m14.5 6.5 3 3"/>'),
  pulgar: S('<path d="M7 10.5 11 3.5c1.4 0 2.3 1.1 2 2.5L12.3 9H18a2 2 0 0 1 2 2.3l-1 6A2.5 2.5 0 0 1 16.5 19H7z" fill="#e8b27a" stroke="#a8703f"/><rect x="3" y="10" width="4" height="9.5" rx="1"/>'),
  sos: S('<circle cx="12" cy="12" r="9" fill="#c9304a" stroke="#8f1f34"/><path d="M12 7v6M12 16.5v.2" stroke="#fff" stroke-width="2.4"/>'),
  explosion: S('<path d="m12 2.5 2 4.5 4.5-2.5-1.5 5 5 .5-4 3.2 3 4-5-.7-.5 5-3.5-3.7L8 21.5l-.5-5-5 .7 3-4-4-3.2 5-.5-1.5-5 4.5 2.5z" fill="#f08a24" stroke="#c9621a"/>'),
  vibra: S('<rect x="8" y="3" width="8" height="18" rx="2"/><path d="M4.5 8.5a5 5 0 0 0 0 7M19.5 8.5a5 5 0 0 1 0 7"/>'),
  persona: S('<circle cx="12" cy="8" r="3.8"/><path d="M4.5 20.5c0-4 3.3-6.5 7.5-6.5s7.5 2.5 7.5 6.5"/>'),
  cerrar: S('<path d="M6 6l12 12M18 6 6 18"/>'),
  pausa: S('<path d="M8 5v14M16 5v14" stroke-width="3"/>'),
  punto: S('<path d="m9 5 7 7-7 7"/>'),
  arbol: S('<path d="M12 3 6.5 11h3L5 17h14l-4.5-6h3z" fill="#2f9e5b" stroke="#1f7a44"/><path d="M12 17v4"/>'),
  mascara: S('<path d="M4 5c5 1.5 11 1.5 16 0v6c0 5-3.5 8-8 8s-8-3-8-8z"/><path d="M8 10h2M14 10h2M9 14.5c2 1.3 4 1.3 6 0"/>'),
};

// emoji (sin selector de variación) -> icono
const MAPA = {
  '📍': 'pin', '⏱': 'reloj', '⏳': 'relojArena', '⚡': 'rayo', '🔥': 'fuego', '🛡': 'escudo', '🎬': 'cine',
  '🔊': 'altavoz', '🔇': 'silencio', '🏪': 'tienda', '🐢': 'tortuga', '✓': 'check', '✔': 'check', '✅': 'check',
  '↻': 'repetir', '↺': 'repetir', '♪': 'musica', '♫': 'musica', '✦': 'destello', '✨': 'destello', '★': 'estrella',
  '👑': 'corona', '🎁': 'regalo', '🔓': 'candado', '🔔': 'campana', '⏰': 'alarma', '📅': 'calendario', '🎙': 'micro',
  '🏆': 'trofeo', '🏅': 'medalla', '🎯': 'diana', '💡': 'foco', '🎓': 'birrete', '📚': 'libro', '☁': 'nube', '💬': 'chat',
  '🗣': 'hablar', '👂': 'oido', '💪': 'fuerza', '🪙': 'moneda', '💰': 'dinero', '💼': 'maletin', '🛠': 'herramienta',
  '🍽': 'plato', '🚲': 'bici', '🧸': 'oso', '🚌': 'bus', '☕': 'cafe', '🌙': 'luna', '🌅': 'amanecer', '🤝': 'apretón',
  '👨': 'familia', '👩': 'persona', '👧': 'persona', '🗽': 'libertad', '✎': 'lapiz', '👍': 'pulgar', '🆘': 'sos',
  '💥': 'explosion', '📳': 'vibra', '👉': 'punto', '🌳': 'arbol', '🎭': 'mascara', '✕': 'cerrar', '✖': 'cerrar', '❚': 'pausa',
};
const RE = /[\u{1F000}-\u{1FAFF}\u{2190}-\u{21FF}\u{2300}-\u{23FF}\u{2460}-\u{24FF}\u{25A0}-\u{27BF}\u{2B00}-\u{2BFF}\uFE0F\u200D]/u;
const RE_G = new RegExp(RE.source, 'gu');

let reemplazados = 0;
const cuenta = {};

function iconoEl(nombre, emoji) {
  const t = document.createElement('span');
  t.className = 'ki ki-' + nombre;
  t.setAttribute('aria-hidden', 'true');
  t.dataset.emoji = emoji;
  t.innerHTML = ICONOS[nombre];
  return t;
}

function procesarTexto(node) {
  const txt = node.nodeValue;
  if (!txt || !RE.test(txt)) return;
  const p = node.parentNode;
  if (!p || p.closest?.('script,style,textarea,title,.ki,[contenteditable="true"]')) return;
  if (p.namespaceURI === 'http://www.w3.org/2000/svg') return;
  const frag = document.createDocumentFragment();
  let last = 0, cambio = false;
  for (const m of txt.matchAll(RE_G)) {
    const ch = m[0];
    if (ch === '\uFE0F' || ch === '\u200D') { // selectores: se descartan junto al emoji previo
      if (cambio) { frag.append(txt.slice(last, m.index)); last = m.index + ch.length; }
      continue;
    }
    const nombre = MAPA[ch];
    if (!nombre) continue;
    frag.append(txt.slice(last, m.index));
    frag.append(iconoEl(nombre, ch));
    last = m.index + ch.length;
    cambio = true;
    reemplazados++; cuenta[ch] = (cuenta[ch] || 0) + 1;
  }
  if (!cambio) return;
  frag.append(txt.slice(last));
  // espacio sobrante al inicio si el emoji iba delante
  p.replaceChild(frag, node);
}

export function aplicarIconos(root = document.body) {
  if (!root) return 0;
  const antes = reemplazados;
  if (root.nodeType === 3) { procesarTexto(root); return reemplazados - antes; }
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const lista = [];
  let n; while ((n = walker.nextNode())) if (RE.test(n.nodeValue)) lista.push(n);
  lista.forEach(procesarTexto);
  return reemplazados - antes;
}

function cssPseudo() {
  // Emojis pintados con content: en CSS -> máscara SVG con el color del texto/acento.
  const mask = (nombre, color) => {
    const svg = ICONOS[nombre].replace('class="ki-ico"', 'xmlns="http://www.w3.org/2000/svg"').replace(/currentColor/g, '#000');
    const url = 'url("data:image/svg+xml,' + encodeURIComponent(svg).replace(/'/g, '%27').replace(/"/g, '%22') + '")';
    return 'content:""!important;display:inline-block;width:1.15em;height:1.15em;background:' + color + ';vertical-align:-.18em;' +
      '-webkit-mask:' + url + ' center/contain no-repeat;mask:' + url + ' center/contain no-repeat;';
  };
  return [
    '.gm30-player.gml-save-score .gm-narrator-btn::before,.gm30-player.gml-results .gm-narrator-btn::before,:is(.gm30-player.gml-save-score,.gm30-player.gml-results) .gm-narrator-toggle::before{' + mask('altavoz', 'currentColor') + '}',
    '.gm30-player.gml-save-score .gm-narrator-btn[aria-pressed="true"]::before,.gm30-player.gml-results .gm-narrator-btn[aria-pressed="true"]::before,:is(.gm30-player.gml-save-score,.gm30-player.gml-results) .gm-narrator-toggle[aria-pressed="true"]::before{' + mask('silencio', 'currentColor') + '}',
    '.gme-pair.matched:before{' + mask('check', '#0e895f') + 'margin-right:4px}',
    '.gm-study .gm30-card .gm30-option.right::before{' + mask('check', '#fff') + '}',
  ].join('\n');
}

function instalar() {
  if (typeof window === 'undefined' || window.__keloIconos) return;
  window.__keloIconos = true;
  const style = document.createElement('style');
  style.dataset.keloIconos = '1';
  style.textContent = '.ki{display:inline-flex;align-items:center;justify-content:center;width:1.15em;height:1.15em;vertical-align:-.18em;line-height:1;flex:none}\n.ki .ki-ico{width:100%;height:100%;display:block;overflow:visible}\n.ki + *{}\n' + cssPseudo();
  (document.head || document.documentElement).append(style);
  let pendiente = false;
  const correr = () => { pendiente = false; try { aplicarIconos(document.body); } catch {} };
  const obs = new MutationObserver((muts) => {
    if (pendiente) return;
    for (const m of muts) {
      if (m.type === 'characterData' ? RE.test(m.target.nodeValue || '') : m.addedNodes.length) { pendiente = true; queueMicrotask(correr); return; }
    }
  });
  const arrancar = () => {
    correr();
    obs.observe(document.body, { childList: true, subtree: true, characterData: true });
  };
  if (document.body) arrancar(); else document.addEventListener('DOMContentLoaded', arrancar);
  window.keloIconosEstado = () => ({ reemplazados, cuenta: { ...cuenta } });
  window.keloIcono = (nombre) => ICONOS[nombre] || '';
}
instalar();
export default aplicarIconos;
