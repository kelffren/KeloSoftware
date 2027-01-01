/**
 * ============================================================================
 * KELO ACADEMY — GAMIFICACIÓN («Inglés para Ganar Más»)
 * ============================================================================
 * PR 1:
 *  1. Monedas persistentes en localStorage (kelo-ganar-mas-gamif-v1, sincronizable
 *     por London vía prefijo kelo-ganar-mas-). Se inicializan desde plan.xp sin
 *     duplicar la lógica de puntos y disparan window.kgmFlyCoins + window.kgmSfx?.('coin').
 *  2. Llama de racha dinámica (niveles 0, 1, 3, 7, 14, 30+ días) en SVG/CSS.
 *  3. Subida de nivel a pantalla completa con Kelffren 3D (clip celebrate) + confeti.
 * ============================================================================
 */

import { launchDayConfetti, flyCoins } from './ganar-mas-efectos.mjs?v=gamif-1';

export const GAMIF_KEY = 'kelo-ganar-mas-gamif-v1';
const PLAN_KEY = 'kelo-ganar-mas-v2';

export const LEVEL_THRESHOLDS = Object.freeze([
  { level: 1, xp: 0, title: 'Recién llegado' },
  { level: 2, xp: 60, title: 'Primer saludo' },
  { level: 3, xp: 150, title: 'Vecino seguro' },
  { level: 4, xp: 280, title: 'Turno en marcha' },
  { level: 5, xp: 450, title: 'Voz en Nueva York' },
  { level: 6, xp: 660, title: 'Pro del trabajo' },
  { level: 7, xp: 900, title: 'Bilingüe en acción' },
  { level: 8, xp: 1200, title: 'Líder de equipo' },
  { level: 9, xp: 1550, title: 'Maestro de la ciudad' },
  { level: 10, xp: 1950, title: 'Leyenda KELO' },
]);

function safeStorage(storage) {
  if (storage && typeof storage.getItem === 'function') return storage;
  try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch { return null; }
}

function readPlanXp(storage) {
  const st = safeStorage(storage);
  if (!st) return 0;
  try {
    const raw = st.getItem(PLAN_KEY);
    if (!raw) return 0;
    const p = JSON.parse(raw);
    return Math.max(0, Math.floor(Number(p?.xp) || 0));
  } catch { return 0; }
}

export function readGamif(storage) {
  const st = safeStorage(storage);
  const planXp = readPlanXp(st);
  const fallback = {
    coins: planXp,
    totalCoinsEarned: planXp,
    spentCoins: 0,
    lastSeenLevel: levelFromXp(planXp).level,
    perfectDialogues: 0,
    ownedItems: ['bg-amanecer'],
    equippedBg: 'bg-amanecer',
    equippedAccessory: '',
    equippedFrame: '',
    unlockedBadges: [],
    weeklyXpBase: 0,
    weeklyXpWeek: '',
  };
  if (!st) return fallback;
  try {
    const raw = st.getItem(GAMIF_KEY);
    if (!raw) return fallback;
    const v = JSON.parse(raw);
    if (!v || typeof v !== 'object') return fallback;
    return {
      ...fallback,
      ...v,
      coins: Number.isFinite(v.coins) ? Math.max(0, Math.floor(v.coins)) : fallback.coins,
      totalCoinsEarned: Number.isFinite(v.totalCoinsEarned) ? Math.max(0, Math.floor(v.totalCoinsEarned)) : Math.max(planXp, Number(v.coins) || 0),
      spentCoins: Number.isFinite(v.spentCoins) ? Math.max(0, Math.floor(v.spentCoins)) : 0,
      lastSeenLevel: Number.isInteger(v.lastSeenLevel) && v.lastSeenLevel >= 1 ? v.lastSeenLevel : fallback.lastSeenLevel,
      perfectDialogues: Number.isFinite(v.perfectDialogues) ? Math.max(0, Math.floor(v.perfectDialogues)) : 0,
      ownedItems: Array.isArray(v.ownedItems) ? [...new Set(['bg-amanecer', ...v.ownedItems])] : fallback.ownedItems,
      unlockedBadges: Array.isArray(v.unlockedBadges) ? [...new Set(v.unlockedBadges)] : [],
    };
  } catch {
    return fallback;
  }
}

export function writeGamif(storage, state) {
  const st = safeStorage(storage);
  if (!st) return false;
  try {
    st.setItem(GAMIF_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function getCoins(storage) {
  return readGamif(storage).coins;
}

export function syncHudCounters(storage) {
  if (typeof document === 'undefined') return;
  const g = readGamif(storage);
  for (const el of document.querySelectorAll('.gmj-stat--coins span, [data-coins-val]')) {
    el.textContent = String(g.coins);
  }
  const xp = readPlanXp(storage);
  for (const el of document.querySelectorAll('.gmj-stat--xp span')) {
    el.textContent = String(xp);
  }
}

/**
 * Suma monedas al saldo persistente, actualiza el HUD y dispara kgmFlyCoins + sonido opcional.
 */
export function awardCoins(storage, amount, sourceEl = null, opts = {}) {
  const n = Math.max(0, Math.floor(Number(amount) || 0));
  if (!n) return readGamif(storage).coins;
  const g = readGamif(storage);
  g.coins += n;
  g.totalCoinsEarned += n;
  writeGamif(storage, g);
  syncHudCounters(storage);

  if (opts.fly !== false && typeof document !== 'undefined') {
    const target = document.querySelector('.gmj-stat--coins') || document.querySelector('.gmj-stat--xp, .gm30-xp');
    const count = Math.max(2, Math.min(12, Math.ceil(n / 4)));
    try {
      if (typeof window !== 'undefined' && typeof window.kgmFlyCoins === 'function') {
        window.kgmFlyCoins(sourceEl, count, target);
      } else {
        flyCoins(sourceEl, count, target);
      }
    } catch {}
  }
  try { if (typeof window !== 'undefined') window.kgmSfx?.('coin'); } catch {}
  return g.coins;
}

export function spendCoins(storage, amount) {
  const n = Math.max(0, Math.floor(Number(amount) || 0));
  const g = readGamif(storage);
  if (n <= 0 || g.coins < n) return { ok: false, coins: g.coins };
  g.coins -= n;
  g.spentCoins += n;
  writeGamif(storage, g);
  syncHudCounters(storage);
  return { ok: true, coins: g.coins };
}

export function recordPerfectDialogue(storage) {
  const g = readGamif(storage);
  g.perfectDialogues = (g.perfectDialogues || 0) + 1;
  writeGamif(storage, g);
  return g.perfectDialogues;
}

/**
 * Calcula nivel actual, título y progreso hacia el siguiente nivel a partir del XP.
 */
export function levelFromXp(xp = 0) {
  const cleanXp = Math.max(0, Math.floor(Number(xp) || 0));
  let cur = LEVEL_THRESHOLDS[0];
  let next = LEVEL_THRESHOLDS[1];
  for (let i = 0; i < LEVEL_THRESHOLDS.length; i++) {
    if (cleanXp >= LEVEL_THRESHOLDS[i].xp) {
      cur = LEVEL_THRESHOLDS[i];
      next = LEVEL_THRESHOLDS[i + 1] || null;
    }
  }
  if (!next) {
    const extraLevels = Math.floor((cleanXp - cur.xp) / 450);
    const level = cur.level + extraLevels;
    const baseXp = cur.xp + extraLevels * 450;
    const nextXp = baseXp + 450;
    return {
      level,
      title: cur.title,
      xp: cleanXp,
      baseXp,
      nextXp,
      pct: Math.min(100, Math.round(((cleanXp - baseXp) / (nextXp - baseXp)) * 100)),
    };
  }
  return {
    level: cur.level,
    title: cur.title,
    xp: cleanXp,
    baseXp: cur.xp,
    nextXp: next.xp,
    pct: Math.min(100, Math.round(((cleanXp - cur.xp) / (next.xp - cur.xp)) * 100)),
  };
}

/**
 * Nivel visual de la llama de racha (0 = apagada/gris, 1 = 1-2d, 2 = 3-6d, 3 = 7-13d, 4 = 14-29d, 5 = 30+d).
 */
export function streakFlameTier(days = 0) {
  const d = Math.max(0, Math.floor(Number(days) || 0));
  if (d <= 0) return 0;
  if (d < 3) return 1;
  if (d < 7) return 2;
  if (d < 14) return 3;
  if (d < 30) return 4;
  return 5;
}

export function coinIconSvg(size = 20) {
  return (
    '<svg viewBox="0 0 28 28" width="' + size + '" height="' + size + '" aria-hidden="true">' +
    '<circle cx="14" cy="14" r="12" fill="#f59e0b" stroke="#b45309" stroke-width="2"/>' +
    '<circle cx="14" cy="14" r="8.6" fill="#fde047"/>' +
    '<path d="M14 7.8l1.7 3.4 3.8.5-2.7 2.6.6 3.8-3.4-1.8-3.4 1.8.6-3.8-2.7-2.6 3.8-.5L14 7.8z" fill="#b45309"/>' +
    '</svg>'
  );
}

/**
 * Llama SVG de racha que crece y cambia de intensidad según los días (gris apagada en 0).
 */
export function renderStreakFlameSvg(days = 0) {
  const tier = streakFlameTier(days);
  if (tier === 0) {
    return (
      '<svg class="kgm-flame kgm-flame--t0" viewBox="0 0 28 28" width="22" height="22" aria-hidden="true">' +
      '<path d="M14.6 4.2c.3 2.6-1.4 4.3-2.6 5.6-1.4 1.5-2.8 3.2-2.8 6.1 0 3.3 2.5 5.9 5.7 5.9 3.4 0 5.9-2.6 5.9-6 0-3.2-2-6-3.9-8.1-.2 1.5-1 2.5-1.9 3.1.5-2.2.4-4.4-.4-6.6z" fill="#94a3b8" stroke="#64748b" stroke-width="1.4" stroke-linejoin="round"/>' +
      '</svg>'
    );
  }
  const outer = tier === 1 ? '#fb923c' : tier === 2 ? '#f97316' : tier === 3 ? '#ea580c' : tier === 4 ? '#dc2626' : '#2563eb';
  const mid = tier === 1 ? '#fdba74' : tier === 2 ? '#fbbf24' : tier === 3 ? '#facc15' : tier === 4 ? '#fb923c' : '#38bdf8';
  const core = tier === 5 ? '#fef08a' : '#fef9c3';
  const size = 21 + tier * 1.8;
  const sparks = tier >= 4
    ? '<circle class="kgm-flame-spark" cx="6" cy="9" r="1.4" fill="' + (tier === 5 ? '#fde047' : '#fbbf24') + '"/>' +
      '<circle class="kgm-flame-spark kgm-flame-spark--2" cx="22.5" cy="7.5" r="1.2" fill="' + (tier === 5 ? '#93c5fd' : '#f97316') + '"/>'
    : '';
  return (
    '<svg class="kgm-flame kgm-flame--t' + tier + '" viewBox="0 0 28 28" width="' + size.toFixed(0) + '" height="' + size.toFixed(0) + '" aria-hidden="true">' +
    sparks +
    '<path class="kgm-flame-outer" d="M14.7 2.2c.5 3.1-1.7 5.2-3.1 6.7-1.7 1.8-3.5 3.8-3.5 7.4 0 4.1 3.1 7.2 7 7.2 4.1 0 7.2-3.2 7.2-7.4 0-4-2.5-7.4-4.8-10-.2 1.9-1.2 3.2-2.3 3.9.6-2.7.5-5.3-.5-7.8z" fill="' + outer + '"/>' +
    '<path class="kgm-flame-mid" d="M14.3 9.4c.3 1.9-1.1 3.1-1.9 4.1-1 1.1-2.1 2.4-2.1 4.6 0 2.5 1.9 4.4 4.3 4.4 2.5 0 4.4-2 4.4-4.5 0-2.4-1.5-4.5-2.9-6.1-.2 1.1-.7 1.9-1.4 2.4.4-1.6.3-3.3-.4-4.9z" fill="' + mid + '"/>' +
    '<path class="kgm-flame-core" d="M14.2 14.5c.2 1.1-.6 1.8-1.1 2.3-.5.6-1.1 1.3-1.1 2.5 0 1.4 1 2.4 2.3 2.4 1.4 0 2.4-1.1 2.4-2.5 0-1.3-.8-2.5-1.6-3.4-.1.6-.4 1-.8 1.3.2-.9.2-1.8-.1-2.6z" fill="' + core + '"/>' +
    '</svg>'
  );
}

/**
 * Muestra la escena de subida de nivel a pantalla completa con Kelffren 3D celebrando + confeti.
 */
export function showLevelUpScene(levelInfoOrNum, opts = {}) {
  if (typeof document === 'undefined') return null;
  const existing = document.querySelector('.kgm-levelup');
  if (existing) existing.remove();

  const info = typeof levelInfoOrNum === 'number'
    ? {
        level: Math.max(2, Math.floor(levelInfoOrNum)),
        title: (LEVEL_THRESHOLDS.find(t => t.level === Math.floor(levelInfoOrNum))?.title) || 'Leyenda KELO',
      }
    : (levelInfoOrNum || { level: 2, title: 'Primer saludo' });

  const overlay = document.createElement('div');
  overlay.className = 'kgm-levelup';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'Subiste al nivel ' + info.level);

  const stage = document.createElement('div');
  stage.className = 'kgm-levelup-stage';

  const kicker = document.createElement('p');
  kicker.className = 'kgm-levelup-kicker';
  kicker.textContent = '¡SUBISTE DE NIVEL!';

  const mascot = document.createElement('div');
  mascot.className = 'kgm-levelup-mascot';
  mascot.setAttribute('aria-hidden', 'true');
  import('./kelffren-mascota.mjs?v=mascota-4b').then((m) => {
    if (!mascot.isConnected) return;
    const inst = m.ponerKelffren(mascot, { tamano: 'full', estado: 'happy', etiqueta: 'Kelffren celebrando tu nuevo nivel', eager: true });
    if (inst) inst.clip('celebrate', { despues: 'thumbsup' });
  }).catch(() => {});

  const badge = document.createElement('div');
  badge.className = 'kgm-levelup-num';
  badge.innerHTML = '<span class="kgm-levelup-lbl">NIVEL</span><strong>' + info.level + '</strong>';

  const subtitle = document.createElement('p');
  subtitle.className = 'kgm-levelup-title';
  subtitle.textContent = info.title;

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'kgm-levelup-btn';
  closeBtn.textContent = '¡Seguir avanzando!';

  const close = () => {
    overlay.remove();
    window.removeEventListener('keydown', onKey);
    opts.onClose?.();
  };
  const onKey = (ev) => { if (ev.key === 'Escape') close(); };
  closeBtn.addEventListener('click', close);
  window.addEventListener('keydown', onKey);

  stage.append(kicker, mascot, badge, subtitle, closeBtn);
  overlay.append(stage);
  document.body.append(overlay);
  window.dispatchEvent(new CustomEvent('kelo:modal-open'));

  try { launchDayConfetti(); } catch {}
  try { if (typeof window !== 'undefined') window.kgmSfx?.('levelUp'); } catch {}
  try { if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate([18, 40, 24]); } catch {}
  setTimeout(() => closeBtn.focus?.({ preventScroll: true }), 80);
  return overlay;
}

/**
 * Revisa si el usuario cruzó un umbral de XP y dispara la escena de subida de nivel una sola vez.
 */
export function checkAndShowLevelUp(storage, xpOverride = null) {
  const xp = xpOverride != null ? Math.max(0, Math.floor(Number(xpOverride) || 0)) : readPlanXp(storage);
  const info = levelFromXp(xp);
  const g = readGamif(storage);
  if (info.level > g.lastSeenLevel) {
    g.lastSeenLevel = info.level;
    writeGamif(storage, g);
    showLevelUpScene(info);
    return info;
  }
  return null;
}

if (typeof window !== 'undefined') {
  window.kgmAwardCoins = (amount, sourceEl, opts) => awardCoins(localStorage, amount, sourceEl, opts);
  window.kgmShowLevelUp = (lvl) => showLevelUpScene(lvl);
  window.kgmRecordPerfectDialogue = () => recordPerfectDialogue(localStorage);
  window.kgmGamif = {
    readGamif,
    writeGamif,
    getCoins,
    awardCoins,
    spendCoins,
    levelFromXp,
    streakFlameTier,
    showLevelUpScene,
    checkAndShowLevelUp,
    syncHudCounters,
  };
}
