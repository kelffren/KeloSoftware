// KELO Navigation Wheel
// Rueda horizontal de secciones, con la sensación de un selector de iOS:
// tres iconos visibles, el centro recto y los laterales girados, con inercia y imán.
// Este módulo solo mueve iconos y avisa qué id quedó al centro. No abre cursos ni guarda progreso.
//
// Para añadir una sección: suma un objeto { id, label, icon } al arreglo que recibe mountNavigationWheel
// y atiende ese id en el onSelect de la aplicación. No hace falta tocar la física.

/** Distancia con signo más corta desde `position` hasta el índice, en vueltas de `count`. */
export function circularOffset(index, position, count) {
  let delta = index - position;
  delta = ((delta % count) + count) % count;
  if (delta > count / 2) delta -= count;
  return delta;
}

/** Posición continua más cercana en la que `index` queda exactamente al centro. */
export function closestPosition(position, index, count) {
  return position + circularOffset(index, position, count);
}

const SIDE_DEG = 28;
const HIDE_AFTER = 1.55;

/**
 * Apariencia de un icono según cuántos huecos lo separan del centro.
 * offset 0 = centro. ±1 = laterales del reposo. Más lejos se apaga para dejar solo tres.
 * @param {number} offset
 * @param {boolean} [reduced] sin giro ni profundidad si el usuario pide menos movimiento
 */
export function visualForOffset(offset, reduced = false) {
  const distance = Math.abs(offset);
  const influence = Math.min(distance, 1);
  const fade = distance <= 1 ? 1 : Math.max(0, 1 - (distance - 1) / (HIDE_AFTER - 1));
  const hidden = fade <= 0.04;
  const scale = 1 - 0.14 * influence;
  const opacity = hidden ? 0 : (1 - 0.37 * influence) * fade;
  if (reduced) {
    return { rotate: 0, scale: distance < 0.5 ? 1 : 0.92, opacity, z: 0, hidden };
  }
  // z se queda en 0: un translateZ negativo esconde el icono detrás del plano
  // y el dedo deja de poder pulsarlo. El giro, la escala y la opacidad bastan.
  return { rotate: offset * SIDE_DEG, scale, opacity, z: 0, hidden };
}

const mod = (value, count) => ((value % count) + count) % count;

/**
 * @param {HTMLElement} root nav ya existente en la página
 * @param {{
 *   items: {id: string, label: string, icon?: string}[],
 *   renderIcon?: (item: {id: string, label: string, icon?: string}) => Node,
 *   initialId?: string,
 *   onSelect?: (id: string, meta: {reason: string}) => void,
 * }} options
 */
export function mountNavigationWheel(root, { items, renderIcon, initialId, onSelect, onReselect } = {}) {
  if (!root) throw new Error('KELO Navigation Wheel necesita un elemento nav');
  const list = Array.isArray(items) ? items.filter(item => item && item.id) : [];
  if (!list.length) throw new Error('KELO Navigation Wheel necesita al menos una sección');

  const reducedQuery = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let reduced = !!reducedQuery?.matches;
  const onMotion = () => { reduced = !!reducedQuery.matches; paint(); };
  reducedQuery?.addEventListener?.('change', onMotion);

  root.classList.add('knw');
  root.setAttribute('role', 'tablist');
  root.setAttribute('aria-orientation', 'horizontal');
  root.replaceChildren();

  const hint = document.createElement('p');
  hint.className = 'sr-only';
  hint.id = 'knw-hint';
  hint.textContent = 'Desliza a los lados o usa las flechas. La sección del centro es la que se abre. La rueda no tiene fin.';
  const live = document.createElement('p');
  live.className = 'sr-only';
  live.setAttribute('aria-live', 'polite');
  const caption = document.createElement('p');
  caption.className = 'knw-caption';
  caption.hidden = true;
  caption.setAttribute('aria-hidden', 'true');
  const viewport = document.createElement('div');
  viewport.className = 'knw-viewport';
  const lens = document.createElement('div');
  lens.className = 'knw-lens';
  lens.setAttribute('aria-hidden', 'true');
  viewport.append(lens);
  root.append(hint, live, caption, viewport);
  root.setAttribute('aria-describedby', 'knw-hint');

  const buttons = list.map((item, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'knw-item';
    button.dataset.index = String(index);
    button.dataset.knwItem = item.id;
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-label', `${item.label}, ${index + 1} de ${list.length}`);
    button.title = item.label;
    const glyph = document.createElement('span');
    glyph.className = 'knw-ico';
    glyph.append(renderIcon ? renderIcon(item) : document.createTextNode('•'));
    const label = document.createElement('span');
    label.className = 'knw-label';
    label.textContent = item.label;
    button.append(glyph, label);
    viewport.append(button);
    return button;
  });

  let position = Math.max(0, list.findIndex(item => item.id === initialId));
  let selectedId = list[position].id;
  let velocity = 0;
  let mode = 'idle';
  let target = position;
  let slot = 112;
  let locked = false;
  let pointerId = null;
  let downItem = null;
  let lastX = 0;
  let lastTime = 0;
  let moved = 0;
  let lastNearest = position;
  let snapFrom = 0;
  let snapTo = 0;
  let snapT0 = 0;
  let wheelLock = 0;
  const SNAP_MS = 520;

  function beginSnap(next) {
    snapFrom = position;
    snapTo = next;
    snapT0 = performance.now();
    target = next;
    mode = 'snap';
    root.classList.add('is-moving');
  }
  let suppressSelect = false;
  let pendingReason = 'snap';
  let frame = 0;
  let lastFrame = 0;
  let looping = false;

  const resize = new ResizeObserver(() => {
    const width = viewport.clientWidth || root.clientWidth;
    slot = Math.max(88, Math.min(132, width / 3));
    root.style.setProperty('--knw-slot', `${slot}px`);
    paint();
  });
  resize.observe(viewport);

  function paint() {
    const count = list.length;
    buttons.forEach((button, index) => {
      const offset = circularOffset(index, position, count);
      const look = visualForOffset(offset, reduced);
      const angle = look.rotate * Math.PI / 180;
      const radius = 210;
      const x = reduced ? offset * slot : Math.sin(angle) * radius;
      const z = reduced ? 0 : Math.max(0, Math.cos(angle) * radius - radius + 52);
      const y = reduced ? 0 : (1 - Math.cos(angle)) * 14;
      const pop = Math.abs(offset) < 0.45 ? 1.06 : 1;
      button.style.transform = `translate3d(${x}px,${y}px,${z}px) rotateY(${look.rotate}deg) scale(${look.scale * pop})`;
      button.style.opacity = String(look.opacity);
      button.style.filter = reduced || Math.abs(offset) < 0.35 ? 'none' : 'brightness(.72)';
      button.style.visibility = look.hidden ? 'hidden' : 'visible';
      button.style.pointerEvents = look.hidden || locked ? 'none' : 'auto';
      button.style.zIndex = String(100 - Math.round(Math.abs(offset) * 10));
      button.setAttribute('aria-hidden', look.hidden ? 'true' : 'false');
      const center = Math.abs(offset) < 0.5;
      button.tabIndex = center ? 0 : -1;
      button.classList.toggle('is-center', center);
      button.setAttribute('aria-selected', center ? 'true' : 'false');
      if (center) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
    const tilt = reduced ? 0 : Math.max(-9, Math.min(9, velocity * 1.15));
    const squish = reduced ? 1 : 1 + Math.min(0.04, Math.abs(velocity) * 0.006);
    viewport.style.transform = `rotateY(${tilt}deg)`;
    root.style.setProperty('--knw-squish', squish.toFixed(3));
  }

  function rebase() {
    const count = list.length;
    const rounded = Math.round(position);
    const wrapped = mod(rounded, count);
    position = position - rounded + wrapped;
    target = target - Math.round(target) + mod(Math.round(target), count);
  }

  function finishSelection() {
    rebase();
    const id = list[mod(Math.round(position), list.length)].id;
    const changed = id !== selectedId;
    selectedId = id;
    const notify = changed && !suppressSelect;
    const sameTap = !changed && pendingReason === 'tap';
    suppressSelect = false;
    paint();
    live.textContent = list[mod(Math.round(position), list.length)].label;
    if (notify) onSelect?.(id, { reason: pendingReason });
    else if (sameTap) onReselect?.(id);
  }

  function buzz() {
    const vibrate = navigator.vibrate?.bind(navigator);
    if (!vibrate || reduced) return;
    try { vibrate(10); } catch { /* el navegador puede negar la vibración */ }
  }

  function noteNearest() {
    const nearest = mod(Math.round(position), list.length);
    if (nearest === lastNearest) return;
    lastNearest = nearest;
    caption.textContent = list[nearest].label;
    if (mode !== 'idle') buzz();
  }

  function stopLoop() {
    looping = false;
    cancelAnimationFrame(frame);
  }

  function tick(now) {
    if (!looping) return;
    const dt = Math.min(0.034, Math.max(0.001, (now - lastFrame) / 1000));
    lastFrame = now;
    if (mode === 'coast') {
      velocity *= Math.exp(-4.6 * dt);
      position += velocity * dt;
      if (Math.abs(velocity) < 0.75) {
        pendingReason = 'snap';
        beginSnap(Math.round(position));
      }
    } else if (mode === 'snap') {
      const t = Math.min(1, (now - snapT0) / SNAP_MS);
      const c1 = 0.45;
      const c3 = c1 + 1;
      const eased = 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2;
      position = snapFrom + (snapTo - snapFrom) * eased;
      if (t >= 1) {
        position = snapTo;
        velocity = 0;
        mode = 'idle';
        root.classList.remove('is-moving', 'is-dragging');
        caption.hidden = true;
        root.classList.remove('is-settled');
        void root.offsetWidth;
        root.classList.add('is-settled');
        noteNearest();
        finishSelection();
        stopLoop();
        return;
      }
    }
    noteNearest();
    paint();
    frame = requestAnimationFrame(tick);
  }

  function startLoop() {
    if (reduced) {
      position = mode === 'snap' ? target : Math.round(position);
      velocity = 0;
      mode = 'idle';
      finishSelection();
      return;
    }
    if (looping) return;
    looping = true;
    lastFrame = performance.now();
    frame = requestAnimationFrame(tick);
  }

  function animateTo(next, reason) {
    pendingReason = reason;
    if (reduced || Math.abs(next - position) < 0.001) {
      position = next;
      velocity = 0;
      mode = 'idle';
      stopLoop();
      finishSelection();
      return;
    }
    beginSnap(next);
    startLoop();
  }

  function step(direction, reason) {
    if (locked) return;
    const nextIndex = mod(Math.round(position) + direction, list.length);
    animateTo(closestPosition(position, nextIndex, list.length), reason);
  }

  function onPointerDown(event) {
    if (locked || event.button > 0) return;
    pointerId = event.pointerId;
    downItem = event.target?.closest?.('.knw-item') || null;
    root.setPointerCapture?.(pointerId);
    mode = 'drag';
    root.classList.add('is-dragging', 'is-moving');
    caption.hidden = false;
    velocity = 0;
    moved = 0;
    lastX = event.clientX;
    lastTime = event.timeStamp;
    stopLoop();
    noteNearest();
  }

  function onPointerMove(event) {
    if (mode !== 'drag' || event.pointerId !== pointerId || locked) return;
    const dx = event.clientX - lastX;
    const dt = Math.max(8, event.timeStamp - lastTime);
    lastX = event.clientX;
    lastTime = event.timeStamp;
    moved += Math.abs(dx);
    if (!slot) return;
    const slots = -dx / slot;
    position += slots;
    const instant = slots / (dt / 1000);
    velocity = velocity * 0.35 + instant * 0.65;
    velocity = Math.max(-9, Math.min(9, velocity));
    if (moved > 4) event.preventDefault();
    noteNearest();
    paint();
  }

  function onPointerUp(event) {
    if (mode !== 'drag' || event.pointerId !== pointerId) return;
    pointerId = null;
    const tapped = downItem;
    downItem = null;
    if (moved < 10 && tapped && tapped.style.visibility !== 'hidden') {
      animateTo(closestPosition(position, Number(tapped.dataset.index), list.length), 'tap');
      return;
    }
    pendingReason = 'snap';
    if (reduced || Math.abs(velocity) < 0.9) {
      animateTo(Math.round(position), 'snap');
      return;
    }
    mode = 'coast';
    startLoop();
  }

  function onPointerCancel() {
    if (mode !== 'drag') return;
    pointerId = null;
    downItem = null;
    animateTo(Math.round(position), 'snap');
  }

  function onKeyDown(event) {
    if (locked) return;
    if (event.key === 'ArrowRight') { event.preventDefault(); step(1, 'key'); }
    else if (event.key === 'ArrowLeft') { event.preventDefault(); step(-1, 'key'); }
    else if (event.key === 'Home') { event.preventDefault(); animateTo(closestPosition(position, 0, list.length), 'key'); }
    else if (event.key === 'End') { event.preventDefault(); animateTo(closestPosition(position, list.length - 1, list.length), 'key'); }
  }

  function onWheel(event) {
    if (locked) return;
    const dominant = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    if (!dominant) return;
    const now = performance.now();
    if (now - wheelLock < 280) {
      event.preventDefault();
      return;
    }
    wheelLock = now;
    event.preventDefault();
    step(dominant > 0 ? 1 : -1, 'wheel');
  }

  root.addEventListener('pointerdown', onPointerDown);
  root.addEventListener('pointermove', onPointerMove, { passive: false });
  root.addEventListener('pointerup', onPointerUp);
  root.addEventListener('pointercancel', onPointerCancel);
  root.addEventListener('keydown', onKeyDown);
  root.addEventListener('wheel', onWheel, { passive: false });
  root.addEventListener('lostpointercapture', onPointerCancel);
  root.style.setProperty('--knw-slot', `${slot}px`);
  paint();
  const scroller = document.getElementById('scroll');
  const topbar = document.querySelector('.shell > .top');
  if (scroller && topbar) {
    const mark = () => topbar.classList.toggle('is-scrolled', scroller.scrollTop > 2);
    scroller.addEventListener('scroll', mark, { passive: true });
    mark();
  }

  return {
    /** Mueve la rueda hasta un id. silent evita avisar a onSelect (cuando la app ya cambió de sección). */
    setActive(id, { animate = true, silent = false } = {}) {
      const index = list.findIndex(item => item.id === id);
      if (index < 0) return;
      suppressSelect = silent;
      selectedId = silent ? id : selectedId;
      const next = closestPosition(position, index, list.length);
      if (!animate) {
        position = next;
        velocity = 0;
        mode = 'idle';
        stopLoop();
        selectedId = id;
        suppressSelect = false;
        lastNearest = mod(Math.round(position), list.length);
        paint();
        return;
      }
      animateTo(next, 'api');
    },
    getActive: () => selectedId,
    lock(on) {
      locked = !!on;
      root.classList.toggle('knw-locked', locked);
      root.setAttribute('aria-disabled', locked ? 'true' : 'false');
      for (const button of buttons) button.disabled = locked;
      if (locked && mode === 'drag') onPointerCancel();
      paint();
    },
    destroy() {
      stopLoop();
      resize.disconnect();
      reducedQuery?.removeEventListener?.('change', onMotion);
      root.removeEventListener('pointerdown', onPointerDown);
      root.removeEventListener('pointermove', onPointerMove);
      root.removeEventListener('pointerup', onPointerUp);
      root.removeEventListener('pointercancel', onPointerCancel);
      root.removeEventListener('keydown', onKeyDown);
      root.removeEventListener('wheel', onWheel);
      root.removeEventListener('lostpointercapture', onPointerCancel);
      root.replaceChildren();
      root.classList.remove('knw', 'knw-locked');
    },
  };
}
