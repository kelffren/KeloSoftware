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
export function visualForOffset(offset, reduced = false, { sideDeg = SIDE_DEG, hideAfter = HIDE_AFTER } = {}) {
  const distance = Math.abs(offset);
  const influence = Math.min(distance, 1);
  const fadeStart = hideAfter - 0.55;
  const fade = distance <= fadeStart ? 1 : Math.max(0, 1 - (distance - fadeStart) / 0.55);
  const hidden = fade <= 0.04;
  const scale = 1 - 0.14 * influence;
  const opacity = hidden ? 0 : (1 - 0.37 * influence) * fade;
  if (reduced) {
    return { rotate: 0, scale: distance < 0.5 ? 1 : 0.92, opacity, z: 0, hidden };
  }
  // z se queda en 0: un translateZ negativo esconde el icono detrás del plano
  // y el dedo deja de poder pulsarlo. El giro, la escala y la opacidad bastan.
  return { rotate: offset * sideDeg, scale, opacity, z: 0, hidden };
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
export function mountNavigationWheel(root, { items, renderIcon, initialId, onSelect, onReselect,
  fixed = false, sideDeg = SIDE_DEG, hideAfter = HIDE_AFTER, radius = 210, slotDivisor = 3, minSlot = 88,
  maxVelocity = 7, coastDecay = 3.4, snapMs = 320, coastMin = 0.75 } = {}) {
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
  hint.textContent = fixed ? 'Toca una sección, arrastra hasta otra sección y suelta o usa las flechas.' : 'Desliza a los lados o usa las flechas. La sección del centro es la que se abre. La rueda no tiene fin.';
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
  const SNAP_MS = snapMs;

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
    slot = Math.max(minSlot, Math.min(132, width / slotDivisor));
    root.style.setProperty('--knw-slot', `${slot}px`);
    paint();
  });
  resize.observe(viewport);

  const lastLook = buttons.map(() => ({ x: '', op: '', vis: '', pe: '', z: '', hidden: null, center: null }));

  function paintMotion() {
    const count = list.length;
    if (fixed) {
      const active = mod(Math.round(position),count);
      buttons.forEach((button,index)=>{
        const current = index === active;
        button.tabIndex = current ? 0 : -1;
        button.classList.toggle('is-center',current);
        button.setAttribute('aria-selected',String(current));
        if(current)button.setAttribute('aria-current','page');
        else button.removeAttribute('aria-current');
      });
      return;
    }
    const dragging = mode === 'drag' || mode === 'coast';
    for (let index = 0; index < buttons.length; index++) {
      const button = buttons[index];
      const offset = circularOffset(index, position, count);
      const look = visualForOffset(offset, reduced, { sideDeg, hideAfter });
      const angle = look.rotate * Math.PI / 180;
      const x = reduced ? offset * slot : Math.sin(angle) * radius;
      const z = reduced ? 0 : Math.max(0, Math.cos(angle) * radius - radius + 52);
      const y = reduced ? 0 : (1 - Math.cos(angle)) * 14;
      const pop = !dragging && Math.abs(offset) < 0.45 ? 1.06 : 1;
      const transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,${z.toFixed(2)}px) rotateY(${look.rotate.toFixed(2)}deg) scale(${(look.scale * pop).toFixed(3)})`;
      const opacity = look.opacity.toFixed(3);
      const vis = look.hidden ? 'hidden' : 'visible';
      const pe = look.hidden || locked ? 'none' : 'auto';
      const zIndex = String(100 - Math.round(Math.abs(offset) * 10));
      const prev = lastLook[index];
      if (prev.x !== transform) { prev.x = transform; button.style.transform = transform; }
      if (prev.op !== opacity) { prev.op = opacity; button.style.opacity = opacity; }
      if (prev.vis !== vis) { prev.vis = vis; button.style.visibility = vis; }
      if (prev.pe !== pe) { prev.pe = pe; button.style.pointerEvents = pe; }
      if (prev.z !== zIndex) { prev.z = zIndex; button.style.zIndex = zIndex; }
      const center = Math.abs(offset) < 0.5;
      if (prev.center !== center) {
        prev.center = center;
        button.tabIndex = center ? 0 : -1;
        button.classList.toggle('is-center', center);
        button.setAttribute('aria-selected', center ? 'true' : 'false');
        button.setAttribute('aria-hidden', look.hidden ? 'true' : 'false');
        if (center) button.setAttribute('aria-current', 'page');
        else button.removeAttribute('aria-current');
      } else if (prev.hidden !== look.hidden) {
        prev.hidden = look.hidden;
        button.setAttribute('aria-hidden', look.hidden ? 'true' : 'false');
      }
    }
    const tilt = reduced || !dragging ? 0 : Math.max(-6, Math.min(6, velocity * 0.7));
    viewport.style.transform = tilt ? `rotateY(${tilt.toFixed(2)}deg)` : '';
  }

  function paint() { paintMotion(); }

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
    if (mode !== 'idle') return;
    buzz();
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
      velocity *= Math.exp(-coastDecay * dt);
      position += velocity * dt;
      if (Math.abs(velocity) < coastMin) {
        pendingReason = 'snap';
        beginSnap(Math.round(position));
      }
    } else if (mode === 'snap') {
      const t = Math.min(1, (now - snapT0) / SNAP_MS);
      const c1 = 0.16;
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
    if (fixed || reduced || Math.abs(next - position) < 0.001) {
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

  // En la barra fija, el dedo señala el destino. Solo se navega al soltar.
  let swipe = null;
  let suppressClick = false;
  function pointedTab(event) {
    const dx = Math.abs(event.clientX - swipe.x);
    const dy = Math.abs(event.clientY - swipe.y);
    if (dx < 9 || dy > dx) return -1;
    return buttons.findIndex(button => {
      const rect = button.getBoundingClientRect();
      return event.clientX >= rect.left && event.clientX < rect.right &&
        event.clientY >= rect.top - 12 && event.clientY <= rect.bottom + 12;
    });
  }
  function clearSwipe() {
    swipe = null;
    root.classList.remove('knw-selecting');
    buttons.forEach(b => b.classList.remove('knw-next'));
  }
  function onPointerDown(event) {
    if (locked || event.button > 0) return;
    if (fixed) {
      if (!event.isPrimary) return;
      suppressClick = false;
      swipe = {id:event.pointerId,x:event.clientX,y:event.clientY};
      const target = event.target.closest('.knw-item') || root;
      target.setPointerCapture?.(event.pointerId);
      return;
    }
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

  let dragFrame = 0;
  function scheduleDragPaint() {
    if (dragFrame) return;
    dragFrame = requestAnimationFrame(() => {
      dragFrame = 0;
      if (mode !== 'drag') return;
      noteNearest();
      paintMotion();
    });
  }

  function onPointerMove(event) {
    if (fixed && swipe?.id === event.pointerId) {
      const next = pointedTab(event);
      root.classList.toggle('knw-selecting', next >= 0);
      buttons.forEach((button,i)=>button.classList.toggle('knw-next',i===next));
      return;
    }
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
    velocity = velocity * 0.45 + instant * 0.55;
    velocity = Math.max(-maxVelocity, Math.min(maxVelocity, velocity));
    if (moved > 4) event.preventDefault();
    scheduleDragPaint();
  }

  function onPointerUp(event) {
    if (fixed && swipe?.id === event.pointerId) {
      const next = pointedTab(event);
      suppressClick = next >= 0 || Math.hypot(event.clientX-swipe.x,event.clientY-swipe.y)>12;
      clearSwipe();
      if (next >= 0) animateTo(next,'swipe');
      return;
    }
    if (mode !== 'drag' || event.pointerId !== pointerId) return;
    if (dragFrame) { cancelAnimationFrame(dragFrame); dragFrame = 0; }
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

  function onPointerCancel(event) {
    if (fixed && swipe?.id === event?.pointerId) clearSwipe();
    if (dragFrame) { cancelAnimationFrame(dragFrame); dragFrame = 0; }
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
    if(fixed && ['ArrowRight','ArrowLeft','Home','End'].includes(event.key)) buttons[mod(Math.round(position),list.length)].focus();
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

  function activateTab(event){
    if (suppressClick && event.detail) { suppressClick=false; return; }
    const target = event.target.closest('[data-knw-item]');
    if (!locked && target) animateTo(Number(target.dataset.index),'tap');
  }
  if(fixed)root.addEventListener('click',activateTab);
  root.addEventListener('pointerdown', onPointerDown);
  root.addEventListener('pointermove', onPointerMove, { passive: false });
  root.addEventListener('pointerup', onPointerUp);
  root.addEventListener('pointercancel', onPointerCancel);
  root.addEventListener('keydown', onKeyDown);
  if(!fixed)root.addEventListener('wheel', onWheel, { passive: false });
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
      if (locked && fixed) clearSwipe();
      root.classList.toggle('knw-locked', locked);
      root.setAttribute('aria-disabled', locked ? 'true' : 'false');
      for (const button of buttons) button.disabled = locked;
      if (locked && mode === 'drag') onPointerCancel();
      paint();
    },
    destroy() {
      stopLoop();
      if (dragFrame) cancelAnimationFrame(dragFrame);
      resize.disconnect();
      reducedQuery?.removeEventListener?.('change', onMotion);
      root.removeEventListener('click',activateTab);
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
