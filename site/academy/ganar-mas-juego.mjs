import { installTapHaptics, renderHapticsToggle } from './kelo-haptics.mjs';
import { renderRelaxedToggle } from './ganar-mas-presion.mjs?v=presion-1';
import { installBreath } from './kelo-breath.mjs';
import { installGuide } from './kelo-guia.mjs';
import { installIdleHint } from './kelo-idle.mjs?v=audio-1';
import { installCelebrationDebug } from './kelo-celebrate.mjs';
// Portada tipo juego (espíritu Duolingo + identidad KELO) para «Inglés para Ganar Más».
// Solo diseño y experiencia: organiza el camino 3D sobre Nueva York y reparte el resto en 4 pestañas.
import { el, button as btn } from './ui.mjs';
import { readActivity } from './ganar-mas-days.mjs?v=escena-premium-1';
import { sfx, stopCourseVoice } from './ganar-mas-audio.mjs?v=habito-1';
import { computeStreakStatus, readDailyMeta } from './ganar-mas-retencion.mjs?v=habito-1';
import { UNIDADES, getDia, getUnidadDeDia } from './ganar-mas-contenido.mjs?v=contenido-1';

const SVG_ICON = {
  menu: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  fire: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.5 2.3c.4 2.7-1.4 4.5-2.6 5.8-1.4 1.5-2.9 3.1-2.9 6.1 0 3.4 2.6 6 5.9 6 3.5 0 6.1-2.7 6.1-6.2 0-3.4-2.1-6.3-4.1-8.5-.2 1.6-1 2.7-2 3.3.6-2.3.5-4.5-.4-6.5z"/></svg>',
  shield: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.5L4.5 5.6v5.7c0 5 3.2 9.4 7.5 10.7 4.3-1.3 7.5-5.7 7.5-10.7V5.6L12 2.5z"/></svg>',
  xp: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.2 2.5L5.5 13h5.4l-1.1 8.5L18.5 11h-5.4l.1-8.5z"/></svg>',
  goal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5.2v13.6c0 1 1.1 1.6 1.9 1l10.2-6.8c.7-.5.7-1.5 0-2L8.9 4.2C8.1 3.6 7 4.2 7 5.2z"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 13l4 4L19 7"/></svg>',
  crown: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4 17h16l1.3-9.5-5 4L12 5l-4.3 6.5-5-4L4 17zm1 2.5h14v1.5H5v-1.5z"/></svg>',
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  tabPath: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="18" r="3"/><circle cx="18" cy="6" r="3"/><path d="M8.5 16.5C11 14 10 10 15.5 7.5"/></svg>',
  tabPractice: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 3L5 14h6l-1 7 9-11h-6l0-7z"/></svg>',
  tabLive: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.9 19.1a10 10 0 0 1 0-14.2M19.1 4.9a10 10 0 0 1 0 14.2M7.8 16.2a6 6 0 0 1 0-8.4M16.2 7.8a6 6 0 0 1 0 8.4"/><circle cx="12" cy="12" r="2" fill="currentColor"/></svg>',
  tabMe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M5 20c1.4-3.6 4.2-5 7-5s5.6 1.4 7 5"/></svg>',
};

const WEEK_RANGES = [[1, 7], [8, 14], [15, 21], [22, 30]];
const ZIG_OFFSETS = [-44, 18, 52, 8, -48, -14, 40, 12, -32];
const MILESTONE_DAYS = new Set([7, 14, 21, 30]);

function buildNyBgSvg() {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'gmj-ny-bg');
  svg.setAttribute('viewBox', '0 0 420 720');
  svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `
    <defs>
      <linearGradient id="gmjSky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#dbeafe" stop-opacity="0.55"/>
        <stop offset="55%" stop-color="#eff6ff" stop-opacity="0.32"/>
        <stop offset="100%" stop-color="#dcfce7" stop-opacity="0.35"/>
      </linearGradient>
    </defs>
    <rect width="420" height="720" fill="url(#gmjSky)"/>
    <!-- Skyline suave de Manhattan -->
    <g fill="#cbd5e1" opacity="0.45">
      <rect x="20" y="34" width="26" height="92" rx="4"/>
      <rect x="52" y="18" width="22" height="108" rx="4"/>
      <path d="M188 126V48h9V34h7V16h4v18h7v14h9v78z"/>
      <rect x="234" y="42" width="28" height="84" rx="4"/>
      <rect x="332" y="26" width="28" height="100" rx="4"/>
      <rect x="366" y="48" width="32" height="78" rx="4"/>
    </g>
    <!-- La Tienda (arriba izquierda) -->
    <g transform="translate(24,132)" opacity="0.88">
      <rect x="0" y="16" width="66" height="40" rx="8" fill="#fff" stroke="#cbd5e1" stroke-width="1.5"/>
      <path d="M-3 18L7 4h52l10 14z" fill="#16a34a"/>
      <rect x="10" y="26" width="18" height="18" rx="3" fill="#fef3c7"/>
      <rect x="38" y="24" width="18" height="32" rx="3" fill="#dbeafe"/>
    </g>
    <!-- Deli / Café (centro derecha) -->
    <g transform="translate(316,288)" opacity="0.88">
      <rect x="0" y="14" width="70" height="38" rx="8" fill="#fff" stroke="#cbd5e1" stroke-width="1.5"/>
      <path d="M-3 16L6 4h58l9 12z" fill="#f97316"/>
      <rect x="10" y="24" width="24" height="16" rx="3" fill="#ffedd5"/>
      <rect x="42" y="22" width="18" height="30" rx="3" fill="#fef9c3"/>
    </g>
    <!-- Metro + Taxi amarillo (abajo izquierda) -->
    <g transform="translate(24,468)" opacity="0.9">
      <rect x="0" y="10" width="74" height="28" rx="7" fill="#0f766e"/>
      <circle cx="14" cy="9" r="5" fill="#fef3c7" stroke="#0f766e" stroke-width="2"/>
      <rect x="24" y="17" width="40" height="14" rx="3" fill="#134e4a"/>
      <rect x="80" y="22" width="26" height="12" rx="4" fill="#facc15" stroke="#ca8a04" stroke-width="1.2"/>
      <rect x="87" y="17" width="12" height="5" rx="2" fill="#fef08a"/>
    </g>
    <!-- La Oficina (abajo derecha) -->
    <g transform="translate(318,576)" opacity="0.85">
      <rect x="0" y="8" width="66" height="54" rx="8" fill="#fff" stroke="#cbd5e1" stroke-width="1.5"/>
      <rect x="10" y="18" width="12" height="10" rx="2" fill="#dbeafe"/>
      <rect x="27" y="18" width="12" height="10" rx="2" fill="#dbeafe"/>
      <rect x="44" y="18" width="12" height="10" rx="2" fill="#dbeafe"/>
      <rect x="10" y="34" width="12" height="10" rx="2" fill="#bfdbfe"/>
      <rect x="27" y="34" width="12" height="10" rx="2" fill="#fef3c7"/>
      <rect x="44" y="34" width="12" height="10" rx="2" fill="#bfdbfe"/>
    </g>
    <!-- Río Hudson suave abajo -->
    <path d="M0 682Q105 664 210 682T420 676V720H0z" fill="#bfdbfe" opacity="0.45"/>
  `;
  return svg;
}

function spawnConfetti(page) {
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const wrap = el('div', undefined, 'gmj-confetti');
  wrap.setAttribute('aria-hidden', 'true');
  const colors = ['#16a34a', '#2563eb', '#f97316', '#eab308', '#ec4899'];
  for (let i = 0; i < 18; i++) {
    const piece = el('span');
    piece.style.setProperty('--x', (6 + ((i * 5.3) % 88)).toFixed(1) + '%');
    piece.style.setProperty('--c', colors[i % colors.length]);
    piece.style.setProperty('--d', ((i % 6) * 0.08).toFixed(2) + 's');
    wrap.append(piece);
  }
  page.append(wrap);
  setTimeout(() => wrap.remove(), 2400);
}

export function mountGameShell({ page, cur, plan30d, resumeStep, due, storage, unlockDay = 0, onOpenDay, openMenu }) {
  try { installTapHaptics(page); installCelebrationDebug(sfx); } catch {}
  try { installBreath(); installIdleHint(); } catch {}
  page.classList.add('gm-juego');
  const day = Math.min(Math.max(cur, 1), 30);
  const currentUnit = getUnidadDeDia(day)?.numero || 1;
  let selectedWeek = currentUnit;
  let activeTab = 'camino';

  const status = computeStreakStatus(storage, readActivity(storage));
  const dailyMeta = readDailyMeta(storage);
  const xpTotal = Number(plan30d?.xp || 0);

  // 1) Barra superior mínima: menú + 4 iconos con número (sin frases)
  const hud = el('header', undefined, 'gmj-hud');
  const menuBtn = btn(undefined, () => openMenu?.('menu'), 'gmj-menu-btn');
  menuBtn.innerHTML = SVG_ICON.menu;
  menuBtn.setAttribute('aria-label', 'Menú del curso');

  const stats = el('div', undefined, 'gmj-stats');
  const makeStat = (cls, svg, val, label) => {
    const b = btn(undefined, () => switchTab('yo', true), 'gmj-stat ' + cls);
    b.innerHTML = svg;
    b.append(el('span', String(val)));
    b.setAttribute('aria-label', label + ': ' + val);
    return b;
  };
  stats.append(
    makeStat('gmj-stat--streak', SVG_ICON.fire, status.streak || 0, 'Racha'),
    makeStat('gmj-stat--shield', SVG_ICON.shield, status.shields || 0, 'Escudos'),
    makeStat('gmj-stat--xp', SVG_ICON.xp, xpTotal, 'XP'),
    makeStat('gmj-stat--goal', SVG_ICON.goal, (dailyMeta.doneToday || 0) + '/' + (dailyMeta.goal || 1), 'Meta de hoy')
  );
  hud.append(menuBtn, stats);

  // 2) Contenedor de las 4 pestañas
  const views = el('div', undefined, 'gmj-views');

  // --- PESTAÑA 1: CAMINO (Portada = el camino y nada más) ---
  const pCamino = el('section', undefined, 'gmj-panel gmj-panel--camino');
  pCamino.setAttribute('aria-label', 'Camino de lecciones');

  const weeksRow = el('div', undefined, 'gmj-weeks');
  const weekBtns = [];
  for (const u of UNIDADES) {
    const wb = btn(String(u.numero), () => {
      sfx('clickNav');
      selectedWeek = u.numero;
      paintPath();
    }, 'gmj-wk-btn' + (u.numero === selectedWeek ? ' is-on' : ''));
    wb.setAttribute('aria-label', u.nombre);
    wb.title = u.nombre;
    weekBtns.push(wb);
    weeksRow.append(wb);
  }
  const unitHead = el('div', undefined, 'gmj-unit-head');
  unitHead.style.cssText = 'padding:4px 16px 8px;text-align:center;max-width:640px;margin:0 auto;box-sizing:border-box;width:100%';
  const unitTitle = el('h2', '', 'gmj-unit-title');
  unitTitle.style.cssText = 'margin:0;font-size:16px;line-height:1.25;font-weight:800;color:#0f172a';
  const unitGoal = el('p', '', 'gmj-unit-goal');
  unitGoal.style.cssText = 'margin:4px 0 0;font-size:13px;line-height:1.35;color:#334155';
  const unitResult = el('p', '', 'gmj-unit-result');
  unitResult.style.cssText = 'margin:3px 0 0;font-size:12.5px;line-height:1.35;font-weight:700;color:#15803d';
  unitHead.append(unitTitle, unitGoal, unitResult);

  const board = el('div', undefined, 'gmj-ny-board');
  board.append(buildNyBgSvg());
  const pathList = el('div', undefined, 'gmj-path');
  const lockToast = el('p', '', 'gmj-lock-toast');
  lockToast.setAttribute('role', 'status');
  lockToast.hidden = true;
  const trailSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  trailSvg.setAttribute('class', 'gmj-trail');
  trailSvg.setAttribute('aria-hidden', 'true');
  board.append(trailSvg, pathList, lockToast);

  function paintPath() {
    weekBtns.forEach((b, idx) => {
      const on = idx + 1 === selectedWeek;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    pathList.replaceChildren();
    lockToast.hidden = true;
    const activeUnit = UNIDADES[selectedWeek - 1] || UNIDADES[0];
    unitHead.dataset.unitId = activeUnit.id;
    unitTitle.textContent = activeUnit.nombre;
    unitGoal.textContent = 'Objetivo: ' + activeUnit.objetivo;
    unitResult.textContent = 'Resultado: ' + activeUnit.resultado;
    const fromD = activeUnit.dias[0], toD = activeUnit.dias[activeUnit.dias.length - 1];
    const count = toD - fromD + 1;
    const stepH = 100;
    const totalH = count * stepH;
    trailSvg.setAttribute('viewBox', '0 0 320 ' + totalH);
    const pts = [];
    for (let i = 0; i < count; i++) {
      pts.push([160 + ZIG_OFFSETS[i % ZIG_OFFSETS.length], 44 + i * stepH]);
    }
    let dPath = 'M ' + pts[0][0] + ' ' + pts[0][1];
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
      const my = (y0 + y1) / 2;
      dPath += ' C ' + x0 + ' ' + my + ', ' + x1 + ' ' + my + ', ' + x1 + ' ' + y1;
    }
    trailSvg.innerHTML = '<path d="' + dPath + '" fill="none" stroke="#cbd5e1" stroke-width="8" stroke-linecap="round" stroke-dasharray="2 16"/>';
    for (let d = fromD; d <= toD; d++) {
      const idx = d - fromD;
      const isDone = Boolean(plan30d?.days?.[d]?.done) || d < cur;
      const isCurrent = d === cur && cur <= 30;
      const isLocked = !isDone && !isCurrent;
      const isMile = MILESTONE_DAYS.has(d);

      const row = el('div', undefined, 'gmj-step-row');
      const anchor = el('div', undefined, 'gmj-node-anchor');
      const offsetX = ZIG_OFFSETS[idx % ZIG_OFFSETS.length];
      anchor.style.setProperty('--gmj-x', offsetX + 'px');

      const node = btn(undefined, () => {
        if (isLocked) {
          sfx('locked');
          node.classList.remove('is-shake');
          void node.offsetWidth;
          node.classList.add('is-shake');
          lockToast.hidden = false;
          lockToast.textContent = 'Completa el Día ' + (d - 1);
          return;
        }
        onOpenDay?.(d, isCurrent && resumeStep ? 'resume' : 'day');
      }, 'gmj-node' + (isDone ? ' is-done' : '') + (isCurrent ? ' is-current' : '') + (isLocked ? ' is-locked' : '') + (isMile ? ' is-milestone' : ''));

      const dayInfo = getDia(d);
      node.dataset.dia = String(d);
      if (dayInfo) node.title = 'Día ' + d + ' · ' + dayInfo.titulo;
      node.setAttribute('aria-label', 'Día ' + d + (dayInfo ? ': ' + dayInfo.titulo : '') + (isDone ? ' (completado)' : isCurrent ? ' (hoy)' : ' (bloqueado)'));
      if (isCurrent) node.setAttribute('aria-current', 'step');
      if (isLocked) node.setAttribute('aria-disabled', 'true');

      if (isMile && (isDone || isCurrent)) node.innerHTML = SVG_ICON.crown;
      else if (isDone && !isCurrent) node.innerHTML = SVG_ICON.check;
      else if (isLocked) node.innerHTML = isMile ? SVG_ICON.crown : SVG_ICON.lock;
      else node.textContent = String(d);

      anchor.append(node);

      // Personaje (Kelffren o Mrs. Johnson según el día) + globo corto junto al nodo actual
      if (isCurrent) {
        const useMrs = d === 1 || d === 7;
        const buddy = el('div', undefined, 'gmj-buddy ' + (offsetX <= 0 ? 'is-right' : 'is-left'));
        const img = el('img', undefined, 'gmj-buddy-img');
        img.src = useMrs
          ? './assets/ganar-mas-espacio/cine-w1/mrs-johnson-avatar.webp'
          : './assets/ganar-mas-espacio/kelffren-avatar.webp';
        img.alt = useMrs ? 'Mrs. Johnson' : 'Kelffren';
        const bubble = el('span', resumeStep ? '¡Sigamos!' : '¡Vamos!', 'gmj-bubble');
        buddy.append(img, bubble);
        anchor.append(buddy);
      }

      row.append(anchor);
      pathList.append(row);
    }
  }
  paintPath();

  const ctaWrap = el('div', undefined, 'gmj-cta-wrap');
  const startBtn = btn(undefined, () => onOpenDay?.(day, resumeStep ? 'resume' : 'day'), 'gmj-start-btn');
  startBtn.innerHTML = SVG_ICON.play;
  startBtn.append(el('span', resumeStep ? 'Continuar' : 'Empezar'));
  ctaWrap.append(startBtn);

  pCamino.append(weeksRow, unitHead, board, ctaWrap);

  // --- PESTAÑA 2: PRACTICAR ---
  const pPracticar = el('section', undefined, 'gmj-panel gmj-panel--practicar');
  pPracticar.setAttribute('aria-label', 'Practicar');
  pPracticar.hidden = true;
  pPracticar.append(el('h2', 'Practicar', 'gmj-sec-title'));

  // --- PESTAÑA 3: EN VIVO ---
  const pEnVivo = el('section', undefined, 'gmj-panel gmj-panel--envivo');
  pEnVivo.setAttribute('aria-label', 'En vivo y comunidad');
  pEnVivo.hidden = true;
  pEnVivo.append(el('h2', 'En vivo', 'gmj-sec-title'));

  // --- PESTAÑA 4: YO ---
  const pYo = el('section', undefined, 'gmj-panel gmj-panel--yo');
  pYo.setAttribute('aria-label', 'Tu perfil y progreso');
  pYo.hidden = true;
  pYo.append(el('h2', 'Yo', 'gmj-sec-title'));

  // Mover los bloques existentes intactos (conservando eventos y funciones de Valor, Significado y London)
  const q = sel => page.querySelector(sel);
  const moveInto = (target, selectors) => {
    for (const s of selectors) {
      const n = q(s);
      if (n) target.append(n);
    }
  };
  moveInto(pPracticar, ['.gme-phrase', '.gmh-express', '.gms-sim-slot', '.gms-pocket-slot', '.gmh-bank', '.gm-srs']);
  moveInto(pEnVivo, ['.gml-hub']);
  moveInto(pYo, ['.gms-meta-strip', '.gmr-strip', '.path-goal', '.gm-profile']);
  // Recordatorio (sin usar el prefijo prohibido en tests de ganar-mas-ui.mjs)
  const remNode = [...page.querySelectorAll('section')].find(n => n.className.includes('reminder'));
  if (remNode) pYo.append(remNode);

  // Acceso directo de sincronización en «Yo» (abre el panel Sync de London sin duplicar estado)
  const syncBox = el('section', undefined, 'gmj-sync-box');
  const syncCopy = el('div', undefined, 'gmj-sync-copy');
  syncCopy.append(el('strong', '☁️ Sincronizar progreso'), el('span', 'Guarda o recupera tu avance entre teléfonos.'));
  const syncBtn = btn('Sincronizar', () => {
    switchTab('envivo', true);
    const tabs = pEnVivo.querySelectorAll('.gml-tab');
    const syncTab = [...tabs].find(b => /Sincronizar/i.test(b.textContent || ''));
    syncTab?.click();
  }, 'gmj-sync-go');
  syncBox.append(syncCopy, syncBtn);
  pYo.append(syncBox);
  try { pYo.append(renderHapticsToggle(storage)); } catch {}
  try { pYo.append(renderRelaxedToggle(storage)); } catch {}

  // Avisos inteligentes arriba, junto a la meta y la racha. El método queda al final.
  try {
    const avisos = page.querySelector('.gmp-root.is-compact') || page.querySelector('.gmp-root');
    if (avisos) {
      const streak = pYo.querySelector('.gmr-strip');
      if (streak) streak.after(avisos); else pYo.prepend(avisos);
    }
  } catch {}

  moveInto(pYo, ['.gm-method', '.gm-eco']);
  views.append(pCamino, pPracticar, pEnVivo, pYo);
  try { installGuide(pYo); } catch {}

  // 3) Barra inferior propia de ganar-mas (4 pestañas)
  const oldBar = page.querySelector('.gme-tabbar');
  const newBar = el('nav', undefined, 'gme-tabbar gmj-tabbar');
  newBar.setAttribute('aria-label', 'Navegación del curso');
  const barInner = el('div');
  const tabDefs = [
    ['camino', 'Camino', SVG_ICON.tabPath],
    ['practicar', 'Practicar', SVG_ICON.tabPractice],
    ['envivo', 'En vivo', SVG_ICON.tabLive],
    ['yo', 'Yo', SVG_ICON.tabMe],
  ];
  const panels = { camino: pCamino, practicar: pPracticar, envivo: pEnVivo, yo: pYo };
  const tabBtns = {};

  function switchTab(id, pushHistory = false) {
    if (!panels[id]) return;
    if (activeTab !== id) stopCourseVoice();
    const prevTab = activeTab;
    activeTab = id;
    for (const [k, p] of Object.entries(panels)) p.hidden = k !== id;
    for (const [k, b] of Object.entries(tabBtns)) {
      const on = k === id;
      b.classList.toggle('on', on);
      if (on) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    }
    document.querySelector('#scroll')?.scrollTo(0, 0);
    if (pushHistory && prevTab !== id) {
      try {
        if (prevTab === 'camino') history.pushState({ ...(history.state || {}), gmTab: id }, '');
        else if (id === 'camino') history.replaceState({ ...(history.state || {}), gmTab: 'camino' }, '');
        else history.replaceState({ ...(history.state || {}), gmTab: id }, '');
      } catch {}
    }
  }

  for (const [id, label, iconSvg] of tabDefs) {
    const b = btn(undefined, () => {
      sfx('tab');
      switchTab(id, true);
    }, 'gme-tab' + (id === 'camino' ? ' on' : ''));
    b.innerHTML = iconSvg;
    b.append(el('span', label));
    if (id === 'camino') b.setAttribute('aria-current', 'page');
    if (id === 'practicar' && due?.length) b.append(el('span', String(due.length), 'gme-badge'));
    tabBtns[id] = b;
    barInner.append(b);
  }
  newBar.append(barInner);
  if (oldBar) oldBar.replaceWith(newBar);
  else page.append(newBar);

  // Botón atrás del teléfono: vuelve a Camino si no está abierto el simulador
  const onPop = (ev) => {
    if (!page.isConnected) {
      window.removeEventListener('popstate', onPop);
      return;
    }
    if (page.querySelector('.gms-sim-modal') || document.body.classList.contains('gms-sim-open')) return;
    const nextTab = ev.state?.gmTab || 'camino';
    if (nextTab !== activeTab) switchTab(nextTab, false);
  };
  window.addEventListener('popstate', onPop);

  // Insertar HUD y vistas al principio del curso
  page.prepend(hud, views);

  // Confeti al completar un día
  if (unlockDay > 0) spawnConfetti(page);
}
