/**
 * ============================================================================
 * KELO ACADEMY — MÓDULO DE PERSONAJES VECTORIALES SVG («Inglés para Ganar Más»)
 * ============================================================================
 * Estilo plano vectorial con la paleta KELO Academy (verde #16a34a, dorado
 * #d4a017, marino #102a4a, azul #2563eb). Sin dependencias externas.
 *
 * API PÚBLICA (para la ruta, la portada del día y los ejercicios de la lección):
 *
 *   import {
 *     personaje,           // (nombre, estado, opts?) => string (SVG inline)
 *     crearPersonajeEl,    // (nombre, estado, opts?) => HTMLSpanElement con .setEstado(estado)
 *     PERSONAJES,          // ["kelffren", "mrs-johnson", "mr-carter", "ana"]
 *     ESTADOS,             // ["neutral", "feliz", "triste", "saluda", "celebra", "parpadea"]
 *     normalizarPersonaje, // (nombre) => id canónico
 *     normalizarEstado,    // (estado) => estado canónico
 *     escena,              // (tipo) => string (fondo SVG inline: 'tienda' o 'ciudad')
 *     escenaParaLugar,     // (lugar) => 'tienda' | 'ciudad'
 *   } from "./ganar-mas-personajes.mjs";
 *
 * EJEMPLOS:
 *   // 1. Obtener SVG como string (ideal para innerHTML o plantillas):
 *   const svg = personaje("kelffren", "celebra", { size: 96 });
 *   const svgClienta = personaje("mrs-johnson", "feliz", { size: 72 });
 *
 *   // 2. Crear nodo DOM reactivo que cambia de expresión al acertar/fallar:
 *   const jefe = crearPersonajeEl("mr-carter", "neutral", { size: 84 });
 *   contenedor.append(jefe);
 *   jefe.setEstado("feliz");   // al acertar
 *   jefe.setEstado("triste");  // al fallar
 *
 *   // 3. Fondo de escena: tienda (escaparate, toldo, estantes y puerta) o ciudad genérica:
 *   fondo.innerHTML = escena('tienda');
 *   fondo.innerHTML = escena(escenaParaLugar(dia.escena.lugar));
 *   // Personaje de medio cuerpo, sin círculo, para colocar delante del fondo:
 *   retrato.innerHTML = personaje('mrs-johnson', 'neutral', { badge: false, medioCuerpo: true });
 *
 * PERSONAJES SOPORTADOS (insensible a mayúsculas, acentos y alias):
 *   - "kelffren"     (alias: "mentor", "mascota") -> parpadea, saluda, celebra, feliz, triste, neutral
 *   - "mrs-johnson"  (alias: "mrs. johnson", "johnson", "clienta") -> neutral, feliz, triste
 *   - "mr-carter"    (alias: "mr. carter", "carter", "jefe", "supervisor") -> neutral, feliz, triste
 *   - "ana"          (alias: "companera", "compañera", "amiga") -> neutral, feliz, triste
 *
 * OPCIONES (opts):
 *   - size       {number}  Tamaño en px (por defecto 96).
 *   - className  {string}  Clases CSS extra en el <svg>.
 *   - label      {string}  aria-label accesible (por defecto nombre + estado).
 *   - decorative {boolean} Si es true, marca aria-hidden="true".
 *   - animated   {boolean} Activa animaciones CSS (por defecto true; respeta prefers-reduced-motion).
 *   - medioCuerpo {boolean} Dibuja el personaje hasta la cintura, con brazos (por defecto false).
 *   - badge      {boolean} Dibuja halo circular suave de fondo (por defecto true).
 * ============================================================================
 */

export const PERSONAJES = Object.freeze(['kelffren', 'mrs-johnson', 'mr-carter', 'ana']);
export const ESTADOS = Object.freeze(['neutral', 'feliz', 'triste', 'saluda', 'celebra', 'parpadea']);

const LABELS = Object.freeze({
  'kelffren': 'Kelffren',
  'mrs-johnson': 'Mrs. Johnson',
  'mr-carter': 'Mr. Carter',
  'ana': 'Ana',
});

function cleanKey(v) {
  return String(v || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function normalizarPersonaje(nombre) {
  const k = cleanKey(nombre);
  if (!k || k === 'kelffren' || k === 'mentor' || k === 'mascota' || k === 'kelo') return 'kelffren';
  if (k.includes('johnson') || k === 'clienta' || k === 'vecina' || k === 'senora') return 'mrs-johnson';
  if (k.includes('carter') || k === 'jefe' || k === 'boss' || k === 'supervisor' || k === 'manager') return 'mr-carter';
  if (k === 'ana' || k === 'companera' || k === 'amiga' || k === 'colega') return 'ana';
  return 'kelffren';
}

export function normalizarEstado(estado) {
  const k = cleanKey(estado);
  if (!k || k === 'neutral' || k === 'normal' || k === 'idle' || k === 'escucha') return 'neutral';
  if (k === 'parpadea' || k === 'blink') return 'parpadea';
  if (k === 'saluda' || k === 'wave' || k === 'hola' || k === 'hi') return 'saluda';
  if (k === 'celebra' || k === 'celebrate' || k === 'victoria' || k === 'win' || k === 'estrella') return 'celebra';
  if (k === 'feliz' || k === 'happy' || k === 'acierto' || k === 'bien' || k === 'sonrie') return 'feliz';
  if (k === 'triste' || k === 'sad' || k === 'fallo' || k === 'error' || k === 'animo' || k === 'preocupado') return 'triste';
  return 'neutral';
}

function escapeAttr(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function renderSparkles(state) {
  if (state !== 'celebra' && state !== 'feliz') return '';
  return [
    '<g class="kgm-sparkle" transform="translate(18 22)">',
    '  <path d="M0 -7 L2 -2 L7 0 L2 2 L0 7 L-2 2 L-7 0 L-2 -2 Z" fill="#f59e0b"/>',
    '</g>',
    '<g class="kgm-sparkle kgm-sparkle--b" transform="translate(103 26)">',
    '  <path d="M0 -6 L1.7 -1.7 L6 0 L1.7 1.7 L0 6 L-1.7 1.7 L-6 0 L-1.7 -1.7 Z" fill="#16a34a"/>',
    '</g>',
    state === 'celebra'
      ? '<circle class="kgm-sparkle" cx="96" cy="14" r="3" fill="#2563eb"/><circle class="kgm-sparkle kgm-sparkle--b" cx="26" cy="12" r="2.6" fill="#d4a017"/>'
      : '',
  ].join('');
}

function renderEyesAndBrows(state, { browColor = '#1e293b', eyeY = 54, glasses = false } = {}) {
  const isHappy = state === 'feliz' || state === 'celebra';
  const isSad = state === 'triste';

  let brows = '';
  if (isHappy) {
    brows = '<path d="M41 ' + (eyeY - 10) + ' Q47 ' + (eyeY - 14) + ' 53 ' + (eyeY - 10) + '" stroke="' + browColor + '" stroke-width="3" stroke-linecap="round" fill="none"/>' +
            '<path d="M67 ' + (eyeY - 10) + ' Q73 ' + (eyeY - 14) + ' 79 ' + (eyeY - 10) + '" stroke="' + browColor + '" stroke-width="3" stroke-linecap="round" fill="none"/>';
  } else if (isSad) {
    brows = '<path d="M41 ' + (eyeY - 8) + ' Q47 ' + (eyeY - 10) + ' 53 ' + (eyeY - 13) + '" stroke="' + browColor + '" stroke-width="3" stroke-linecap="round" fill="none"/>' +
            '<path d="M67 ' + (eyeY - 13) + ' Q73 ' + (eyeY - 10) + ' 79 ' + (eyeY - 8) + '" stroke="' + browColor + '" stroke-width="3" stroke-linecap="round" fill="none"/>';
  } else {
    brows = '<path d="M41 ' + (eyeY - 9) + ' Q47 ' + (eyeY - 11.5) + ' 53 ' + (eyeY - 9) + '" stroke="' + browColor + '" stroke-width="3" stroke-linecap="round" fill="none"/>' +
            '<path d="M67 ' + (eyeY - 9) + ' Q73 ' + (eyeY - 11.5) + ' 79 ' + (eyeY - 9) + '" stroke="' + browColor + '" stroke-width="3" stroke-linecap="round" fill="none"/>';
  }

  let eyes = '';
  if (state === 'celebra') {
    eyes = '<path d="M43 ' + (eyeY + 1) + ' Q48 ' + (eyeY - 5) + ' 53 ' + (eyeY + 1) + '" stroke="#0f172a" stroke-width="3.2" stroke-linecap="round" fill="none"/>' +
           '<path d="M67 ' + (eyeY + 1) + ' Q72 ' + (eyeY - 5) + ' 77 ' + (eyeY + 1) + '" stroke="#0f172a" stroke-width="3.2" stroke-linecap="round" fill="none"/>';
  } else {
    eyes = [
      '<g class="kgm-eye-lid">',
      '  <circle cx="48" cy="' + eyeY + '" r="3.9" fill="#0f172a"/>',
      '  <circle cx="49.4" cy="' + (eyeY - 1.3) + '" r="1.35" fill="#ffffff"/>',
      '  <circle cx="72" cy="' + eyeY + '" r="3.9" fill="#0f172a"/>',
      '  <circle cx="73.4" cy="' + (eyeY - 1.3) + '" r="1.35" fill="#ffffff"/>',
      '</g>',
    ].join('');
  }

  const glassSvg = glasses
    ? '<g fill="none" stroke="#d4a017" stroke-width="2.4">' +
      '<circle cx="48" cy="' + eyeY + '" r="9.5" fill="rgba(255,255,255,0.22)"/>' +
      '<circle cx="72" cy="' + eyeY + '" r="9.5" fill="rgba(255,255,255,0.22)"/>' +
      '<path d="M57.5 ' + eyeY + ' L62.5 ' + eyeY + '" stroke-linecap="round"/>' +
      '</g>'
    : '';

  return brows + eyes + glassSvg;
}

function renderMouth(state, { y = 69, lipColor = '#991b1b' } = {}) {
  if (state === 'celebra' || state === 'feliz') {
    return [
      '<path d="M49 ' + (y - 2) + ' Q60 ' + (y + 11) + ' 71 ' + (y - 2) + ' Z" fill="' + lipColor + '"/>',
      '<path d="M51 ' + (y - 1.5) + ' Q60 ' + (y + 2.5) + ' 69 ' + (y - 1.5) + ' Z" fill="#ffffff"/>',
    ].join('');
  }
  if (state === 'saluda') {
    return '<path d="M50 ' + (y - 1) + ' Q60 ' + (y + 8) + ' 70 ' + (y - 1) + '" stroke="#0f172a" stroke-width="3" stroke-linecap="round" fill="none"/>';
  }
  if (state === 'triste') {
    return '<path d="M52 ' + (y + 4) + ' Q60 ' + (y - 3) + ' 68 ' + (y + 4) + '" stroke="#0f172a" stroke-width="2.8" stroke-linecap="round" fill="none"/>';
  }
  return '<path d="M52 ' + y + ' Q60 ' + (y + 5.5) + ' 68 ' + y + '" stroke="#0f172a" stroke-width="2.8" stroke-linecap="round" fill="none"/>';
}

function renderKelffren(state, badge) {
  const bg = badge
    ? '<circle cx="60" cy="60" r="54" fill="#dbeafe"/><circle cx="60" cy="60" r="54" fill="none" stroke="#102a4a" stroke-opacity="0.12" stroke-width="2"/>'
    : '';

  const waveHand = (state === 'saluda' || state === 'celebra')
    ? [
        '<g class="kgm-wave-hand">',
        '  <path d="M92 88 Q103 74 101 58" stroke="#102a4a" stroke-width="11" stroke-linecap="round" fill="none"/>',
        '  <circle cx="101" cy="54" r="7.5" fill="#d99b6c"/>',
        '  <path d="M97 50 L96 44 M101 48 L101 42 M105 50 L106 44" stroke="#d99b6c" stroke-width="2.8" stroke-linecap="round"/>',
        '</g>',
      ].join('')
    : '';

  const leftCelebrateArm = state === 'celebra'
    ? [
        '<g class="kgm-wave-hand">',
        '  <path d="M28 88 Q17 74 19 58" stroke="#102a4a" stroke-width="11" stroke-linecap="round" fill="none"/>',
        '  <circle cx="19" cy="54" r="7.5" fill="#d99b6c"/>',
        '</g>',
      ].join('')
    : '';

  return [
    bg,
    '<g class="kgm-body-group">',
    '  <path d="M24 108 C26 86 40 78 60 78 C80 78 94 86 96 108 Z" fill="#102a4a"/>',
    '  <path d="M46 79 L60 95 L74 79 Z" fill="#16a34a"/>',
    '  <path d="M60 88 L60 108" stroke="#d4a017" stroke-width="2.6" stroke-linecap="round"/>',
    '  <circle cx="76" cy="94" r="5" fill="#d4a017"/>',
    '  <path d="M74.5 91.5 L74.5 96.5 M74.5 94 L77.5 91.5 M75.5 93.6 L77.8 96.5" stroke="#102a4a" stroke-width="1.5" stroke-linecap="round"/>',
    leftCelebrateArm,
    waveHand,
    '  <rect x="52" y="70" width="16" height="13" rx="6" fill="#c68658"/>',
    '  <g class="kgm-head-group">',
    '    <circle cx="33" cy="57" r="6.5" fill="#d99b6c"/>',
    '    <circle cx="87" cy="57" r="6.5" fill="#d99b6c"/>',
    '    <rect x="35" y="27" width="50" height="51" rx="23" fill="#e2a87b"/>',
    '    <path d="M60 27 H62 C74.7 27 85 37.3 85 50 V55 C85 67.7 74.7 78 62 78 H60 Z" fill="#d49567" fill-opacity="0.28"/>',
    '    <path d="M33 48 C33 30 45 20 61 20 C77 20 87 30 87 47 C84 39 77 35 68 35 C58 35 53 31 46 34 C40 37 36 42 33 48 Z" fill="#182030"/>',
    '    <path d="M44 25 Q58 17 74 24" stroke="#2d3a54" stroke-width="3" stroke-linecap="round" fill="none"/>',
    '    <path d="M39 63 C40 74 49 79 60 79 C71 79 80 74 81 63 C77 69 70 73 60 73 C50 73 43 69 39 63 Z" fill="#1e293b" fill-opacity="0.22"/>',
    (state === 'feliz' || state === 'celebra')
      ? '    <ellipse cx="43" cy="63" rx="4.5" ry="2.6" fill="#f97316" fill-opacity="0.28"/><ellipse cx="77" cy="63" rx="4.5" ry="2.6" fill="#f97316" fill-opacity="0.28"/>'
      : '',
    renderEyesAndBrows(state, { browColor: '#182030', eyeY: 54 }),
    renderMouth(state, { y: 68, lipColor: '#7f1d1d' }),
    '  </g>',
    '</g>',
    renderSparkles(state),
  ].join('');
}

function renderMrsJohnson(state, badge) {
  const bg = badge
    ? '<circle cx="60" cy="60" r="54" fill="#fef3c7"/><circle cx="60" cy="60" r="54" fill="none" stroke="#d4a017" stroke-opacity="0.28" stroke-width="2"/>'
    : '';

  return [
    bg,
    '<g class="kgm-body-group">',
    '  <path d="M24 108 C27 86 41 79 60 79 C79 79 93 86 96 108 Z" fill="#1e40af"/>',
    '  <path d="M48 79 Q60 93 72 79 Z" fill="#f8fafc"/>',
    '  <circle cx="52" cy="84" r="2.2" fill="#fef3c7"/><circle cx="57" cy="86" r="2.2" fill="#fef3c7"/><circle cx="63" cy="86" r="2.2" fill="#fef3c7"/><circle cx="68" cy="84" r="2.2" fill="#fef3c7"/>',
    '  <rect x="53" y="70" width="14" height="12" rx="5" fill="#eab89b"/>',
    '  <g class="kgm-head-group">',
    '    <path d="M28 54 C28 30 42 19 60 19 C78 19 92 30 92 54 C92 67 86 73 79 73 L41 73 C34 73 28 67 28 54 Z" fill="#cbd5e1"/>',
    '    <circle cx="34" cy="57" r="5.5" fill="#f4cbb1"/>',
    '    <circle cx="86" cy="57" r="5.5" fill="#f4cbb1"/>',
    '    <rect x="36" y="29" width="48" height="49" rx="22" fill="#f7d3bc"/>',
    '    <path d="M35 46 C37 31 48 24 61 24 C74 24 83 32 85 45 C78 37 69 34 60 35 C50 36 42 39 35 46 Z" fill="#e2e8f0"/>',
    '    <path d="M44 27 Q60 21 76 28" stroke="#94a3b8" stroke-width="2.4" stroke-linecap="round" fill="none"/>',
    '    <ellipse cx="43" cy="63" rx="4.5" ry="2.6" fill="#fb7185" fill-opacity="0.32"/>',
    '    <ellipse cx="77" cy="63" rx="4.5" ry="2.6" fill="#fb7185" fill-opacity="0.32"/>',
    renderEyesAndBrows(state, { browColor: '#64748b', eyeY: 54, glasses: true }),
    renderMouth(state, { y: 69, lipColor: '#be123c' }),
    '  </g>',
    '</g>',
    renderSparkles(state),
  ].join('');
}

function renderMrCarter(state, badge) {
  const bg = badge
    ? '<circle cx="60" cy="60" r="54" fill="#e0f2fe"/><circle cx="60" cy="60" r="54" fill="none" stroke="#102a4a" stroke-opacity="0.14" stroke-width="2"/>'
    : '';

  return [
    bg,
    '<g class="kgm-body-group">',
    '  <path d="M23 108 C26 85 40 78 60 78 C80 78 94 85 97 108 Z" fill="#102a4a"/>',
    '  <path d="M46 78 L60 99 L74 78 Z" fill="#e0f2fe"/>',
    '  <path d="M57 83 L63 83 L62 103 L60 106 L58 103 Z" fill="#2563eb"/>',
    '  <rect x="71" y="92" width="12" height="7" rx="2" fill="#d4a017"/>',
    '  <rect x="52" y="70" width="16" height="12" rx="5" fill="#7c4a2d"/>',
    '  <g class="kgm-head-group">',
    '    <circle cx="33" cy="57" r="6" fill="#8d5534"/>',
    '    <circle cx="87" cy="57" r="6" fill="#8d5534"/>',
    '    <rect x="35" y="27" width="50" height="51" rx="21" fill="#9c603c"/>',
    '    <path d="M35 44 C35 28 45 21 60 21 C75 21 85 28 85 44 C82 36 74 33 60 33 C46 33 38 36 35 44 Z" fill="#1e1b18"/>',
    '    <path d="M50 64 Q60 61 70 64" stroke="#1e1b18" stroke-width="3.2" stroke-linecap="round" fill="none"/>',
    renderEyesAndBrows(state, { browColor: '#1e1b18', eyeY: 53 }),
    renderMouth(state, { y: 69, lipColor: '#7f1d1d' }),
    '  </g>',
    '</g>',
    renderSparkles(state),
  ].join('');
}

function renderAna(state, badge) {
  const bg = badge
    ? '<circle cx="60" cy="60" r="54" fill="#dcfce7"/><circle cx="60" cy="60" r="54" fill="none" stroke="#16a34a" stroke-opacity="0.22" stroke-width="2"/>'
    : '';

  return [
    bg,
    '<g class="kgm-body-group">',
    '  <path d="M82 40 C98 42 103 60 95 76 C89 69 85 58 81 50 Z" fill="#271c19"/>',
    '  <circle cx="85" cy="44" r="4" fill="#d4a017"/>',
    '  <path d="M25 108 C28 86 41 79 60 79 C79 79 92 86 95 108 Z" fill="#16a34a"/>',
    '  <path d="M49 79 L60 91 L71 79 Z" fill="#15803d"/>',
    '  <circle cx="60" cy="94" r="2" fill="#dcfce7"/>',
    '  <rect x="53" y="70" width="14" height="12" rx="5" fill="#d19063"/>',
    '  <g class="kgm-head-group">',
    '    <circle cx="34" cy="57" r="5.5" fill="#dfa074"/>',
    '    <circle cx="86" cy="57" r="5.5" fill="#dfa074"/>',
    '    <circle cx="34" cy="63" r="2.2" fill="#d4a017"/>',
    '    <circle cx="86" cy="63" r="2.2" fill="#d4a017"/>',
    '    <rect x="36" y="29" width="48" height="49" rx="22" fill="#e6aa80"/>',
    '    <path d="M34 49 C34 29 45 20 61 20 C76 20 86 30 86 48 C81 39 73 35 63 34 C51 33 41 39 34 49 Z" fill="#271c19"/>',
    '    <ellipse cx="43" cy="63" rx="4.4" ry="2.5" fill="#f97316" fill-opacity="0.26"/>',
    '    <ellipse cx="77" cy="63" rx="4.4" ry="2.5" fill="#f97316" fill-opacity="0.26"/>',
    renderEyesAndBrows(state, { browColor: '#271c19', eyeY: 54 }),
    renderMouth(state, { y: 69, lipColor: '#9f1239' }),
    '  </g>',
    '</g>',
    renderSparkles(state),
  ].join('');
}

function extenderMedioCuerpo(id, inner) {
  const colors = {
    'kelffren': ['#102a4a', '#0b2039', '#d99b6c'],
    'mrs-johnson': ['#1e40af', '#1d368f', '#f4cbb1'],
    'mr-carter': ['#102a4a', '#0b2039', '#7c4a2d'],
    'ana': ['#16a34a', '#15803d', '#dfa074'],
  }[id] || ['#102a4a', '#0b2039', '#d99b6c'];
  const [cloth, shade, skin] = colors;
  const body = [
    '<g class="kgm-half-body">',
    '<path d="M29 94 Q20 101 18 119 L16 139 Q17 148 25 147 L34 130 L37 153 H84 L85 130 L96 145 Q104 147 105 138 L99 115 Q96 98 88 93 Z" fill="' + shade + '"/>',
    '<path d="M29 96 H91 L88 154 H32 Z" fill="' + cloth + '"/>',
    '<path d="M60 108 V153" stroke="' + shade + '" stroke-width="2"/>',
    '<circle cx="64" cy="118" r="1.8" fill="#d4a017"/><circle cx="64" cy="130" r="1.8" fill="#d4a017"/><circle cx="64" cy="142" r="1.8" fill="#d4a017"/>',
    '<ellipse cx="21.5" cy="148" rx="5.5" ry="6.5" fill="' + skin + '"/>',
    '<ellipse cx="101" cy="145" rx="5.5" ry="6.5" fill="' + skin + '"/>',
    '</g>',
  ].join('');
  return inner.replace('<g class="kgm-body-group">', '<g class="kgm-body-group">' + body);
}

/**
 * Devuelve un string SVG inline del personaje solicitado con la expresión dada.
 * @param {"kelffren"|"mrs-johnson"|"mr-carter"|"ana"|string} nombre
 * @param {"neutral"|"feliz"|"triste"|"saluda"|"celebra"|"parpadea"|string} estado
 * @param {{ size?: number, className?: string, label?: string, decorative?: boolean, animated?: boolean, badge?: boolean, medioCuerpo?: boolean }} [opts]
 * @returns {string}
 */
export function personaje(nombre = 'kelffren', estado = 'neutral', opts = {}) {
  const id = normalizarPersonaje(nombre);
  const st = normalizarEstado(estado);
  const size = Math.max(24, Number(opts.size) || 96);
  const animated = opts.animated !== false;
  const badge = opts.badge !== false;
  const decorative = opts.decorative === true;
  const label = opts.label || (LABELS[id] + ' (' + st + ')');

  let inner = '';
  if (id === 'mrs-johnson') inner = renderMrsJohnson(st, badge);
  else if (id === 'mr-carter') inner = renderMrCarter(st, badge);
  else if (id === 'ana') inner = renderAna(st, badge);
  else inner = renderKelffren(st, badge);

  const medioCuerpo = opts.medioCuerpo === true;
  if (medioCuerpo) inner = extenderMedioCuerpo(id, inner);

  const cls = [
    'kgm-char-svg',
    'is-char-' + id,
    'is-state-' + st,
    animated ? 'is-animated' : '',
    opts.className || '',
  ].filter(Boolean).join(' ');

  const a11y = decorative
    ? 'aria-hidden="true"'
    : 'role="img" aria-label="' + escapeAttr(label) + '"';

  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + (medioCuerpo ? '0 10 120 144' : '0 0 120 120') + '" ' +
    'width="' + size + '" height="' + Math.round(medioCuerpo ? size * 1.2 : size) + '" ' +
    'style="--kgm-char-size:' + size + 'px" ' +
    'class="' + escapeAttr(cls) + '" ' + a11y + '>' +
    inner +
    '</svg>'
  );
}

/**
 * Fondo plano SVG para escenas del curso.
 * tipo: 'tienda' dibuja escaparate, toldo, estantes y puerta.
 * Cualquier otro tipo usa la ciudad genérica ('ciudad').
 */
export function escena(tipo = 'ciudad') {
  const key = cleanKey(tipo);
  const tienda = key === 'tienda';
  let art = '';
  if (tienda) {
    let awning = '';
    for (let i = 0; i < 10; i++) {
      const x = 40 + i * 40;
      const color = i % 2 === 0 ? '#16a34a' : '#fffaf0';
      awning += '<path d="M' + (x + (i - 5) * -1) + ' 48 H' + (x + 40 + (i - 4) * -1) + ' L' + (x + 40) + ' 88 Q' + (x + 20) + ' 108 ' + x + ' 88 Z" fill="' + color + '"/>';
    }
    art = [
      '',
      '<circle cx="442" cy="28" r="34" fill="#f5d77e"/>',
      '<rect x="28" y="0" width="424" height="342" fill="#102a4a"/>',
      '<rect x="40" y="14" width="400" height="36" fill="#102a4a"/>',
      '<path d="M240 18 L244 27 L254 28 L246 34 L249 44 L240 38 L231 44 L234 34 L226 28 L236 27 Z" fill="#d4a017"/>',
      '<rect x="150" y="28" width="72" height="5" rx="2.5" fill="#d4a017"/><rect x="258" y="28" width="72" height="5" rx="2.5" fill="#d4a017"/>',
      '<rect x="40" y="88" width="400" height="248" fill="#f3e6c8"/>',
      // Escaparate y estantes
      '<rect x="52" y="108" width="270" height="204" rx="4" fill="#b8863b"/>',
      '<rect x="60" y="116" width="254" height="188" fill="#fff6df"/>',
      '<rect x="60" y="116" width="254" height="188" fill="#fbe8bd"/>',
      '<g>',
      '<rect x="72" y="136" width="22" height="34" rx="4" fill="#2563eb"/><rect x="77" y="129" width="12" height="9" rx="2" fill="#102a4a"/>',
      '<rect x="102" y="146" width="30" height="24" rx="3" fill="#d4a017"/><rect x="116" y="146" width="5" height="24" fill="#fffaf0"/>',
      '<path d="M143 170 V148 Q143 140 151 140 Q159 140 159 148 V170 Z" fill="#16a34a"/>',
      '<rect x="170" y="132" width="27" height="38" rx="3" fill="#e07a5f"/><rect x="203" y="143" width="22" height="27" rx="3" fill="#102a4a"/>',
      '<circle cx="245" cy="155" r="15" fill="#d4a017"/><rect x="241" y="139" width="8" height="8" fill="#102a4a"/>',
      '<rect x="270" y="137" width="30" height="33" rx="4" fill="#2563eb"/>',
      '<rect x="60" y="170" width="254" height="8" fill="#a86f32"/>',
      '<rect x="72" y="207" width="34" height="30" rx="3" fill="#16a34a"/><rect x="86" y="207" width="6" height="30" fill="#f5d77e"/>',
      '<path d="M116 237 L121 204 H139 L144 237 Z" fill="#e07a5f"/>',
      '<rect x="154" y="198" width="20" height="39" rx="3" fill="#2563eb"/><rect x="178" y="207" width="20" height="30" rx="3" fill="#d4a017"/>',
      '<rect x="210" y="201" width="36" height="36" rx="4" fill="#102a4a"/><rect x="224" y="201" width="7" height="36" fill="#fffaf0"/>',
      '<circle cx="270" cy="224" r="13" fill="#16a34a"/><rect x="287" y="211" width="17" height="26" rx="3" fill="#e07a5f"/>',
      '<rect x="60" y="237" width="254" height="8" fill="#a86f32"/>',
      '<rect x="74" y="270" width="38" height="34" rx="3" fill="#d4a017"/><rect x="120" y="260" width="24" height="44" rx="3" fill="#16a34a"/>',
      '<rect x="256" y="266" width="24" height="38" rx="3" fill="#2563eb"/><rect x="284" y="275" width="22" height="29" rx="3" fill="#e07a5f"/>',
      '<path d="M166 116 H184 L116 304 H98 Z M194 116 H202 L134 304 H126 Z" fill="#ffffff" opacity=".36"/>',
      '</g>',
      '<rect x="46" y="308" width="282" height="12" rx="3" fill="#102a4a"/>',
      '<rect x="54" y="320" width="266" height="16" fill="#1d4ed8"/>',
      // Puerta
      '<rect x="340" y="108" width="88" height="228" rx="4" fill="#102a4a"/>',
      '<rect x="348" y="116" width="72" height="220" fill="#1d4ed8"/>',
      '<rect x="356" y="126" width="56" height="112" rx="3" fill="#cfe4ef"/>',
      '<path d="M366 132 L374 132 L362 176 L362 158 Z" fill="#ffffff" opacity=".65"/>',
      '<path d="M384 142 V150" stroke="#102a4a" stroke-width="2"/>',
      '<rect x="366" y="150" width="36" height="18" rx="3" fill="#d4a017"/>',
      '<rect x="356" y="250" width="56" height="72" rx="3" fill="#1e40af"/>',
      '<circle cx="409" cy="242" r="3.5" fill="#f5d77e"/>',
      awning,
      '<rect x="34" y="44" width="412" height="8" rx="3" fill="#0f5132"/>',
      // Acera y plantas
      '<rect y="336" width="480" height="44" fill="#e5d7ba"/>',
      '<rect y="336" width="480" height="6" fill="#cbb892"/>',
      '<path d="M84 342 L70 380 M192 342 L186 380 M310 342 L314 380 M414 342 L430 380" stroke="#d4c3a2" stroke-width="3"/>',
      '<path d="M30 318 Q8 300 17 280 Q35 287 34 309 Q35 278 49 273 Q58 296 37 320 Z" fill="#16a34a"/>',
      '<path d="M20 316 H48 L44 348 H25 Z" fill="#d4a017"/>',
      '<path d="M449 322 Q434 303 443 289 Q453 297 453 311 Q458 286 470 285 Q477 306 454 325 Z" fill="#15803d"/>',
      '<path d="M438 320 H466 L461 350 H443 Z" fill="#b8863b"/>',
    ].join('');
  } else {
    art = [
      '',
      '<circle cx="394" cy="66" r="38" fill="#f5d77e"/>',
      '<path d="M48 72 Q52 54 72 57 Q84 40 104 53 Q126 50 130 72 Z" fill="#fffaf0"/>',
      '<path d="M236 48 Q240 35 256 37 Q267 23 284 35 Q301 33 305 48 Z" fill="#fffaf0"/>',
      '<g fill="#a9c3cc"><rect x="18" y="126" width="72" height="212"/><rect x="112" y="88" width="66" height="250"/><path d="M138 88 L145 48 L152 88 Z"/><rect x="204" y="118" width="82" height="220"/><rect x="310" y="102" width="62" height="236"/><rect x="390" y="142" width="76" height="196"/></g>',
      '<rect x="0" y="178" width="94" height="160" fill="#102a4a"/>',
      '<rect x="96" y="146" width="104" height="192" fill="#b8863b"/>',
      '<rect x="202" y="190" width="90" height="148" fill="#2563eb"/>',
      '<rect x="294" y="132" width="92" height="206" fill="#102a4a"/>',
      '<rect x="388" y="184" width="92" height="154" fill="#c98e4b"/>',
      '<rect x="292" y="124" width="96" height="10" fill="#d4a017"/>',
    ].join('');
    const buildings = [[0,178,94],[96,146,104],[202,190,90],[294,132,92],[388,184,92]];
    for (const [x,y,w] of buildings) {
      for (let yy=y+18; yy<310; yy+=34) {
        for (let xx=x+14; xx<x+w-18; xx+=25) {
          art += '<rect x="' + xx + '" y="' + yy + '" width="13" height="19" rx="2" fill="' + (((xx+yy)%3===0)?'#f5d77e':'#fff6df') + '" opacity=".88"/>';
        }
      }
    }
    art += [
      '<rect y="334" width="480" height="46" fill="#e5d7ba"/><rect y="334" width="480" height="6" fill="#cbb892"/>',
      '<rect x="43" y="286" width="10" height="52" fill="#8a6035"/><circle cx="48" cy="274" r="30" fill="#16a34a"/><circle cx="30" cy="288" r="20" fill="#15803d"/>',
      '<rect x="430" y="282" width="10" height="56" fill="#8a6035"/><circle cx="435" cy="268" r="32" fill="#16a34a"/><circle cx="454" cy="286" r="20" fill="#15803d"/>',
      '<rect x="390" y="226" width="5" height="112" fill="#102a4a"/><path d="M382 226 H403 L399 214 H386 Z" fill="#102a4a"/>',
    ].join('');
  }
  let upper = '';
  for (let n = 0; n < 3; n++) {
    upper += '<svg x="' + (13 + n * 28) + '%" y="4%" width="18%" height="24%" viewBox="0 0 64 76" preserveAspectRatio="xMidYMin meet">' +
      '<rect x="0" y="0" width="64" height="70" rx="5" fill="#0b2039"/>' +
      '<rect x="6" y="6" width="52" height="57" rx="3" fill="#f3e6c8"/>' +
      '<path d="M32 6 V63 M6 34 H58" stroke="#102a4a" stroke-width="4"/>' +
      '<rect x="-2" y="66" width="68" height="7" rx="2" fill="#d4a017"/></svg>';
  }
  if (tienda) {
    return '<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" class="kgm-scene-svg kgm-scene-svg--tienda" aria-hidden="true" focusable="false">' +
      '<g class="kgm-scene-upper"><rect x="5.833%" width="88.334%" height="100%" fill="#102a4a"/>' + upper + '</g>' +
      '<svg x="0" y="0" width="100%" height="100%" viewBox="0 0 480 380" preserveAspectRatio="xMidYMax meet">' + art + '</svg></svg>';
  }
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 380" preserveAspectRatio="xMidYMax meet" class="kgm-scene-svg kgm-scene-svg--' + (tienda ? 'tienda' : 'ciudad') + '" aria-hidden="true" focusable="false">' + art + '</svg>';
}

/** Elige el fondo según el lugar de la escena del día. */
export function escenaParaLugar(lugar) {
  const key = cleanKey(lugar);
  return /tienda|escaparte|escaparate|caja registradora|negocio|mostrador/.test(key) ? 'tienda' : 'ciudad';
}

/**
 * Crea un elemento DOM <span class="kgm-char"> con el SVG del personaje y un
 * método .setEstado(nuevoEstado) para cambiar su expresión en caliente.
 */
export function crearPersonajeEl(nombre = 'kelffren', estado = 'neutral', opts = {}) {
  const id = normalizarPersonaje(nombre);
  let current = normalizarEstado(estado);
  const span = document.createElement('span');
  span.className = 'kgm-char kgm-char--' + id + (opts.wrapClass ? ' ' + opts.wrapClass : '');
  span.dataset.personaje = id;

  const paint = (st) => {
    current = normalizarEstado(st);
    span.dataset.estado = current;
    span.innerHTML = personaje(id, current, opts);
  };

  paint(current);
  span.setEstado = paint;
  span.getEstado = () => current;
  return span;
}

if (typeof window !== 'undefined') {
  window.KeloPersonajes = Object.freeze({
    personaje,
    crearPersonajeEl,
    PERSONAJES,
    ESTADOS,
    normalizarPersonaje,
    normalizarEstado,
    escena,
    escenaParaLugar,
  });
}
