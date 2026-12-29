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

  // Barra superior abierta
  const top = el('header', undefined, 'gme-cover-top');
  const topInner = el('div', undefined, 'gme-cover-top-inner');

  const closeBtn = el('button', '‹ Ruta', 'gme-cover-back');
  closeBtn.type = 'button';
  closeBtn.setAttribute('aria-label', 'Volver a la ruta');
  closeBtn.addEventListener('click', () => onClose?.());

  const seal = el('span', 'UNIDAD ' + (unit?.numero || 1) + ' · DÍA ' + dayNum, 'gme-cover-seal');
  topInner.append(closeBtn, seal);
  top.append(topInner);

  // Escena protagonista abierta (sin listas ni cajas)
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

  // Acción principal fija abajo: botón 3D grueso que se hunde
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
