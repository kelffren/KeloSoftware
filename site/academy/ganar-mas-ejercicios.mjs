// «Inglés para Ganar Más» — Portada como escena + Ejercicios interactivos uno por pantalla.
// Construido sobre ganar-mas-contenido.mjs (KELO Valor), ganar-mas-player.mjs y kelo-haptics / kelo-celebrate.
// Enganche limpio con ganar-mas-personajes.mjs y window.kgmFlyCoins si existen; respaldo simple si aún no existen.

const DEFAULT_AVATAR = './assets/ganar-mas-espacio/kelffren-avatar.webp';

let personajeFnPromise = null;

/** Busca el módulo externo de personajes SVG si existe; nunca falla si aún no se ha mergeado. */
export function loadPersonajeFn() {
  if (typeof window !== 'undefined') {
    if (typeof window.kgmPersonaje === 'function') return Promise.resolve(window.kgmPersonaje);
    if (typeof window.personaje === 'function') return Promise.resolve(window.personaje);
  }
  if (!personajeFnPromise) {
    const modPath = './ganar-mas-personajes.mjs';
    personajeFnPromise = import(modPath)
      .then((m) => (typeof m?.personaje === 'function' ? m.personaje : typeof m?.default === 'function' ? m.default : null))
      .catch(() => null);
  }
  return personajeFnPromise;
}

/** Dispara monedas voladoras si el trabajador del mapa/efectos ya publicó window.kgmFlyCoins. */
export function triggerFlyCoins(sourceEl, count = 4) {
  try {
    if (typeof window !== 'undefined' && typeof window.kgmFlyCoins === 'function') {
      window.kgmFlyCoins(sourceEl, count);
    }
  } catch {}
}

/** Normaliza el nombre del personaje para el módulo externo (Kelffren, Mrs. Johnson, Mr. Carter, Ana). */
export function normalizeCharacterName(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (s.includes('johnson')) return 'Mrs. Johnson';
  if (s.includes('carter')) return 'Mr. Carter';
  if (s.includes('ana')) return 'Ana';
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

/** Monta un personaje con enganche limpio a personaje(nombre, estado) y respaldo con la imagen actual. */
export function createCharacterView(nombre, estado = 'neutral', fallbackSrc = DEFAULT_AVATAR, altText = '') {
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
    if (!fn) return false;
    try {
      const out = fn(nombre, nextState);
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

  return wrap;
}

/**
 * PR 1: Portada del día como escena abierta (sin listas, sin chips, sin tarjetas ni recuadros).
 * Personaje + situación en una frase + botón grande 3D «Empezar».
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
    'Escena del Día ' + dayNum + ': ' + (info?.titulo || '')
  );
  charView.classList.add('gme-cover-char');

  const place = el('p', '📍 ' + (info?.lugar || 'Nueva York'), 'gme-cover-place');
  const title = el('h2', info?.titulo || ('Día ' + dayNum), 'gme-cover-title');
  const situation = el('p', shortSituation(info?.situacion), 'gme-cover-situation');

  const metaParts = ['~' + (info?.minutes || 3) + ' min', '+' + (info?.xp || 20) + ' XP'];
  if (isDone) metaParts.push('✓ Completado');
  const meta = el('p', metaParts.join('  ·  '), 'gme-cover-meta');

  stage.append(charView, place, title, situation, meta);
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
 * Burbuja del personaje + botón grande 3D de audio (TTS existente) + botón lento + «Siguiente».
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
    const charView = createCharacterView(characterName, 'neutral', posterSrc, characterName);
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

    // Asegurar que el orden barajado sea distinto del objetivo cuando hay >= 2 palabras distintas
    let poolIndices = targetWords.map((_, i) => i);
    const uniqueCount = new Set(targetWords.map(normalizeWord)).size;
    for (let tries = 0; tries < 8 && uniqueCount > 1; tries++) {
      poolIndices = shuffleArray(poolIndices);
      const same = poolIndices.every((wi, pos) => normalizeWord(targetWords[wi]) === normalizeWord(targetWords[pos]));
      if (!same) break;
    }

    const picked = []; // índices dentro de targetWords
    let solved = false;
    let dragState = null;

    container.replaceChildren();
    const scene = el('div', undefined, 'gme-scene gme-scene--order');
    scene.dataset.exercise = 'order';

    const prog = makeSubProgress(items.length, idx, 'Ordena ·');
    const prompt = el('h3', 'Arrastra o toca las fichas para armar la frase', 'gme-prompt');

    const cueRow = el('div', undefined, 'gme-order-cue');
    const charView = createCharacterView(characterName, 'neutral', posterSrc, characterName);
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
          dragState = { ghost, wordIdx };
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
        dragState = null;

        if (!moved) {
          // Tap / clic accesible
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

        // Drop por coordenadas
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

    function findDropIndex(x, y) {
      const tiles = [...dropZone.querySelectorAll('.gme-tile--placed')];
      for (let i = 0; i < tiles.length; i++) {
        const r = tiles[i].getBoundingClientRect();
        const midX = r.left + r.width / 2;
        if (y < r.bottom + 8 && x < midX) return i;
      }
      return picked.length;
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
        checkBtn.textContent = idx + 1 < items.length ? 'Siguiente frase' : 'Continuar';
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
