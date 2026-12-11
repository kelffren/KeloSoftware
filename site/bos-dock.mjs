// KELO Business OS dock — the Academy navigation wheel, on the live shell.
// The five quick buttons stay in the DOM (roles, Menú, data-view). This wheel
// only moves and clicks them. It appears after login, on a phone-width screen.
import { mountNavigationWheel } from './academy/navigation-wheel.mjs?v=bos-dock-90';

const QUICK = '#workspace > .kelo-shell-nav .kelo-nav-quick';
const PHONE = '(max-width: 999px)';

let wheel = null;
let root = null;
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

function destroy() {
  wheel?.destroy();
  wheel = null;
  root?.remove();
  root = null;
  mountedKey = '';
}

function sync() {
  if (!wheel || syncing) return;
  const current = document.querySelector(`${QUICK} > button[aria-current="page"]`);
  const id = current ? itemId(current) : '';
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
  const initial = items.find((item) => item.button.getAttribute('aria-current') === 'page')?.id || items[0].id;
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
}

function watch() {
  const workspace = document.getElementById('workspace');
  const quick = document.querySelector(QUICK);
  if (!workspace || !quick) return;
  const observer = new MutationObserver(() => mount());
  observer.observe(workspace, { attributes: true, attributeFilter: ['hidden'] });
  observer.observe(quick, { attributes: true, attributeFilter: ['hidden'], subtree: true });
  window.matchMedia(PHONE).addEventListener('change', mount);
  mount();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch);
else watch();
