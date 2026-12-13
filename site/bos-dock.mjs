// Dock Business de mármol con lupa de cristal (referencia del fundador
// 2026-12-13): los destinos corren por un canal de mármol y el del centro
// se ve agrandado dentro de la baldosa de cristal, como en su video.
// La rueda no tiene fin: arrastrar sigue rotando y al asentarse se abre
// el destino del centro. Conserva permisos y acciones de los botones
// reales de Business; Ventas sigue fuera por su orden del mismo día.
const QUICK = '#workspace > .kelo-shell-nav .kelo-nav-quick';
const PHONE = '(max-width: 999px)';
const MAG = 1.42; // cuánto agranda la lupa, como la referencia
const ORDER = ['connect', 'workspaceMenu', 'home', 'inbox'];

const GLYPH = {
  home: '<path d="M4.2 10.5 12 4l7.8 6.5V19a1.15 1.15 0 0 1-1.15 1.15h-4.5v-5.2h-4.3v5.2H5.35A1.15 1.15 0 0 1 4.2 19Z"/>',
  inbox: '<path d="M12 4.35a7.25 7.25 0 0 0-6.25 10.9l-.85 3.55 3.7-.85A7.25 7.25 0 1 0 12 4.35Z"/><path d="M9.1 8.65c.25-.28.62-.28.84 0l.78 1.28c.12.2.1.46-.1.62l-.48.36a4.5 4.5 0 0 0 2.2 2.2l.36-.48c.16-.2.42-.22.62-.1l1.28.78c.26.16.3.56.06.8-.48.58-1.22.9-1.96.68a6 6 0 0 1-4.15-4.15c-.22-.74.1-1.48.65-1.97Z"/>',
  ventas: '<path d="M5 19.5v-5M10 19.5v-9M15 19.5V7M20 19.5V4.5"/>',
  connect: '<circle cx="9" cy="8.05" r="2.35"/><circle cx="15.75" cy="8.95" r="1.85"/><path d="M4.45 18.55v-.4a3.2 3.2 0 0 1 3.2-3.2h2.7a3.2 3.2 0 0 1 3.2 3.2v.4"/><path d="M13.65 15.15a2.65 2.65 0 0 1 2.55-2.1h.55a2.65 2.65 0 0 1 2.65 2.65v.5"/>',
  menu: '<path d="M4.8 7.15h14.4M4.8 12h14.4M4.8 16.85h14.4"/>',
  close: '<path d="M7.15 7.15 16.85 16.85M16.85 7.15 7.15 16.85"/>',
};

let root = null;
let dock = null;
let mountedKey = '';

function quickButtons() {
  const quick = document.querySelector(QUICK);
  if (!quick) return [];
  const buttons = [...quick.querySelectorAll(':scope > button')].filter((b) => !b.hidden);
  const rank = (b) => { const i = ORDER.indexOf(itemId(b)); return i < 0 ? ORDER.length : i; };
  return buttons.sort((a, b) => rank(a) - rank(b));
}
function itemId(button) { return button.dataset.view || button.id || 'menu'; }
function labelOf(button) { return button.querySelector('span')?.textContent?.trim() || 'Menú'; }

function glyph(kind, markup) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('bos-ico');
  if (kind === 'menu') { svg.dataset.bos = 'menu'; svg.dataset.open = '0'; }
  svg.innerHTML = markup;
  return svg;
}
function iconFor(button) {
  const id = itemId(button);
  if (labelOf(button) === 'Ventas') return glyph('ventas', GLYPH.ventas);
  const kind = id === 'workspaceMenu' ? 'menu' : id;
  if (GLYPH[kind]) return glyph(kind, GLYPH[kind]);
  const svg = button.querySelector('svg');
  if (svg) { const c = svg.cloneNode(true); c.classList.add('bos-ico'); return c; }
  return glyph('menu', GLYPH.menu);
}
function currentId(buttons) {
  const marked = document.querySelector(`${QUICK} > button[aria-current="page"]`);
  if (marked && !marked.hidden) return itemId(marked);
  const open = buttons.find((b) => {
    const pane = b.dataset.view && document.getElementById(`${b.dataset.view}View`);
    return pane && !pane.hidden;
  });
  return open ? itemId(open) : (buttons[0] ? itemId(buttons[0]) : '');
}
function syncMenu() {
  if (!root) return;
  const open = document.getElementById('workspaceMenu')?.getAttribute('aria-expanded') === 'true';
  root.dataset.menu = open ? 'open' : 'closed';
  for (const svg of root.querySelectorAll('[data-bos="menu"]')) {
    const flag = open ? '1' : '0';
    if (svg.dataset.open === flag) continue;
    svg.dataset.open = flag;
    svg.innerHTML = open ? GLYPH.close : GLYPH.menu;
  }
}

/* La lupa: posición continua en destinos; el centro manda. */
function mountLens(items, initialId, activate) {
  const n = items.length;
  const pill = document.createElement('div');
  pill.className = 'bos-pill';
  const lens = document.createElement('div');
  lens.className = 'bos-lens';
  lens.setAttribute('aria-hidden', 'true');
  const glass = document.createElement('div');
  glass.className = 'bos-glass';

  const bases = items.map((item, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'bos-item';
    b.dataset.id = item.id;
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-label', `${item.label}, ${i + 1} de ${n}`);
    const label = document.createElement('span');
    label.textContent = item.label;
    b.append(iconFor(item.button), label);
    pill.append(b);
    return b;
  });
  const ghosts = items.map((item) => {
    const g = document.createElement('div');
    g.className = 'bos-item bos-ghost';
    g.setAttribute('aria-hidden', 'true');
    const label = document.createElement('span');
    label.textContent = item.label;
    g.append(iconFor(item.button), label);
    pill.append(g);
    return g;
  });
  const clones = items.map((item) => {
    const c = document.createElement('div');
    c.className = 'bos-clone';
    const label = document.createElement('span');
    label.textContent = item.label;
    c.append(iconFor(item.button), label);
    lens.append(c);
    return c;
  });
  lens.append(glass);
  pill.append(lens);
  root.append(pill);

  let slot = 76;
  let pos = Math.max(0, items.findIndex((i) => i.id === initialId));
  let target = pos;
  let velocity = 0;
  let mode = 'idle'; // idle | drag | coast | snap
  let pendingActivate = false;
  let frame = 0;
  let lastT = 0;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const offsetOf = (i) => {
    let d = ((i - pos) % n + n) % n;
    if (d > n / 2) d -= n;
    return d;
  };
  const centerIndex = () => ((Math.round(pos) % n) + n) % n;

  function render() {
    for (let i = 0; i < n; i++) {
      const off = offsetOf(i);
      const fade = Math.max(0, 1 - Math.max(0, Math.abs(off) - 2.05) / 0.5);
      // Bajo la lupa manda lo agrandado: la base se apaga al entrar.
      const underLens = Math.min(1, Math.abs(off) / 0.55);
      bases[i].style.transform = `translate(-50%,-50%) translateX(${(off * slot).toFixed(2)}px)`;
      bases[i].style.opacity = (fade * underLens).toFixed(3);
      bases[i].style.visibility = fade <= 0.02 ? 'hidden' : 'visible';
      const ghostOff = off > 0 ? off - n : off + n;
      const ghostFade = Math.max(0, 1 - Math.max(0, Math.abs(ghostOff) - 2.05) / 0.5);
      ghosts[i].style.transform = `translate(-50%,-50%) translateX(${(ghostOff * slot).toFixed(2)}px)`;
      ghosts[i].style.opacity = ghostFade.toFixed(3);
      ghosts[i].style.visibility = ghostFade <= 0.02 ? 'hidden' : 'visible';
      bases[i].style.zIndex = String(10 - Math.round(Math.abs(off) * 2));
      const center = Math.abs(off) < 0.5;
      bases[i].setAttribute('aria-selected', String(center));
      bases[i].tabIndex = center ? 0 : -1;
      clones[i].style.transform =
        `translate(-50%,-50%) translateX(${(off * slot * MAG).toFixed(2)}px) scale(${MAG})`;
      clones[i].style.visibility = Math.abs(off) < 1.05 ? 'visible' : 'hidden';
    }
  }
  function measure() {
    const w = pill.clientWidth || root.clientWidth;
    slot = Math.max(62, Math.min(80, w / 5.05));
    root.style.setProperty('--bos-slot', `${slot}px`);
    render();
  }
  const ro = new ResizeObserver(measure);
  ro.observe(pill);
  measure();

  function settle() {
    mode = 'idle';
    velocity = 0;
    pos = target;
    render();
    root.classList.remove('is-dragging');
    if (pendingActivate) {
      pendingActivate = false;
      activate(items[centerIndex()].id);
    }
  }
  function loop(t) {
    frame = 0;
    const dt = Math.min(0.05, (t - lastT) / 1000 || 0.016);
    lastT = t;
    if (mode === 'coast') {
      pos += velocity * dt;
      velocity *= Math.exp(-9 * dt);
      if (Math.abs(velocity) < 0.9) { target = Math.round(pos + velocity * 0.16); mode = 'snap'; }
      render();
    } else if (mode === 'snap') {
      const k = 1 - Math.exp(-13 * dt);
      pos += (target - pos) * k;
      if (Math.abs(target - pos) < 0.0015) { settle(); return; }
      render();
    } else return;
    frame = requestAnimationFrame(loop);
  }
  function go(next, byUser) {
    target = next;
    pendingActivate = byUser;
    if (reduced) { pos = next; settle(); return; }
    mode = 'snap';
    if (!frame) { lastT = performance.now(); frame = requestAnimationFrame(loop); }
  }
  const closestFor = (i) => pos + offsetOf(i);

  let pointerId = null;
  let startX = 0;
  let startPos = 0;
  let moved = 0;
  let samples = [];
  root.addEventListener('pointerdown', (e) => {
    if (pointerId !== null) return;
    pointerId = e.pointerId;
    startX = e.clientX;
    startPos = pos;
    moved = 0;
    samples = [{ x: e.clientX, t: performance.now() }];
    mode = 'drag';
    velocity = 0;
    pendingActivate = false;
    if (frame) { cancelAnimationFrame(frame); frame = 0; }
    root.setPointerCapture?.(e.pointerId);
    root.classList.add('is-dragging');
  });
  root.addEventListener('pointermove', (e) => {
    if (e.pointerId !== pointerId || mode !== 'drag') return;
    const dx = e.clientX - startX;
    moved = Math.max(moved, Math.abs(dx));
    pos = startPos - dx / slot;
    samples.push({ x: e.clientX, t: performance.now() });
    if (samples.length > 6) samples.shift();
    render();
  });
  function endPointer(e) {
    if (e.pointerId !== pointerId) return;
    pointerId = null;
    root.classList.remove('is-dragging');
    if (moved < 7) {
      // Toque: la lupa viaja al destino tocado; si ya es el centro, actúa.
      const rect = pill.getBoundingClientRect();
      const rel = (e.clientX - (rect.left + rect.width / 2)) / slot;
      const dest = Math.round(pos + rel);
      const best = ((dest % n) + n) % n;
      if (best === centerIndex() && Math.abs(pos - Math.round(pos)) < 0.02) {
        mode = 'idle';
        activate(items[best].id);
      } else go(dest, true);
      return;
    }
    const first = samples[0];
    const last = samples[samples.length - 1];
    const dt = Math.max(1, last.t - first.t) / 1000;
    velocity = Math.max(-2.4, Math.min(2.4, -(last.x - first.x) / slot / dt));
    pendingActivate = true;
    if (reduced || Math.abs(velocity) < 0.9) {
      go(Math.round(pos + velocity * 0.16), true);
    } else {
      mode = 'coast';
      if (!frame) { lastT = performance.now(); frame = requestAnimationFrame(loop); }
    }
  }
  root.addEventListener('pointerup', endPointer);
  root.addEventListener('pointercancel', endPointer);
  root.addEventListener('click', (e) => {
    // Teclado y lector de pantalla no generan puntero.
    if (e.detail !== 0) return;
    const tab = e.target.closest('[data-id]');
    if (!tab) return;
    const i = items.findIndex((item) => item.id === tab.dataset.id);
    if (i >= 0) go(closestFor(i), true);
  });
  root.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    go(Math.round(pos) + (e.key === 'ArrowRight' ? 1 : -1), true);
  });

  return {
    getActive: () => items[centerIndex()].id,
    busy: () => mode === 'drag' || pendingActivate,
    show(id) {
      const i = items.findIndex((item) => item.id === id);
      if (i < 0 || this.busy()) return;
      if (Math.abs(offsetOf(i)) > 0.02) go(closestFor(i), false);
    },
    destroy() {
      ro.disconnect();
      if (frame) cancelAnimationFrame(frame);
    },
  };
}

function paintActive() {
  if (!root || !dock) return;
  const expanded = document.getElementById('workspaceMenu')?.getAttribute('aria-expanded') === 'true';
  const id = expanded ? 'workspaceMenu' : currentId(quickButtons());
  dock.show(id);
  root.querySelector('[data-id="workspaceMenu"]')?.setAttribute('aria-expanded', String(expanded));
  syncMenu();
}
function bindViewport() {
  const vv = window.visualViewport;
  if (!vv || bindViewport.done) return;
  bindViewport.done = true;
  const apply = () => {
    document.body.classList.toggle('bos-dock-keyboard', window.innerHeight - vv.height > 140);
  };
  vv.addEventListener('resize', apply, { passive: true });
  vv.addEventListener('scroll', apply, { passive: true });
  apply();
}
function destroy() {
  dock?.destroy();
  dock = null;
  root?.remove();
  root = null;
  mountedKey = '';
}
function mount() {
  const workspace = document.getElementById('workspace');
  const open = !!workspace && !workspace.hidden && matchMedia(PHONE).matches;
  document.body.classList.toggle('bos-dock-on', open);
  if (!open) { destroy(); return; }
  const buttons = quickButtons();
  const key = buttons.map(itemId).join('|');
  if (!key) return;
  if (root && key === mountedKey) { paintActive(); return; }
  destroy();
  document.body.classList.add('bos-dock-on');
  root = document.createElement('nav');
  root.className = 'bos-dock';
  root.dataset.menu = 'closed';
  root.setAttribute('aria-label', 'Business OS');
  root.setAttribute('role', 'tablist');
  root.setAttribute('aria-orientation', 'horizontal');
  document.body.append(root);
  mountedKey = key;
  const items = buttons.map((button) => ({ id: itemId(button), label: labelOf(button), button }));
  const activate = (id) => items.find((item) => item.id === id)?.button.click();
  dock = mountLens(items, currentId(buttons), activate);
  root.querySelector('[data-id="workspaceMenu"]')?.setAttribute('aria-controls', 'workspaceMore');
  paintActive();
  bindViewport();
}
function watch() {
  const workspace = document.getElementById('workspace');
  const quick = document.querySelector(QUICK);
  if (!workspace || !quick) return;
  if (watch.bound) { mount(); return; }
  watch.bound = true;
  const observer = new MutationObserver(() => mount());
  observer.observe(workspace, { attributes: true, attributeFilter: ['hidden'] });
  observer.observe(quick, {
    attributes: true,
    attributeFilter: ['hidden', 'aria-current', 'aria-expanded'],
    subtree: true,
  });
  matchMedia(PHONE).addEventListener('change', mount);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) mount(); });
  mount();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch);
else watch();
