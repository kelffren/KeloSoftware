// «Inglés para Ganar Más» — SEMANA 1 CINEMATOGRÁFICA (Días 1–7)
// Capa modular construida encima de PR #886, #889, #891 y #892.
// 1) Escenas vivas verticales 3D (MP4 ligero < 200 KB, póster WebP, carga diferida con IntersectionObserver).
// 2) Personajes que hablan: Kelffren y Mrs. Johnson mueven la boca y parpadean con play/pause/ended del audio/TTS,
//    sonríen y asienten al acertar y animan al fallar.
// 3) Mapa ilustrado de Nueva York (Tienda, Deli/Restaurante, Metro/Quinta Av., Oficina) con lugares que se iluminan,
//    zigzag, corona en Día 7, pulso, zoom cinematográfico al entrar y trazado animado stroke-dashoffset al desbloquear.
// 4) Respeta prefers-reduced-motion en todas las animaciones y reproducción de clips.

const BASE = './assets/ganar-mas-espacio/cine-w1';

export const WEEK1_SCENES = Object.freeze({
  1: {
    day: 1,
    video: BASE + '/dia-1.mp4',
    poster: BASE + '/dia-1-poster.webp',
    place: 'La tienda',
    landmark: 'tienda',
    caption: 'La puerta se abre · Entra Mrs. Johnson',
    cast: 'mrs-johnson',
    sampleEn: 'Excuse me, could you help me find a gift?',
    x: 152, y: 222,
  },
  2: {
    day: 2,
    video: BASE + '/dia-2.mp4',
    poster: BASE + '/dia-2-poster.webp',
    place: 'La tienda · Equipo',
    landmark: 'tienda',
    caption: 'Mr. Carter te presenta al equipo',
    cast: 'team',
    sampleEn: 'Good morning! Welcome to the team.',
    x: 232, y: 186,
  },
  3: {
    day: 3,
    video: BASE + '/dia-3.mp4',
    poster: BASE + '/dia-3-poster.webp',
    place: 'La caja',
    landmark: 'tienda',
    caption: 'Mrs. Johnson pregunta cuánto cuesta',
    cast: 'mrs-johnson',
    sampleEn: 'How much is this gift box, please?',
    x: 162, y: 108,
  },
  4: {
    day: 4,
    video: BASE + '/dia-4.mp4',
    poster: BASE + '/dia-4-poster.webp',
    place: 'El deli · Restaurante',
    landmark: 'restaurante',
    caption: 'Hora de almuerzo en el deli de la esquina',
    cast: 'team',
    sampleEn: 'Next in line! What can I get for you?',
    x: 326, y: 188,
  },
  5: {
    day: 5,
    video: BASE + '/dia-5.mp4',
    poster: BASE + '/dia-5-poster.webp',
    place: 'Metro · Quinta Avenida',
    landmark: 'metro',
    caption: 'Sin batería en la Quinta: toca preguntar',
    cast: 'kelffren',
    sampleEn: 'Go two blocks straight and turn left.',
    x: 430, y: 186,
  },
  6: {
    day: 6,
    video: BASE + '/dia-6.mp4',
    poster: BASE + '/dia-6-poster.webp',
    place: 'La oficina',
    landmark: 'oficina',
    caption: 'Mr. Carter actualiza tu horario semanal',
    cast: 'team',
    sampleEn: 'Your shift starts at nine tomorrow.',
    x: 518, y: 142,
  },
  7: {
    day: 7,
    video: BASE + '/dia-7.mp4',
    poster: BASE + '/dia-7-poster.webp',
    place: 'Final Semana 1 · La tienda',
    landmark: 'tienda',
    caption: 'Tu primera conversación completa en inglés',
    cast: 'mrs-johnson',
    sampleEn: 'Thank you so much! I will definitely come back.',
    x: 595, y: 76,
  },
});

export function prefersReducedMotion() {
  try {
    return !!globalThis.window?.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

/** 1. Escena viva vertical 3D (MP4 ligero + póster WebP + carga diferida IntersectionObserver). */
export function createSceneStage(dayNum, opts = {}) {
  const scene = WEEK1_SCENES[dayNum];
  if (!scene || typeof document === 'undefined') return null;

  const reduced = opts.reducedMotion ?? prefersReducedMotion();
  const fig = document.createElement('figure');
  fig.className = 'gm-scene-stage';
  fig.dataset.day = String(dayNum);
  fig.setAttribute('aria-label', 'Escena cinematográfica del Día ' + dayNum + ': ' + scene.caption);

  const mediaWrap = document.createElement('div');
  mediaWrap.className = 'gm-scene-media';

  const video = document.createElement('video');
  video.className = 'gm-scene-video';
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.setAttribute('playsinline', '');
  video.setAttribute('muted', '');
  video.preload = 'none';
  video.poster = scene.poster;

  const source = document.createElement('source');
  source.src = scene.video;
  source.type = 'video/mp4';
  video.append(source);

  const badge = document.createElement('span');
  badge.className = 'gm-scene-badge';
  badge.textContent = 'EP. ' + String(dayNum).padStart(2, '0') + ' · ' + scene.place;

  const toggleBtn = document.createElement('button');
  toggleBtn.type = 'button';
  toggleBtn.className = 'gm-scene-toggle';
  toggleBtn.setAttribute('aria-label', reduced ? 'Reproducir escena' : 'Pausar escena');
  toggleBtn.innerHTML = reduced
    ? '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>'
    : '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M6 5h4v14H6zm8 0h4v14h-4z"/></svg>';

  const setToggleIcon = (playing) => {
    fig.classList.toggle('is-playing', playing);
    toggleBtn.setAttribute('aria-label', playing ? 'Pausar escena' : 'Reproducir escena');
    toggleBtn.innerHTML = playing
      ? '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M6 5h4v14H6zm8 0h4v14h-4z"/></svg>'
      : '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
  };

  let userPaused = reduced;
  const tryPlay = () => {
    if (userPaused) return;
    try {
      const p = video.play();
      if (p && typeof p.then === 'function') {
        p.then(() => setToggleIcon(true)).catch(() => setToggleIcon(false));
      } else {
        setToggleIcon(true);
      }
    } catch {
      setToggleIcon(false);
    }
  };

  toggleBtn.addEventListener('click', () => {
    if (video.paused) {
      userPaused = false;
      tryPlay();
    } else {
      userPaused = true;
      video.pause();
      setToggleIcon(false);
    }
  });

  video.addEventListener('playing', () => setToggleIcon(true));
  video.addEventListener('pause', () => setToggleIcon(false));
  video.addEventListener('error', () => {
    fig.classList.add('is-poster-only');
    setToggleIcon(false);
  });

  const caption = document.createElement('figcaption');
  caption.className = 'gm-scene-caption';
  caption.textContent = opts.caption || scene.caption;

  mediaWrap.append(video, badge, toggleBtn, caption);
  fig.append(mediaWrap);

  // Carga diferida real: solo dispara reproducción cuando entra en pantalla (si no hay reduced-motion)
  let observer = null;
  if (!reduced && typeof IntersectionObserver !== 'undefined') {
    observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          tryPlay();
        } else if (!video.paused) {
          video.pause();
        }
      }
    }, { threshold: 0.25 });
    observer.observe(fig);
  }

  return {
    el: fig,
    video,
    scene,
    destroy() {
      try { observer?.disconnect(); } catch {}
      try { video.pause(); } catch {}
    },
  };
}

/** 2. Personajes que hablan (Kelffren y Mrs. Johnson): boca + parpadeo sincronizados con voz/TTS + reacciones. */
const PUPPET_CFG = Object.freeze({
  kelffren: {
    src: './assets/ganar-mas-espacio/kelffren-avatar.webp',
    alt: 'Kelffren, tu mentor',
    speakers: new Set(['kelffren', '']),
    // Posición calibrada sobre kelffren-avatar.webp (256x256)
    mouthBox: 'left: 38%; top: 56%; width: 24%; height: 14%;',
    eyesBox: 'left: 25%; top: 36%; width: 50%; height: 14%;',
  },
  'mrs-johnson': {
    src: BASE + '/mrs-johnson-avatar.webp',
    alt: 'Mrs. Johnson, tu clienta en la tienda',
    speakers: new Set(['mujer-mayor', 'mujer']),
    // Posición calibrada sobre mrs-johnson-avatar.webp (256x256)
    mouthBox: 'left: 43%; top: 41%; width: 22%; height: 12%;',
    eyesBox: 'left: 34%; top: 24%; width: 38%; height: 13%;',
  },
});

export function createTalkingPuppet(opts = {}) {
  const character = opts.character === 'mrs-johnson' ? 'mrs-johnson' : 'kelffren';
  const cfg = PUPPET_CFG[character];
  if (typeof document === 'undefined') return null;

  const wrap = document.createElement('div');
  wrap.className = 'gm-puppet gm-puppet--' + character + (opts.compact ? ' is-compact' : '');
  wrap.dataset.character = character;
  wrap.setAttribute('aria-label', opts.ariaLabel || cfg.alt);

  const ring = document.createElement('span');
  ring.className = 'gm-puppet-ring';
  ring.setAttribute('aria-hidden', 'true');

  const face = document.createElement('div');
  face.className = 'gm-puppet-face';

  const img = document.createElement('img');
  img.className = 'gm-puppet-img';
  img.src = cfg.src;
  img.alt = cfg.alt;
  img.loading = 'lazy';

  // Capa SVG de parpadeo suave
  const eyes = document.createElement('span');
  eyes.className = 'gm-puppet-eyes';
  eyes.style.cssText = cfg.eyesBox;
  eyes.setAttribute('aria-hidden', 'true');
  eyes.innerHTML =
    '<svg viewBox="0 0 100 30" preserveAspectRatio="none">' +
    '<ellipse class="gm-lid-l" cx="26" cy="15" rx="18" ry="11" />' +
    '<ellipse class="gm-lid-r" cx="74" cy="15" rx="18" ry="11" />' +
    '</svg>';

  // Capa SVG de boca animada al hablar y sonrisa al acertar
  const mouth = document.createElement('span');
  mouth.className = 'gm-puppet-mouth';
  mouth.style.cssText = cfg.mouthBox;
  mouth.setAttribute('aria-hidden', 'true');
  mouth.innerHTML =
    '<svg viewBox="0 0 60 32" preserveAspectRatio="xMidYMid meet">' +
    '<path class="gm-mouth-talk" d="M12 12 Q30 28 48 12 Q30 17 12 12 Z" />' +
    '<path class="gm-mouth-smile" d="M10 11 Q30 27 50 11" fill="none" stroke-linecap="round" />' +
    '</svg>';

  // Chispa de reacción (acierto / ánimo)
  const moodBadge = document.createElement('span');
  moodBadge.className = 'gm-puppet-mood';
  moodBadge.setAttribute('aria-hidden', 'true');

  face.append(img, eyes, mouth);
  wrap.append(ring, face, moodBadge);

  let reactTimer = null;
  const setTalking = (talking) => {
    wrap.classList.toggle('is-talking', !!talking);
  };

  const setReaction = (kind) => {
    if (reactTimer) clearTimeout(reactTimer);
    wrap.classList.remove('is-happy', 'is-encourage');
    moodBadge.textContent = '';
    if (kind === 'happy') {
      void wrap.offsetWidth;
      wrap.classList.add('is-happy');
      moodBadge.textContent = '✨';
      reactTimer = setTimeout(() => {
        wrap.classList.remove('is-happy');
        moodBadge.textContent = '';
      }, 2200);
    } else if (kind === 'encourage') {
      void wrap.offsetWidth;
      wrap.classList.add('is-encourage');
      moodBadge.textContent = '💪';
      reactTimer = setTimeout(() => {
        wrap.classList.remove('is-encourage');
        moodBadge.textContent = '';
      }, 2200);
    }
  };

  // Sincronización automática con eventos play/pause/ended del audio/TTS (kelo:voice-state)
  const onVoiceState = (ev) => {
    const detail = ev?.detail || {};
    const sp = String(detail.speaker || '');
    const matches = cfg.speakers.has(sp);
    if (detail.playing && matches) {
      setTalking(true);
    } else if (!detail.playing || !matches) {
      setTalking(false);
    }
  };

  const win = globalThis.window;
  try { win?.addEventListener('kelo:voice-state', onVoiceState); } catch {}

  return {
    el: wrap,
    setTalking,
    setReaction,
    destroy() {
      if (reactTimer) clearTimeout(reactTimer);
      try { win?.removeEventListener('kelo:voice-state', onVoiceState); } catch {}
    },
  };
}

/** 3. Mapa ilustrado de Nueva York para Semana 1 (Tienda, Deli, Metro, Oficina) + zoom + stroke-dashoffset. */
function buildNyPathD(points, upToIdx) {
  const n = Math.min(upToIdx, points.length - 1);
  if (n <= 0) return '';
  let d = 'M ' + points[0].x + ' ' + points[0].y;
  for (let i = 1; i <= n; i++) {
    const p = points[i - 1], c = points[i];
    const mx = Math.round((p.x + c.x) / 2);
    const my = Math.round((p.y + c.y) / 2);
    d += ' Q ' + mx + ' ' + p.y + ' ' + mx + ' ' + my + ' T ' + c.x + ' ' + c.y;
  }
  return d;
}

export function renderNewYorkMap({ cur = 1, plan30d = { days: {} }, resumeStep = 0, unlockDay = 0, onOpenDay } = {}) {
  const sec = document.createElement('section');
  sec.className = 'gm-ny-map';
  sec.setAttribute('aria-label', 'Mapa ilustrado de Nueva York · Semana 1');

  const header = document.createElement('div');
  header.className = 'gm-ny-head';
  const titleWrap = document.createElement('div');
  const eyebrow = document.createElement('span');
  eyebrow.className = 'gm-ny-eyebrow';
  eyebrow.textContent = 'Nueva York · Acto 1';
  const h3 = document.createElement('h3');
  h3.className = 'gm-ny-title';
  h3.textContent = 'Tu recorrido en la ciudad';
  titleWrap.append(eyebrow, h3);

  const unlockedCount = Math.min(7, Math.max(1, cur));
  const pill = document.createElement('span');
  pill.className = 'gm-ny-pill';
  pill.textContent = unlockedCount + ' de 7 lugares';
  header.append(titleWrap, pill);

  const canvas = document.createElement('div');
  canvas.className = 'gm-ny-canvas';

  const days = [1, 2, 3, 4, 5, 6, 7].map((d) => WEEK1_SCENES[d]);
  let progressIdx = 0;
  for (let i = 0; i < days.length; i++) {
    const d = days[i].day;
    if (plan30d?.days?.[d]?.done || d === cur) progressIdx = i;
  }
  const shouldDraw = unlockDay >= 1 && unlockDay < 7;

  const fullPathD = buildNyPathD(days, days.length - 1);
  const progPathD = progressIdx > 0 ? buildNyPathD(days, progressIdx) : '';

  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'gm-ny-svg');
  svg.setAttribute('viewBox', '0 0 680 310');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'Mapa de Nueva York con La Tienda, El Deli, El Metro en la Quinta Avenida y La Oficina');

  // Ilustración vectorial editorial ligera de Nueva York (~3 KB)
  svg.innerHTML = `
    <defs>
      <linearGradient id="gmNySky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#EDF5FF" stop-opacity="0"/>
        <stop offset="35%" stop-color="#EDF5FF" stop-opacity="0.55"/>
        <stop offset="100%" stop-color="#EDF5FF" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="gmNyRoute" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#0F9D58"/>
        <stop offset="60%" stop-color="#1665D8"/>
        <stop offset="100%" stop-color="#D97706"/>
      </linearGradient>
      <filter id="gmNyGlow" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="4" result="blur"/>
        <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter>
    </defs>
    <!-- Cielo y río Hudson -->
    <rect x="0" y="0" width="680" height="310" fill="url(#gmNySky)"/>
    <path d="M0 265 Q170 248 340 266 T680 256 L680 310 L0 310 Z" fill="#DCEBFA" opacity="0.72"/>
    <!-- Skyline suave de Manhattan (Empire State + Midtown) -->
    <g fill="#D5E3F4" opacity="0.75">
      <rect x="34" y="64" width="28" height="72" rx="3"/>
      <rect x="68" y="48" width="22" height="88" rx="3"/>
      <path d="M262 128 L262 56 L271 56 L271 42 L277 42 L277 24 L281 24 L281 42 L287 42 L287 56 L296 56 L296 128 Z"/>
      <rect x="308" y="62" width="32" height="68" rx="3"/>
      <rect x="470" y="54" width="30" height="78" rx="3"/>
      <rect x="506" y="38" width="26" height="94" rx="3"/>
      <rect x="606" y="56" width="36" height="78" rx="3"/>
    </g>
    <!-- Cuadras / avenidas estilizadas -->
    <g stroke="#E2E8F0" stroke-width="1.5" fill="none" opacity="0.85">
      <path d="M24 220 L656 220"/>
      <path d="M24 148 L656 148"/>
      <path d="M190 92 L190 278"/>
      <path d="M390 92 L390 278"/>
      <path d="M560 80 L560 278"/>
    </g>
    <!-- HITO 1: LA TIENDA (izquierda) -->
    <g class="gm-ny-landmark gm-ny-lm--tienda" transform="translate(46, 174)">
      <rect x="0" y="22" width="76" height="46" rx="8" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
      <path d="M-3 24 L8 8 L68 8 L79 24 Z" fill="#0F9D58"/>
      <path d="M12 8 L10 24 M28 8 L28 24 M46 8 L46 24 M62 8 L64 24" stroke="#FFFDF7" stroke-width="2" opacity="0.65"/>
      <rect x="12" y="34" width="22" height="22" rx="4" fill="#FEF3C7" stroke="#D97706" stroke-width="1.2"/>
      <rect x="44" y="32" width="20" height="36" rx="3" fill="#E0F2FE" stroke="#1665D8" stroke-width="1.2"/>
      <circle cx="54" cy="27" r="3.2" fill="#D97706"/>
      <text x="38" y="83" text-anchor="middle" class="gm-ny-lbl">LA TIENDA</text>
    </g>
    <!-- HITO 2: EL DELI / RESTAURANTE (centro) -->
    <g class="gm-ny-landmark gm-ny-lm--deli" transform="translate(284, 72)">
      <rect x="0" y="18" width="84" height="44" rx="8" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
      <path d="M-3 20 L7 6 L77 6 L87 20 Z" fill="#D97706"/>
      <rect x="10" y="28" width="32" height="22" rx="4" fill="#FFEDD5" stroke="#EA580C" stroke-width="1.2"/>
      <rect x="50" y="28" width="22" height="34" rx="3" fill="#FEF9C3" stroke="#CA8A04" stroke-width="1.2"/>
      <text x="42" y="77" text-anchor="middle" class="gm-ny-lbl">DELI · CAFÉ</text>
    </g>
    <!-- HITO 3: METRO · QUINTA AVENIDA (abajo derecha) -->
    <g class="gm-ny-landmark gm-ny-lm--metro" transform="translate(384, 214)">
      <rect x="0" y="14" width="90" height="34" rx="8" fill="#0F766E"/>
      <circle cx="14" cy="12" r="6" fill="#FEF3C7" stroke="#0F766E" stroke-width="2"/>
      <rect x="26" y="22" width="54" height="18" rx="4" fill="#134E4A"/>
      <text x="53" y="34" text-anchor="middle" fill="#FFFFFF" font-size="9" font-weight="800" letter-spacing="0.06em">SUBWAY 5TH</text>
      <!-- Taxi amarillo -->
      <rect x="96" y="26" width="26" height="12" rx="4" fill="#FACC15" stroke="#CA8A04" stroke-width="1.2"/>
      <rect x="103" y="21" width="12" height="6" rx="2" fill="#FEF08A" stroke="#CA8A04" stroke-width="1"/>
      <text x="45" y="62" text-anchor="middle" class="gm-ny-lbl">METRO · 5TH AVE</text>
    </g>
    <!-- HITO 4: LA OFICINA (arriba derecha) -->
    <g class="gm-ny-landmark gm-ny-lm--oficina" transform="translate(556, 130)">
      <rect x="0" y="10" width="74" height="58" rx="8" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
      <rect x="10" y="20" width="14" height="12" rx="2" fill="#DBEAFE"/>
      <rect x="30" y="20" width="14" height="12" rx="2" fill="#DBEAFE"/>
      <rect x="50" y="20" width="14" height="12" rx="2" fill="#DBEAFE"/>
      <rect x="10" y="38" width="14" height="12" rx="2" fill="#BFDBFE"/>
      <rect x="30" y="38" width="14" height="12" rx="2" fill="#FEF3C7"/>
      <rect x="50" y="38" width="14" height="12" rx="2" fill="#BFDBFE"/>
      <text x="37" y="83" text-anchor="middle" class="gm-ny-lbl">LA OFICINA</text>
    </g>
    <!-- Ruta zigzag SVG -->
    <path class="gm-ny-track" d="${fullPathD}" fill="none"/>
    ${progPathD ? '<path class="gm-ny-progress' + (shouldDraw ? ' is-drawing' : '') + '" d="' + progPathD + '" fill="none" stroke="url(#gmNyRoute)" filter="url(#gmNyGlow)"/>' : ''}
  `;

  canvas.append(svg);

  // Capa de pines táctiles interactivos (7 días con iluminación al desbloquear, corona en Día 7 y pulso en Hoy)
  const pinsLayer = document.createElement('div');
  pinsLayer.className = 'gm-ny-pins';
  const lockMsg = document.createElement('p');
  lockMsg.className = 'gm-ny-lock-msg';
  lockMsg.setAttribute('role', 'status');
  lockMsg.hidden = true;

  for (const sc of days) {
    const d = sc.day;
    const isDone = !!plan30d?.days?.[d]?.done;
    const isNext = d === cur && cur <= 30;
    const isLocked = !isDone && !isNext;
    const isMile = d === 7;

    const pin = document.createElement('button');
    pin.type = 'button';
    pin.className =
      'gm-ny-pin' +
      (isDone ? ' is-done' : '') +
      (isNext ? ' is-current' : '') +
      (isLocked ? ' is-locked' : '') +
      (isMile ? ' is-milestone' : '') +
      (unlockDay && d === unlockDay + 1 ? ' is-unlocking' : '');
    const leftPct = ((sc.x / 680) * 100).toFixed(2) + '%';
    const topPct = ((sc.y / 310) * 100).toFixed(2) + '%';
    pin.style.left = leftPct;
    pin.style.top = topPct;
    pin.setAttribute(
      'aria-label',
      'Mapa Día ' + d + ' · ' + sc.place + (isDone ? ' (completado)' : isNext ? ' (hoy, entrar)' : ' (bloqueado)')
    );
    if (isLocked) pin.setAttribute('aria-disabled', 'true');
    if (isNext) pin.setAttribute('aria-current', 'step');

    const dot = document.createElement('span');
    dot.className = 'gm-ny-dot';
    dot.innerHTML = isMile
      ? '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M5 17h14l1-9-4.5 3.5L12 6l-3.5 5.5L4 8l1 9z"/></svg>'
      : isDone && !isNext
        ? '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 13l4 4L19 7"/></svg>'
        : '<span>' + d + '</span>';

    pin.append(dot);
    if (isNext) {
      const tag = document.createElement('span');
      tag.className = 'gm-ny-here';
      tag.textContent = 'Hoy';
      if (sc.y < 100) tag.classList.add('is-left');
      tag.setAttribute('aria-hidden', 'true');
      pin.append(tag);
    }

    pin.addEventListener('click', () => {
      if (isLocked) {
        lockMsg.hidden = false;
        lockMsg.textContent = 'El Día ' + d + ' (' + sc.place + ') se ilumina al completar el Día ' + (d - 1) + '.';
        return;
      }
      lockMsg.hidden = true;
      const mode = isNext && resumeStep ? 'resume' : 'day';
      if (prefersReducedMotion()) {
        onOpenDay?.(d, mode);
        return;
      }
      // Transición de cine: zoom desde el mapa hacia el lugar antes de abrir la lección
      canvas.style.setProperty('--zoom-x', leftPct);
      canvas.style.setProperty('--zoom-y', topPct);
      canvas.classList.add('is-zooming');
      setTimeout(() => {
        canvas.classList.remove('is-zooming');
        onOpenDay?.(d, mode);
      }, 280);
    });

    pinsLayer.append(pin);
  }

  canvas.append(pinsLayer);
  sec.append(header, canvas, lockMsg);
  return sec;
}
