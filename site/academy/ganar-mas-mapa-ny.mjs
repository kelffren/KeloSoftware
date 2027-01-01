/**
 * ============================================================================
 * KELO ACADEMY — MAPA DIBUJADO DE NUEVA YORK («Inglés para Ganar Más»)
 * ============================================================================
 * 5 barrios de NY en SVG plano vectorial (paleta KELO), edificios que se
 * encienden al desbloquearse, avatar animado de Kelffren y cofres cada 3 días.
 * Sin dependencias externas. Respeta prefers-reduced-motion.
 * ============================================================================
 */

import { personaje } from './ganar-mas-personajes.mjs?v=personajes-1';

/* Mascota 3D de Kelffren (kelffren-mascota.mjs). El SVG plano queda como respaldo si el módulo falla. */
let mascotaPromise = null;
function conMascota(host, opts, alMontar) {
  if (!host) return;
  mascotaPromise ||= import('./kelffren-mascota.mjs?v=mascota-4b').catch(() => null);
  mascotaPromise.then((m) => {
    if (!m || !host.isConnected) return;
    try { const inst = m.ponerKelffren(host, opts); if (inst && alMontar) alMontar(inst); } catch {}
  });
}

const CHEST_STORAGE_KEY = 'kgm-chests-v1';

export const BARRIOS_NY = Object.freeze({
  1: {
    barrio: 'El Bronx · La Esquina',
    sky: 'linear-gradient(180deg, #dbeafe 0%, #eff6ff 100%)',
    bg: 'linear-gradient(180deg, #e0f2fe 0%, #dcfce7 55%, #fef3c7 100%)',
    accent: '#16a34a',
    road: '#334155',
  },
  2: {
    barrio: 'Queens · El Metro',
    sky: 'linear-gradient(180deg, #e0f2fe 0%, #dbeafe 100%)',
    bg: 'linear-gradient(180deg, #dbeafe 0%, #e0f2fe 52%, #dcfce7 100%)',
    accent: '#2563eb',
    road: '#334155',
  },
  3: {
    barrio: 'Brooklyn · El Puente',
    sky: 'linear-gradient(180deg, #fef3c7 0%, #e0f2fe 100%)',
    bg: 'linear-gradient(180deg, #e0f2fe 0%, #bae6fd 46%, #dcfce7 100%)',
    accent: '#0284c7',
    road: '#334155',
  },
  4: {
    barrio: 'Midtown · Central Park',
    sky: 'linear-gradient(180deg, #dcfce7 0%, #e0f2fe 100%)',
    bg: 'linear-gradient(180deg, #dcfce7 0%, #bbf7d0 50%, #e0f2fe 100%)',
    accent: '#15803d',
    road: '#1e293b',
  },
  5: {
    barrio: 'Manhattan · Skyline',
    sky: 'linear-gradient(180deg, #fef3c7 0%, #fde68a 100%)',
    bg: 'linear-gradient(180deg, #fef3c7 0%, #dbeafe 55%, #dcfce7 100%)',
    accent: '#d4a017',
    road: '#1e293b',
  },
});

/* Color propio de cada barrio (paleta KELO): suelo, parque, río y acento. */
export const COLORES_BARRIO = Object.freeze({
  1: { suelo: 'linear-gradient(180deg, #ffedd5 0%, #fed7aa 55%, #fef3c7 100%)', parque: '#86efac', rio: '#bae6fd', acento: '#ea580c', arbol: '#16a34a' }, // Bronx: ladrillo cálido
  2: { suelo: 'linear-gradient(180deg, #dbeafe 0%, #bfdbfe 55%, #e0f2fe 100%)', parque: '#a7f3d0', rio: '#93c5fd', acento: '#2563eb', arbol: '#15803d' }, // Queens: azul metro
  3: { suelo: 'linear-gradient(180deg, #e0f2fe 0%, #cffafe 50%, #dcfce7 100%)', parque: '#bbf7d0', rio: '#7dd3fc', acento: '#0e7490', arbol: '#0f766e' }, // Brooklyn: agua del puente
  4: { suelo: 'linear-gradient(180deg, #dcfce7 0%, #bbf7d0 55%, #ecfccb 100%)', parque: '#86efac', rio: '#bae6fd', acento: '#15803d', arbol: '#166534' }, // Midtown: verde Central Park
  5: { suelo: 'linear-gradient(180deg, #fef3c7 0%, #fde68a 50%, #fef9c3 100%)', parque: '#d9f99d', rio: '#93c5fd', acento: '#b8860b', arbol: '#4d7c0f' }, // Manhattan: dorado skyline
});

function aplicarColorBarrio(el, uNum) {
  const c = COLORES_BARRIO[Number(uNum)] || COLORES_BARRIO[1];
  el.style.setProperty('--kgm-barrio-suelo', c.suelo);
  el.style.setProperty('--kgm-barrio-parque', c.parque);
  el.style.setProperty('--kgm-barrio-rio', c.rio);
  el.style.setProperty('--kgm-barrio-acento', c.acento);
  el.style.setProperty('--kgm-barrio-arbol', c.arbol);
}


/* ============================================================================
   Mapa vivo: fondo animado ligero (taxis, gente, nubes) y día/noche por hora real.
   ============================================================================ */

/** Fase del día según la hora local real del dispositivo. */
export function faseDelDia(fecha = new Date()) {
  const h = fecha.getHours();
  if (h >= 6 && h < 8) return 'amanecer';
  if (h >= 8 && h < 18) return 'dia';
  if (h >= 18 && h < 20) return 'atardecer';
  return 'noche';
}

const prefiereQuieto = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

function aplicarFase(el) {
  if (!el) return;
  const fase = faseDelDia();
  if (el.dataset.fase !== fase) el.dataset.fase = fase;
}

/* Revisa la fase cada minuto y al volver a la pestaña (sin trabajo si nada cambió). */
let relojFase = 0;
function vigilarFase() {
  if (relojFase || typeof window === 'undefined') return;
  const revisar = () => document.querySelectorAll('.kgm-ny-map, .kgm-ny-unit-head').forEach(aplicarFase);
  relojFase = window.setInterval(revisar, 60000);
  document.addEventListener('visibilitychange', () => {
    document.documentElement.classList.toggle('kgm-vivo-oculto', document.hidden);
    if (!document.hidden) revisar();
  });
}

const TAXI_SVG = '<svg viewBox="0 0 36 16" aria-hidden="true"><rect x="1" y="6" width="34" height="8" rx="3" fill="#facc15"/><path d="M8 6 L12 1.5 H24 L28 6 Z" fill="#fde047"/><path d="M13 5.5 L14.5 3 H18 V5.5 Z M20 3 H23 L25 5.5 H20 Z" fill="#102a4a" opacity="0.75"/><rect x="1" y="9" width="34" height="1.6" fill="#102a4a" opacity="0.35"/><circle cx="9" cy="14" r="2.6" fill="#0a1b33"/><circle cx="27" cy="14" r="2.6" fill="#0a1b33"/><rect x="33" y="7.5" width="2" height="2" rx="0.6" fill="#fff7ed"/></svg>';
const personaSvg = (ropa, piel) => '<svg viewBox="0 0 10 20" aria-hidden="true"><circle cx="5" cy="3.2" r="2.8" fill="' + piel + '"/><rect x="2" y="6.5" width="6" height="8" rx="2.4" fill="' + ropa + '"/><rect x="2.4" y="14" width="2" height="5.5" rx="1" fill="#102a4a"/><rect x="5.6" y="14" width="2" height="5.5" rx="1" fill="#102a4a"/></svg>';
const FAROLA_SVG = '<svg viewBox="0 0 20 44" aria-hidden="true"><circle class="kgm-vivo-luz" cx="10" cy="9" r="9"/><rect x="9" y="8" width="2" height="34" rx="1" fill="#334155"/><rect x="6" y="41" width="8" height="2.5" rx="1" fill="#334155"/><path d="M5 4 H15 L13.5 10 H6.5 Z" fill="#475569"/><rect class="kgm-vivo-bombilla" x="7" y="5.5" width="6" height="4" rx="1.5" fill="#fef9c3"/></svg>';

/**
 * Capa de vida entre la avenida y los edificios (queda detrás de edificios, estrellas y cofres).
 * Taxis y gente cruzan solo por los pasillos horizontales entre filas, donde no hay edificios.
 */
function buildVidaMapa(stage, coords, count) {
  const vida = document.createElement('div');
  vida.className = 'kgm-vivo';
  vida.setAttribute('aria-hidden', 'true');
  const pasillo = (i) => coords[i].y + 141; // centro del hueco entre la fila i y la i+1
  const quieto = prefiereQuieto();
  const piezas = [];
  const mover = (cls, html, y, dir, dur, retraso) => {
    const carril = document.createElement('div');
    carril.className = 'kgm-vivo-carril ' + cls + (dir < 0 ? ' va-izq' : '');
    carril.style.top = y + 'px';
    const pieza = document.createElement('div');
    pieza.className = 'kgm-vivo-pieza';
    pieza.innerHTML = html;
    carril.append(pieza);
    vida.append(carril);
    piezas.push({ carril, dir, dur, retraso });
  };
  const nPasillos = Math.max(0, count - 1);
  if (nPasillos > 0) {
    // Farolas (estáticas): dan luz de noche.
    for (let i = 0; i < nPasillos; i++) {
      const f = document.createElement('div');
      f.className = 'kgm-vivo-farola';
      f.style.top = (pasillo(i) - 30) + 'px';
      f.style.left = (i % 2 === 0 ? 50 : 44) + '%';
      f.innerHTML = FAROLA_SVG;
      vida.append(f);
    }
    if (!quieto) {
      mover('kgm-vivo-taxi', TAXI_SVG, pasillo(0) - 6, 1, 9000, 0);
      if (nPasillos > 2) mover('kgm-vivo-taxi', TAXI_SVG, pasillo(nPasillos - 1) - 6, -1, 11000, 3500);
      const p1 = Math.min(1, nPasillos - 1);
      mover('kgm-vivo-persona', personaSvg('#2563eb', '#c68642'), pasillo(p1) - 10, -1, 22000, 0);
      if (nPasillos > 3) mover('kgm-vivo-persona', personaSvg('#16a34a', '#8d5524'), pasillo(2) - 10, 1, 26000, 6000);
    }
  }
  stage.append(vida);

  if (quieto || !piezas.length || typeof piezas[0].carril.animate !== 'function') return;
  const anims = [];
  const lanzar = () => {
    anims.splice(0).forEach((a) => a.cancel());
    const W = stage.clientWidth || 343;
    for (const pz of piezas) {
      const w = pz.carril.firstChild.offsetWidth || 30;
      const desde = pz.dir > 0 ? -w - 4 : W + 4;
      const hasta = pz.dir > 0 ? W + 4 : -w - 4;
      const a = pz.carril.animate(
        [{ transform: 'translateX(' + desde + 'px)' }, { transform: 'translateX(' + hasta + 'px)' }],
        { duration: pz.dur, iterations: Infinity, delay: -pz.retraso, easing: 'linear' },
      );
      anims.push(a);
    }
  };
  lanzar();
  let visible = true;
  const sincronizar = () => {
    const correr = visible && !document.hidden && vida.isConnected;
    anims.forEach((a) => { if (correr) a.play(); else a.pause(); });
  };
  if (typeof IntersectionObserver !== 'undefined') {
    const io = new IntersectionObserver((entries) => {
      if (!vida.isConnected) { io.disconnect(); anims.forEach((a) => a.cancel()); return; }
      visible = entries.some((e) => e.isIntersecting);
      sincronizar();
    }, { rootMargin: '40px' });
    io.observe(vida);
  }
  document.addEventListener('visibilitychange', sincronizar);
  if (typeof ResizeObserver !== 'undefined') {
    let ancho = stage.clientWidth;
    const ro = new ResizeObserver(() => {
      if (!vida.isConnected) { ro.disconnect(); return; }
      if (Math.abs(stage.clientWidth - ancho) > 2) { ancho = stage.clientWidth; lanzar(); sincronizar(); }
    });
    ro.observe(stage);
  }
  sincronizar();
}


/**
 * El mapa se colorea al avanzar: desde el día actual hacia abajo queda en grisalla.
 * Al completar un día (unlockDay) la frontera baja con una transición.
 */
function aplicarAvance(board, stage, coords, dias, cur, unlockDay) {
  const gris = board.querySelector('.kgm-avance-gris');
  if (!gris) return;
  const primero = dias[0], ultimo = dias[dias.length - 1];
  const total = () => board.offsetHeight || 1;
  const yDe = (d) => {
    const pt = coords.find((c) => c.d === d);
    if (!pt) return null;
    return stage.offsetTop + pt.y + 142; // justo debajo de las estrellas de ese día
  };
  let frente;
  if (cur > ultimo) frente = total();
  else if (cur < primero) frente = 0;
  else frente = yDe(cur) ?? total();
  const poner = (px) => gris.style.setProperty('--kgm-avance', Math.max(0, Math.round(px)) + 'px');
  if (unlockDay > 0 && unlockDay >= primero && unlockDay <= ultimo && unlockDay < cur && !prefiereQuieto()) {
    const desde = unlockDay === primero ? stage.offsetTop : (yDe(unlockDay) ?? 0);
    poner(desde);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      gris.classList.add('kgm-avance-anima');
      poner(frente);
    }));
  } else {
    poner(frente);
  }
  board.dataset.avance = String(Math.round(frente));
}

function readOpenedChests(storage) {
  try {
    const raw = (storage || window.localStorage).getItem(CHEST_STORAGE_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(arr) ? arr.map(Number) : []);
  } catch {
    return new Set();
  }
}

function markChestOpened(storage, dayNum) {
  try {
    const set = readOpenedChests(storage);
    set.add(Number(dayNum));
    (storage || window.localStorage).setItem(CHEST_STORAGE_KEY, JSON.stringify([...set]));
  } catch {}
}

export function dayStars(plan30d, d, isDone) {
  const rec = plan30d?.days?.[d];
  if (rec && typeof rec.stars === 'number') return Math.max(0, Math.min(3, Math.round(rec.stars)));
  if (rec && typeof rec.score === 'number') {
    if (rec.score >= 85) return 3;
    if (rec.score >= 65) return 2;
    if (rec.score > 0) return 1;
  }
  return isDone ? 3 : 0;
}

function buildHeaderSkylineSvg(uNum) {
  const n = Number(uNum) || 1;
  const palettes = {
    1: ['#93c5fd', '#60a5fa', '#102a4a'],
    2: ['#93c5fd', '#2563eb', '#16a34a'],
    3: ['#d6b58c', '#a77c52', '#92400e'],
    4: ['#93c5fd', '#102a4a', '#2563eb'],
    5: ['#102a4a', '#2563eb', '#16a34a'],
  };
  const pal = palettes[n] || palettes[1];
  const heights = [34, 48, 28, 58, 40, 32, 52, 38, 64, 44, 30, 50, 36, 60, 42];
  let out = '<svg class="kgm-ny-unit-sky" viewBox="0 0 1600 100" preserveAspectRatio="xMidYMax slice" aria-hidden="true">';
  out += '<circle cx="940" cy="28" r="15" fill="#facc15" opacity="0.55"/>';
  out += '<path d="M0 86 Q200 68 400 84 T800 80 T1200 82 T1600 78 V100 H0 Z" fill="#bbf7d0" opacity="0.7"/>';

  for (let i = 0; i < 40; i++) {
    const x = i * 40 + (i % 3) * 3;
    // Deja espacio visual para los monumentos centrales de cada barrio.
    if ((n === 3 || n === 4 || n === 5) && x > 740 && x < 900) continue;
    const h = n === 1 ? heights[i % heights.length] * 0.78 : heights[(i * 7 + n) % heights.length];
    const w = 25 + (i % 3) * 4;
    const y = 94 - h;
    const col = pal[i % pal.length];
    out += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="2" fill="' + col + '" opacity="' + (col === '#102a4a' ? '0.28' : '0.42') + '"/>';
    for (let wy = y + 9; wy < 85; wy += 13) {
      out += '<rect class="kgm-win" x="' + (x + 6) + '" y="' + wy + '" width="4" height="5" rx="1" fill="#ffffff" opacity="0.8"/>';
      out += '<rect class="kgm-win" x="' + (x + 15) + '" y="' + wy + '" width="4" height="5" rx="1" fill="#ffffff" opacity="0.8"/>';
    }
    if (n === 1 && i % 4 === 1) {
      out += '<path d="M' + (x + 10) + ' ' + y + ' v-7 h10 v7 M' + (x + 8) + ' ' + (y - 7) + ' l7 -5 l7 5 Z" fill="#92400e" opacity="0.35" stroke="#92400e" stroke-opacity="0.35"/>';
    }
  }

  if (n === 2) {
    out += '<path d="M0 72 H1600" stroke="#102a4a" stroke-opacity="0.4" stroke-width="5"/>';
    for (let x = 20; x < 1600; x += 80) out += '<path d="M' + x + ' 74 V94" stroke="#102a4a" stroke-opacity="0.28" stroke-width="4"/>';
    out += '<rect x="750" y="51" width="112" height="20" rx="6" fill="#16a34a" opacity="0.7"/>';
    for (let x = 760; x < 854; x += 19) out += '<rect x="' + x + '" y="55" width="12" height="9" rx="2" fill="#ffffff" opacity="0.9"/>';
  } else if (n === 3) {
    out += '<path d="M650 70 Q740 20 770 20 Q820 86 870 20 Q910 20 990 70" fill="none" stroke="#92400e" stroke-opacity="0.55" stroke-width="3"/>';
    for (const x of [762, 862]) {
      out += '<path d="M' + x + ' 94 V18 h16 V94 Z" fill="#92400e" opacity="0.58"/>';
      out += '<path d="M' + (x + 4) + ' 94 V52 q4 -12 8 0 V94" fill="#fff7ed" opacity="0.85"/>';
    }
    out += '<path d="M640 68 H1000" stroke="#92400e" stroke-opacity="0.65" stroke-width="5"/>';
  } else if (n === 4) {
    out += '<path d="M814 94 V9 M800 94 V30 H828 V94 M790 94 V44 H838 V94 M780 94 V56 H848 V94" fill="#102a4a" stroke="#102a4a" stroke-opacity="0.35" stroke-width="2" opacity="0.38"/>';
    for (const x of [650, 700, 740, 870, 910, 990, 1040]) {
      out += '<path d="M' + x + ' 80 V94" stroke="#92400e" stroke-width="4" opacity="0.5"/><circle cx="' + x + '" cy="73" r="15" fill="#16a34a" opacity="0.55"/><circle cx="' + (x + 10) + '" cy="79" r="11" fill="#22c55e" opacity="0.55"/>';
    }
  } else if (n === 5) {
    out += '<path d="M820 3 L835 94 H805 Z" fill="#102a4a" opacity="0.5"/>';
    out += '<path d="M850 94 V40 H860 V28 H874 V94 Z" fill="#2563eb" opacity="0.4"/>';
    out += '<path d="M762 94 V48 H776 V34 H788 V94 Z" fill="#16a34a" opacity="0.45"/>';
  }

  out += '<path d="M0 92 H1600 V100 H0 Z" fill="' + (n === 3 || n === 5 ? '#93c5fd' : '#86efac') + '" opacity="0.65"/>';
  return out + '</svg>';
}

function buildNeighborhoodBackdropSvg(uNum, gris = false) {
  const n = Number(uNum) || 1;
  return [
    '<svg class="kgm-ny-scene-bg' + (gris ? ' kgm-avance-gris' : '') + '" viewBox="0 0 400 720" preserveAspectRatio="none" aria-hidden="true">',
    (gris ? '  <rect class="kgm-avance-suelo" x="0" y="0" width="400" height="720"/>' : ''),
    // Río Hudson / East River serpenteando por un costado
    '  <path class="kgm-rio" d="M330 0 C370 110 310 220 355 340 C390 450 325 580 365 720 L400 720 L400 0 Z" fill="#bae6fd" opacity="0.55"/>',
    '  <path d="M348 90 Q360 110 348 130 M356 270 Q368 290 356 310 M344 490 Q356 510 344 530" stroke="#ffffff" stroke-width="3" stroke-linecap="round" fill="none" opacity="0.6"/>',
    // Parque de barrio (árboles vectoriales)
    '  <ellipse class="kgm-parque" cx="48" cy="170" rx="68" ry="86" fill="#bbf7d0" opacity="0.65"/>',
    '  <ellipse class="kgm-parque" cx="340" cy="430" rx="74" ry="82" fill="#bbf7d0" opacity="0.52"/>',
    '  <circle class="kgm-arbol" cx="34" cy="150" r="16" fill="#22c55e" opacity="0.45"/>',
    '  <circle class="kgm-arbol" cx="58" cy="166" r="13" fill="#16a34a" opacity="0.38"/>',
    '  <circle class="kgm-arbol" cx="36" cy="540" r="18" fill="#22c55e" opacity="0.4"/>',
    '  <circle class="kgm-arbol" cx="64" cy="558" r="14" fill="#16a34a" opacity="0.34"/>',
    // Cuadrícula sutil de calles de Nueva York
    '  <path d="M0 120 L400 120 M0 260 L400 260 M0 400 L400 400 M0 540 L400 540" stroke="#102a4a" stroke-opacity="0.06" stroke-width="6"/>',
    '  <path d="M90 0 L90 720 M290 0 L290 720" stroke="#102a4a" stroke-opacity="0.05" stroke-width="5"/>',
    // Nubes vectoriales ligeras: derivan despacio (solo transform) y se pausan fuera de pantalla
    '  <g class="kgm-vivo-cloud kgm-vivo-cloud--a"><g fill="#ffffff" opacity="0.72" transform="translate(132 -8)">',
    '    <rect x="28" y="24" width="64" height="18" rx="9"/>',
    '    <circle cx="48" cy="24" r="10"/>',
    '    <circle cx="66" cy="22" r="12"/>',
    '  </g></g>',
    '  <g class="kgm-vivo-cloud kgm-vivo-cloud--b"><g fill="#ffffff" opacity="0.6" transform="translate(20 40) scale(0.7)">',
    '    <rect x="28" y="24" width="64" height="18" rx="9"/>',
    '    <circle cx="48" cy="24" r="10"/>',
    '    <circle cx="66" cy="22" r="12"/>',
    '  </g></g>',
    '</svg>',
  ].filter((linea) => !(gris && linea.includes('kgm-vivo-cloud'))).join('');
}

function buildBuildingSvg(idx, state, isMile) {
  const isLit = state === 'done' || state === 'current';
  const isCurrent = state === 'current';
  const wallMain = !isLit ? '#94a3b8' : isCurrent ? '#102a4a' : idx % 2 === 0 ? '#16a34a' : '#2563eb';
  const wallSide = !isLit ? '#64748b' : isCurrent ? '#0a1b33' : idx % 2 === 0 ? '#15803d' : '#1d4ed8';
  const roofCol = !isLit ? '#cbd5e1' : isCurrent ? '#f59e0b' : '#d4a017';
  const winFill = !isLit ? '#475569' : isCurrent ? '#fef08a' : '#fde047';
  const winGlow = isLit ? ' opacity="0.96"' : ' opacity="0.55"';

  // Jefe de unidad (día 6, 12, 18, 24, 30): rascacielos art déco más grande, con corona dorada y sello KELO.
  if (isMile) {
    const oro = !isLit ? '#cbd5e1' : '#f59e0b';
    const oroOsc = !isLit ? '#94a3b8' : '#b45309';
    const sello = !isLit ? '#94a3b8' : '#d4a017';
    const win = (x, y) => '  <rect class="kgm-win" x="' + x + '" y="' + y + '" width="5" height="6" rx="1" fill="' + winFill + '"' + winGlow + '/>';
    const filas = [22, 31, 40, 49].map((y) => win(25, y) + '\n' + win(33, y) + '\n' + win(42, y) + '\n' + win(50, y)).join('\n');
    return [
      '<svg class="kgm-ny-bldg-svg kgm-ny-jefe-svg" viewBox="0 0 80 84" aria-hidden="true">',
      '  <ellipse cx="40" cy="80" rx="34" ry="4.5" fill="#102a4a" opacity="0.25"/>',
      // corona
      '  <path d="M27 12 L27 4 L33 8.5 L40 1 L47 8.5 L53 4 L53 12 Z" fill="' + oro + '" stroke="' + oroOsc + '" stroke-width="1.4" stroke-linejoin="round"/>',
      '  <circle cx="40" cy="3" r="1.8" fill="' + (isLit ? '#fef08a' : '#e2e8f0') + '"/>',
      // aguja y coronación escalonada
      '  <rect x="39" y="12" width="2" height="4" fill="' + oroOsc + '"/>',
      '  <path d="M31 22 V18 H35 V15 H45 V18 H49 V22 Z" fill="' + wallSide + '"/>',
      // alas laterales
      '  <rect x="9" y="40" width="13" height="39" rx="2" fill="' + wallSide + '"/>',
      '  <rect x="58" y="40" width="13" height="39" rx="2" fill="' + wallSide + '"/>',
      '  <rect class="kgm-win" x="13" y="46" width="5" height="6" rx="1" fill="' + winFill + '"' + winGlow + '/>',
      '  <rect class="kgm-win" x="13" y="56" width="5" height="6" rx="1" fill="' + winFill + '"' + winGlow + '/>',
      '  <rect class="kgm-win" x="62" y="46" width="5" height="6" rx="1" fill="' + winFill + '"' + winGlow + '/>',
      '  <rect class="kgm-win" x="62" y="56" width="5" height="6" rx="1" fill="' + winFill + '"' + winGlow + '/>',
      // torre central
      '  <rect x="22" y="21" width="36" height="58" rx="2.5" fill="' + wallMain + '"/>',
      '  <rect x="47" y="21" width="11" height="58" rx="2" fill="' + wallSide + '"/>',
      '  <rect x="22" y="21" width="36" height="2.5" fill="' + oro + '"/>',
      filas,
      // sello KELO sobre la entrada
      '  <circle cx="40" cy="62" r="6.5" fill="' + sello + '" stroke="' + (isLit ? '#fef3c7' : '#e2e8f0') + '" stroke-width="1.4"/>',
      '  <path d="M37.5 58.8 V65.2 M37.5 62 L42.3 58.8 M37.5 62 L42.3 65.2" stroke="#fffbeb" stroke-width="1.5" stroke-linecap="round" fill="none" opacity="' + (isLit ? 1 : 0.7) + '"/>',
      '  <rect x="34" y="70" width="12" height="9" rx="2" fill="#fef3c7" opacity="' + (isLit ? 0.92 : 0.35) + '"/>',
      '</svg>',
    ].join('');
  }

  // Variedad arquitectónica neoyorquina: bodega/toldo, brownstone o torre
  const style = idx % 3;
  if (style === 0) {
    // Bodega / tienda de esquina con toldo
    return [
      '<svg class="kgm-ny-bldg-svg" viewBox="0 0 80 80" aria-hidden="true">',
      '  <ellipse cx="40" cy="73" rx="29" ry="5" fill="#102a4a" opacity="0.25"/>',
      '  <rect x="16" y="24" width="48" height="48" rx="6" fill="' + wallMain + '"/>',
      '  <rect x="50" y="24" width="14" height="48" rx="4" fill="' + wallSide + '"/>',
      '  <rect x="14" y="20" width="52" height="7" rx="3" fill="' + roofCol + '"/>',
      '  <rect class="kgm-win" x="23" y="32" width="9" height="9" rx="2" fill="' + winFill + '"' + winGlow + '/>',
      '  <rect class="kgm-win" x="37" y="32" width="9" height="9" rx="2" fill="' + winFill + '"' + winGlow + '/>',
      '  <path d="M16 48 L64 48 L60 55 L20 55 Z" fill="#f59e0b" opacity="' + (isLit ? 0.95 : 0.4) + '"/>',
      '  <rect x="33" y="56" width="14" height="16" rx="2.5" fill="#f8fafc" opacity="' + (isLit ? 0.92 : 0.35) + '"/>',
      '</svg>',
    ].join('');
  }
  if (style === 1) {
    // Brownstone / edificio residencial NY
    return [
      '<svg class="kgm-ny-bldg-svg" viewBox="0 0 80 80" aria-hidden="true">',
      '  <ellipse cx="40" cy="73" rx="28" ry="5" fill="#102a4a" opacity="0.25"/>',
      '  <rect x="19" y="18" width="42" height="54" rx="5" fill="' + wallMain + '"/>',
      '  <rect x="49" y="18" width="12" height="54" rx="3" fill="' + wallSide + '"/>',
      '  <rect x="16" y="14" width="48" height="6" rx="3" fill="' + roofCol + '"/>',
      '  <rect class="kgm-win" x="25" y="26" width="8" height="10" rx="4" fill="' + winFill + '"' + winGlow + '/>',
      '  <rect class="kgm-win" x="37" y="26" width="8" height="10" rx="4" fill="' + winFill + '"' + winGlow + '/>',
      '  <rect class="kgm-win" x="25" y="42" width="8" height="10" rx="4" fill="' + winFill + '"' + winGlow + '/>',
      '  <rect class="kgm-win" x="37" y="42" width="8" height="10" rx="4" fill="' + winFill + '"' + winGlow + '/>',
      '  <rect x="33" y="57" width="14" height="15" rx="3" fill="#fef3c7" opacity="' + (isLit ? 0.9 : 0.35) + '"/>',
      '</svg>',
    ].join('');
  }
  // Edificio de oficinas / trabajo
  return [
    '<svg class="kgm-ny-bldg-svg" viewBox="0 0 80 80" aria-hidden="true">',
    '  <ellipse cx="40" cy="73" rx="27" ry="5" fill="#102a4a" opacity="0.25"/>',
    '  <rect x="20" y="14" width="40" height="58" rx="5" fill="' + wallMain + '"/>',
    '  <rect x="48" y="14" width="12" height="58" rx="3" fill="' + wallSide + '"/>',
    '  <rect x="28" y="8" width="24" height="7" rx="3" fill="' + roofCol + '"/>',
    '  <rect class="kgm-win" x="26" y="22" width="8" height="7" rx="1.5" fill="' + winFill + '"' + winGlow + '/>',
    '  <rect class="kgm-win" x="37" y="22" width="8" height="7" rx="1.5" fill="' + winFill + '"' + winGlow + '/>',
    '  <rect class="kgm-win" x="26" y="34" width="8" height="7" rx="1.5" fill="' + winFill + '"' + winGlow + '/>',
    '  <rect class="kgm-win" x="37" y="34" width="8" height="7" rx="1.5" fill="' + winFill + '"' + winGlow + '/>',
    '  <rect class="kgm-win" x="26" y="46" width="8" height="7" rx="1.5" fill="' + winFill + '"' + winGlow + '/>',
    '  <rect class="kgm-win" x="37" y="46" width="8" height="7" rx="1.5" fill="' + winFill + '"' + winGlow + '/>',
    '  <rect x="34" y="58" width="12" height="14" rx="2.5" fill="#f8fafc" opacity="' + (isLit ? 0.92 : 0.35) + '"/>',
    '</svg>',
  ].join('');
}

function buildStarsHtml(count) {
  let out = '';
  for (let i = 1; i <= 3; i++) {
    const lit = i <= count;
    out += '<svg class="kgm-ny-star" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.4l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.2l-5.8 3.1 1.1-6.5L2.6 9.2l6.5-.9L12 2.4z" fill="' + (lit ? '#fbbf24' : '#94a3b8') + '" stroke="' + (lit ? '#b45309' : 'none') + '" stroke-width="1.2"/></svg>';
  }
  return out;
}

function buildChestSvg(state) {
  const isOpened = state === 'opened';
  const isReady = state === 'ready';
  const bodyCol = state === 'locked' ? '#94a3b8' : '#b45309';
  const trimCol = state === 'locked' ? '#cbd5e1' : '#f59e0b';
  return [
    '<svg width="60" height="60" viewBox="0 0 64 64" aria-hidden="true">',
    '<ellipse cx="32" cy="56" rx="25" ry="4.5" fill="#102a4a" opacity="0.25"/>',
    isOpened ? '<circle cx="32" cy="24" r="13" fill="#fde047" opacity="0.55"/>' : '',
    '  <rect x="10" y="28" width="44" height="26" rx="6" fill="' + bodyCol + '"/>',
    '  <rect x="10" y="34" width="44" height="5" fill="' + trimCol + '"/>',
    '  <g class="kgm-ny-chest-lid">',
    '    <path d="M10 30 C10 18 18 14 32 14 C46 14 54 18 54 30 Z" fill="' + bodyCol + '"/>',
    '    <rect x="10" y="25" width="44" height="5" rx="2" fill="' + trimCol + '"/>',
    '    <rect x="27" y="23" width="10" height="11" rx="3" fill="#fef08a" stroke="#92400e" stroke-width="1.6"/>',
    '  </g>',
    '</svg>',
  ].join('');
}

/**
 * Renderiza la cabecera abierta del barrio / unidad en estilo vectorial KELO.
 */
export function renderUnitHeader({ unitHead, unit, unitDone }) {
  const hood = BARRIOS_NY[unit.numero] || BARRIOS_NY[1];
  const cleanTitle = unit.nombre.replace(/^Unidad\s+\d+\s*[·:-]\s*/i, '');
  const pct = Math.round((unitDone / Math.max(1, unit.dias.length)) * 100);

  unitHead.dataset.unit = String(unit.numero);
  aplicarFase(unitHead);
  vigilarFase();
  unitHead.className = 'gmj-unit-head kgm-ny-unit-head';
  unitHead.style.setProperty('--kgm-hood-sky', hood.sky);
  aplicarColorBarrio(unitHead, unit.numero);
  unitHead.replaceChildren();

  const copy = document.createElement('div');
  copy.className = 'kgm-ny-unit-copy';

  const kicker = document.createElement('span');
  kicker.className = 'kgm-ny-unit-kicker';
  kicker.textContent = 'Unidad ' + unit.numero + ' · ' + hood.barrio;

  const title = document.createElement('h2');
  title.className = 'kgm-ny-unit-title';
  title.textContent = cleanTitle;

  const prog = document.createElement('div');
  prog.className = 'kgm-ny-unit-prog';
  const bar = document.createElement('span');
  bar.className = 'kgm-ny-unit-bar';
  const fill = document.createElement('span');
  fill.style.width = Math.max(pct, unitDone > 0 ? 12 : 4) + '%';
  bar.append(fill);
  const txt = document.createElement('span');
  txt.textContent = unitDone + '/' + unit.dias.length + ' días';
  prog.append(bar, txt);

  copy.append(title, prog);

  const mascot = document.createElement('div');
  mascot.className = 'kgm-ny-unit-mascot';
  mascot.innerHTML = personaje('kelffren', unitDone === unit.dias.length ? 'celebra' : 'saluda', { size: 70, decorative: true });
  conMascota(mascot, { tamano: 'bust', estado: unitDone === unit.dias.length ? 'thumbsup' : 'wave', eager: true });

  const horizon = document.createElement('div');
  horizon.className = 'kgm-ny-unit-horizon';
  horizon.setAttribute('aria-hidden', 'true');
  horizon.innerHTML = buildHeaderSkylineSvg(unit.numero);
  unitHead.append(kicker, copy, mascot, horizon);
}

/**
 * Renderiza el mapa dibujado de Nueva York para la unidad seleccionada.
 * Conserva la API existente: tocar un edificio llama onSelectDay(dayNum).
 */
export function renderNyNeighborhoodMap({
  board,
  unit,
  cur,
  plan30d,
  storage,
  unlockDay = 0,
  resolveDay,
  onSelectDay,
  onLockedDay,
  onChestOpen,
}) {
  const hood = BARRIOS_NY[unit.numero] || BARRIOS_NY[1];
  const dias = unit.dias;
  const count = dias.length;
  const stepY = 148;
  const topPad = 8;
  const totalH = topPad + count * stepY;

  // Edificios a ambos lados; la avenida discurre entre ellos sin cruzar las estrellas.
  const xPctPattern = [20, 80];
  const coords = dias.map((d, i) => ({
    d,
    xPct: xPctPattern[i % xPctPattern.length],
    y: topPad + i * stepY,
  }));

  board.className = 'gmj-ny-board kgm-ny-map';
  board.dataset.unit = String(unit.numero);
  aplicarFase(board);
  vigilarFase();
  board.style.setProperty('--kgm-hood-bg', hood.bg);
  aplicarColorBarrio(board, unit.numero);
  board.replaceChildren();

  board.insertAdjacentHTML('beforeend', buildNeighborhoodBackdropSvg(unit.numero));
  // Capa en grisalla para lo que queda por delante del día actual (se recorta desde arriba).
  board.insertAdjacentHTML('beforeend', buildNeighborhoodBackdropSvg(unit.numero, true));

  const stage = document.createElement('div');
  stage.className = 'kgm-ny-stage';
  stage.style.height = totalH + 'px';

  // Avenida vectorial conectando los 6 edificios
  const roadSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  roadSvg.setAttribute('class', 'kgm-ny-road');
  roadSvg.setAttribute('viewBox', '0 0 100 ' + totalH);
  roadSvg.setAttribute('preserveAspectRatio', 'none');
  roadSvg.setAttribute('aria-hidden', 'true');

  // Coordenadas reales en píxeles para mantener el ancho de la avenida.
  function drawRoad() {
    const W = stage.clientWidth || 343;
    roadSvg.setAttribute('viewBox', '0 0 ' + W + ' ' + totalH);
    roadSvg.setAttribute('preserveAspectRatio', 'xMinYMin meet');
    const X = (pt) => W * pt.xPct / 100;
    const Y = (pt) => pt.y + 68;
    let d = 'M ' + X(coords[0]) + ' ' + Y(coords[0]);
    for (let i = 1; i < coords.length; i++) {
      const a = coords[i - 1], b = coords[i];
      const dir = X(b) > X(a) ? 1 : -1;
      d += ' C ' + (X(a) + dir * W * 0.3) + ' ' + Y(a) + ', ' +
        (X(b) - dir * W * 0.3) + ' ' + Y(b) + ', ' + X(b) + ' ' + Y(b);
    }
    roadSvg.innerHTML =
      '<path d="' + d + '" fill="none" stroke="#ffffff" stroke-width="24" stroke-linecap="round" opacity="0.9"/>' +
      '<path d="' + d + '" fill="none" stroke="' + hood.road + '" stroke-width="17" stroke-linecap="round" opacity="0.78"/>' +
      '<path d="' + d + '" fill="none" stroke="#fde047" stroke-width="2" stroke-linecap="round" stroke-dasharray="5 8"/>';
  }
  drawRoad();
  if (typeof ResizeObserver !== 'undefined') {
    let seen = false;
    const observer = new ResizeObserver(() => {
      if (!stage.isConnected) {
        if (seen || board.querySelector('.kgm-ny-stage') !== stage) observer.disconnect();
        return;
      }
      seen = true;
      drawRoad();
    });
    observer.observe(stage);
  }

  const stopsWrap = document.createElement('div');
  stopsWrap.className = 'kgm-ny-stops';
  stopsWrap.style.height = totalH + 'px';

  const openedChests = readOpenedChests(storage);
  let currentCoord = null;
  let prevCoord = null;

  coords.forEach((pt, idx) => {
    const d = pt.d;
    const isDone = Boolean(plan30d?.days?.[d]?.done) || d < cur;
    const isCurrent = d === cur && cur <= 30;
    const isLocked = !isDone && !isCurrent;
    const isMile = d % 6 === 0; // jefe de unidad: último día de cada unidad (6, 12, 18, 24, 30)
    const state = isCurrent ? 'current' : isDone ? 'done' : 'locked';
    const stars = dayStars(plan30d, d, isDone);
    const info = resolveDay ? resolveDay(d) : { titulo: "Día " + d };

    if (isCurrent) currentCoord = pt;
    if (d === cur - 1) prevCoord = pt;

    const stop = document.createElement('div');
    stop.className = 'kgm-ny-stop is-' + state + (isMile ? ' is-milestone' : '');
    if (isMile) stop.dataset.jefe = '1';
    stop.style.left = pt.xPct + '%';
    stop.style.top = pt.y + 'px';

    const bBtn = document.createElement('button');
    bBtn.type = 'button';
    bBtn.className = 'kgm-ny-bldg-btn';
    bBtn.dataset.day = String(d);
    bBtn.setAttribute('aria-label', 'Día ' + d + ': ' + info.titulo + (isDone ? ', completado, ' + stars + ' estrellas' : isCurrent ? ', hoy' : ', bloqueado'));
    if (isMile) bBtn.setAttribute('aria-label', bBtn.getAttribute('aria-label') + ', jefe de unidad');
    if (isCurrent) bBtn.setAttribute('aria-current', 'step');
    if (isLocked) bBtn.setAttribute('aria-disabled', 'true');

    bBtn.innerHTML =
      '<span class="kgm-ny-labels"><span class="kgm-ny-num">' + d + '</span>' +
      (isCurrent ? '<span class="kgm-ny-hoy-tag">Hoy</span>' : '') + '</span>' +
      buildBuildingSvg(idx, state, isMile);

    bBtn.addEventListener('click', () => {
      if (isLocked) {
        bBtn.classList.remove('is-shake');
        void bBtn.offsetWidth;
        bBtn.classList.add('is-shake');
        onLockedDay?.(d);
        return;
      }
      onSelectDay?.(d);
    });

    const starsRow = document.createElement('div');
    starsRow.className = 'kgm-ny-stars';
    starsRow.setAttribute('aria-hidden', 'true');
    starsRow.innerHTML = buildStarsHtml(stars);

    stop.append(bBtn, starsRow);
    stopsWrap.append(stop);

    // Cofre cada 3 días (días 3, 6, 9, 12, ...)
    if (d % 3 === 0) {
      const chestUnlocked = isDone;
      const chestOpened = openedChests.has(d);
      const chestState = chestOpened ? 'opened' : chestUnlocked ? 'ready' : 'locked';
      const chestX = pt.xPct < 50 ? (isCurrent ? 87 : 78) : (isCurrent ? 13 : 22);

      const chest = document.createElement('div');
      chest.className = 'kgm-ny-chest is-' + chestState;
      chest.style.left = chestX + '%';
      chest.style.top = (pt.y + 72) + 'px';

      const cBtn = document.createElement('button');
      cBtn.type = 'button';
      cBtn.className = 'kgm-ny-chest-btn';
      cBtn.dataset.chestDay = String(d);
      cBtn.setAttribute('aria-label', chestOpened ? 'Cofre del día ' + d + ' abierto' : chestUnlocked ? 'Abrir cofre del día ' + d : 'Cofre del día ' + d + ' bloqueado');
      cBtn.innerHTML = buildChestSvg(chestState);

      cBtn.addEventListener('click', () => {
        if (!chestUnlocked) {
          cBtn.classList.remove('is-shake');
          void cBtn.offsetWidth;
          cBtn.classList.add('is-shake');
          onLockedDay?.(d, true);
          return;
        }
        if (chest.classList.contains('is-opened')) return;
        chest.classList.remove('is-ready');
        chest.classList.add('is-opened');
        cBtn.innerHTML = buildChestSvg('opened');
        cBtn.setAttribute('aria-label', 'Cofre del día ' + d + ' abierto');
        markChestOpened(storage, d);
        const pop = document.createElement('span');
        pop.className = 'kgm-ny-chest-pop';
        pop.textContent = '+25 XP';
        chest.append(pop);
        setTimeout(() => pop.remove(), 1400);
        if (typeof window !== "undefined" && typeof window.kgmFlyCoins === "function") {
          window.kgmFlyCoins(cBtn, 8);
        }
        onChestOpen?.(d, cBtn);
      });

      chest.append(cBtn);
      stopsWrap.append(chest);
    }
  });

  // Avatar de Kelffren parado junto al edificio de Hoy (y avanza animado si unlockDay > 0)
  if (currentCoord) {
    const avatar = document.createElement('div');
    avatar.className = 'kgm-ny-avatar';
    avatar.setAttribute('aria-hidden', 'true');
    // De pie junto al edificio, del lado interior del mapa.
    const sideOffset = (pt) => 'calc(' + pt.xPct + '% ' + (pt.xPct < 50 ? '+' : '-') + ' 68px)';
    const startPt = (unlockDay > 0 && prevCoord) ? prevCoord : currentCoord;
    avatar.classList.add('kgm-ny-avatar--de-pie');
    avatar.style.left = sideOffset(startPt);
    avatar.style.top = (startPt.y + 112) + 'px';

    const inner = document.createElement('div');
    inner.className = 'kgm-ny-avatar-inner';
    inner.innerHTML = personaje('kelffren', unlockDay > 0 ? 'celebra' : 'saluda', { size: 52, decorative: true, badge: false });
    const avanza = unlockDay > 0 && !!prevCoord;
    conMascota(inner, { tamano: 'full', estado: 'idle', eager: true }, (inst) => {
      // Saluda al llegar al edificio de Hoy (tras el avance) o al aparecer en el mapa.
      setTimeout(() => { if (inner.isConnected) inst.clip('wave', { despues: 'idle' }); }, avanza ? 950 : 450);
    });
    avatar.append(inner);
    stopsWrap.append(avatar);

    if (unlockDay > 0 && prevCoord) {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          avatar.style.left = sideOffset(currentCoord);
          avatar.style.top = (currentCoord.y + 112) + 'px';
        });
      });
    }
  }

  stage.append(roadSvg);
  buildVidaMapa(stage, coords, count);
  stage.append(stopsWrap);
  board.append(stage);
  aplicarAvance(board, stage, coords, dias, cur, unlockDay);
  // Las nubes solo se mueven mientras el mapa está a la vista.
  if (typeof IntersectionObserver !== 'undefined') {
    const ioNubes = new IntersectionObserver((entries) => {
      if (!board.isConnected) { ioNubes.disconnect(); return; }
      board.classList.toggle('kgm-vivo-en-vista', entries.some((e) => e.isIntersecting));
    }, { rootMargin: '40px' });
    ioNubes.observe(board);
  } else {
    board.classList.add('kgm-vivo-en-vista');
  }
}
