// La rueda conserva los permisos y las acciones de los botones de Business.
import {mountNavigationWheel} from './academy/navigation-wheel.mjs';
const QUICK = '#workspace > .kelo-shell-nav .kelo-nav-quick';
const PHONE = '(max-width: 999px)';

const GLYPH = {
  home: '<path d="M4.2 10.5 12 4l7.8 6.5V19a1.15 1.15 0 0 1-1.15 1.15h-4.5v-5.2h-4.3v5.2H5.35A1.15 1.15 0 0 1 4.2 19Z"/>',
  inbox: '<path d="M12 4.35a7.25 7.25 0 0 0-6.25 10.9l-.85 3.55 3.7-.85A7.25 7.25 0 1 0 12 4.35Z"/><path d="M9.1 8.65c.25-.28.62-.28.84 0l.78 1.28c.12.2.1.46-.1.62l-.48.36a4.5 4.5 0 0 0 2.2 2.2l.36-.48c.16-.2.42-.22.62-.1l1.28.78c.26.16.3.56.06.8-.48.58-1.22.9-1.96.68a6 6 0 0 1-4.15-4.15c-.22-.74.1-1.48.65-1.97Z"/>',
  crm: '<rect x="4.15" y="5.35" width="15.7" height="14.3" rx="2.25"/><path d="M8 3.55v3.35M16 3.55v3.35M4.15 10.05h15.7"/>',
  connect: '<circle cx="9" cy="8.05" r="2.35"/><circle cx="15.75" cy="8.95" r="1.85"/><path d="M4.45 18.55v-.4a3.2 3.2 0 0 1 3.2-3.2h2.7a3.2 3.2 0 0 1 3.2 3.2v.4"/><path d="M13.65 15.15a2.65 2.65 0 0 1 2.55-2.1h.55a2.65 2.65 0 0 1 2.65 2.65v.5"/>',
  menu: '<path d="M4.8 7.15h14.4M4.8 12h14.4M4.8 16.85h14.4"/>',
  close: '<path d="M7.15 7.15 16.85 16.85M16.85 7.15 7.15 16.85"/>',
};

let root = null;
let wheel = null;
let mountedKey = '';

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
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('bos-ico');
  if (kind === 'home') svg.classList.add('bos-home');
  if (kind === 'menu') {
    svg.dataset.bos = 'menu';
    svg.dataset.open = '0';
  }
  svg.innerHTML = markup;
  return svg;
}

function iconFor(button) {
  const id = itemId(button);
  const kind = id === 'workspaceMenu' ? 'menu' : id;
  if (GLYPH[kind]) return glyph(kind, GLYPH[kind]);
  const svg = button.querySelector('svg');
  if (svg) return svg.cloneNode(true);
  return glyph('menu', GLYPH.menu);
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

function paintActive() {
  if (!root) return;
  const toggle = document.getElementById('workspaceMenu');
  const expanded = toggle?.getAttribute('aria-expanded') === 'true';
  const id = expanded ? 'workspaceMenu' : currentId(quickButtons());
  if (wheel.getActive() !== id) wheel.setActive(id, {animate:true, silent:true});
  root.querySelector('[data-knw-item="workspaceMenu"]')?.setAttribute('aria-expanded', String(expanded));
  for (const dot of root.querySelectorAll('.bos-dots i')) dot.classList.toggle('active', dot.dataset.id === id);
  syncMenu();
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
  wheel?.destroy();
  wheel = null;
  root?.remove();
  root = null;
  mountedKey = '';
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
  if (root && key === mountedKey) {
    paintActive();
    return;
  }
  destroy();
  document.body.classList.add('bos-dock-on');
  root = document.createElement('nav');
  root.className = 'bos-dock';
  root.dataset.menu = 'closed';
  root.setAttribute('aria-label', 'Business OS');
  document.body.append(root);
  mountedKey = key;
  const items = buttons.map(button => ({id:itemId(button), label:labelOf(button), button}));
  const activate = id => items.find(item => item.id === id)?.button.click();
  // Business: los destinos SIEMPRE visibles (Inicio/WhatsApp/Equipo/Menú;
  // Ventas salió del dock por orden del fundador 2026-12-13) e inercia
  // corta: un arrastre normal avanza una
  // sección y se asienta en <0,5 s, sin centro/vista desincronizados.
  wheel = mountNavigationWheel(root, {
    items, initialId:currentId(buttons), renderIcon:item=>iconFor(item.button),
    onSelect:activate, onReselect:id=>{ if (id === 'workspaceMenu') activate(id); },
    sideDeg:16, hideAfter:2.7, radius:250, slotDivisor:5, minSlot:62,
    maxVelocity:3, coastDecay:8, snapMs:230, coastMin:1.8,
  });
  // Los clics de teclado y lector de pantalla no generan eventos de puntero.
  root.addEventListener('click', event=>{
    const tab = event.target.closest('[data-knw-item]');
    if (event.detail === 0 && tab) activate(tab.dataset.knwItem);
  });
  const dots = document.createElement('div');
  dots.className = 'bos-dots';
  dots.setAttribute('aria-hidden','true');
  for (const {id} of items) {
    const dot = document.createElement('i');
    dot.dataset.id = id;
    dots.append(dot);
  }
  root.append(dots);
  root.querySelector('[data-knw-item="workspaceMenu"]')?.setAttribute('aria-controls','workspaceMore');
  paintActive();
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
