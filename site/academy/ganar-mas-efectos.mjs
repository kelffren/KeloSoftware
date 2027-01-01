/**
 * ============================================================================
 * KELO ACADEMY — EFECTOS DE JUEGO («Inglés para Ganar Más»)
 * ============================================================================
 * - window.kgmFlyCoins(fromEl, n?, targetEl?) : Monedas volando al contador XP
 *   con Web Animations API (sin dependencias, respeta prefers-reduced-motion).
 * - renderFinDeDiaHero(opts)                  : Escena de fin de día con
 *   Kelffren celebrando + 3 estrellas cayendo una a una.
 * - launchDayConfetti()                       : Confeti ligero en <canvas>.
 * ============================================================================
 */

import { personaje } from './ganar-mas-personajes.mjs?v=personajes-1';

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function softHaptic(ms = 12) {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') navigator.vibrate(ms);
  } catch {}
}

function coinSvg() {
  return [
    '<svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true">',
    '  <circle cx="16" cy="16" r="14" fill="#f59e0b" stroke="#b45309" stroke-width="2.2"/>',
    '  <circle cx="16" cy="16" r="10.2" fill="#fde047"/>',
    '  <path d="M16 9.2l1.9 3.9 4.3.6-3.1 3 .7 4.3-3.8-2-3.8 2 .7-4.3-3.1-3 4.3-.6L16 9.2z" fill="#b45309"/>',
    '</svg>',
  ].join('');
}

function findXpTarget(targetEl) {
  if (targetEl && targetEl.getBoundingClientRect) return targetEl;
  return document.querySelector('.gmj-stat--coins, .gmj-stat--xp, .gm30-xp, [data-xp-counter], .gmj-stats');
}

/**
 * Lanza n monedas vectoriales desde fromEl hacia el contador de XP usando Web Animations API.
 * @param {HTMLElement|null} fromEl
 * @param {number} [n=6]
 * @param {HTMLElement|null} [targetEl]
 */
export function flyCoins(fromEl, n = 6, targetEl = null) {
  if (typeof document === 'undefined') return;
  const count = Math.max(1, Math.min(18, Number(n) || 6));
  const target = findXpTarget(targetEl);

  if (prefersReducedMotion()) {
    if (target) {
      target.classList.remove('kgm-xp-pop');
      void target.offsetWidth;
      target.classList.add('kgm-xp-pop');
    }
    softHaptic(10);
    return;
  }

  const srcRect = fromEl?.getBoundingClientRect
    ? fromEl.getBoundingClientRect()
    : { left: window.innerWidth * 0.5, top: window.innerHeight * 0.6, width: 0, height: 0 };
  const dstRect = target?.getBoundingClientRect
    ? target.getBoundingClientRect()
    : { left: window.innerWidth - 72, top: 24, width: 32, height: 32 };

  const startX = srcRect.left + srcRect.width * 0.5 - 14;
  const startY = srcRect.top + srcRect.height * 0.5 - 14;
  const endX = dstRect.left + dstRect.width * 0.5 - 14;
  const endY = dstRect.top + dstRect.height * 0.5 - 14;

  softHaptic(14);
  try { if (typeof window !== 'undefined') window.kgmSfx?.('coin'); } catch {}

  for (let i = 0; i < count; i++) {
    const coin = document.createElement('span');
    coin.className = 'kgm-fly-coin';
    coin.innerHTML = coinSvg();
    document.body.append(coin);

    const spreadX = (Math.random() - 0.5) * 64;
    const spreadY = -28 - Math.random() * 44;
    const midX = (startX + endX) * 0.5 + spreadX;
    const midY = Math.min(startY, endY) + spreadY - 30;
    const delay = i * 55;

    const anim = coin.animate(
      [
        { transform: 'translate3d(' + startX + 'px,' + startY + 'px,0) scale(0.45) rotate(0deg)', opacity: 0.9 },
        { transform: 'translate3d(' + midX + 'px,' + midY + 'px,0) scale(1.12) rotate(160deg)', opacity: 1, offset: 0.45 },
        { transform: 'translate3d(' + endX + 'px,' + endY + 'px,0) scale(0.55) rotate(340deg)', opacity: 0.15 },
      ],
      {
        duration: 640 + Math.random() * 140,
        delay,
        easing: 'cubic-bezier(0.22, 0.85, 0.36, 1)',
        fill: 'forwards',
      }
    );

    anim.onfinish = () => {
      coin.remove();
      if (i === count - 1 && target) {
        target.classList.remove('kgm-xp-pop');
        void target.offsetWidth;
        target.classList.add('kgm-xp-pop');
        softHaptic(10);
      }
    };
  }
}

/**
 * Confeti ligero en <canvas> con paleta KELO (se autodestruye al terminar).
 */
export function launchDayConfetti() {
  if (typeof document === 'undefined' || prefersReducedMotion()) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'kgm-confetti-canvas';
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = window.innerWidth;
  const H = window.innerHeight;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.scale(dpr, dpr);
  document.body.append(canvas);

  const colors = ['#16a34a', '#f59e0b', '#2563eb', '#102a4a', '#fde047', '#f97316'];
  const pieces = Array.from({ length: 58 }, () => ({
    x: W * (0.15 + Math.random() * 0.7),
    y: -16 - Math.random() * 140,
    vx: (Math.random() - 0.5) * 4.2,
    vy: 2.6 + Math.random() * 3.8,
    w: 7 + Math.random() * 6,
    h: 5 + Math.random() * 5,
    rot: Math.random() * Math.PI * 2,
    vr: (Math.random() - 0.5) * 0.18,
    color: colors[Math.floor(Math.random() * colors.length)],
  }));

  const t0 = performance.now();
  const duration = 2400;

  function tick(now) {
    const elapsed = now - t0;
    if (elapsed > duration || !canvas.isConnected) {
      canvas.remove();
      return;
    }
    ctx.clearRect(0, 0, W, H);
    const alpha = elapsed > duration - 550 ? Math.max(0, (duration - elapsed) / 550) : 1;
    ctx.globalAlpha = alpha;
    for (const p of pieces) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.08;
      p.rot += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w * 0.5, -p.h * 0.5, p.w, p.h);
      ctx.restore();
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

function bigStarSvg(lit) {
  return (
    '<svg viewBox="0 0 64 64" aria-hidden="true">' +
    '<path d="M32 6l7.8 15.8 17.4 2.5-12.6 12.3 3 17.4L32 45.8 16.4 54l3-17.4L6.8 24.3l17.4-2.5L32 6z" ' +
    'fill="' + (lit ? '#fbbf24' : '#cbd5e1') + '" stroke="' + (lit ? '#b45309' : '#94a3b8') + '" stroke-width="3" stroke-linejoin="round"/>' +
    (lit ? '<path d="M32 14l4.5 9.2 10 1.4-7.2 7 1.7 10L32 37l-9 4.6 1.7-10-7.2-7 10-1.4L32 14z" fill="#fef08a" opacity="0.55"/>' : '') +
    '</svg>'
  );
}

/**
 * Construye el bloque celebratorio de fin de día (Kelffren + 3 estrellas cayendo + confeti).
 */
export function renderFinDeDiaHero({ stars = 3, dayN = 1, isReview = false } = {}) {
  const earned = Math.max(1, Math.min(3, Number(stars) || 3));
  const wrap = document.createElement('section');
  wrap.className = 'kgm-fin-hero';
  wrap.setAttribute('aria-label', 'Celebración de fin de día: ' + earned + ' de 3 estrellas');

  const mascot = document.createElement('div');
  mascot.className = 'kgm-fin-mascot';
  mascot.innerHTML = personaje('kelffren', 'celebra', { size: 96, label: 'Kelffren celebrando tu logro' });
  // Mascota 3D: celebra (clip) y luego pulgar arriba. SVG plano como respaldo si el módulo falla.
  import('./kelffren-mascota.mjs?v=mascota-4b').then((m) => {
    if (!mascot.isConnected) return;
    const inst = m.ponerKelffren(mascot, { tamano: 'full', estado: 'happy', etiqueta: 'Kelffren celebrando tu logro', eager: true });
    if (inst) inst.clip('celebrate', { despues: 'thumbsup' });
  }).catch(() => {});

  const starsRow = document.createElement('div');
  starsRow.className = 'kgm-fin-stars';
  for (let i = 1; i <= 3; i++) {
    const st = document.createElement('span');
    st.className = 'kgm-fin-star kgm-fin-star--' + i + (i <= earned ? ' is-on' : ' is-off');
    st.innerHTML = bigStarSvg(i <= earned);
    starsRow.append(st);
  }

  const badge = document.createElement('span');
  badge.className = 'kgm-fin-badge';
  badge.textContent = isReview ? '★ Repaso completado' : ('★ Día ' + dayN + ' · ' + earned + ' de 3 estrellas');

  wrap.append(mascot, starsRow, badge);

  setTimeout(() => {
    launchDayConfetti();
    flyCoins(starsRow, earned * 2);
  }, 420);

  return wrap;
}

if (typeof window !== 'undefined') {
  window.kgmFlyCoins = flyCoins;
  window.kgmLaunchConfetti = launchDayConfetti;
  window.kgmRenderFinDeDia = renderFinDeDiaHero;
}
