// «Inglés para Ganar Más» — Portada como escena + Ejercicios interactivos uno por pantalla.
// Construido sobre ganar-mas-contenido.mjs (KELO Valor), ganar-mas-player.mjs y kelo-haptics / kelo-celebrate.
// Integrado con ganar-mas-personajes.mjs (#932) y window.kgmFlyCoins si existe; respaldo simple si falta.

const DEFAULT_AVATAR = './assets/ganar-mas-espacio/kelffren-avatar.webp';

let personajeFnPromise = null;

/** Busca el módulo externo de personajes SVG si existe; nunca falla si no está disponible. */
export function loadPersonajeFn() {
  if (typeof window !== 'undefined') {
    if (typeof window.kgmPersonaje === 'function') return Promise.resolve(window.kgmPersonaje);
    if (typeof window.personaje === 'function') return Promise.resolve(window.personaje);
  }
  if (!personajeFnPromise) {
    const modPath = './ganar-mas-personajes.mjs?v=ejercicios-7';
    personajeFnPromise = import(modPath)
      .then((m) => (typeof m?.personaje === 'function' ? m.personaje : typeof m?.default === 'function' ? m.default : null))
      .catch(() => null);
  }
  return personajeFnPromise;
}

/** Dispara monedas voladoras si el trabajador del mapa/efectos publicó window.kgmFlyCoins. */
export function triggerFlyCoins(sourceEl, count = 4) {
  try {
    if (typeof window !== 'undefined' && typeof window.kgmAwardCoins === 'function') {
      window.kgmAwardCoins(Math.max(4, count * 2), sourceEl);
      return;
    }
    if (typeof window !== 'undefined' && typeof window.kgmFlyCoins === 'function') {
      window.kgmFlyCoins(sourceEl, count);
    }
  } catch {}
}

/** Normaliza el nombre del personaje para el módulo externo (Kelffren, Mrs. Johnson, Mr. Carter, Ana). */
export function normalizeCharacterName(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (s.includes('johnson') || s.includes('clienta') || s.includes('cliente')) return 'Mrs. Johnson';
  if (s.includes('carter') || s.includes('jefe') || s.includes('supervisor')) return 'Mr. Carter';
  if (s.includes('ana') || s.includes('compañera') || s.includes('companera')) return 'Ana';
  if (s.includes('kelffren')) return 'Kelffren';
  return 'Kelffren';
}

/** Elige el personaje principal del día según su diálogo o usa Kelffren. */
export function pickDayCharacter(dayInfo) {
  const dlg = dayInfo?.dialogo || [];
  for (const line of dlg) {
    const who = String(line?.quien || '').trim();
    if (who && !/^t[uú]$/i.test(who)) {
      return normalizeCharacterName(who);
    }
  }
  return 'Kelffren';
}

/** Reduce la situación a UNA sola frase clara y breve para la escena de portada. */
export function shortSituation(text) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return 'Practica hoy en una situación real de Nueva York.';
  const m = clean.match(/^[^.!?]+[.!?]/);
  const first = m ? m[0].trim() : clean;
  if (first.length <= 140) return first;
  return first.slice(0, 136).replace(/\s+\S*$/, '') + '…';
}

function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined && text !== null) node.textContent = text;
  return node;
}

function reducedMotion() {
  try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
}

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function tokenizePhrase(en) {
  return String(en || '')
    .trim()
    .split(/\s+/)
    .map((w) => w.replace(/^[«»"']+|[«»"']+$/g, ''))
    .filter(Boolean);
}

function normalizeWord(w) {
  return String(w || '').toLowerCase().replace(/[^a-z0-9']/g, '');
}

const SPEAKER_SVG = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.8 5.2a9.5 9.5 0 0 1 0 13.6"/></svg>';

/** Monta un personaje con enganche limpio a personaje(nombre, estado, opts) y respaldo con la imagen actual. */
let escenasPromise = null;
function loadEscenas() {
  if (!escenasPromise) {
    escenasPromise = import('./ganar-mas-personajes.mjs?v=ejercicios-7').catch(() => null);
  }
  return escenasPromise;
}

export function createCharacterView(nombre, estado = 'neutral', fallbackSrc = DEFAULT_AVATAR, altText = '', size = 96, extra = {}) {
  const wrap = el('div', undefined, 'gme-char');
  wrap.dataset.character = nombre;
  wrap.dataset.state = estado;

  const paintFallback = () => {
    wrap.replaceChildren();
    const img = el('img', undefined, 'gme-char-img');
    img.src = fallbackSrc || DEFAULT_AVATAR;
    img.alt = altText || nombre;
    img.decoding = 'async';
    wrap.append(img);
  };

  paintFallback();

  const applyExternal = (fn, nextState) => {
    if (!fn || wrap.classList.contains('gme-char--3d')) return false;
    try {
      const out = fn(nombre, nextState, { size, animated: !reducedMotion(), badge: true, ...extra });
      if (out instanceof Node) {
        wrap.replaceChildren(out);
        wrap.classList.add('gme-char--svg');
        return true;
      }
      if (typeof out === 'string' && out.trim().startsWith('<')) {
        wrap.innerHTML = out;
        wrap.classList.add('gme-char--svg');
        return true;
      }
    } catch {}
    return false;
  };

  let cachedFn = null;
  loadPersonajeFn().then((fn) => {
    cachedFn = fn;
    if (fn && wrap.isConnected) applyExternal(fn, wrap.dataset.state || estado);
  });

  wrap.setState = (nextState) => {
    wrap.dataset.state = nextState;
    if (cachedFn) {
      applyExternal(cachedFn, nextState);
    } else {
      loadPersonajeFn().then((fn) => {
        cachedFn = fn;
        if (fn && wrap.isConnected) applyExternal(fn, nextState);
      });
    }
  };

  // Mascota 3D: solo cuando el personaje es Kelffren (mentor). Los demás siguen con su SVG.
  if (normalizeCharacterName(nombre) === 'Kelffren') {
    const mapa = { neutral: 'idle', feliz: 'thumbsup', celebra: 'happy', triste: 'sad', saluda: 'wave' };
    import('./kelffren-mascota.mjs?v=mascota-4b').then((m) => {
      let fallo = false;
      let intentos = 0;
      const iniciar = () => {
        if (!wrap.isConnected) {
          // El personaje puede insertarse en el DOM un poco después de crear la vista.
          if (++intentos < 20) setTimeout(iniciar, 100);
          return;
        }
        const onFallback = () => {
          fallo = true;
          obs.disconnect();
          wrap.classList.remove('gme-char--3d');
          wrap.setState = (nextState) => {
            wrap.dataset.state = nextState;
            if (cachedFn) applyExternal(cachedFn, nextState);
          };
          if (cachedFn) applyExternal(cachedFn, wrap.dataset.state || estado);
        };
        const montar = () => {
          const i = m.ponerKelffren(wrap, { tamano: 'bust', estado: mapa[wrap.dataset.state] || 'idle', etiqueta: altText || 'Kelffren, tu mentor', forzar: true, onFallback });
          if (i) {
            wrap.classList.add('gme-char--3d');
            wrap.classList.remove('gme-char--svg');
            obs.observe(wrap, { childList: true });
          }
          return i;
        };
        const obs = new MutationObserver(() => {
          if (!wrap.isConnected) { obs.disconnect(); return; }
          if (!fallo && !wrap.querySelector(':scope > .kfm')) {
            obs.disconnect();
            wrap.classList.remove('gme-char--3d');
            montar();
          }
        });
        const inst = montar();
        if (!inst) return;
        wrap.setState = (nextState) => {
          wrap.dataset.state = nextState;
          try {
            const m2 = wrap.__kfm || inst;
            if (nextState === 'triste') m2.clip('sad', { despues: 'sad' });
            else if (nextState === 'celebra') m2.clip('celebrate', { despues: 'happy' });
            else m2.estado(mapa[nextState] || 'idle');
          } catch {}
        };
        const inicial = mapa[wrap.dataset.state];
        if (inicial && inicial !== 'idle') inst.estado(inicial);
      };
      iniciar();
    }).catch(() => {});
  }

  return wrap;
}

/** Estallido ligero con Web Animations al emparejar fichas (sin librerías; respeta prefers-reduced-motion). */
function burstFromElement(anchorEl) {
  if (reducedMotion() || !anchorEl || typeof anchorEl.getBoundingClientRect !== 'function') return;
  try {
    const rect = anchorEl.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const colors = ['#22a055', '#d4a017', '#1d4ed8', '#f59e0b', '#10b981', '#3b82f6'];
    const layer = el('div', undefined, 'gme-burst-layer');
    layer.setAttribute('aria-hidden', 'true');
    document.body.append(layer);

    for (let i = 0; i < 8; i++) {
      const p = el('span', undefined, 'gme-burst-spark');
      const angle = (Math.PI * 2 * i) / 8 + (Math.random() * 0.35 - 0.17);
      const dist = 34 + Math.random() * 26;
      const dx = Math.cos(angle) * dist;
      const dy = Math.sin(angle) * dist;
      p.style.left = cx + 'px';
      p.style.top = cy + 'px';
      p.style.background = colors[i % colors.length];
      layer.append(p);
      if (typeof p.animate === 'function') {
        p.animate(
          [
            { transform: 'translate(-50%, -50%) scale(1.1)', opacity: 1 },
            { transform: 'translate(calc(-50% + ' + dx.toFixed(1) + 'px), calc(-50% + ' + dy.toFixed(1) + 'px)) scale(0.2)', opacity: 0 },
          ],
          { duration: 420, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)', fill: 'forwards' }
        );
      }
    }
    setTimeout(() => layer.remove(), 460);
  } catch {}
}

/**
 * PR 1: Portada del día como escena abierta (sin listas, sin chips, sin tarjetas ni recuadros).
 */
export function renderDayCoverScene({
  dayNum,
  info,
  unit,
  isDone,
  isCurrent,
  isLocked,
  resumeStep,
  onClose,
  onStart,
}) {
  const sheet = el('article', undefined, 'gmj-cover gme-cover-scene');
  sheet.dataset.dia = String(dayNum);

  const top = el('header', undefined, 'gme-cover-top');
  const topInner = el('div', undefined, 'gme-cover-top-inner');

  const closeBtn = el('button', '‹ Ruta', 'gme-cover-back');
  closeBtn.type = 'button';
  closeBtn.setAttribute('aria-label', 'Volver a la ruta');
  closeBtn.addEventListener('click', () => onClose?.());

  const seal = el('span', 'UNIDAD ' + (unit?.numero || 1) + ' · DÍA ' + dayNum, 'gme-cover-seal');
  topInner.append(closeBtn, seal);
  top.append(topInner);

  const main = el('div', undefined, 'gme-cover-main');
  const stage = el('div', undefined, 'gme-cover-stage');

  const charName = pickDayCharacter(info);
  const charView = createCharacterView(
    charName,
    isDone ? 'feliz' : 'neutral',
    info?.poster || DEFAULT_AVATAR,
    'Escena del Día ' + dayNum + ': ' + (info?.titulo || ''),
    280,
    { badge: false, medioCuerpo: true }
  );
  charView.classList.add('gme-cover-char');

  const illustration = el('div', undefined, 'gme-cover-illustration');
  const background = el('div', undefined, 'gme-cover-background');
  background.setAttribute('aria-hidden', 'true');
  illustration.append(background, charView);
  const paintBackground = (mod) => {
    if (!mod || typeof mod.escena !== 'function') return;
    const lugar = info?.lugar || '';
    const tipo = typeof mod.escenaParaLugar === 'function' ? mod.escenaParaLugar(lugar) : 'ciudad';
    illustration.dataset.escena = tipo;
    background.innerHTML = mod.escena(tipo);
  };
  loadEscenas().then(paintBackground);

  const place = el('p', '📍 ' + (info?.lugar || 'Nueva York'), 'gme-cover-place');
  const title = el('h2', info?.titulo || ('Día ' + dayNum), 'gme-cover-title');
  const situation = el('p', shortSituation(info?.situacion), 'gme-cover-situation');

  const metaParts = ['~' + (info?.minutes || 3) + ' min', '+' + (info?.xp || 20) + ' XP'];
  if (isDone) metaParts.push('✓ Completado');
  const meta = el('p', metaParts.join('  ·  '), 'gme-cover-meta');

  stage.append(illustration, place, title, situation, meta);
  main.append(stage);

  const actions = el('footer', undefined, 'gme-cover-actions');
  const cta = el('button', undefined, 'gme-btn-3d gme-btn-3d--primary gme-cover-cta');
  cta.type = 'button';

  if (isLocked) {
    cta.disabled = true;
    cta.textContent = 'Completa el Día ' + (dayNum - 1) + ' para desbloquear';
  } else {
    const label = isCurrent && resumeStep
      ? 'Continuar'
      : isDone
        ? 'Repasar'
        : 'Empezar';
    cta.textContent = label;
    cta.addEventListener('click', () => onStart?.());
  }

  actions.append(cta);
  sheet.append(top, main, actions);

  return { sheet, closeBtn, cta };
}

/** Barra limpia de sub-progreso (puntos abiertos, sin caja). */
function makeSubProgress(total, current, labelPrefix) {
  const wrap = el('div', undefined, 'gme-subprog');
  const txt = el('span', labelPrefix + ' ' + (current + 1) + ' de ' + total, 'gme-subprog-label');
  const dots = el('div', undefined, 'gme-subprog-dots');
  dots.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < total; i++) {
    const dot = el('span', undefined, 'gme-subprog-dot' + (i < current ? ' is-done' : i === current ? ' is-active' : ''));
    dots.append(dot);
  }
  wrap.append(txt, dots);
  return wrap;
}

/**
 * PR 2a: Ejercicio «Tocar y escuchar», una sola frase por pantalla.
 */
export function mountListenExercise(container, {
  phrases,
  characterName = 'Kelffren',
  posterSrc = DEFAULT_AVATAR,
  speakLine,
  speakSlow,
  buzz,
  sfx,
  onDone,
}) {
  const items = (phrases || []).slice(0, 3);
  if (!items.length) { onDone?.(); return; }
  let idx = 0;

  function renderOne() {
    const item = items[idx];
    const enText = item.en || item[0] || '';
    const esText = item.es || item[1] || '';
    let heard = false;

    container.replaceChildren();
    const scene = el('div', undefined, 'gme-scene gme-scene--listen');
    scene.dataset.exercise = 'listen';

    const prog = makeSubProgress(items.length, idx, 'Escucha ·');
    const prompt = el('h3', 'Toca y escucha esta frase', 'gme-prompt');

    const actor = el('div', undefined, 'gme-actor-row');
    const charView = createCharacterView(characterName, 'neutral', posterSrc, characterName, 88);
    charView.classList.add('gme-actor-char');

    const bubble = el('div', undefined, 'gme-bubble');
    const who = el('span', characterName, 'gme-bubble-who');
    const enEl = el('p', enText, 'gme-bubble-en');
    enEl.lang = 'en';
    const esEl = el('p', esText, 'gme-bubble-es');
    bubble.append(who, enEl, esEl);
    actor.append(charView, bubble);

    const audioRow = el('div', undefined, 'gme-audio-row');

    const listenBtn = el('button', undefined, 'gme-btn-3d gme-btn-3d--blue gme-listen-main');
    listenBtn.type = 'button';
    listenBtn.innerHTML = SPEAKER_SVG + '<span>Escuchar</span>';

    const slowBtn = el('button', '🐢 Lento', 'gme-btn-3d gme-btn-3d--soft gme-listen-slow');
    slowBtn.type = 'button';
    slowBtn.setAttribute('aria-label', 'Escuchar más lento');

    const footer = el('div', undefined, 'gme-exercise-footer');
    const nextBtn = el('button', idx + 1 < items.length ? 'Siguiente frase' : 'Ahora ármala', 'gme-btn-3d gme-btn-3d--primary gme-next-btn');
    nextBtn.type = 'button';
    nextBtn.disabled = true;

    const hint = el('p', 'Toca el botón azul para escucharla primero.', 'gme-hint');
    hint.setAttribute('role', 'status');

    const markHeard = () => {
      if (!heard) {
        heard = true;
        nextBtn.disabled = false;
        hint.textContent = '¡Bien! Repítela en voz baja y sigue.';
        charView.setState('feliz');
        triggerFlyCoins(listenBtn, 2);
      }
      bubble.classList.remove('is-speaking');
      void bubble.offsetWidth;
      bubble.classList.add('is-speaking');
    };

    listenBtn.addEventListener('click', () => {
      buzz?.(10);
      markHeard();
      try {
        Promise.resolve(speakLine?.(enText, 1)).finally(() => bubble.classList.remove('is-speaking'));
      } catch {
        bubble.classList.remove('is-speaking');
      }
    });

    slowBtn.addEventListener('click', () => {
      buzz?.(8);
      markHeard();
      try {
        if (speakSlow) speakSlow(enText, speakLine);
        else speakLine?.(enText, 0.65);
      } catch {}
    });

    nextBtn.addEventListener('click', () => {
      sfx?.('clickNav');
      buzz?.(10);
      idx++;
      if (idx < items.length) renderOne();
      else onDone?.();
    });

    audioRow.append(listenBtn, slowBtn);
    footer.append(hint, nextBtn);
    scene.append(prog, prompt, actor, audioRow, footer);
    container.append(scene);
  }

  renderOne();
}

/**
 * PR 2b: Ejercicio «Ordenar fichas arrastrables» (pointer events + tap/teclado accesible), una frase por pantalla.
 */
export function mountOrderExercise(container, {
  phrases,
  characterName = 'Kelffren',
  posterSrc = DEFAULT_AVATAR,
  speakLine,
  buzz,
  sfx,
  cheer,
  onDone,
}) {
  const candidates = (phrases || []).filter((p) => tokenizePhrase(p.en || p[0]).length >= 3);
  const items = candidates.slice(0, 2);
  if (!items.length) { onDone?.(); return; }
  let idx = 0;

  function renderOne() {
    const item = items[idx];
    const enText = item.en || item[0] || '';
    const esText = item.es || item[1] || '';
    const targetWords = tokenizePhrase(enText);

    let poolIndices = targetWords.map((_, i) => i);
    const uniqueCount = new Set(targetWords.map(normalizeWord)).size;
    for (let tries = 0; tries < 8 && uniqueCount > 1; tries++) {
      poolIndices = shuffleArray(poolIndices);
      const same = poolIndices.every((wi, pos) => normalizeWord(targetWords[wi]) === normalizeWord(targetWords[pos]));
      if (!same) break;
    }

    const picked = [];
    let solved = false;

    container.replaceChildren();
    const scene = el('div', undefined, 'gme-scene gme-scene--order');
    scene.dataset.exercise = 'order';

    const prog = makeSubProgress(items.length, idx, 'Ordena ·');
    const prompt = el('h3', 'Arrastra o toca las fichas para armar la frase', 'gme-prompt');

    const cueRow = el('div', undefined, 'gme-order-cue');
    const charView = createCharacterView(characterName, 'neutral', posterSrc, characterName, 72);
    charView.classList.add('gme-actor-char', 'gme-actor-char--sm');

    const cueTextWrap = el('div', undefined, 'gme-order-cue-copy');
    const cueEs = el('p', esText, 'gme-order-es');
    const hearBtn = el('button', undefined, 'gme-mini-audio');
    hearBtn.type = 'button';
    hearBtn.setAttribute('aria-label', 'Escuchar la frase en inglés');
    hearBtn.innerHTML = SPEAKER_SVG + '<span>Oír pista</span>';
    hearBtn.addEventListener('click', () => {
      buzz?.(8);
      try { speakLine?.(enText, 0.92); } catch {}
    });
    cueTextWrap.append(cueEs, hearBtn);
    cueRow.append(charView, cueTextWrap);

    const dropZone = el('div', undefined, 'gme-dropzone');
    dropZone.setAttribute('aria-label', 'Zona para armar la frase');
    dropZone.dataset.empty = 'true';

    const poolWrap = el('div', undefined, 'gme-tile-pool');
    poolWrap.setAttribute('aria-label', 'Fichas disponibles');

    const feedback = el('p', '', 'gme-feedback');
    feedback.setAttribute('role', 'status');
    feedback.hidden = true;

    const footer = el('div', undefined, 'gme-exercise-footer');
    const checkBtn = el('button', 'Comprobar', 'gme-btn-3d gme-btn-3d--primary gme-next-btn');
    checkBtn.type = 'button';
    checkBtn.disabled = true;

    function findDropIndex(x, y) {
      const tiles = [...dropZone.querySelectorAll('.gme-tile--placed')];
      for (let i = 0; i < tiles.length; i++) {
        const r = tiles[i].getBoundingClientRect();
        const midX = r.left + r.width / 2;
        if (y < r.bottom + 8 && x < midX) return i;
      }
      return picked.length;
    }

    function startDrag(e, wordIdx, origin, originPos) {
      if (solved) return;
      if (e.button !== undefined && e.button !== 0) return;
      const srcEl = e.currentTarget;
      const rect = srcEl.getBoundingClientRect();
      const startX = e.clientX;
      const startY = e.clientY;
      let moved = false;
      let ghost = null;

      const onMove = (ev) => {
        const dx = ev.clientX - startX;
        const dy = ev.clientY - startY;
        if (!moved && Math.hypot(dx, dy) > 8) {
          moved = true;
          ghost = el('span', targetWords[wordIdx], 'gme-tile gme-tile--ghost');
          ghost.style.width = rect.width + 'px';
          document.body.append(ghost);
          srcEl.classList.add('is-dragging');
          dropZone.classList.add('is-drag-target');
        }
        if (moved && ghost) {
          ghost.style.transform = 'translate(' + (ev.clientX - rect.width / 2) + 'px,' + (ev.clientY - rect.height / 2) + 'px)';
        }
      };

      const onUp = (ev) => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        srcEl.classList.remove('is-dragging');
        dropZone.classList.remove('is-drag-target');
        if (ghost) ghost.remove();

        if (!moved) {
          if (origin === 'pool') {
            if (!picked.includes(wordIdx)) {
              picked.push(wordIdx);
              sfx?.('clickNav');
              buzz?.(8);
              paint();
            }
          } else {
            picked.splice(originPos, 1);
            sfx?.('tokenRemove');
            buzz?.(6);
            paint();
          }
          return;
        }

        const dzRect = dropZone.getBoundingClientRect();
        const pad = 28;
        const insideDrop =
          ev.clientX >= dzRect.left - pad &&
          ev.clientX <= dzRect.right + pad &&
          ev.clientY >= dzRect.top - pad &&
          ev.clientY <= dzRect.bottom + pad;

        if (origin === 'pool' && insideDrop) {
          if (!picked.includes(wordIdx)) {
            const insertAt = findDropIndex(ev.clientX, ev.clientY);
            picked.splice(insertAt, 0, wordIdx);
            sfx?.('clickNav');
            buzz?.(10);
            paint();
          }
        } else if (origin === 'zone') {
          if (insideDrop) {
            const [movedIdx] = picked.splice(originPos, 1);
            const insertAt = findDropIndex(ev.clientX, ev.clientY);
            picked.splice(insertAt, 0, movedIdx);
            buzz?.(8);
            paint();
          } else {
            picked.splice(originPos, 1);
            sfx?.('tokenRemove');
            buzz?.(6);
            paint();
          }
        }
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    }

    function paint() {
      dropZone.replaceChildren();
      dropZone.dataset.empty = picked.length === 0 ? 'true' : 'false';
      if (picked.length === 0) {
        dropZone.append(el('span', 'Suelta o toca las palabras aquí', 'gme-dropzone-placeholder'));
      } else {
        picked.forEach((wi, pos) => {
          const tile = el('button', targetWords[wi], 'gme-tile gme-tile--placed');
          tile.type = 'button';
          tile.dataset.wordIndex = String(wi);
          tile.setAttribute('aria-label', 'Quitar ' + targetWords[wi]);
          tile.addEventListener('pointerdown', (e) => startDrag(e, wi, 'zone', pos));
          tile.addEventListener('keydown', (e) => {
            if (solved) return;
            if (e.key === 'Enter' || e.key === ' ' || e.key === 'Backspace') {
              e.preventDefault();
              picked.splice(pos, 1);
              sfx?.('tokenRemove');
              paint();
            }
          });
          dropZone.append(tile);
        });
      }

      poolWrap.replaceChildren();
      poolIndices.forEach((wi) => {
        const used = picked.includes(wi);
        const tile = el('button', targetWords[wi], 'gme-tile gme-tile--pool' + (used ? ' is-used' : ''));
        tile.type = 'button';
        tile.disabled = used || solved;
        tile.dataset.wordIndex = String(wi);
        tile.addEventListener('pointerdown', (e) => {
          if (used || solved) return;
          startDrag(e, wi, 'pool', -1);
        });
        tile.addEventListener('keydown', (e) => {
          if (used || solved) return;
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            picked.push(wi);
            sfx?.('clickNav');
            paint();
          }
        });
        poolWrap.append(tile);
      });

      if (!solved) {
        checkBtn.disabled = picked.length < targetWords.length;
        checkBtn.textContent = 'Comprobar';
      }
    }

    checkBtn.addEventListener('click', () => {
      if (solved) {
        sfx?.('clickNav');
        idx++;
        if (idx < items.length) renderOne();
        else onDone?.();
        return;
      }

      const ok = picked.length === targetWords.length &&
        picked.every((wi, pos) => normalizeWord(targetWords[wi]) === normalizeWord(targetWords[pos]));

      feedback.hidden = false;
      if (ok) {
        solved = true;
        dropZone.classList.add('is-solved');
        charView.setState('feliz');
        feedback.className = 'gme-feedback is-ok';
        feedback.textContent = '¡Exacto! ' + enText;
        sfx?.('kelo.sfx.correct');
        cheer?.('acierto');
        buzz?.([10, 28, 12]);
        triggerFlyCoins(checkBtn, 4);
        try { speakLine?.(enText, 1, true); } catch {}
        checkBtn.textContent = idx + 1 < items.length ? 'Siguiente frase' : 'Emparejar palabras';
        checkBtn.disabled = false;
        paint();
      } else {
        charView.setState('triste');
        feedback.className = 'gme-feedback is-retry';
        const firstWrong = picked.findIndex((wi, pos) => normalizeWord(targetWords[wi]) !== normalizeWord(targetWords[pos]));
        feedback.textContent = 'Casi. Revisa la palabra ' + (firstWrong + 1) + ' y vuelve a intentar.';
        sfx?.('kelo.sfx.wrong');
        cheer?.('fallo');
        buzz?.(18);
        const wrongEl = dropZone.querySelectorAll('.gme-tile--placed')[firstWrong];
        if (wrongEl && !reducedMotion()) {
          wrongEl.classList.remove('gme-shake');
          void wrongEl.offsetWidth;
          wrongEl.classList.add('gme-shake', 'is-wrong');
        }
      }
    });

    footer.append(feedback, checkBtn);
    scene.append(prog, prompt, cueRow, dropZone, poolWrap, footer);
    container.append(scene);
    paint();
  }

  renderOne();
}

/**
 * PR 3a: Ejercicio «Emparejar fichas inglés↔español» (estallido al acertar, temblor al fallar).
 */
export function mountMatchExercise(container, {
  dayContent,
  characterName = 'Kelffren',
  posterSrc = DEFAULT_AVATAR,
  speakLine,
  buzz,
  sfx,
  cheer,
  onDone,
}) {
  const seen = new Set();
  const pairs = [];
  const rawList = [
    ...(dayContent?.vocabularioOficio || []),
    ...(dayContent?.vocabulario?.general || []),
  ];
  for (const item of rawList) {
    if (!item?.en || !item?.es) continue;
    const key = item.en.trim().toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    pairs.push({ id: pairs.length, en: item.en.trim(), es: item.es.trim() });
    if (pairs.length >= 4) break;
  }
  if (pairs.length < 2) { onDone?.(); return; }

  const leftOrder = shuffleArray(pairs);
  const rightOrder = shuffleArray(pairs);
  const matched = new Set();
  let selectedLeft = null;
  let selectedRight = null;
  let locked = false;

  container.replaceChildren();
  const scene = el('div', undefined, 'gme-scene gme-scene--match');
  scene.dataset.exercise = 'match';

  const headRow = el('div', undefined, 'gme-match-head');
  const charView = createCharacterView(characterName, 'neutral', posterSrc, characterName, 68);
  charView.classList.add('gme-actor-char', 'gme-actor-char--sm');

  const headCopy = el('div', undefined, 'gme-match-head-copy');
  const counter = el('span', 'Empareja · 0 de ' + pairs.length, 'gme-subprog-label');
  const prompt = el('h3', 'Une cada palabra con su significado', 'gme-prompt');
  headCopy.append(counter, prompt);
  headRow.append(charView, headCopy);

  const grid = el('div', undefined, 'gme-match-grid');
  const colEn = el('div', undefined, 'gme-match-col');
  const colEs = el('div', undefined, 'gme-match-col');
  colEn.setAttribute('aria-label', 'Palabras en inglés');
  colEs.setAttribute('aria-label', 'Significados en español');

  const leftBtns = new Map();
  const rightBtns = new Map();
  const pairByButton = new Map();

  const feedback = el('p', '', 'gme-feedback');
  feedback.setAttribute('role', 'status');
  feedback.hidden = true;

  const footer = el('div', undefined, 'gme-exercise-footer');
  const nextBtn = el('button', 'Jugar el diálogo', 'gme-btn-3d gme-btn-3d--primary gme-next-btn');
  nextBtn.type = 'button';
  nextBtn.hidden = true;
  nextBtn.addEventListener('click', () => {
    sfx?.('clickNav');
    onDone?.();
  });

  function clearSelection() {
    if (selectedLeft !== null) leftBtns.get(selectedLeft)?.classList.remove('is-selected');
    if (selectedRight !== null) rightBtns.get(selectedRight)?.classList.remove('is-selected');
    selectedLeft = null;
    selectedRight = null;
  }

  function evaluatePair() {
    if (selectedLeft === null || selectedRight === null || locked) return;
    const lBtn = leftBtns.get(selectedLeft);
    const rBtn = rightBtns.get(selectedRight);

    if (selectedLeft === selectedRight) {
      const pair = pairByButton.get(lBtn);
      const id = pair.id;
      matched.add(id);
      clearSelection();
      lBtn.disabled = true;
      rBtn.disabled = true;
      lBtn.classList.add('is-popped');
      rBtn.classList.add('is-popped');
      burstFromElement(lBtn);
      burstFromElement(rBtn);
      sfx?.('kelo.sfx.correct');
      cheer?.('acierto');
      buzz?.([10, 26, 10]);
      triggerFlyCoins(rBtn, 3);
      charView.setState(matched.size === pairs.length ? 'celebra' : 'feliz');
      counter.textContent = 'Empareja · ' + matched.size + ' de ' + pairs.length;
      feedback.hidden = false;
      feedback.className = 'gme-feedback is-ok';
      feedback.textContent = matched.size === pairs.length
        ? '¡Todas las parejas listas! ' + pair.en + ' = ' + pair.es
        : '¡Bien! ' + pair.en + ' = ' + pair.es;

      if (matched.size === pairs.length) {
        nextBtn.hidden = false;
      }
    } else {
      locked = true;
      charView.setState('triste');
      lBtn.classList.add('is-wrong', 'gme-shake');
      rBtn.classList.add('is-wrong', 'gme-shake');
      sfx?.('kelo.sfx.wrong');
      cheer?.('fallo');
      buzz?.(18);
      feedback.hidden = false;
      feedback.className = 'gme-feedback is-retry';
      feedback.textContent = 'No coinciden. Prueba otra pareja.';

      setTimeout(() => {
        lBtn.classList.remove('is-wrong', 'gme-shake');
        rBtn.classList.remove('is-wrong', 'gme-shake');
        clearSelection();
        locked = false;
      }, 420);
    }
  }

  for (const pair of leftOrder) {
    const b = el('button', pair.en, 'gme-match-tile gme-match-tile--en');
    b.type = 'button';
    b.lang = 'en';
    b.dataset.pairId = String(pair.id);
    b.addEventListener('click', () => {
      if (locked || matched.has(pair.id)) return;
      buzz?.(8);
      try { speakLine?.(pair.en, 1); } catch {}
      if (selectedLeft === pair.id) {
        b.classList.remove('is-selected');
        selectedLeft = null;
        return;
      }
      if (selectedLeft !== null) leftBtns.get(selectedLeft)?.classList.remove('is-selected');
      selectedLeft = pair.id;
      b.classList.add('is-selected');
      evaluatePair();
    });
    pairByButton.set(b, pair);
    leftBtns.set(pair.id, b);
    colEn.append(b);
  }

  for (const pair of rightOrder) {
    const b = el('button', pair.es, 'gme-match-tile gme-match-tile--es');
    b.type = 'button';
    b.dataset.pairId = String(pair.id);
    b.addEventListener('click', () => {
      if (locked || matched.has(pair.id)) return;
      buzz?.(8);
      if (selectedRight === pair.id) {
        b.classList.remove('is-selected');
        selectedRight = null;
        return;
      }
      if (selectedRight !== null) rightBtns.get(selectedRight)?.classList.remove('is-selected');
      selectedRight = pair.id;
      b.classList.add('is-selected');
      evaluatePair();
    });
    pairByButton.set(b, pair);
    rightBtns.set(pair.id, b);
    colEs.append(b);
  }

  grid.append(colEn, colEs);
  footer.append(feedback, nextBtn);
  scene.append(headRow, grid, footer);
  container.append(scene);
}

function dialogueIsStudent(who) {
  return /^t[uú]$/i.test(String(who || '').trim());
}

/** Construye los turnos siguiendo exactamente el orden del diálogo original. */
export function buildDialogueTurns(rawDlg = [], characterName = 'Kelffren') {
  const turns = [];
  let pending = [];
  rawDlg.forEach((line, index) => {
    if (!dialogueIsStudent(line.quien)) {
      pending.push({ ...line, index });
      return;
    }
    const prompts = pending;
    pending = [];
    const reactions = [];
    for (let j = index + 1; j < rawDlg.length && !dialogueIsStudent(rawDlg[j].quien); j++) {
      reactions.push({ ...rawDlg[j], index: j });
    }
    const previous = prompts[prompts.length - 1] || null;
    const next = reactions[0] || null;
    let lastSpeaker = '';
    for (let j = index - 1; j >= 0 && !lastSpeaker; j--) {
      if (!dialogueIsStudent(rawDlg[j].quien)) lastSpeaker = rawDlg[j].quien;
    }
    turns.push({
      index,
      speaker: previous?.quien || lastSpeaker || next?.quien || characterName,
      prompts,
      promptEn: previous?.en || '',
      promptEs: previous?.es || '',
      correct: line,
      reactions,
      reaction: next,
    });
  });
  return turns;
}

/**
 * PR 3b: Mini diálogo del día jugable eligiendo qué decir (2–3 respuestas + reacción del personaje).
 */
export function mountDialogueExercise(container, {
  dayContent,
  characterName = 'Kelffren',
  posterSrc = DEFAULT_AVATAR,
  speakLine,
  buzz,
  sfx,
  cheer,
  onDone,
}) {
  const rawDlg = dayContent?.dialogo || [];
  if (!rawDlg.length) { onDone?.(); return; }

  const isYou = dialogueIsStudent;
  const turns = buildDialogueTurns(rawDlg, characterName);

  const playable = turns.slice(0, 3);
  if (!playable.length) { onDone?.(); return; }

  // Banco de distractores reales sacados de otras frases del mismo día + fallbacks seguros
  const fallbackDistractors = [
    { en: 'See you next week, goodbye!', es: '¡Nos vemos la próxima semana, adiós!' },
    { en: 'I am sorry, we are closed now.', es: 'Lo siento, ahora estamos cerrados.' },
    { en: 'Wait outside, please.', es: 'Espere afuera, por favor.' },
  ];
  const dayPool = [
    ...(dayContent?.frases || []),
    ...rawDlg.filter((l) => isYou(l.quien)).map((l) => ({ en: l.en, es: l.es })),
    ...fallbackDistractors,
  ];

  let idx = 0;

  function pickOptions(correctLine) {
    const normCorrect = correctLine.en.trim().toLowerCase();
    const distractors = [];
    for (const cand of shuffleArray(dayPool)) {
      const norm = String(cand?.en || '').trim().toLowerCase();
      if (!norm || norm === normCorrect) continue;
      if (distractors.some((d) => d.en.trim().toLowerCase() === norm)) continue;
      distractors.push({ en: cand.en.trim(), es: cand.es || '', isCorrect: false });
      if (distractors.length >= 2) break;
    }
    return shuffleArray([
      { en: correctLine.en.trim(), es: correctLine.es || '', isCorrect: true },
      ...distractors,
    ]);
  }

  function renderTurn() {
    const turn = playable[idx];
    const speakerName = normalizeCharacterName(turn.speaker);
    const displaySpeaker = turn.speaker && !isYou(turn.speaker) ? turn.speaker : speakerName;
    const options = pickOptions(turn.correct);
    let answered = false;

    container.replaceChildren();
    const scene = el('div', undefined, 'gme-scene gme-scene--dialogue');
    scene.dataset.exercise = 'dialogue';

    const prog = makeSubProgress(playable.length, idx, 'Diálogo ·');
    const contextText = dayContent?.escena?.situacion ? shortSituation(dayContent.escena.situacion) : '';
    const context = contextText ? el('p', contextText, 'gme-dlg-context') : null;

    const actor = el('div', undefined, 'gme-actor-row');
    const charView = createCharacterView(speakerName, 'neutral', posterSrc, displaySpeaker, 88);
    charView.classList.add('gme-actor-char');

    const bubble = el('div', undefined, 'gme-bubble');
    const who = el('span', displaySpeaker, 'gme-bubble-who');
    bubble.append(who);

    if (turn.promptEn) {
      const enEl = el('p', turn.promptEn, 'gme-bubble-en');
      enEl.lang = 'en';
      const esEl = el('p', turn.promptEs, 'gme-bubble-es');
      esEl.lang = 'es';
      const hearBtn = el('button', undefined, 'gme-mini-audio gme-bubble-audio');
      hearBtn.type = 'button';
      hearBtn.setAttribute('aria-label', 'Escuchar a ' + displaySpeaker);
      hearBtn.innerHTML = SPEAKER_SVG + '<span>Escuchar</span>';
      hearBtn.addEventListener('click', () => {
        buzz?.(8);
        try { speakLine?.(turn.promptEn, 1); } catch {}
      });
      const bubbleHeader = el('div', undefined, 'gme-dlg-bubble-head');
      bubbleHeader.append(who, hearBtn);
      bubble.append(bubbleHeader, enEl, esEl);
    }
    if (turn.promptEn) {
      // Varias líneas consecutivas del personaje se muestran juntas, en su orden.
      for (const earlier of turn.prompts.slice(0, -1)) {
        const earlierEn = el('p', earlier.en, 'gme-bubble-en');
        earlierEn.lang = 'en';
        const earlierEs = el('p', earlier.es || '', 'gme-bubble-es');
        earlierEs.lang = 'es';
        bubble.querySelector('.gme-bubble-en').before(earlierEn, earlierEs);
      }
      actor.append(charView, bubble);
    } else {
      // El alumno abre o continúa hablando: el personaje está presente y no adelanta texto.
      actor.classList.add('gme-actor-row--silent');
      const nameTag = el('span', displaySpeaker, 'gme-bubble-who');
      actor.append(charView, nameTag);
    }

    const reactionWrap = el('div', undefined, 'gme-dlg-reaction');
    reactionWrap.hidden = true;
    reactionWrap.setAttribute('aria-live', 'polite');

    const showReaction = (correct) => {
      const response = correct ? turn.reaction : null;
      const reactionSpeaker = response?.quien || displaySpeaker;
      const reactionName = response ? normalizeCharacterName(response.quien) : speakerName;
      const mood = correct ? 'feliz' : 'triste';
      const face = createCharacterView(reactionName, mood, posterSrc, reactionSpeaker, 64);
      face.classList.add('gme-dlg-reaction-char');
      const text = el('div', undefined, 'gme-dlg-reaction-text');
      text.append(el('span', reactionSpeaker + (response ? ' responde:' : ' reacciona:'), 'gme-dlg-reaction-who'));
      if (response?.en) {
        turn.reactions.forEach((line, n) => {
          if (n > 0 && line.quien !== turn.reactions[n - 1].quien) {
            text.append(el('span', line.quien + ' responde:', 'gme-dlg-reaction-who'));
          }
          text.append(
            Object.assign(el('strong', line.en, 'gme-dlg-reaction-en'), { lang: 'en' }),
            Object.assign(el('span', line.es || '', 'gme-dlg-reaction-es'), { lang: 'es' })
          );
        });
      } else {
        text.append(el('strong', correct ? '¡Muy bien dicho!' : 'Casi. Elige la respuesta que encaja mejor con la escena.', 'gme-dlg-reaction-en'));
      }
      reactionWrap.replaceChildren(face, text);
      reactionWrap.dataset.mood = mood;
      reactionWrap.hidden = false;
      actor.replaceWith(reactionWrap);
      scene.dataset.answered = correct ? 'correct' : 'retry';
    };

    const optsWrap = el('div', undefined, 'gme-dlg-options');
    optsWrap.setAttribute('aria-label', 'Elige tu respuesta');

    const feedback = el('p', '', 'gme-feedback');
    feedback.setAttribute('role', 'status');
    feedback.hidden = true;

    const footer = el('div', undefined, 'gme-exercise-footer');
    const nextBtn = el('button', idx + 1 < playable.length ? 'Siguiente turno' : 'Seguir la lección', 'gme-btn-3d gme-btn-3d--primary gme-next-btn');
    nextBtn.type = 'button';
    nextBtn.hidden = true;
    nextBtn.addEventListener('click', () => {
      sfx?.('clickNav');
      idx++;
      if (idx < playable.length) renderTurn();
      else onDone?.();
    });

    for (const opt of options) {
      const optBtn = el('button', undefined, 'gme-btn-3d gme-btn-3d--soft gme-dlg-opt');
      optBtn.type = 'button';
      optBtn.dataset.correct = opt.isCorrect ? 'true' : 'false';
      const optEn = el('span', opt.en, 'gme-dlg-opt-en');
      optEn.lang = 'en';
      const optEs = el('span', opt.es, 'gme-dlg-opt-es');
      optBtn.append(optEn, optEs);

      optBtn.addEventListener('click', () => {
        if (answered || optBtn.disabled) return;
        if (opt.isCorrect) {
          answered = true;
          optBtn.classList.add('is-hit');
          for (const b of optsWrap.children) {
            if (b !== optBtn) b.disabled = true;
          }
          charView.setState(idx + 1 === playable.length ? 'celebra' : 'feliz');
          sfx?.('kelo.sfx.correct');
          cheer?.('acierto');
          buzz?.([10, 26, 12]);
          triggerFlyCoins(optBtn, 4);
          try { speakLine?.(opt.en, 1, true); } catch {}

          feedback.hidden = !turn.reaction?.en;
          feedback.className = 'gme-feedback is-ok';
          feedback.textContent = '¡Muy bien dicho!';
          showReaction(true);

          nextBtn.hidden = false;
        } else {
          optBtn.disabled = true;
          optBtn.classList.add('is-miss', 'gme-shake');
          charView.setState('triste');
          sfx?.('kelo.sfx.wrong');
          cheer?.('fallo');
          buzz?.(18);
          feedback.hidden = true;
          feedback.className = 'gme-feedback is-retry';
          feedback.textContent = 'Casi. Elige la respuesta que encaja mejor con la escena.';
          showReaction(false);
        }
      });

      optsWrap.append(optBtn);
    }

    footer.append(feedback, nextBtn);
    scene.append(prog);
    if (context) scene.append(context);
    scene.append(actor, optsWrap, footer);
    container.append(scene);
  }

  renderTurn();
}
