// KELO Business OS — rueda de la Academia en el teléfono.
// Los botones reales siguen en el DOM (roles, Menú, data-view). La rueda solo
// los mueve y los pulsa. Aparece con la sesión abierta, en pantalla estrecha.
import { mountNavigationWheel } from './academy/navigation-wheel.mjs?v=bos-dock-99';

const QUICK = '#workspace > .kelo-shell-nav .kelo-nav-quick';
const PHONE = '(max-width: 999px)';
const HINT_KEY = 'kelo-bos-dock-hint';

const GLYPH = {
  home: '<path d="M4.2 10.5 12 4l7.8 6.5V19a1.15 1.15 0 0 1-1.15 1.15h-4.5v-5.2h-4.3v5.2H5.35A1.15 1.15 0 0 1 4.2 19Z"/>',
  inbox: '<path d="M12 4.35a7.25 7.25 0 0 0-6.25 10.9l-.85 3.55 3.7-.85A7.25 7.25 0 1 0 12 4.35Z"/><path d="M9.1 8.65c.25-.28.62-.28.84 0l.78 1.28c.12.2.1.46-.1.62l-.48.36a4.5 4.5 0 0 0 2.2 2.2l.36-.48c.16-.2.42-.22.62-.1l1.28.78c.26.16.3.56.06.8-.48.58-1.22.9-1.96.68a6 6 0 0 1-4.15-4.15c-.22-.74.1-1.48.65-1.97Z"/>',
  crm: '<rect x="4.15" y="5.35" width="15.7" height="14.3" rx="2.25"/><path d="M8 3.55v3.35M16 3.55v3.35M4.15 10.05h15.7"/>',
  connect: '<circle cx="9" cy="8.05" r="2.35"/><circle cx="15.75" cy="8.95" r="1.85"/><path d="M4.45 18.55v-.4a3.2 3.2 0 0 1 3.2-3.2h2.7a3.2 3.2 0 0 1 3.2 3.2v.4"/><path d="M13.65 15.15a2.65 2.65 0 0 1 2.55-2.1h.55a2.65 2.65 0 0 1 2.65 2.65v.5"/>',
  menu: '<path d="M4.8 7.15h14.4M4.8 12h14.4M4.8 16.85h14.4"/>',
  close: '<path d="M7.15 7.15 16.85 16.85M16.85 7.15 7.15 16.85"/>',
};

let wheel = null;
let root = null;
let hint = null;
let dots = null;
let eye = null;
let mountedKey = '';
let syncing = false;
let hintGen = 0;
let lastCenter = '';

function quickButtons() {
  const quick = document.querySelector(QUICK);
  if (!quick) return [];
  return [...quick.querySelectorAll(':scope > button')].filter((button) => !button.hidden);
}

function itemId(button) {
  return button.dataset.view || button.id || 'menu';
}

function labelOf(button) {
  return button.querySelector('span')?.textContent?.trim() || 'Menú';
}

function glyph(kind, markup) {
  const wrap = document.createElement('span');
  wrap.className = 'kelo-icon';
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('kelo-nav-icon');
  if (kind === 'home') svg.classList.add('kh-nav-home');
  if (kind === 'menu') {
    svg.dataset.bos = 'menu';
    svg.dataset.open = '0';
  }
  svg.innerHTML = markup;
  wrap.append(svg);
  return wrap;
}

function iconFor(button) {
  const id = itemId(button);
  const kind = id === 'workspaceMenu' ? 'menu' : id;
  if (GLYPH[kind]) return glyph(kind, GLYPH[kind]);
  const svg = button.querySelector('svg');
  const wrap = document.createElement('span');
  wrap.className = 'kelo-icon';
  if (svg) wrap.append(svg.cloneNode(true));
  return wrap;
}

function currentId(buttons) {
  const marked = document.querySelector(`${QUICK} > button[aria-current="page"]`);
  if (marked && !marked.hidden) return itemId(marked);
  const open = buttons.find((button) => {
    const name = button.dataset.view;
    if (!name) return false;
    const pane = document.getElementById(`${name}View`);
    return pane && !pane.hidden;
  });
  return open ? itemId(open) : (buttons[0] ? itemId(buttons[0]) : '');
}

function reducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function clearHint() {
  hint?.remove();
  hint = null;
}

function armHint(count) {
  const gen = ++hintGen;
  clearHint();
  if (count < 4) return;
  try { if (localStorage.getItem(HINT_KEY)) return; } catch { return; }
  hint = document.createElement('p');
  hint.className = 'bos-dock-hint';
  hint.setAttribute('aria-hidden', 'true');
  hint.textContent = 'Desliza';
  document.body.append(hint);
  const finish = (learned) => {
    if (gen !== hintGen) return;
    clearHint();
    if (!learned) return;
    try { localStorage.setItem(HINT_KEY, '1'); } catch { /* modo privado */ }
  };
  root.addEventListener('pointerdown', () => finish(true), { once: true });
  setTimeout(() => finish(false), 4200);
}

function paintDots() {
  if (!root || !dots) return;
  const id = root.querySelector('.knw-item.is-center')?.dataset.knwItem || '';
  for (const dot of dots.children) dot.classList.toggle('is-on', dot.dataset.id === id);
  const moving = root.classList.contains('is-dragging') || root.classList.contains('is-moving');
  if (id && lastCenter && id !== lastCenter && moving && !reducedMotion()) {
    try { navigator.vibrate?.(8); } catch { /* el teléfono puede negar la vibración */ }
  }
  if (id) lastCenter = id;
}

function boostSides() {
  if (!root) return;
  const resting = !root.classList.contains('is-dragging') && !root.classList.contains('is-moving');
  for (const item of root.querySelectorAll('.knw-item')) {
    const opacity = Number(item.style.opacity);
    const hidden = item.style.visibility === 'hidden' || opacity < 0.05;
    item.classList.toggle('bos-side', resting && !hidden && !item.classList.contains('is-center'));
  }
}

function syncMenu() {
  if (!root) return;
  const toggle = document.getElementById('workspaceMenu');
  const open = toggle?.getAttribute('aria-expanded') === 'true';
  root.dataset.menu = open ? 'open' : 'closed';
  const svg = root.querySelector('[data-bos="menu"]');
  if (!svg) return;
  const flag = open ? '1' : '0';
  if (svg.dataset.open === flag) return;
  svg.dataset.open = flag;
  svg.innerHTML = open ? GLYPH.close : GLYPH.menu;
}

function bindViewport() {
  const vv = window.visualViewport;
  if (!vv || bindViewport.done) return;
  bindViewport.done = true;
  const apply = () => {
    const keyboard = window.innerHeight - vv.height > 140;
    document.body.classList.toggle('bos-dock-keyboard', keyboard);
  };
  vv.addEventListener('resize', apply, { passive: true });
  vv.addEventListener('scroll', apply, { passive: true });
  apply();
}

function destroy() {
  hintGen += 1;
  eye?.disconnect();
  eye = null;
  wheel?.destroy();
  wheel = null;
  root?.remove();
  root = null;
  dots = null;
  clearHint();
  mountedKey = '';
  lastCenter = '';
}

function sync() {
  if (!wheel || syncing) return;
  const id = currentId(quickButtons());
  if (!id || wheel.getActive() === id) {
    syncMenu();
    return;
  }
  syncing = true;
  wheel.setActive(id, { silent: true, animate: false });
  syncing = false;
  paintDots();
  boostSides();
  syncMenu();
}

function mount() {
  const workspace = document.getElementById('workspace');
  const phone = window.matchMedia(PHONE).matches;
  const open = !!workspace && !workspace.hidden && phone;
  document.body.classList.toggle('bos-dock-on', open);
  if (!open) {
    destroy();
    return;
  }
  const buttons = quickButtons();
  const key = buttons.map(itemId).join('|');
  if (!key) return;
  if (wheel && key === mountedKey) {
    sync();
    return;
  }
  destroy();
  document.body.classList.add('bos-dock-on');
  const items = buttons.map((button) => ({ id: itemId(button), label: labelOf(button), button }));
  const initial = currentId(buttons) || items[0].id;
  root = document.createElement('nav');
  root.className = 'bottom-nav bos-dock';
  root.dataset.menu = 'closed';
  root.setAttribute('aria-label', 'Business OS');
  root.addEventListener('click', (event) => event.stopPropagation());
  root.addEventListener('pointerdown', (event) => event.stopPropagation());
  document.body.append(root);
  if (items.length > 1) {
    dots = document.createElement('div');
    dots.className = 'bos-dock-dots';
    dots.setAttribute('aria-hidden', 'true');
    for (const item of items) {
      const dot = document.createElement('i');
      dot.dataset.id = item.id;
      dots.append(dot);
    }
    root.append(dots);
  }
  wheel = mountNavigationWheel(root, {
    items,
    initialId: initial,
    renderIcon: (item) => iconFor(item.button),
    onSelect(id) {
      if (syncing) return;
      items.find((item) => item.id === id)?.button.click();
    },
    onReselect(id) {
      const item = items.find((entry) => entry.id === id);
      if (!item) return;
      if (item.button.id === 'workspaceMenu') item.button.click();
      else window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' });
    },
  });
  if (dots) root.append(dots);
  mountedKey = key;
  eye = new MutationObserver(() => {
    paintDots();
    boostSides();
  });
  eye.observe(root, { subtree: true, attributes: true, attributeFilter: ['class'] });
  paintDots();
  boostSides();
  syncMenu();
  armHint(items.length);
  bindViewport();
}

function watch() {
  const workspace = document.getElementById('workspace');
  const quick = document.querySelector(QUICK);
  if (!workspace || !quick) return;
  if (watch.bound) {
    mount();
    return;
  }
  watch.bound = true;
  const observer = new MutationObserver(() => mount());
  observer.observe(workspace, { attributes: true, attributeFilter: ['hidden'] });
  observer.observe(quick, {
    attributes: true,
    attributeFilter: ['hidden', 'aria-current', 'aria-expanded'],
    subtree: true,
  });
  window.matchMedia(PHONE).addEventListener('change', mount);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) mount();
  });
  mount();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch);
else watch();
