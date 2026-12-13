// Menú KELO foto A v3 (corrección fundador 2026-12-13): la ventana Menú
// móvil se presenta como su foto A en una capa propia (#kmOverlay en body,
// fuera de la navegación) para que la cascada vieja no la pise. Sin
// Oficina virtual (orden suya; sigue en Inicio) y sin tocar el dock:
// el dock real queda por encima tal cual estaba. Solo presentación: se
// mueven los nodos reales (mismos handlers, hrefs y hidden). Rollback:
// revertir el PR.
(() => {
  const more = document.getElementById('workspaceMore');
  const toggle = document.getElementById('workspaceMenu');
  if (!more || !toggle) return;
  const mq = matchMedia('(max-width: 999px)');
  const A = './assets/';
  const ICONS = {
    'Inversiones': 'menu-inversiones.png', 'Contactos': 'menu-contactos.png',
    'Métricas': 'menu-metricas.png', 'Operaciones': 'menu-operaciones.png',
    'Vendedores y solicitudes': 'menu-escudo.png', 'Academia': 'menu-academia.png',
    'KeloLingo': 'menu-kelolingo.png', 'KELO Stream': 'menu-stream.png',
    'Recursos': 'menu-recursos.png', 'Videollamada': 'menu-videollamada.png',
    'Mi teléfono': 'menu-telefono.png'
  };
  const NEGOCIO = ['Inversiones', 'Contactos', 'Métricas', 'Operaciones'];
  const HERRAMIENTAS = ['Academia', 'KeloLingo', 'KELO Stream', 'Recursos', 'Videollamada', 'Mi teléfono'];
  const FUERA = ['Oficina virtual', 'Oficina demo']; // fuera del Menú (orden fundador)
  let overlay = null, original = null, slots = {}, extraBox = null, accountEl = null;

  const label = el => (el.querySelector(':scope > span')?.textContent || el.textContent || '').trim();
  const img = (src, cls) => { const i = document.createElement('img'); i.src = A + src; i.alt = ''; i.className = cls; i.decoding = 'async'; return i; };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

  function place(item) {
    const name = label(item);
    if (FUERA.includes(name)) return; // se queda en su grupo, fuera del Menú móvil
    if (!item.dataset.km) {
      item.dataset.km = name;
      item.classList.add('km-item');
      if (ICONS[name]) item.prepend(img(ICONS[name], 'km-ico'));
    }
    (slots[name] || extraBox)?.append(item);
  }
  const collect = () => [...more.querySelectorAll(':scope .kelo-nav-group > :is(button,a), :scope #workspaceTools > :is(button,a)')];

  function build() {
    if (overlay) return;
    const items = collect().filter(i => !FUERA.includes(label(i)));
    original = items.map(node => ({ node, parent: node.parentNode, next: node.nextSibling }));
    overlay = el('div'); overlay.id = 'kmOverlay'; overlay.hidden = true;
    overlay.setAttribute('role', 'dialog'); overlay.setAttribute('aria-label', 'Menú');
    // Los clics dentro de la capa no deben disparar el cierre global de
    // navigation.js (que cierra si el clic cae fuera de #workspaceMore).
    overlay.addEventListener('click', e => e.stopPropagation());
    const km = el('div', 'km');
    km.append(img('menu-olivo.png', 'km-olivo'));

    const head = el('div', 'km-head');
    const logo = el('button', 'km-logo'); logo.type = 'button'; logo.setAttribute('aria-label', 'KELO · Inicio');
    logo.append(img('menu-logo.png', 'km-logo-img'));
    logo.onclick = () => { closeMenu(); document.querySelector('.kelo-nav-quick [data-view="home"]')?.click(); };
    const search = el('button', 'km-head-btn'); search.type = 'button'; search.setAttribute('aria-label', 'Buscar herramientas');
    search.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.6"/><path d="m15.8 15.8 4.7 4.7"/></svg>';
    search.onclick = () => {
      closeMenu();
      document.querySelector('.kelo-nav-quick [data-view="home"]')?.click();
      setTimeout(() => document.getElementById('homeToolSearch')?.focus(), 380);
    };
    const bell = el('button', 'km-head-btn'); bell.type = 'button'; bell.setAttribute('aria-label', 'Notificaciones');
    bell.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.6 2H4.4z"/><path d="M10 21a2.2 2.2 0 0 0 4 0"/></svg>';
    bell.onclick = () => document.getElementById('homeBell')?.click();
    const kd = el('button', 'km-kd', 'KD'); kd.type = 'button'; kd.setAttribute('aria-label', 'Mi cuenta');
    kd.onclick = () => { closeMenu(); document.getElementById('homeAvatar')?.click(); };
    head.append(logo, el('span', 'km-head-spacer'), search, bell, el('span', 'km-head-div'), kd);
    km.append(head);

    const hero = el('section', 'km-hero');
    const heroCopy = el('div', 'km-hero-copy');
    accountEl = el('div', 'km-account');
    heroCopy.append(el('span', 'km-guion'), el('h2', 'km-title', 'Menú'), accountEl);
    hero.append(heroCopy, img('menu-templo.png', 'km-templo'));
    km.append(hero);

    const section = (title, cls) => { km.append(el('h3', 'km-sec', title)); const box = el('div', cls); km.append(box); return box; };
    const grid2 = section('Negocio', 'km-grid2');
    const admin = section('Administración', 'km-admin');
    const grid3 = section('Herramientas', 'km-grid3');
    slots = {};
    for (const n of NEGOCIO) { const s = el('div', 'km-slot'); grid2.append(s); slots[n] = s; }
    slots['Vendedores y solicitudes'] = admin;
    for (const n of HERRAMIENTAS) { const s = el('div', 'km-slot'); grid3.append(s); slots[n] = s; }
    extraBox = el('div', 'km-extra'); km.append(extraBox);

    if (!items.some(i => label(i) === 'Mi teléfono')) {
      const tel = el('button', 'km-item'); tel.type = 'button';
      tel.append(img(ICONS['Mi teléfono'], 'km-ico'), el('span', '', 'Mi teléfono'));
      tel.dataset.km = 'Mi teléfono'; tel.dataset.kmNew = '1';
      tel.onclick = () => window.KeloPhone?.open('phone');
      slots['Mi teléfono'].append(tel);
    }
    for (const item of items) place(item);
    overlay.append(km);
    document.body.append(overlay);
    document.body.classList.add('km-on');
    more.style.setProperty('display', 'none', 'important');
    syncTexts(); watchLate();
  }

  function restore() {
    if (!overlay) return;
    for (const { node, parent, next } of original) parent.insertBefore(node, next);
    overlay.remove(); overlay = null; slots = {}; extraBox = null;
    document.body.classList.remove('km-on', 'km-open');
    more.style.removeProperty('display');
  }

  let lastAcc = '';
  function syncTexts() {
    const acc = document.getElementById('ibAccountName')?.textContent?.trim();
    const accTxt = acc && /diamond/i.test(acc) ? acc : 'Kelo Diamonds';
    if (accountEl && accTxt !== lastAcc) {
      lastAcc = accTxt; accountEl.innerHTML = '';
      accountEl.append(document.createTextNode(accTxt), el('span', 'km-chev', '⌄'));
    }
  }
  function closeMenu() { if (toggle.getAttribute('aria-expanded') === 'true') toggle.click(); }

  let watching = false;
  function watchLate() {
    if (watching) return; watching = true;
    new MutationObserver(() => {
      if (!overlay) return;
      for (const item of collect()) if (!item.dataset.km && !FUERA.includes(label(item))) {
        original.push({ node: item, parent: item.parentNode, next: item.nextSibling });
        place(item);
      }
      syncTexts();
    }).observe(more, { childList: true, subtree: true });
  }

  function syncOpen() {
    const open = toggle.getAttribute('aria-expanded') === 'true' && mq.matches;
    if (open) { build(); syncTexts(); }
    if (overlay) overlay.hidden = !open;
    document.body.classList.toggle('km-open', open);
  }
  new MutationObserver(syncOpen).observe(toggle, { attributes: true, attributeFilter: ['aria-expanded'] });
  mq.addEventListener('change', () => { if (!mq.matches) restore(); syncOpen(); });
  if (mq.matches) build();
  syncOpen();
})();
