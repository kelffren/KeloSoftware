// KELO Business OS dock — the Academy navigation wheel, on the live shell.
// The quick buttons stay in the DOM (roles, Menú, data-view). This wheel
// only moves and clicks them. It appears after login, on a phone-width screen.
import { mountNavigationWheel } from './academy/navigation-wheel.mjs?v=bos-dock-91';

const QUICK = '#workspace > .kelo-shell-nav .kelo-nav-quick';
const PHONE = '(max-width: 999px)';
const HINT_KEY = 'kelo-bos-dock-hint';

let wheel = null;
let root = null;
let hint = null;
let mountedKey = '';
let syncing = false;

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

function iconFor(button) {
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

function clearHint() {
  hint?.remove();
  hint = null;
}

function armHint(count) {
  clearHint();
  if (count < 4) return;
  try { if (localStorage.getItem(HINT_KEY)) return; } catch { return; }
  hint = document.createElement('p');
  hint.className = 'bos-dock-hint';
  hint.textContent = 'Desliza';
  document.body.append(hint);
  const finish = (learned) => {
    clearHint();
    if (!learned) return;
    try { localStorage.setItem(HINT_KEY, '1'); } catch { /* private mode */ }
  };
  root.addEventListener('pointerdown', () => finish(true), { once: true });
  setTimeout(() => finish(false), 3600);
}

function destroy() {
  wheel?.destroy();
  wheel = null;
  root?.remove();
  root = null;
  clearHint();
  mountedKey = '';
}

function sync() {
  if (!wheel || syncing) return;
  const id = currentId(quickButtons());
  if (!id || wheel.getActive() === id) return;
  syncing = true;
  wheel.setActive(id, { silent: true, animate: false });
  syncing = false;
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
  root.setAttribute('aria-label', 'Business OS');
  root.addEventListener('click', (event) => event.stopPropagation());
  document.body.append(root);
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
      else window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    },
  });
  mountedKey = key;
  armHint(items.length);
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
  observer.observe(quick, { attributes: true, attributeFilter: ['hidden', 'aria-current'], subtree: true });
  window.matchMedia(PHONE).addEventListener('change', mount);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) mount(); });
  mount();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch);
else watch();
