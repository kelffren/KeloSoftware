// Contexto permitido para guías e indicaciones: sin modales y con objetivo visible.
export function shown(n) {
  if (!n || !n.isConnected || n.closest('[hidden]')) return false;
  const r = n.getBoundingClientRect();
  if (!(r.width > 0 && r.height > 0)) return false;
  const cs = getComputedStyle(n);
  return cs.display !== 'none' && cs.visibility !== 'hidden' && cs.visibility !== 'collapse';
}

export function openModals() {
  return [...document.querySelectorAll('[aria-modal="true"], [role="dialog"], [role="alertdialog"], dialog[open], .gms-onboard, .kcarga, #menu:not([hidden])')]
    .filter(n => {
      if (n.closest('.kg-layer, .kgm-ach-toast')) return false;
      if (n.id === 'menu' && !n.childElementCount) return false;
      return shown(n);
    });
}

export function onScreen(n) {
  if (!shown(n) || n.disabled) return false;
  const r = n.getBoundingClientRect();
  if (r.top < -1 || r.left < -1 || r.bottom > innerHeight + 1 || r.right > innerWidth + 1) return false;
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  const top = document.elementFromPoint(cx, cy);
  if (!top) return false;
  if (top.closest('.kg-layer')) {
    // La propia guía no debe ocultar su objetivo al volver a medir.
    const below = document.elementsFromPoint(cx, cy).find(e => !e.closest('.kg-layer'));
    return !!below && (below === n || n.contains(below) || below.contains(n));
  }
  return top === n || n.contains(top) || top.contains(n);
}

export function caminoStart() {
  if (openModals().length) return null;
  const camino = [...document.querySelectorAll('.gmj-panel--camino')].find(shown);
  if (!camino) return null;
  const start = camino.querySelector('.gmj-start-btn');
  return onScreen(start) ? start : null;
}

export function lessonVisible() {
  if (openModals().length) return null;
  if ([...document.querySelectorAll('.gmj-panel--practicar, .gmj-panel--biblioteca, .gmj-panel--envivo, .gmj-panel--yo')].some(shown)) return null;
  return [...document.querySelectorAll('.gm30-player')].find(shown) || null;
}

// Un único observador avisa al cambiar de pestaña o abrir/cerrar un modal.
export function watchHintContext(callback) {
  let key = '';
  let previous = [];
  const check = () => {
    const tabs = [...document.querySelectorAll('.gmj-panel')].filter(p => !p.hidden);
    const modals = openModals();
    const lessons = [...document.querySelectorAll('.gm30-player')].filter(shown);
    const nodes = [...tabs, ...modals, ...lessons];
    const next = nodes.map(n => n.className).join('|') + ':' + tabs.map(t => t.id).join();
    if (next === key && nodes.length === previous.length && nodes.every((n, i) => n === previous[i])) return;
    key = next;
    previous = nodes;
    callback();
  };
  // La primera comprobación no debe cancelar la instalación inicial.
  window.addEventListener('kelo:tab-change', () => callback(true));
  window.addEventListener('kelo:modal-open', () => callback(true));
  const mo = new MutationObserver(check);
  mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'open', 'aria-modal', 'style'] });
  window.addEventListener('scroll', () => callback('layout'), { passive: true, capture: true });
  window.addEventListener('resize', () => callback('layout'), { passive: true });
  window.addEventListener('popstate', () => callback('layout'));
  setInterval(check, 250);
  const tabs = [...document.querySelectorAll('.gmj-panel')].filter(p => !p.hidden);
  const nodes = [...tabs, ...openModals(), ...[...document.querySelectorAll('.gm30-player')].filter(shown)];
  key = nodes.map(n => n.className).join('|') + ':' + tabs.map(t => t.id).join();
  previous = nodes;
}
