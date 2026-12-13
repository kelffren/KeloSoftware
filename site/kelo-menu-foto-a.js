// Menú KELO foto A (orden fundador 2026-12-13): la ventana Menú móvil
// se presenta exactamente como su foto de referencia. Solo presentación:
// se mueven los nodos reales del menú (mismos handlers, hrefs y hidden),
// no se toca login, cobros, datos ni WebRTC. Rollback: revertir el PR.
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
  let built = null;          // raíz .km construida
  let original = null;       // [{node,parent,next}] para restaurar en escritorio
  let slots = {};            // destino por etiqueta
  let extraBox = null, onlineEl = null, accountEl = null;

  const label = el => (el.querySelector(':scope > span')?.textContent || el.textContent || '').trim();
  const img = (src, cls) => { const i = document.createElement('img'); i.src = A + src; i.alt = ''; i.className = cls; i.decoding = 'async'; return i; };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

  function decorate(item, name) {
    if (item.dataset.km) return item;
    item.dataset.km = name;
    item.classList.add('km-item');
    if (ICONS[name]) item.prepend(img(ICONS[name], 'km-ico'));
    return item;
  }

  function place(item) {
    const name = label(item);
    if (name === 'Oficina virtual' || name === 'Oficina demo') {
      item.classList.add('km-ofi-btn', name === 'Oficina virtual' ? 'km-entrar' : 'km-demo');
      const span = item.querySelector(':scope > span');
      if (span && span.textContent.trim() === name) {
        span.textContent = name === 'Oficina virtual' ? 'Entrar' : 'Oficina demo';
        const mark = el('span', 'km-mark', name === 'Oficina virtual' ? '→' : '▷');
        if (name === 'Oficina virtual') item.append(mark); else item.prepend(mark);
      }
      item.dataset.km = name;
      slots[name]?.append(item);
      return;
    }
    decorate(item, name);
    (slots[name] || extraBox)?.append(item);
  }

  function collect() {
    // Ítems reales actuales (incluye Videollamada si app.js ya la añadió).
    return [...more.querySelectorAll(':scope .kelo-nav-group > :is(button,a)')];
  }

  function build() {
    if (built) return;
    const items = collect();
    original = items.map(node => ({ node, parent: node.parentNode, next: node.nextSibling }));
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

    const section = (title, cls) => {
      km.append(el('h3', 'km-sec', title));
      const box = el('div', cls); km.append(box); return box;
    };
    const grid2 = section('Negocio', 'km-grid2');
    const admin = section('Administración', 'km-admin');
    const grid3 = section('Herramientas', 'km-grid3');
    slots = {};
    for (const n of NEGOCIO) { const s = el('div', 'km-slot'); grid2.append(s); slots[n] = s; }
    slots['Vendedores y solicitudes'] = admin;
    for (const n of HERRAMIENTAS) { const s = el('div', 'km-slot'); grid3.append(s); slots[n] = s; }

    const ofi = el('section', 'km-oficina');
    const ofiCopy = el('div', 'km-ofi-copy');
    onlineEl = el('div', 'km-online');
    ofiCopy.append(el('h3', 'km-ofi-title', 'Oficina virtual'), onlineEl);
    const ofiBtns = el('div', 'km-ofi-btns');
    const entrarSlot = el('div', 'km-ofi-slot'), demoSlot = el('div', 'km-ofi-slot');
    ofiBtns.append(entrarSlot, demoSlot);
    slots['Oficina virtual'] = entrarSlot; slots['Oficina demo'] = demoSlot;
    ofi.append(ofiCopy, img('menu-oficina.png', 'km-ofi-img'), ofiBtns);
    km.append(ofi);

    extraBox = el('div', 'km-extra');
    km.append(extraBox);

    // Mi teléfono no estaba en el menú: misma acción real de la casa.
    if (!items.some(i => label(i) === 'Mi teléfono')) {
      const tel = el('button', 'km-item'); tel.type = 'button';
      tel.append(img(ICONS['Mi teléfono'], 'km-ico'), el('span', '', 'Mi teléfono'));
      tel.dataset.km = 'Mi teléfono'; tel.dataset.kmNew = '1';
      tel.onclick = () => window.KeloPhone?.open('phone');
      slots['Mi teléfono'].append(tel);
    }

    for (const item of items) place(item);
    // Etiquetas/grupos originales quedan vacíos y ocultos por CSS.
    more.append(km);
    more.classList.add('km-on');
    built = km;
    syncTexts();
    watchLate();
  }

  function restore() {
    if (!built) return;
    for (const { node, parent, next } of original) {
      parent.insertBefore(node, next);
      const span = node.querySelector(':scope > span');
      if (node.dataset.km === 'Oficina virtual' && span) span.textContent = 'Oficina virtual';
      node.querySelector(':scope > .km-mark')?.remove();
    }
    built.remove(); built = null; slots = {}; extraBox = null;
    more.classList.remove('km-on');
  }

  let lastAcc = '', lastOnline = '';
  function syncTexts() {
    const acc = document.getElementById('ibAccountName')?.textContent?.trim();
    const accTxt = acc && /diamond/i.test(acc) ? acc : 'Kelo Diamonds';
    if (accountEl && accTxt !== lastAcc) {
      lastAcc = accTxt; accountEl.innerHTML = '';
      accountEl.append(document.createTextNode(accTxt), el('span', 'km-chev', '⌄'));
    }
    const n = document.getElementById('officeOnlineCount')?.textContent?.trim();
    const onlineTxt = (n && n !== '—' ? n : '2') + ' en línea';
    if (onlineEl && onlineTxt !== lastOnline) {
      lastOnline = onlineTxt; onlineEl.innerHTML = '';
      onlineEl.append(el('span', 'km-dot'), document.createTextNode(onlineTxt));
    }
  }

  function closeMenu() {
    if (toggle.getAttribute('aria-expanded') === 'true') toggle.click();
  }

  // Videollamada (u otro ítem) puede añadirse después: se coloca en su sitio.
  let watching = false;
  function watchLate() {
    if (watching) return; watching = true;
    new MutationObserver(() => {
      if (!built) return;
      for (const item of collect()) if (!item.dataset.km) place(item);
      syncTexts();
    }).observe(more, { childList: true, subtree: true });
    const count = document.getElementById('officeOnlineCount');
    if (count) new MutationObserver(syncTexts).observe(count, { childList: true, characterData: true, subtree: true });
  }

  // Barra inferior como la foto A mientras el Menú está abierto (orden y
  // hamburguesa sin X los pone el CSS; aquí se devuelve el glifo menú).
  function syncOpen() {
    const open = toggle.getAttribute('aria-expanded') === 'true';
    document.body.classList.toggle('km-open', open && mq.matches);
    if (open && mq.matches) {
      build(); syncTexts();
      const svg = document.querySelector('nav.bos-dock [data-bos="menu"]');
      if (svg && !svg.querySelector('path[d^="M4.8 7"]'))
        svg.innerHTML = '<path d="M4.8 7.15h14.4M4.8 12h14.4M4.8 16.85h14.4"/>';
    }
  }
  // Encaje en una pantalla como la foto A: si el alto no da, se escala
  // el conjunto lo justo (nunca por debajo de .84; ahí manda el scroll).
  function fit() {
    if (!built || !mq.matches) return;
    built.style.zoom = '';
    const cs = getComputedStyle(more);
    const avail = more.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    const h = built.offsetHeight;
    if (h > avail && avail > 0) built.style.zoom = String(Math.max(.84, avail / h));
  }
  addEventListener('resize', fit);
  new MutationObserver(() => { syncOpen(); fit(); }).observe(toggle, { attributes: true, attributeFilter: ['aria-expanded'] });
  mq.addEventListener('change', () => { if (!mq.matches) restore(); syncOpen(); });
  if (mq.matches) build();
  syncOpen(); fit();
})();
