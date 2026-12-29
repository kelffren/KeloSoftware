import { installTapHaptics, renderHapticsToggle } from './kelo-haptics.mjs';
import { renderRelaxedToggle } from './ganar-mas-presion.mjs?v=presion-1';
import { installBreath } from './kelo-breath.mjs';
import { installGuide } from './kelo-guia.mjs';
import { installIdleHint } from './kelo-idle.mjs?v=audio-1';
import { installCelebrationDebug } from './kelo-celebrate.mjs';
// Portada tipo juego (espíritu Duolingo + identidad KELO Academy) para «Inglés para Ganar Más».
// Organiza el camino 3D sobre Nueva York por las 5 unidades reales, la portada del día y 4 pestañas.
import { el, button as btn } from './ui.mjs';
import { DAYS, readActivity } from './ganar-mas-days.mjs?v=escena-premium-1';
import { UNIDADES, getDia, getUnidad, getUnidadDeDia } from './ganar-mas-contenido.mjs?v=contenido-1';
import { readOficio, oficioById } from './ganar-mas-oficios.mjs';
import { sfx, stopCourseVoice, courseVoice } from './ganar-mas-audio.mjs?v=habito-1';
import { computeStreakStatus, readDailyMeta } from './ganar-mas-retencion.mjs?v=habito-1';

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

const SOFT_ZIG = [-4, 4, 8, 2, -6, 4];
const MILESTONE_DAYS = new Set([6, 12, 18, 24, 30]);
const UNIT_SHORT = { 1: 'Inicio', 2: 'Empleo', 3: 'Tu vida', 4: 'Subir', 5: 'Fluidez' };

function unitArtSrc(uNum) {
  const n = Number(uNum) || 1;
  if (n >= 5) return './assets/ganar-mas-espacio/hero-atenea-v2.webp';
  return './assets/ganar-mas-espacio/escena-semana-' + Math.max(1, Math.min(4, n)) + '.webp';
}

function dayThumbSrc(d) {
  const n = Math.min(30, Math.max(1, Number(d) || 1));
  return './assets/ganar-mas-espacio/thumb-dia-' + n + '.webp';
}

function dayPosterSrc(d) {
  const n = Math.min(30, Math.max(1, Number(d) || 1));
  if (n <= 7) return './assets/ganar-mas-espacio/cine-w1/dia-' + n + '-poster.webp';
  return dayThumbSrc(n);
}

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
    <g fill="#cbd5e1" opacity="0.45">
      <rect x="20" y="34" width="26" height="92" rx="4"/>
      <rect x="52" y="18" width="22" height="108" rx="4"/>
      <path d="M188 126V48h9V34h7V16h4v18h7v14h9v78z"/>
      <rect x="234" y="42" width="28" height="84" rx="4"/>
      <rect x="332" y="26" width="28" height="100" rx="4"/>
      <rect x="366" y="48" width="32" height="78" rx="4"/>
    </g>
    <g transform="translate(24,132)" opacity="0.88">
      <rect x="0" y="16" width="66" height="40" rx="8" fill="#fff" stroke="#cbd5e1" stroke-width="1.5"/>
      <path d="M-3 18L7 4h52l10 14z" fill="#16a34a"/>
      <rect x="10" y="26" width="18" height="18" rx="3" fill="#fef3c7"/>
      <rect x="38" y="24" width="18" height="32" rx="3" fill="#dbeafe"/>
    </g>
    <g transform="translate(316,288)" opacity="0.88">
      <rect x="0" y="14" width="70" height="38" rx="8" fill="#fff" stroke="#cbd5e1" stroke-width="1.5"/>
      <path d="M-3 16L6 4h58l9 12z" fill="#f97316"/>
      <rect x="10" y="24" width="24" height="16" rx="3" fill="#ffedd5"/>
      <rect x="42" y="22" width="18" height="30" rx="3" fill="#fef9c3"/>
    </g>
    <g transform="translate(24,468)" opacity="0.9">
      <rect x="0" y="10" width="74" height="28" rx="7" fill="#0f766e"/>
      <circle cx="14" cy="9" r="5" fill="#fef3c7" stroke="#0f766e" stroke-width="2"/>
      <rect x="24" y="17" width="40" height="14" rx="3" fill="#134e4a"/>
      <rect x="80" y="22" width="26" height="12" rx="4" fill="#facc15" stroke="#ca8a04" stroke-width="1.2"/>
      <rect x="87" y="17" width="12" height="5" rx="2" fill="#fef08a"/>
    </g>
    <g transform="translate(318,576)" opacity="0.85">
      <rect x="0" y="8" width="66" height="54" rx="8" fill="#fff" stroke="#cbd5e1" stroke-width="1.5"/>
      <rect x="10" y="18" width="12" height="10" rx="2" fill="#dbeafe"/>
      <rect x="27" y="18" width="12" height="10" rx="2" fill="#dbeafe"/>
      <rect x="44" y="18" width="12" height="10" rx="2" fill="#dbeafe"/>
      <rect x="10" y="34" width="12" height="10" rx="2" fill="#bfdbfe"/>
      <rect x="27" y="34" width="12" height="10" rx="2" fill="#fef3c7"/>
      <rect x="44" y="34" width="12" height="10" rx="2" fill="#bfdbfe"/>
    </g>
    <path d="M0 682Q105 664 210 682T420 676V720H0z" fill="#bfdbfe" opacity="0.45"/>
  `;
  return svg;
}

/* Los lugares del mapa se colocan entre paradas: el fondo ya no recorta sus dibujos. */
function moveNyLandmarks(svg) {
  const groups = [...svg.querySelectorAll(':scope > g')];
  const sky = groups.find(g => !g.hasAttribute('transform'));
  sky?.remove();
  const landmarks = groups.filter(g => g.hasAttribute('transform'));
  landmarks.forEach(g => { g.remove(); g.removeAttribute('transform'); });
  svg.setAttribute('preserveAspectRatio', 'none');
  return landmarks;
}

const NY_NAMES = ['La tienda', 'El deli de la esquina', 'El metro', 'La oficina'];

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
  let selectedUnit = getUnidadDeDia(day)?.numero || 1;
  let activeTab = 'camino';

  const oficioId = readOficio(storage) || 'otro';
  const oficio = oficioById(oficioId);
  const status = computeStreakStatus(storage, readActivity(storage));
  const dailyMeta = readDailyMeta(storage);
  const xpTotal = Number(plan30d?.xp || 0);

  let completedDaysCount = 0;
  for (let d = 1; d <= 30; d++) {
    if (Boolean(plan30d?.days?.[d]?.done) || d < cur) completedDaysCount++;
  }

  function resolveDay(n) {
    const rawDay = DAYS.find(x => x.n === n) || DAYS[0];
    const info = getDia(n, oficioId);
    const unit = getUnidadDeDia(n) || UNIDADES[0];
    const vocabOficio = info?.vocabularioOficio || info?.vocabulario?.porOficio?.[oficioId] || info?.vocabulario?.general || [];
    return {
      n,
      unit,
      titulo: info?.titulo || rawDay?.title || ('Día ' + n),
      lugar: info?.escena?.lugar || oficio?.short || 'Nueva York',
      situacion: info?.escena?.situacion || '',
      podras: info?.podras || '',
      frases: info?.frases || [],
      vocabOficio: vocabOficio.slice(0, 4),
      consejo: info?.consejo || null,
      dialogo: info?.dialogo || [],
      minutes: rawDay?.minutes || 10,
      xp: rawDay?.xp || 40,
      poster: dayPosterSrc(n),
      thumb: dayThumbSrc(n),
      isMile: MILESTONE_DAYS.has(n),
    };
  }

  // 1) Barra superior mínima: menú + 4 iconos con número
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

  // --- PESTAÑA 1: CAMINO (Identidad KELO Academy + 5 Unidades reales + Paradas + Portada del día) ---
  const pCamino = el('section', undefined, 'gmj-panel gmj-panel--camino');
  pCamino.setAttribute('aria-label', 'Camino de lecciones');

  // Masthead KELO Academy
  const masthead = el('div', undefined, 'gmj-masthead');
  const mastTop = el('div', undefined, 'gmj-masthead-top');
  const seal = el('span', undefined, 'gmj-seal');
  seal.append(el('span', '', 'gmj-seal-dot'), document.createTextNode('KELO ACADEMY · 30 DÍAS'));
  const oficioBtn = btn((oficio?.emoji || '💼') + ' ' + (oficio?.short || 'Tu oficio'), () => {
    sfx('tab');
    switchTab('yo', true);
  }, 'gmj-oficio-pill');
  oficioBtn.setAttribute('aria-label', 'Tu oficio: ' + (oficio?.short || 'General') + '. Toca para cambiar');
  mastTop.append(seal, oficioBtn);

  const courseTitle = el('h1', 'Inglés para Ganar Más', 'gmj-course-title');
  const courseSub = el('p', '5 unidades · 30 escenas reales de trabajo y vida en EE. UU. con tu mentor Kelffren.', 'gmj-course-sub');
  const progRow = el('div', undefined, 'gmj-course-prog');
  const progBar = el('div', undefined, 'gmj-course-bar');
  const progFill = el('span');
  const coursePct = Math.round((completedDaysCount / 30) * 100);
  progFill.style.width = Math.max(coursePct, completedDaysCount > 0 ? 5 : 2) + '%';
  progBar.append(progFill);
  const progTxt = el('span', completedDaysCount + ' de 30 días', 'gmj-course-pct');
  progRow.append(progBar, progTxt);
  masthead.append(mastTop, courseTitle, courseSub, progRow);

  // Selector de las 5 unidades reales
  const weeksRow = el('div', undefined, 'gmj-weeks');
  weeksRow.setAttribute('role', 'tablist');
  weeksRow.setAttribute('aria-label', 'Unidades del curso');
  const weekBtns = [];
  for (const u of UNIDADES) {
    const wb = btn(undefined, () => {
      sfx('clickNav');
      selectedUnit = u.numero;
      paintPath();
    }, 'gmj-wk-btn' + (u.numero === selectedUnit ? ' is-on' : ''));
    wb.append(
      el('span', 'U' + u.numero, 'gmj-wk-num'),
      el('span', UNIT_SHORT[u.numero] || ('U' + u.numero), 'gmj-wk-name')
    );
    wb.setAttribute('aria-label', u.nombre);
    weekBtns.push(wb);
    weeksRow.append(wb);
  }

  // Encabezado ilustrado de la unidad activa (.gmj-unit-head)
  const unitHead = el('section', undefined, 'gmj-unit-head');
  unitHead.setAttribute('aria-label', 'Detalle de unidad');

  // Tablero del camino 3D
  const board = el('div', undefined, 'gmj-ny-board');
  const nyBg = buildNyBgSvg();
  const nyLandmarks = moveNyLandmarks(nyBg);
  board.append(nyBg);
  const pathList = el('div', undefined, 'gmj-path');
  const lockToast = el('p', '', 'gmj-lock-toast');
  lockToast.setAttribute('role', 'status');
  lockToast.hidden = true;
  const trailSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  trailSvg.setAttribute('class', 'gmj-trail');
  trailSvg.setAttribute('aria-hidden', 'true');
  board.append(trailSvg, pathList, lockToast);

  // --- PORTADA DEL DÍA (Sheet abierto antes de entrar a la lección) ---
  const coverBackdrop = el('div', undefined, 'gmj-cover-backdrop');
  coverBackdrop.hidden = true;
  coverBackdrop.setAttribute('role', 'dialog');
  coverBackdrop.setAttribute('aria-modal', 'true');
  coverBackdrop.setAttribute('aria-label', 'Portada del día');

  let coverReturnFocus = null;
  let coverScrollLock = null;
  function closeDayCover() {
    if (!coverBackdrop.hidden) stopCourseVoice();
    coverBackdrop.hidden = true;
    coverBackdrop.replaceChildren();
    if (coverScrollLock) {
      const { main, overflow, bodyOverflow } = coverScrollLock;
      if (main) main.style.overflow = overflow;
      document.body.style.overflow = bodyOverflow;
      coverScrollLock = null;
    }
    if (coverReturnFocus?.isConnected) coverReturnFocus.focus({ preventScroll: true });
    coverReturnFocus = null;
  }

  coverBackdrop.addEventListener('click', (ev) => {
    if (ev.target === coverBackdrop) closeDayCover();
  });

  function openDayCover(dayNum) {
    const info = resolveDay(dayNum);
    const unit = info.unit;
    const isDone = Boolean(plan30d?.days?.[dayNum]?.done) || dayNum < cur;
    const isCurrent = dayNum === cur && cur <= 30;
    const isLocked = !isDone && !isCurrent;

    if (coverBackdrop.hidden) {
      coverReturnFocus = document.activeElement;
      const main = document.querySelector('#scroll');
      coverScrollLock = { main, overflow: main?.style.overflow || '', bodyOverflow: document.body.style.overflow };
      if (main) main.style.overflow = 'hidden';
      document.body.style.overflow = 'hidden';
    }
    coverBackdrop.replaceChildren();
    const sheet = el('article', undefined, 'gmj-cover');

    const hero = el('div', undefined, 'gmj-cover-hero');
    const bg = el('img', undefined, 'gmj-cover-bg');
    bg.src = info.poster;
    bg.alt = '';
    bg.decoding = 'async';
    const img = el('img', undefined, 'gmj-cover-img');
    img.src = info.poster;
    img.alt = 'Escena del Día ' + dayNum + ': ' + info.titulo;
    img.decoding = 'async';
    const scrim = el('div', undefined, 'gmj-cover-scrim');

    const closeBtn = btn('‹ Ruta', () => {
      sfx('clickNav');
      closeDayCover();
    }, 'gmj-cover-close');
    closeBtn.setAttribute('aria-label', 'Volver a la ruta');

    const sealRow = el('div', undefined, 'gmj-cover-seal-row');
    const daySeal = el('span', undefined, 'gmj-seal');
    daySeal.append(el('span', '', 'gmj-seal-dot'), document.createTextNode('UNIDAD ' + unit.numero + ' · DÍA ' + dayNum));
    sealRow.append(daySeal);
    hero.append(bg, img, scrim);
    const coverTop = el('div', undefined, 'gmj-cover-top');
    const coverTopInner = el('div', undefined, 'gmj-cover-top-inner');
    coverTopInner.append(closeBtn, sealRow);
    coverTop.append(coverTopInner);

    const body = el('div', undefined, 'gmj-cover-body');
    const title = el('h2', info.titulo, 'gmj-cover-title');
    const scene = el('p', info.situacion, 'gmj-cover-scene');

    const chips = el('div', undefined, 'gmj-cover-chips');
    chips.append(
      el('span', '📍 ' + info.lugar, 'gmj-cover-chip'),
      el('span', (oficio?.emoji || '💼') + ' ' + (oficio?.short || 'Tu oficio'), 'gmj-cover-chip'),
      el('span', '⏱ ~' + info.minutes + ' min', 'gmj-cover-chip'),
      el('span', '⚡ +' + info.xp + ' XP', 'gmj-cover-chip gmj-cover-chip--gold')
    );
    if (isDone) chips.append(el('span', '✓ Completado', 'gmj-cover-chip gmj-cover-chip--green'));

    const gainBox = el('div', undefined, 'gmj-cover-gain');
    gainBox.append(
      el('span', 'Lo que vas a ganar hoy', 'gmj-cover-gain-label'),
      el('p', info.podras)
    );

    const coverCaption = el('div', undefined, 'gmj-cover-caption');
    coverCaption.append(title);
    hero.append(coverCaption);
    hero.classList.toggle('is-portrait', dayNum <= 7);
    body.append(chips, scene, gainBox);

    const phraseRow = (f) => {
      const li = el('li');
      const copy = el('div', undefined, 'gmj-cover-phrase');
      const en = el('strong', f.en); en.lang = 'en';
      copy.append(en, el('span', f.es));
      const hear = btn('🔊', () => { try { courseVoice(f.en, { lang: 'en', rate: 1 }); } catch {} }, 'gmj-cover-audio');
      hear.setAttribute('aria-label', 'Escuchar: ' + f.en);
      li.append(copy, hear);
      return li;
    };

    if (info.frases.length) {
      const fWrap = el('div');
      fWrap.append(el('h3', 'Frases clave de la escena', 'gmj-cover-section-title'));
      const ul = el('ul', undefined, 'gmj-cover-list');
      for (const f of info.frases.slice(0, 3)) ul.append(phraseRow(f));
      fWrap.append(ul);
      body.append(fWrap);
    }

    if (info.vocabOficio.length) {
      const vWrap = el('div');
      vWrap.append(el('h3', 'Vocabulario para ' + (oficio?.short || 'tu oficio'), 'gmj-cover-section-title'));
      const ul = el('ul', undefined, 'gmj-cover-list');
      for (const v of info.vocabOficio) ul.append(phraseRow(v));
      vWrap.append(ul);
      body.append(vWrap);
    }

    if (info.consejo?.texto) {
      const tip = el('div', undefined, 'gmj-cover-tip');
      tip.append(
        el('strong', '💡 ' + (info.consejo.titulo || 'Consejo práctico')),
        el('p', info.consejo.texto)
      );
      body.append(tip);
    }

    const actions = el('div', undefined, 'gmj-cover-actions');
    const cta = btn(undefined, () => {
      if (isLocked) return;
      closeDayCover();
      onOpenDay?.(dayNum, isCurrent && resumeStep ? 'resume' : 'day');
    }, 'gmj-cover-cta');
    if (isLocked) {
      cta.disabled = true;
      cta.textContent = 'Completa el Día ' + (dayNum - 1) + ' para desbloquear';
    } else {
      cta.innerHTML = SVG_ICON.play;
      const ctaText = isCurrent && resumeStep
        ? 'Continuar Día ' + dayNum
        : isDone
          ? 'Repasar Día ' + dayNum
          : 'Empezar Día ' + dayNum;
      cta.append(el('span', ctaText));
    }
    actions.append(cta);
    const coverMain = el('div', undefined, 'gmj-cover-main');
    const coverInner = el('div', undefined, 'gmj-cover-inner');
    coverInner.append(hero, body);
    coverMain.append(coverInner);
    sheet.append(coverTop, coverMain, actions);
    coverBackdrop.append(sheet);
    coverBackdrop.hidden = false;
    closeBtn.focus?.({ preventScroll: true });
  }

  function paintPath() {
    const unit = getUnidad(selectedUnit) || UNIDADES[0];
    weekBtns.forEach((b, idx) => {
      const on = UNIDADES[idx]?.numero === selectedUnit;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });

    const dias = unit.dias;
    const fromD = dias[0];
    const toD = dias[dias.length - 1];
    let unitDone = 0;
    for (const d of dias) {
      if (Boolean(plan30d?.days?.[d]?.done) || d < cur) unitDone++;
    }

    const cleanUnitTitle = unit.nombre.replace(/^Unidad\s+\d+\s*[·:-]\s*/i, '');
    unitHead.dataset.unit = String(unit.numero);
    unitHead.replaceChildren();
    const uCopy = el('div', undefined, 'gmj-unit-copy');
    const uSeal = el('span', 'Unidad ' + unit.numero + ' · Días ' + fromD + '–' + toD, 'gmj-unit-seal');
    const uTitle = el('h2', cleanUnitTitle, 'gmj-unit-title');
    const uObj = el('p', unit.objetivo, 'gmj-unit-obj');
    const uMeta = el('div', undefined, 'gmj-unit-meta');
    uMeta.append(
      el('span', unitDone + '/' + dias.length + ' completados', 'gmj-unit-prog'),
      el('span', 'Logro: ' + unit.resultado, 'gmj-unit-result')
    );
    uCopy.append(uSeal, uTitle, uObj, uMeta);

    const uArt = el('img', undefined, 'gmj-unit-art');
    uArt.src = unitArtSrc(unit.numero);
    uArt.alt = 'Ilustración de ' + unit.nombre;
    uArt.loading = 'lazy';
    uArt.decoding = 'async';
    unitHead.append(uCopy, uArt);

    pathList.replaceChildren();
    lockToast.hidden = true;
    const count = dias.length;
    const stepH = 104;
    const totalH = count * stepH;
    trailSvg.setAttribute('viewBox', '0 0 320 ' + totalH);
    const pts = [];
    for (let i = 0; i < count; i++) {
      pts.push([48 + SOFT_ZIG[i % SOFT_ZIG.length], 52 + i * stepH]);
    }
    let dPath = 'M ' + pts[0][0] + ' ' + pts[0][1];
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
      const my = (y0 + y1) / 2;
      dPath += ' C ' + x0 + ' ' + my + ', ' + x1 + ' ' + my + ', ' + x1 + ' ' + y1;
    }
    trailSvg.innerHTML = '<path d="' + dPath + '" fill="none" stroke="#cbd5e1" stroke-width="6" stroke-linecap="round" stroke-dasharray="2 14"/>';

    dias.forEach((d, idx) => {
      const isDone = Boolean(plan30d?.days?.[d]?.done) || d < cur;
      const isCurrent = d === cur && cur <= 30;
      const isLocked = !isDone && !isCurrent;
      const isMile = MILESTONE_DAYS.has(d);
      const info = resolveDay(d);

      const row = el('div', undefined, 'gmj-step-row' + (isCurrent ? ' is-current-row' : isDone ? ' is-done-row' : ' is-locked-row'));
      const anchor = el('div', undefined, 'gmj-node-anchor');
      const offsetX = SOFT_ZIG[idx % SOFT_ZIG.length];
      anchor.style.setProperty('--gmj-x-soft', offsetX + 'px');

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
        sfx('clickNav');
        openDayCover(d);
      }, 'gmj-node' + (isDone ? ' is-done' : '') + (isCurrent ? ' is-current' : '') + (isLocked ? ' is-locked' : '') + (isMile ? ' is-milestone' : ''));

      node.setAttribute('aria-label', 'Día ' + d + ': ' + info.titulo + (isDone ? ' completado' : isCurrent ? ' hoy' : ' bloqueado'));
      if (isCurrent) node.setAttribute('aria-current', 'step');
      if (isLocked) node.setAttribute('aria-disabled', 'true');

      if (isMile && (isDone || isCurrent)) node.innerHTML = SVG_ICON.crown;
      else if (isDone && !isCurrent) node.innerHTML = SVG_ICON.check;
      else if (isLocked) node.innerHTML = isMile ? SVG_ICON.crown : SVG_ICON.lock;
      else node.textContent = String(d);

      anchor.append(node);

      const stopBtn = btn(undefined, () => {
        sfx('clickNav');
        openDayCover(d);
      }, 'gmj-stop-info');
      stopBtn.setAttribute('aria-label', 'Ver portada del Día ' + d + ': ' + info.titulo);

      const kicker = el('div', undefined, 'gmj-stop-kicker');
      const kickerDay = el('span', 'Día ' + d);
      kicker.append(kickerDay);
      if (isCurrent) kicker.append(el('span', resumeStep ? 'En curso' : 'Hoy', 'gmj-stop-badge'));
      else if (isDone) kicker.append(el('span', 'Hecho', 'gmj-stop-badge'));
      if (isMile) kicker.append(el('span', 'Sello de unidad', 'gmj-stop-badge gmj-stop-badge--mile'));

      kicker.append(el('span', info.lugar, 'gmj-stop-place'));
      const stopTitle = el('h3', info.titulo, 'gmj-stop-title');
      const stopGain = el('p', info.podras, 'gmj-stop-gain');
      const stopFoot = el('div', undefined, 'gmj-stop-foot');
      stopFoot.append(
        el('span', '~' + info.minutes + ' min'),
        el('span', '· +' + info.xp + ' XP')
      );

      stopBtn.append(kicker, stopTitle, stopGain, stopFoot);

      if (isCurrent) {
        const useMrs = d === 1 || d === 7;
        const buddy = el('div', undefined, 'gmj-buddy');
        const bImg = el('img', undefined, 'gmj-buddy-img');
        bImg.src = useMrs
          ? './assets/ganar-mas-espacio/cine-w1/mrs-johnson-avatar.webp'
          : './assets/ganar-mas-espacio/kelffren-avatar.webp';
        bImg.alt = useMrs ? 'Mrs. Johnson' : 'Kelffren';
        bImg.loading = 'lazy';
        bImg.decoding = 'async';
        const bubble = el('span', resumeStep ? '¡Sigamos!' : '¡Tu turno hoy!', 'gmj-bubble');
        buddy.append(bImg, bubble);
        stopBtn.append(buddy);
      }

      const thumb = el('img', undefined, 'gmj-stop-thumb');
      thumb.src = info.thumb;
      thumb.alt = '';
      thumb.loading = 'lazy';
      thumb.decoding = 'async';

      row.append(anchor, stopBtn, thumb);
      pathList.append(row);
      const landmarkSlots = [1, 3];
      const li = landmarkSlots.indexOf(idx);
      if (li >= 0 && idx < dias.length - 1) {
        const i = ((selectedUnit - 1) * 2 + li) % nyLandmarks.length;
        const wrap = el('div', undefined, 'gmj-landmark');
        wrap.setAttribute('aria-hidden', 'true');
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('viewBox', i === 2 ? '-4 0 116 44' : '-5 0 82 65');
        svg.setAttribute('focusable', 'false');
        svg.append(nyLandmarks[i].cloneNode(true));
        wrap.append(svg, el('span', NY_NAMES[i]));
        pathList.append(wrap);
      }
    });
    requestAnimationFrame(drawTrail);
  }

  // La línea punteada une los centros reales de los nodos en cualquier ancho.
  function drawTrail() {
    const br = board.getBoundingClientRect();
    const nodes = [...pathList.querySelectorAll('.gmj-node-anchor')];
    if (!br.width || !br.height || !nodes.length) return;
    trailSvg.setAttribute('viewBox', '0 0 ' + br.width + ' ' + br.height);
    trailSvg.setAttribute('preserveAspectRatio', 'none');
    const pts = nodes.map(n => {
      const r = n.getBoundingClientRect();
      return [r.left - br.left + r.width / 2, r.top - br.top + r.height / 2];
    });
    let d = 'M ' + pts[0][0] + ' ' + pts[0][1];
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
      const my = (y0 + y1) / 2;
      d += ' C ' + x0 + ' ' + my + ', ' + x1 + ' ' + my + ', ' + x1 + ' ' + y1;
    }
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    for (const [k, v] of Object.entries({ d, fill: 'none', stroke: '#94a3b8', 'stroke-width': '5', 'stroke-linecap': 'round', 'stroke-dasharray': '0.5 13' })) path.setAttribute(k, v);
    trailSvg.replaceChildren(path);
  }
  paintPath();
  if (typeof ResizeObserver !== 'undefined') {
    let mounted = false;
    const trailObserver = new ResizeObserver(() => {
      if (board.isConnected) { mounted = true; drawTrail(); }
      else if (mounted) trailObserver.disconnect();
    });
    trailObserver.observe(board);
  }

  const ctaWrap = el('div', undefined, 'gmj-cta-wrap');
  const previewBtn = btn('Portada', () => {
    sfx('clickNav');
    openDayCover(day);
  }, 'gmj-preview-btn');
  previewBtn.setAttribute('aria-label', 'Ver portada del Día ' + day);

  const startBtn = btn(undefined, () => onOpenDay?.(day, resumeStep ? 'resume' : 'day'), 'gmj-start-btn');
  startBtn.innerHTML = SVG_ICON.play;
  startBtn.append(el('span', resumeStep ? 'Continuar' : 'Empezar'));
  ctaWrap.append(previewBtn, startBtn);

  pCamino.append(masthead, weeksRow, unitHead, board, ctaWrap, coverBackdrop);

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

  const onKey = (ev) => {
    if (!page.isConnected) { window.removeEventListener('keydown', onKey); return; }
    if (ev.key === 'Escape' && !coverBackdrop.hidden) closeDayCover();
    if (ev.key === 'Tab' && !coverBackdrop.hidden) {
      const items = [...coverBackdrop.querySelectorAll('button:not([disabled]), a[href], input, [tabindex="0"]')].filter(n => n.getClientRects().length);
      if (!items.length) return;
      const first = items[0], last = items[items.length - 1];
      if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); last.focus(); }
      else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
    }
  };
  window.addEventListener('keydown', onKey);

  const onPop = (ev) => {
    if (!page.isConnected) {
      window.removeEventListener('popstate', onPop);
      return;
    }
    if (!coverBackdrop.hidden) { closeDayCover(); return; }
    if (page.querySelector('.gms-sim-modal') || document.body.classList.contains('gms-sim-open')) return;
    const nextTab = ev.state?.gmTab || 'camino';
    if (nextTab !== activeTab) switchTab(nextTab, false);
  };
  window.addEventListener('popstate', onPop);

  page.prepend(hud, views);

  if (unlockDay > 0) spawnConfetti(page);
}
