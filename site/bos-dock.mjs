// Dock Business de mármol con vidrio arrastrable (fundador
// 2026-12-13): como antes pero limpio. Se desliza el dedo entre
// Inicio, WhatsApp, Equipo y Menú y el vidrio transparente —que
// sobresale del carril— sigue al dedo con un resorte y al soltar
// encaja en el destino más cercano y lo abre. Sin lupa, sin clones
// y sin rueda: iconos y letras fijos, intactos, al mismo nivel.
// El activo sigue la pantalla abierta de verdad (en KELO Connect
// manda Equipo, no el aria-current viejo de WhatsApp).
const QUICK = '#workspace > .kelo-shell-nav .kelo-nav-quick';
const PHONE = '(max-width: 999px)';
const ORDER = ['home', 'inbox', 'connect', 'workspaceMenu'];

const GLYPH = {
  home: '<path d="M4.2 10.5 12 4l7.8 6.5V19a1.15 1.15 0 0 1-1.15 1.15h-4.5v-5.2h-4.3v5.2H5.35A1.15 1.15 0 0 1 4.2 19Z"/>',
  inbox: '<path d="M12 4.35a7.25 7.25 0 0 0-6.25 10.9l-.85 3.55 3.7-.85A7.25 7.25 0 1 0 12 4.35Z"/><path d="M9.1 8.65c.25-.28.62-.28.84 0l.78 1.28c.12.2.1.46-.1.62l-.48.36a4.5 4.5 0 0 0 2.2 2.2l.36-.48c.16-.2.42-.22.62-.1l1.28.78c.26.16.3.56.06.8-.48.58-1.22.9-1.96.68a6 6 0 0 1-4.15-4.15c-.22-.74.1-1.48.65-1.97Z"/>',
  ventas: '<path d="M5 19.5v-5M10 19.5v-9M15 19.5V7M20 19.5V4.5"/>',
  connect: '<circle cx="9" cy="8.05" r="2.35"/><circle cx="15.75" cy="8.95" r="1.85"/><path d="M4.45 18.55v-.4a3.2 3.2 0 0 1 3.2-3.2h2.7a3.2 3.2 0 0 1 3.2 3.2v.4"/><path d="M13.65 15.15a2.65 2.65 0 0 1 2.55-2.1h.55a2.65 2.65 0 0 1 2.65 2.65v.5"/>',
  menu: '<path d="M4.8 7.15h14.4M4.8 12h14.4M4.8 16.85h14.4"/>',
  close: '<path d="M7.15 7.15 16.85 16.85M16.85 7.15 7.15 16.85"/>',
};

let root = null;
let mountedKey = '';
// Estado del vidrio: centro actual, velocidad y destino del resorte.
let pillEl = null;
let glass = null;
let centers = [];
let glassW = 0;
let gx = 0;
let gv = 0;
let gTarget = 0;
let gPlaced = false;
let gRaf = 0;
let gLast = 0;
let dragging = false;
let dragPointer = null;
let suppressClickUntil = 0;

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
  // La pantalla abierta manda; el aria-current del HTML quedó viejo
  // (marcaba WhatsApp estando en Equipo) y solo sirve de respaldo.
  const open = buttons.find((b) => {
    const pane = b.dataset.view && document.getElementById(`${b.dataset.view}View`);
    return pane && !pane.hidden;
  });
  if (open) return itemId(open);
  const marked = document.querySelector(`${QUICK} > button[aria-current="page"]`);
  if (marked && !marked.hidden) return itemId(marked);
  return buttons[0] ? itemId(buttons[0]) : '';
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
function dockItems() {
  return root ? [...root.querySelectorAll('.bos-item')] : [];
}
function activeIndex() {
  const i = dockItems().findIndex((b) => b.classList.contains('is-active'));
  return i < 0 ? 0 : i;
}
function drawGlass() {
  if (!glass) return;
  // Estirón leve con la velocidad, solo del vidrio: la letra no se toca.
  const stretch = 1 + Math.min(Math.abs(gv) / 6500, 0.07);
  glass.style.transform =
    `translate3d(${(gx - glassW / 2).toFixed(2)}px,-50%,0) scaleX(${stretch.toFixed(3)})`;
}
function layoutGlass(snap = false) {
  if (!pillEl || !glass) return;
  const items = dockItems();
  if (!items.length) return;
  centers = items.map((b) => b.offsetLeft + b.offsetWidth / 2);
  glassW = Math.max(items[0].offsetWidth - 2, 0);
  glass.style.width = `${glassW}px`;
  if (snap || !gPlaced) {
    gx = gTarget = centers[activeIndex()] ?? centers[0];
    gv = 0;
    gPlaced = true;
    drawGlass();
  }
}
function springStep(now) {
  const dt = Math.min(Math.max((now - gLast) / 1000, 0.001), 0.032);
  gLast = now;
  // Al arrastrar el resorte va tenso (pegado al dedo); al soltar,
  // un poco suelto para que encaje con un rebote corto y limpio.
  const k = dragging ? 700 : 240;
  const c = dragging ? 38 : 22;
  gv += (k * (gTarget - gx) - c * gv) * dt;
  gx += gv * dt;
  drawGlass();
  if (dragging || Math.abs(gTarget - gx) > 0.15 || Math.abs(gv) > 4) {
    gRaf = requestAnimationFrame(springStep);
  } else {
    gx = gTarget;
    gv = 0;
    drawGlass();
    gRaf = 0;
  }
}
function kickGlass() {
  if (gRaf) return;
  gLast = performance.now();
  gRaf = requestAnimationFrame(springStep);
}
function nearestIndex(x) {
  let best = 0;
  for (let i = 1; i < centers.length; i++) {
    if (Math.abs(centers[i] - x) < Math.abs(centers[best] - x)) best = i;
  }
  return best;
}
function markNear(i) {
  dockItems().forEach((b, j) => b.classList.toggle('is-near', j === i));
}
function paintActive() {
  if (!root) return;
  const expanded = document.getElementById('workspaceMenu')?.getAttribute('aria-expanded') === 'true';
  const id = expanded ? 'workspaceMenu' : currentId(quickButtons());
  for (const b of root.querySelectorAll('.bos-item')) {
    const active = b.dataset.id === id;
    b.classList.toggle('is-active', active);
    b.setAttribute('aria-selected', String(active));
  }
  root.querySelector('[data-id="workspaceMenu"]')?.setAttribute('aria-expanded', String(expanded));
  syncMenu();
  // El vidrio viaja al destino activo; si el dedo lo lleva, manda el dedo.
  if (glass && !dragging) {
    layoutGlass();
    gTarget = centers[activeIndex()] ?? gTarget;
    kickGlass();
  }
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
  if (gRaf) cancelAnimationFrame(gRaf);
  gRaf = 0;
  root?.remove();
  root = null;
  pillEl = null;
  glass = null;
  centers = [];
  gPlaced = false;
  dragging = false;
  dragPointer = null;
  mountedKey = '';
}
function bindGlassDrag(pill) {
  const clampX = (x) => Math.min(Math.max(x, centers[0] ?? x), centers[centers.length - 1] ?? x);
  const pointerX = (e) => e.clientX - pill.getBoundingClientRect().left;
  // Toque contra arrastre: si el dedo casi no se mueve, es un toque y
  // manda el botón tocado, sin inercia que lo mande a un lado
  // (corrección fundador 2026-12-13: pulsar WhatsApp lo iba a un lado).
  let downX = 0;
  let downIdx = 0;
  let moved = false;
  pill.addEventListener('pointerdown', (e) => {
    if (dragging || (e.pointerType === 'mouse' && e.button !== 0)) return;
    layoutGlass();
    if (!centers.length) return;
    dragging = true;
    dragPointer = e.pointerId;
    try { pill.setPointerCapture?.(e.pointerId); } catch { /* sin captura, igual sigue */ }
    pill.classList.add('is-dragging');
    downX = pointerX(e);
    downIdx = nearestIndex(clampX(downX));
    moved = false;
    // El vidrio viene al centro del botón tocado, no al punto exacto.
    gTarget = centers[downIdx];
    markNear(downIdx);
    kickGlass();
  });
  pill.addEventListener('pointermove', (e) => {
    if (!dragging || e.pointerId !== dragPointer) return;
    const x = pointerX(e);
    if (!moved && Math.abs(x - downX) <= 10) return; // aún es toque
    moved = true;
    gTarget = clampX(x);
    markNear(nearestIndex(gTarget));
    kickGlass();
  });
  const endDrag = (e, activate) => {
    if (!dragging || e.pointerId !== dragPointer) return;
    dragging = false;
    dragPointer = null;
    pill.classList.remove('is-dragging');
    markNear(-1);
    suppressClickUntil = Date.now() + 400;
    if (!activate) {
      gTarget = centers[activeIndex()] ?? gTarget;
      kickGlass();
      return;
    }
    let idx;
    if (!moved) {
      // Toque: abre el botón bajo el dedo al soltar. La velocidad del
      // vidrio viniendo de otro destino no cuenta, y se frena para
      // que no se pase de largo a un lado.
      idx = nearestIndex(clampX(pointerX(e)));
      gv *= 0.3;
    } else {
      // Arrastre: la inercia cuenta, pero con tope de medio destino
      // para que un empujón no salte dos botones.
      const slot = centers.length > 1 ? centers[1] - centers[0] : 0;
      const push = Math.min(Math.max(gv * 0.1, -slot * 0.55), slot * 0.55);
      idx = nearestIndex(clampX(gTarget + push));
    }
    gTarget = centers[idx];
    kickGlass();
    const id = dockItems()[idx]?.dataset.id;
    const expanded = document.getElementById('workspaceMenu')?.getAttribute('aria-expanded') === 'true';
    const current = expanded ? 'workspaceMenu' : currentId(quickButtons());
    // Menú siempre alterna (abre/cierra); el resto solo si cambia.
    if (id && (id === 'workspaceMenu' || id !== current)) {
      quickButtons().find((b) => itemId(b) === id)?.click();
    }
  };
  pill.addEventListener('pointerup', (e) => endDrag(e, true));
  pill.addEventListener('pointercancel', (e) => endDrag(e, false));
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
  const pill = document.createElement('div');
  pill.className = 'bos-pill';
  pillEl = pill;
  glass = document.createElement('div');
  glass.className = 'bos-glass';
  glass.setAttribute('aria-hidden', 'true');
  pill.append(glass);
  for (const button of buttons) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'bos-item';
    b.dataset.id = itemId(button);
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-label', labelOf(button));
    const label = document.createElement('span');
    label.textContent = labelOf(button);
    b.append(iconFor(button), label);
    // El toque/arrastre lo resuelve el vidrio al soltar; este click
    // queda para teclado (Enter/Espacio) y se suprime tras arrastrar.
    b.addEventListener('click', () => {
      if (Date.now() < suppressClickUntil) return;
      button.click();
    });
    pill.append(b);
  }
  bindGlassDrag(pill);
  root.append(pill);
  root.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const items = [...root.querySelectorAll('.bos-item')];
    const i = items.indexOf(document.activeElement);
    if (i < 0) return;
    e.preventDefault();
    items[(i + (e.key === 'ArrowRight' ? 1 : -1) + items.length) % items.length].focus();
  });
  document.body.append(root);
  mountedKey = key;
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
  // hidden en las pantallas: al cambiar de vista el activo se repinta.
  observer.observe(workspace, {
    attributes: true,
    attributeFilter: ['hidden', 'aria-current', 'aria-expanded'],
    subtree: true,
  });
  matchMedia(PHONE).addEventListener('change', mount);
  window.addEventListener('resize', () => { if (root && !dragging) layoutGlass(true); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) mount(); });
  mount();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch);
else watch();
