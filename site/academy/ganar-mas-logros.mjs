/**
 * ============================================================================
 * KELO ACADEMY — LOGROS CON MEDALLAS SVG Y DIPLOMA POR UNIDAD
 * ============================================================================
 * PR 2:
 *  - 12 logros con medallas dibujadas en SVG (paleta KELO), estados bloqueado,
 *    progreso y desbloqueado, más toast animado al ganar una medalla nueva.
 *  - Diploma por unidad con el nombre del alumno (kelo-ganar-mas-v2 → profile.name),
 *    descargable como PNG con <canvas> sin librerías y enlazado al certificado QR
 *    oficial de London (sin duplicar /api/certificates).
 * ============================================================================
 */

import { UNIDADES } from './ganar-mas-contenido.mjs?v=dialogos-1';
import { readGamif, writeGamif, levelFromXp } from './ganar-mas-gamif.mjs?v=gamif-fix-1';
import { computeStreakStatus } from './ganar-mas-retencion.mjs?v=habito-1';
import { readActivity } from './ganar-mas-days.mjs?v=escena-premium-1';

const PLAN_KEY = 'kelo-ganar-mas-v2';

function readPlanSafe(storage) {
  try {
    const raw = storage?.getItem?.(PLAN_KEY);
    if (!raw) return { xp: 0, days: {}, profile: {} };
    const p = JSON.parse(raw);
    return p && typeof p === 'object' ? p : { xp: 0, days: {}, profile: {} };
  } catch {
    return { xp: 0, days: {}, profile: {} };
  }
}

function saveStudentName(storage, name) {
  try {
    const p = readPlanSafe(storage);
    p.profile = { ...(p.profile || {}), name: String(name || '').trim() };
    storage?.setItem?.(PLAN_KEY, JSON.stringify(p));
    return p.profile.name;
  } catch {
    return String(name || '').trim();
  }
}

function countCompletedDays(plan) {
  let n = 0;
  for (let d = 1; d <= 30; d++) {
    if (plan?.days?.[d]?.done) n++;
  }
  return n;
}

export function isUnitCompleted(plan, unitNum) {
  const unit = UNIDADES.find(u => u.numero === unitNum);
  if (!unit) return false;
  return unit.dias.every(d => Boolean(plan?.days?.[d]?.done));
}

function medalSvg(kind, unlocked) {
  const c = unlocked
    ? {
        ring: '#f59e0b',
        edge: '#b45309',
        bg: '#102a4a',
        accent: '#fde047',
        ribbon: '#16a34a',
        ribbon2: '#2563eb',
      }
    : {
        ring: '#cbd5e1',
        edge: '#94a3b8',
        bg: '#e2e8f0',
        accent: '#94a3b8',
        ribbon: '#cbd5e1',
        ribbon2: '#94a3b8',
      };

  const glyphs = {
    star: '<path d="M32 19l3.7 7.5 8.3 1.2-6 5.9 1.4 8.2L32 37.9l-7.4 3.9 1.4-8.2-6-5.9 8.3-1.2L32 19z" fill="' + c.accent + '"/>',
    flame: '<path d="M32.6 18c.5 3.1-1.6 5.1-3 6.6-1.6 1.7-3.4 3.7-3.4 7.1 0 3.9 3 6.8 6.8 6.8 4 0 6.8-3 6.8-7 0-3.8-2.4-7.1-4.6-9.5-.2 1.8-1.1 3-2.2 3.7.6-2.5.5-5.1-.4-7.7z" fill="' + (unlocked ? '#f97316' : c.accent) + '"/>',
    bolt: '<path d="M34 17L22 33h8l-2 12 12-16h-8l2-12z" fill="' + c.accent + '"/>',
    crown: '<path d="M20 39h24l1.8-13-6.8 5.4L32 21l-7 10.4-6.8-5.4L20 39zm1.5 3h21v2.5h-21V42z" fill="' + c.accent + '"/>',
    unit: '<path d="M21 24l11-6 11 6-11 6-11-6zm3 9v6l8 4.4 8-4.4v-6l-8 4.4-8-4.4z" fill="' + (unlocked ? '#38bdf8' : c.accent) + '"/>',
    coin: '<circle cx="32" cy="31" r="10.5" fill="' + c.accent + '" stroke="' + c.edge + '" stroke-width="2"/><path d="M32 25v12M28 28.5h8M28 33.5h8" stroke="' + c.bg + '" stroke-width="2.2" stroke-linecap="round"/>',
    chat: '<path d="M20 24c0-2.8 2.2-5 5-5h14c2.8 0 5 2.2 5 5v9c0 2.8-2.2 5-5 5h-9l-6 4.5V38h-1c-1.7 0-3-1.3-3-3v-11z" fill="' + (unlocked ? '#4ade80' : c.accent) + '"/>',
    trophy: '<path d="M23 21h18v7c0 5-4 9-9 9s-9-4-9-9v-7zm5 19h8v3h-8v-3zm-3 3h14v2.5H25V43z" fill="' + c.accent + '"/>',
    city: '<path d="M21 41V27h6v14h-6zm8 0V20h6v21h-6zm8 0V25h6v16h-6z" fill="' + (unlocked ? '#60a5fa' : c.accent) + '"/>',
  };

  return (
    '<svg viewBox="0 0 64 64" width="58" height="58" aria-hidden="true">' +
    '<path d="M22 44l-5 15 8-4 4 6 3-13z" fill="' + c.ribbon + '"/>' +
    '<path d="M42 44l5 15-8-4-4 6-3-13z" fill="' + c.ribbon2 + '"/>' +
    '<circle cx="32" cy="31" r="22" fill="' + c.ring + '" stroke="' + c.edge + '" stroke-width="2.6"/>' +
    '<circle cx="32" cy="31" r="17.5" fill="' + c.bg + '"/>' +
    (glyphs[kind] || glyphs.star) +
    '</svg>'
  );
}

export function evaluateAchievements(storage) {
  const plan = readPlanSafe(storage);
  const g = readGamif(storage);
  const status = computeStreakStatus(storage, readActivity(storage));
  const daysDone = countCompletedDays(plan);
  const bestStreak = Math.max(status.streak || 0, status.bestStreak || 0);
  const lvl = levelFromXp(plan.xp || 0).level;
  const u1 = UNIDADES[0]?.dias.filter(d => plan?.days?.[d]?.done).length || 0;
  const u2 = UNIDADES[1]?.dias.filter(d => plan?.days?.[d]?.done).length || 0;
  const ownedExtra = Math.max(0, (g.ownedItems?.length || 1) - 1);

  const defs = [
    { id: 'primera-leccion', title: 'Primera lección', cur: Math.min(daysDone, 1), target: 1, icon: 'star' },
    { id: 'racha-3', title: 'Racha 3 días', cur: Math.min(bestStreak, 3), target: 3, icon: 'flame' },
    { id: 'racha-7', title: 'Racha 7 días', cur: Math.min(bestStreak, 7), target: 7, icon: 'flame' },
    { id: 'racha-30', title: 'Racha 30 días', cur: Math.min(bestStreak, 30), target: 30, icon: 'crown' },
    { id: 'unidad-1', title: 'Unidad 1 lista', cur: u1, target: 6, icon: 'unit' },
    { id: 'unidad-2', title: 'Unidad 2 lista', cur: u2, target: 6, icon: 'city' },
    { id: 'mitad-curso', title: '15 días en NY', cur: Math.min(daysDone, 15), target: 15, icon: 'bolt' },
    { id: 'curso-30', title: '30 días completos', cur: Math.min(daysDone, 30), target: 30, icon: 'trophy' },
    { id: 'monedas-100', title: '100 monedas', cur: Math.min(g.totalCoinsEarned, 100), target: 100, icon: 'coin' },
    { id: 'monedas-500', title: '500 monedas', cur: Math.min(g.totalCoinsEarned, 500), target: 500, icon: 'coin' },
    { id: 'dialogo-perfecto', title: 'Diálogo perfecto', cur: Math.min(g.perfectDialogues || 0, 1), target: 1, icon: 'chat' },
    { id: 'nivel-5', title: 'Nivel 5 KELO', cur: Math.min(lvl, 5), target: 5, icon: 'crown' },
  ];

  // Si ya compró algo en tienda (PR 3), cuenta en el logro extra si se usa
  void ownedExtra;

  return defs.map(d => {
    const unlocked = d.cur >= d.target;
    const state = unlocked ? 'unlocked' : (d.cur > 0 ? 'progress' : 'locked');
    return { ...d, unlocked, state, pct: Math.round((d.cur / d.target) * 100) };
  });
}

export function showAchievementToast(badge) {
  if (typeof document === 'undefined' || !badge) return;
  const old = document.querySelector('.kgm-ach-toast');
  if (old) { old.__cleanup?.(); old.remove(); }
  const toast = document.createElement('div');
  toast.className = 'kgm-ach-toast';
  toast.setAttribute('role', 'status');
  toast.setAttribute('aria-live', 'polite');
  toast.innerHTML =
    '<span class="kgm-ach-toast-icon">' + medalSvg(badge.icon, true) + '</span>' +
    '<span class="kgm-ach-toast-copy"><strong>¡Logro desbloqueado!</strong><span>' + badge.title + '</span></span>';
  document.body.append(toast);
  // Debajo del reloj de estudio y de toda la cabecera visible.
  const positionToast = () => {
    if (!toast.isConnected) return;
    const modals = [...document.querySelectorAll('.kgm-shop-modal, .kgm-diploma-modal, .kgm-levelup, .gmj-cover-backdrop:not([hidden])')];
    const modal = modals[modals.length - 1];
    const candidates = modal
      ? [...modal.querySelectorAll('.kgm-shop-top, .kgm-diploma-top, .kgm-diploma-units')]
      : [...document.querySelectorAll('.st-clock, .gmj-hud, header.top, .gm30-player .gm30-head, .gm30-player header')];
    let bottom = 4;
    for (const n of candidates) {
      const r = n.getBoundingClientRect();
      const cs = getComputedStyle(n);
      if (r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden' && r.bottom > 0 && r.top < innerHeight / 2) {
        bottom = Math.max(bottom, r.bottom);
      }
    }
    toast.style.top = Math.ceil(bottom + 8) + 'px';
  };
  positionToast();
  const toastTrack = setInterval(positionToast, 200);
  window.addEventListener('resize', positionToast);
  window.addEventListener('scroll', positionToast, true);
  try { if (typeof window !== 'undefined') window.kgmSfx?.('achievement'); } catch {}
  toast.__cleanup = () => {
    clearInterval(toastTrack);
    window.removeEventListener('resize', positionToast);
    window.removeEventListener('scroll', positionToast, true);
  };
  setTimeout(() => { toast.__cleanup(); toast.remove(); }, 3400);
}

export function checkAchievements(storage) {
  const list = evaluateAchievements(storage);
  const g = readGamif(storage);
  const prev = new Set(g.unlockedBadges || []);
  const newly = [];
  for (const a of list) {
    if (a.unlocked && !prev.has(a.id)) {
      prev.add(a.id);
      newly.push(a);
    }
  }
  if (newly.length) {
    g.unlockedBadges = [...prev];
    writeGamif(storage, g);
    showAchievementToast(newly[0]);
  }
  return list;
}

function escapeXml(str) {
  return String(str || '').replace(/[<>&"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[c]));
}

export function buildDiplomaSvgString({ studentName, unitNum = 1, dateLabel }) {
  const unit = UNIDADES.find(u => u.numero === unitNum) || UNIDADES[0];
  const cleanName = escapeXml((studentName || 'Estudiante KELO').trim());
  const cleanUnit = escapeXml(unit.nombre);
  const cleanDate = escapeXml(dateLabel || new Date().toLocaleDateString('es-ES', { year: 'numeric', month: 'long', day: 'numeric' }));

  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1120" width="1600" height="1120">',
    '  <defs>',
    '    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">',
    '      <stop offset="0%" stop-color="#fffdf7"/>',
    '      <stop offset="100%" stop-color="#f3ebdd"/>',
    '    </linearGradient>',
    '    <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">',
    '      <stop offset="0%" stop-color="#f59e0b"/>',
    '      <stop offset="50%" stop-color="#fde047"/>',
    '      <stop offset="100%" stop-color="#b45309"/>',
    '    </linearGradient>',
    '  </defs>',
    '  <rect width="1600" height="1120" fill="url(#bg)"/>',
    '  <rect x="44" y="44" width="1512" height="1032" rx="28" fill="none" stroke="#102a4a" stroke-width="14"/>',
    '  <rect x="72" y="72" width="1456" height="976" rx="18" fill="none" stroke="url(#gold)" stroke-width="5"/>',
    '  <rect x="120" y="128" width="1360" height="96" rx="16" fill="#102a4a"/>',
    '  <text x="800" y="191" text-anchor="middle" fill="#fde047" font-family="system-ui, -apple-system, sans-serif" font-weight="900" font-size="40" letter-spacing="8">KELO ACADEMY · NUEVA YORK</text>',
    '  <text x="800" y="310" text-anchor="middle" fill="#102a4a" font-family="system-ui, -apple-system, sans-serif" font-weight="900" font-size="68" letter-spacing="4">DIPLOMA DE UNIDAD</text>',
    '  <text x="800" y="372" text-anchor="middle" fill="#475569" font-family="system-ui, -apple-system, sans-serif" font-weight="700" font-size="30">Se otorga con orgullo a</text>',
    '  <text x="800" y="492" text-anchor="middle" fill="#0f172a" font-family="Georgia, serif" font-weight="700" font-size="82">' + cleanName + '</text>',
    '  <line x1="340" y1="528" x2="1260" y2="528" stroke="#f59e0b" stroke-width="5" stroke-linecap="round"/>',
    '  <text x="800" y="608" text-anchor="middle" fill="#334155" font-family="system-ui, -apple-system, sans-serif" font-weight="700" font-size="30">Por completar con éxito el módulo del curso «Inglés para Ganar Más»</text>',
    '  <text x="800" y="688" text-anchor="middle" fill="#16a34a" font-family="system-ui, -apple-system, sans-serif" font-weight="900" font-size="44">' + cleanUnit + '</text>',
    '  <g transform="translate(800, 865)">',
    '    <circle r="84" fill="#102a4a" stroke="url(#gold)" stroke-width="10"/>',
    '    <circle r="64" fill="none" stroke="#fde047" stroke-width="2.5" stroke-dasharray="6 6"/>',
    '    <path d="M0 -34l10 20 22 3-16 15 4 22L0 16l-20 10 4-22-16-15 22-3L0 -34z" fill="#fde047"/>',
    '  </g>',
    '  <line x1="220" y1="900" x2="580" y2="900" stroke="#102a4a" stroke-width="3"/>',
    '  <text x="400" y="944" text-anchor="middle" fill="#102a4a" font-family="system-ui, -apple-system, sans-serif" font-weight="800" font-size="26">' + cleanDate + '</text>',
    '  <text x="400" y="978" text-anchor="middle" fill="#64748b" font-family="system-ui, -apple-system, sans-serif" font-weight="700" font-size="20">FECHA DE EMISIÓN</text>',
    '  <line x1="1020" y1="900" x2="1380" y2="900" stroke="#102a4a" stroke-width="3"/>',
    '  <text x="1200" y="882" text-anchor="middle" fill="#102a4a" font-family="Georgia, serif" font-style="italic" font-weight="700" font-size="36">Kelffren</text>',
    '  <text x="1200" y="944" text-anchor="middle" fill="#102a4a" font-family="system-ui, -apple-system, sans-serif" font-weight="800" font-size="26">KELO Academy</text>',
    '  <text x="1200" y="978" text-anchor="middle" fill="#64748b" font-family="system-ui, -apple-system, sans-serif" font-weight="700" font-size="20">MENTOR Y FUNDADOR</text>',
    '</svg>',
  ].join('\n');
}

function downloadDiplomaPng(svgStr, unitNum) {
  return new Promise((resolve) => {
    const img = new Image();
    const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgStr);
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 1600;
        canvas.height = 1120;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fffdf7';
        ctx.fillRect(0, 0, 1600, 1120);
        ctx.drawImage(img, 0, 0, 1600, 1120);
        const pngUrl = canvas.toDataURL('image/png');
        const a = document.createElement('a');
        a.href = pngUrl;
        a.download = 'diploma-kelo-unidad-' + unitNum + '.png';
        document.body.append(a);
        a.click();
        a.remove();
        resolve(true);
      } catch {
        resolve(false);
      }
    };
    img.onerror = () => resolve(false);
    img.src = url;
  });
}

export function openUnitDiplomaModal({ storage, unitNum = 1, onOpenLondonCert }) {
  if (typeof document === 'undefined') return null;
  const old = document.querySelector('.kgm-diploma-modal');
  if (old) old.remove();

  const plan = readPlanSafe(storage);
  let studentName = (plan?.profile?.name || '').trim() || 'Estudiante KELO';
  let currentUnit = Math.max(1, Math.min(UNIDADES.length, Number(unitNum) || 1));

  const overlay = document.createElement('div');
  overlay.className = 'kgm-diploma-modal';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'Diploma por unidad KELO Academy');

  const topbar = document.createElement('div');
  topbar.className = 'kgm-diploma-top';
  const title = document.createElement('strong');
  title.textContent = 'Diploma KELO Academy';
  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'kgm-diploma-close';
  closeBtn.setAttribute('aria-label', 'Cerrar diploma');
  closeBtn.textContent = '✕';
  topbar.append(title, closeBtn);

  const preview = document.createElement('div');
  preview.className = 'kgm-diploma-preview';

  const unitRow = document.createElement('div');
  unitRow.className = 'kgm-diploma-units';
  const paint = () => {
    const svgStr = buildDiplomaSvgString({ studentName, unitNum: currentUnit });
    preview.innerHTML = svgStr;
    for (const b of unitRow.querySelectorAll('button')) {
      b.classList.toggle('is-on', Number(b.dataset.u) === currentUnit);
    }
  };
  for (const u of UNIDADES) {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.u = String(u.numero);
    b.className = 'kgm-dip-u-btn' + (isUnitCompleted(plan, u.numero) ? ' is-done' : '');
    b.textContent = 'U' + u.numero;
    b.setAttribute('aria-label', 'Unidad ' + u.numero);
    b.addEventListener('click', () => { currentUnit = u.numero; paint(); });
    unitRow.append(b);
  }

  const nameRow = document.createElement('div');
  nameRow.className = 'kgm-diploma-name-row';
  const nameInput = document.createElement('input');
  nameInput.type = 'text';
  nameInput.className = 'kgm-diploma-input';
  nameInput.value = studentName === 'Estudiante KELO' ? '' : studentName;
  nameInput.placeholder = 'Tu nombre en el diploma';
  nameInput.setAttribute('aria-label', 'Tu nombre en el diploma');
  nameInput.addEventListener('input', () => {
    studentName = saveStudentName(storage, nameInput.value) || 'Estudiante KELO';
    paint();
  });
  nameRow.append(nameInput);

  const actions = document.createElement('div');
  actions.className = 'kgm-diploma-actions';

  const dlBtn = document.createElement('button');
  dlBtn.type = 'button';
  dlBtn.className = 'kgm-btn3d kgm-btn3d--green';
  dlBtn.textContent = 'Descargar PNG';
  dlBtn.addEventListener('click', async () => {
    dlBtn.disabled = true;
    const svgStr = buildDiplomaSvgString({ studentName, unitNum: currentUnit });
    await downloadDiplomaPng(svgStr, currentUnit);
    dlBtn.disabled = false;
  });

  const qrBtn = document.createElement('button');
  qrBtn.type = 'button';
  qrBtn.className = 'kgm-btn3d kgm-btn3d--navy';
  qrBtn.textContent = 'Certificado oficial QR';
  qrBtn.addEventListener('click', () => {
    close();
    onOpenLondonCert?.();
  });

  actions.append(dlBtn, qrBtn);

  const close = () => {
    overlay.remove();
    window.removeEventListener('keydown', onKey);
  };
  const onKey = (ev) => { if (ev.key === 'Escape') close(); };
  closeBtn.addEventListener('click', close);
  window.addEventListener('keydown', onKey);

  overlay.append(topbar, unitRow, preview, nameRow, actions);
  document.body.append(overlay);
  window.dispatchEvent(new CustomEvent('kelo:modal-open'));
  paint();
  return overlay;
}

/**
 * Renderiza la sección abierta de Logros (12 medallas SVG) + Diploma por unidad en la pestaña «Yo».
 */
export function renderYoGamifSection({ storage, onOpenLondonCert }) {
  const wrap = document.createElement('section');
  wrap.className = 'kgm-yo-gamif';
  wrap.setAttribute('aria-label', 'Logros y diplomas');

  const list = evaluateAchievements(storage);
  const unlockedCount = list.filter(a => a.unlocked).length;

  const head = document.createElement('div');
  head.className = 'kgm-sec-head';
  const h = document.createElement('h3');
  h.className = 'kgm-sec-h';
  h.textContent = 'Logros · ' + unlockedCount + '/' + list.length;
  const dipBtn = document.createElement('button');
  dipBtn.type = 'button';
  dipBtn.className = 'kgm-btn3d kgm-btn3d--sm kgm-btn3d--gold';
  dipBtn.textContent = 'Ver diploma';
  dipBtn.addEventListener('click', () => openUnitDiplomaModal({ storage, unitNum: 1, onOpenLondonCert }));
  head.append(h, dipBtn);

  const grid = document.createElement('div');
  grid.className = 'kgm-medals-grid';
  for (const a of list) {
    const item = document.createElement('div');
    item.className = 'kgm-medal is-' + a.state;
    item.innerHTML =
      '<div class="kgm-medal-svg">' + medalSvg(a.icon, a.unlocked) + '</div>' +
      '<span class="kgm-medal-name">' + a.title + '</span>' +
      (a.unlocked
        ? '<span class="kgm-medal-meta is-done">Listo</span>'
        : '<div class="kgm-medal-bar" aria-hidden="true"><span style="width:' + a.pct + '%"></span></div>' +
          '<span class="kgm-medal-meta">' + a.cur + '/' + a.target + '</span>');
    grid.append(item);
  }

  wrap.append(head, grid);
  return wrap;
}

if (typeof window !== 'undefined') {
  window.kgmOpenDiploma = (unitNum = 1) => openUnitDiplomaModal({ storage: localStorage, unitNum });
  window.kgmCheckAchievements = () => checkAchievements(localStorage);
}
