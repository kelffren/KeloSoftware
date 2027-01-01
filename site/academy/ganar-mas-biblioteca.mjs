// Biblioteca dentro de «Inglés para Ganar Más». Reutiliza el catálogo, el lector y el progreso
// de ./biblioteca/ y el catálogo compartido de KELO Library. No cambia ninguno de sus datos.
const V = 'biblioteca-1';
const url = (p) => new URL(p, import.meta.url).href;
const svg = (paths, size = 24) => '<svg viewBox="0 0 24 24" width="' + size + '" height="' + size + '" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths + '</svg>';
const LOCK = svg('<rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', 20);
const UNLOCK = svg('<rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 7.6-1.7"/>', 20);
const STAR = '<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>';
const BACK = svg('<path d="m15 18-6-6 6-6"/>', 20);

function node(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}
function button(cls, text, onClick, icon = '') {
  const b = node('button', cls);
  b.type = 'button';
  if (icon) b.insertAdjacentHTML('beforeend', icon);
  if (text) b.append(node('span', '', text));
  b.addEventListener('click', onClick);
  return b;
}
function loadCss(id, href) {
  const found = document.getElementById(id);
  if (found) return found.__ready || Promise.resolve();
  const link = node('link');
  link.id = id;
  link.rel = 'stylesheet';
  link.href = href;
  link.__ready = new Promise((resolve, reject) => {
    link.onload = resolve;
    link.onerror = () => { link.remove(); reject(new Error('No se pudo cargar el estilo')); };
  });
  document.head.append(link);
  return link.__ready;
}
export function loadLibraryCss() {
  return loadCss('gm-biblioteca-css', url('./ganar-mas-biblioteca.css?v=' + V));
}

let corePromise;
function loadCore() {
  if (window.KELO_LIB) return Promise.resolve(window.KELO_LIB);
  corePromise ||= new Promise((resolve, reject) => {
    const s = node('script');
    s.src = url('./biblioteca/biblioteca-core.js?v=' + V);
    s.onload = () => window.KELO_LIB ? resolve(window.KELO_LIB) : reject(new Error('Biblioteca no disponible'));
    s.onerror = () => { s.remove(); reject(new Error('Biblioteca no disponible')); };
    document.head.append(s);
  }).catch((e) => { corePromise = null; throw e; });
  return corePromise;
}
async function json(href) {
  const r = await fetch(href, { cache: 'no-cache' });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}

// La Academia no tiene todavía un estado de suscripción $1/$30. Su único acceso de pago
// verificado es el pase ilimitado de study-clock.mjs, guardado y comprobado por el servidor.
export function studyAccess(state) {
  if (!state || typeof state !== 'object') return false;
  const now = Date.parse(state.now);
  return state.admin === true || Date.parse(state.until) > (Number.isFinite(now) ? now : Date.now());
}
export async function readCourseAccess() {
  try {
    const key = localStorage.getItem('kelo-study-device-v1');
    let token = '';
    try { token = sessionStorage.getItem('kelo.office.access') || ''; } catch {}
    if (!key) return { access: false, remaining: 0 };
    const { rpc } = await import('../core/study-time.mjs');
    const state = await rpc('status', { key }, token);
    const now = Date.parse(state?.now);
    const remaining = Date.parse(state?.until) - (Number.isFinite(now) ? now : Date.now());
    return { access: studyAccess(state), remaining: state?.admin === true ? Infinity : remaining };
  } catch {
    return { access: false, remaining: 0 };
  }
}

let checkoutCss;
function loadCheckoutCss() {
  checkoutCss ||= (async () => {
    const r = await fetch(url('./landing-engine/landing.css?v=' + V));
    if (!r.ok) throw new Error('No se pudo cargar la oferta');
    const text = await r.text();
    const parsed = new CSSStyleSheet();
    parsed.replaceSync(text);
    const root = [...parsed.cssRules].find((rule) => rule.selectorText === ':root');
    const keep = (rule) => {
      if (rule.selectorText) {
        const selectors = rule.selectorText.split(',').map((s) => s.trim());
        if (!selectors.every((s) => /^\.lx-(sheet|btn|icon-btn|summary|fine|sub|eyebrow)\b/.test(s))) return '';
        return selectors.map((s) => 'body .gmb-offer-root' + (s.startsWith('.lx-sheet ') ? ' ' + s.split(' ').slice(1).join(' ') : (s === '.lx-sheet' || s.startsWith('.lx-sheet.') || s.startsWith('.lx-sheet:')) ? s.slice('.lx-sheet'.length) : ' ' + s)).join(',') ;
      }
      return '';
    };
    // Reutiliza solo las reglas del checkout; las reglas globales de la landing no afectan al curso.
    const extract = (rules) => {
      let out = '';
      for (const rule of rules) {
        if (rule.cssRules && rule.conditionText != null) {
          const inner = extract(rule.cssRules);
          if (inner) out += '@media ' + rule.conditionText + '{' + inner + '}';
        } else if (keep(rule)) {
          out += keep(rule) + '{' + rule.style.cssText + '}';
        }
      }
      return out;
    };
    const style = node('style');
    style.id = 'gmb-checkout-style';
    style.textContent = (root ? 'body .gmb-offer-root{' + root.style.cssText + '}' : '') + extract(parsed.cssRules);
    document.head.append(style);
    // Las reglas KELO del curso deben quedar después de las originales.
    const own = document.getElementById('gm-biblioteca-css');
    if (own) document.head.append(own);
  })().catch((e) => { checkoutCss = null; throw e; });
  return checkoutCss;
}

const SCENE = '<svg class="gmb-scene-art" viewBox="0 0 680 180" preserveAspectRatio="xMidYMax slice" aria-hidden="true">' +
  
  '<g fill="none" stroke="#b8d4b4" stroke-width="3"><path d="M386 150V66a48 48 0 0 1 96 0v84M386 66h96M434 18v132M510 154V82a34 34 0 0 1 68 0v72M510 82h68M544 48v106"/></g>' +
  '<g stroke="#174c39" stroke-width="2" stroke-linejoin="round" opacity=".92">' +
  '<path d="M300 92h20v58h-20z" fill="#f6c453"/><path d="M323 76h24v74h-24z" fill="#e8794f"/>' +
  '<path d="M350 98h17v52h-17z" fill="#5e9c82"/><path d="m371 88 17-4 13 62-17 4z" fill="#f3ebdd"/></g>' +
  '<path d="M286 152h132" stroke="#a87548" stroke-width="8" stroke-linecap="round"/>' +
  '<path d="M650 12v18M641 21h18M245 32v12M239 38h12" stroke="#d9a928" stroke-width="3" stroke-linecap="round"/>' +
  '</svg>';

export async function mountLibrary(panel) {
  if (panel.__library) return panel.__library.refresh();
  let controller;
  const promise = (async () => {
    panel.replaceChildren(node('p', 'gmb-status', 'Abriendo la biblioteca…'));
    const [L, catalog] = await Promise.all([
      loadCore(),
      json(url('../kelobiblioteca/catalog.json?v=' + V)),
      loadLibraryCss(),
    ]);
    const products = Array.isArray(catalog.products) ? catalog.products : [];
    const catalogUrl = url('../kelobiblioteca/catalog.json');
    const isFree = (p) => String(p.access || '').toLowerCase() === 'gratis';
    const premium = products.filter((p) => !isFree(p));
    let access = false;
    let expiry = 0;
    let expiryTimer = 0;
    let checkId = 0;
    let offerBusy = false;
    let checkout = null;

    const home = node('div', 'gmb-home');
    const reader = node('div', 'gmb-reader');
    reader.hidden = true;

    const scene = node('header', 'gmb-scene');
    scene.insertAdjacentHTML('beforeend', SCENE);
    const copy = node('div', 'gmb-scene-copy');
    copy.append(node('p', 'gmb-kicker', 'KELO ACADEMY'), node('h2', 'gmb-title', 'Biblioteca'), node('p', 'gmb-lead', 'Lee en inglés a tu ritmo'));
    const mascot = node('div', 'gmb-mascot');
    scene.append(copy, mascot);

    const paidSection = node('section', 'gmb-section gmb-premium');
    const paidHead = node('div', 'gmb-section-head');
    paidHead.append(node('h3', '', 'Incluido con tu curso'));
    const paidRows = node('div', 'gmb-paid-rows');
    paidSection.append(paidHead, paidRows);

    const freeSection = node('section', 'gmb-section gmb-free');
    const freeHead = node('div', 'gmb-section-head');
    freeHead.append(node('h3', '', 'Libros gratis'));
    const shelf = node('div', 'gmb-shelf');
    freeSection.append(freeHead, shelf);
    home.append(scene, paidSection, freeSection);
    panel.replaceChildren(home, reader);

    const toTop = () => {
      document.querySelector('#scroll')?.scrollTo(0, 0);
      window.scrollTo(0, 0);
    };

    function fitReader() {
      const frame = reader.querySelector('iframe');
      if (!frame || reader.hidden || panel.hidden) return;
      const top = frame.getBoundingClientRect().top;
      const dock = panel.closest('.gm-juego')?.querySelector('.gmj-tabbar') || document.querySelector('.gmj-tabbar');
      const bottom = dock && dock.getClientRects().length ? dock.getBoundingClientRect().top : innerHeight;
      frame.style.height = Math.max(240, Math.floor(bottom - top - 8)) + 'px';
    }

    function closeReader() {
      const wasOpen = !reader.hidden;
      reader.replaceChildren();
      reader.hidden = true;
      home.hidden = false;
      if (wasOpen) { updateProgress(); toTop(); }
    }

    function openReader(src, title) {
      reader.replaceChildren();
      const head = node('div', 'gmb-reader-head');
      const back = button('gmb-back', 'Volver', closeReader, BACK);
      head.append(back, node('strong', 'gmb-reader-title', title));
      const frame = node('iframe', 'gmb-frame');
      frame.title = title;
      frame.addEventListener('load', () => {
        try {
          const d = frame.contentDocument;
          if (!d) return;
          const innerBack = d.querySelector('a.ibtn[href="index.html"]');
          if (innerBack) innerBack.addEventListener('click', (e) => { e.preventDefault(); closeReader(); });
          const innerBar = d.getElementById('topbar');
          // El curso ya muestra la vuelta; se evita duplicarla dentro del lector.
          if (innerBar) head.querySelector('.gmb-reader-title').hidden = true;
          if (!d.getElementById('gmb-embedded-style')) {
            const embedded = d.createElement('style');
            embedded.id = 'gmb-embedded-style';
            embedded.textContent = 'a.ibtn[href="index.html"], .ks-bar, #screen-home > .brand { display: none !important; } #screen-home { padding-top: 16px !important; }';
            d.head.append(embedded);
          }
          fitReader();
          d.defaultView.dispatchEvent(new Event('resize'));
        } catch { /* el lector conserva su propia navegación */ }
      });
      frame.src = src;
      reader.append(head, frame);
      home.hidden = true;
      reader.hidden = false;
      toTop();
      fitReader();
      requestAnimationFrame(fitReader);
      back.focus({ preventScroll: true });
    }

    const progressNodes = new Map();
    function updateProgress() {
      for (const b of L.BOOKS) {
        const p = L.getProgress(b.id);
        const n = progressNodes.get(b.id);
        if (!n) continue;
        if (p && p.total) {
          const done = p.page >= p.total;
          n.meta.textContent = done ? 'Terminado' : 'Página ' + p.page + ' de ' + p.total;
          n.action.textContent = done ? 'Releer' : 'Continuar';
        } else {
          n.meta.textContent = b.pages + ' páginas';
          n.action.textContent = 'Leer';
        }
      }
    }

    for (const b of L.BOOKS) {
      const p = products.find((item) => item.id === b.slug);
      if (p && !isFree(p)) continue;
      const item = node('article', 'gmb-book');
      item.dataset.book = b.id;
      const open = () => openReader(url('./biblioteca/lector.html?libro=' + encodeURIComponent(b.id)), b.title);
      const cover = button('gmb-cover', '', open);
      cover.setAttribute('aria-label', 'Leer «' + b.title + '»');
      const img = node('img');
      img.src = url('./biblioteca/' + b.img);
      img.alt = '';
      img.loading = 'lazy';
      cover.append(img);
      const heading = node('div', 'gmb-book-head');
      const title = node('h4', '', b.title);
      const fav = button('gmb-fav', '', () => {
        L.toggleFavorite(b.id);
        syncFav();
      }, svg(STAR, 22));
      const syncFav = () => {
        const on = L.isFavorite(b.id);
        fav.setAttribute('aria-pressed', String(on));
        fav.setAttribute('aria-label', (on ? 'Quitar de favoritos: ' : 'Añadir a favoritos: ') + b.title);
      };
      syncFav();
      heading.append(title, fav);
      const info = node('div', 'gmb-book-info');
      const meta = node('p', 'gmb-meta');
      const action = button('gmb-btn gmb-btn--green', 'Leer', open);
      action.setAttribute('aria-label', 'Leer «' + b.title + '»');
      info.append(meta, action);
      item.append(cover, heading, info);
      shelf.append(item);
      progressNodes.set(b.id, { meta, action: action.firstElementChild });
    }
    // Si el catálogo compartido añade un libro gratis sin lector propio, se conserva su enlace.
    for (const p of products.filter(isFree)) {
      if (L.BOOKS.some((b) => b.slug === p.id)) continue;
      const item = node('article', 'gmb-book');
      const open = () => openReader(new URL(p.url, catalogUrl).href, p.title);
      item.append(node('h4', '', p.title), button('gmb-btn gmb-btn--green', 'Leer', open));
      shelf.append(item);
    }

    async function refreshAccess() {
      const id = ++checkId;
      const result = await readCourseAccess();
      if (id !== checkId) return access;
      access = result.access;
      expiry = access ? Date.now() + result.remaining : 0;
      clearTimeout(expiryTimer);
      if (access && Number.isFinite(result.remaining) && result.remaining > 0) {
        expiryTimer = setTimeout(() => { access = false; reader.dataset.premium === 'true' && closeReader(); renderPaid(); }, Math.min(result.remaining + 50, 2147483000));
      }
      if (!access && !reader.hidden && reader.dataset.premium === 'true') closeReader();
      renderPaid();
      return access;
    }

    async function showOffer(trigger) {
      if (offerBusy) return;
      offerBusy = true;
      try {
        const [{ openCheckout }, product, model] = await Promise.all([
          import('./landing-engine/checkout.mjs'),
          json(url('./products/english/product.json')),
          import('./ganar-mas-model.mjs'),
          loadCheckoutCss(),
        ]);
        if (panel.hidden || !panel.isConnected) return;
        trigger?.focus({ preventScroll: true });
        checkout = openCheckout(product, { source: 'ganar-mas-biblioteca', checkoutUrl: model.checkoutTarget(model.CHECKOUT_URL) });
        checkout.panel.parentElement?.classList.add('gmb-offer-root');
        checkout.panel.addEventListener('click', (e) => {
          const a = e.target.closest('a');
          if (!a || a.getAttribute('href')?.startsWith('mailto:')) return;
          e.preventDefault();
          checkout?.close();
          panel.dispatchEvent(new CustomEvent('gmb-start-course', { bubbles: true }));
        });
      } catch {
        paidRows.querySelector('.gmb-error')?.remove();
        const err = node('p', 'gmb-error', 'No se pudo abrir la oferta. Inténtalo de nuevo.');
        err.setAttribute('role', 'alert');
        paidRows.append(err);
      } finally {
        offerBusy = false;
      }
    }

    function renderPaid() {
      paidRows.replaceChildren();
      panel.dataset.access = access ? 'unlocked' : 'locked';
      for (const p of premium) {
        const row = node('article', 'gmb-paid');
        row.dataset.product = p.id;
        const art = node('div', 'gmb-paid-art');
        if (p.cover) {
          const im = node('img'); im.src = new URL(p.cover, catalogUrl).href; im.alt = ''; art.append(im);
        } else {
          art.innerHTML = '<svg viewBox="0 0 64 76" aria-hidden="true"><path d="M10 12q0-6 7-6h36v60H17q-7 0-7 6z" fill="#174c39" stroke="#123d2e" stroke-width="2"/><path d="M17 66h36v6H17q-7 0-7-6" fill="#f3ebdd" stroke="#174c39" stroke-width="2"/><path d="m32 17 4.4 9 9.9 1.4-7.2 7 1.7 9.8L32 39.5l-8.8 4.7 1.7-9.8-7.2-7 9.9-1.4z" fill="#f6c453"/></svg>';
        }
        const text = node('div', 'gmb-paid-copy');
        const status = node('p', 'gmb-paid-status');
        status.innerHTML = access ? UNLOCK : LOCK;
        status.append(node('span', '', access ? 'Desbloqueado' : 'Premium'));
        text.append(status, node('h4', '', p.title));
        const act = button(access ? 'gmb-btn gmb-btn--green' : 'gmb-btn gmb-btn--locked', access ? 'Abrir' : '7 días por $1', async () => {
          if (!access) { await showOffer(act); return; }
          const ok = Date.now() < expiry || expiry === Infinity;
          if (!ok || !(await refreshAccess())) { await showOffer(act); return; }
          // KELO Academy: la serie interactiva existente de la propia Academia.
          const target = p.id === 'kelo-academy' ? url('./cinematic-english/') : new URL(p.url, catalogUrl).href;
          openReader(target, p.title);
          reader.dataset.premium = 'true';
        }, access ? '' : LOCK);
        act.setAttribute('aria-label', access ? 'Abrir «' + p.title + '»' : '«' + p.title + '» bloqueado. Ver oferta de 7 días por $1');
        row.append(art, text, act);
        paidRows.append(row);
      }
    }
    const originalClose = closeReader;
    reader.addEventListener('click', (e) => {
      if (e.target.closest('.gmb-back')) delete reader.dataset.premium;
    }, true);

    updateProgress();
    renderPaid();
    import('./kelffren-mascota.mjs?v=mascota-4b').then((m) => {
      m.ponerKelffren(mascot, { tamano: 'bust', estado: 'wave', etiqueta: 'Kelffren' });
    }).catch(() => {});

    const onResize = () => {
      if (!panel.isConnected) { window.removeEventListener('resize', onResize); clearTimeout(expiryTimer); return; }
      fitReader();
    };
    window.addEventListener('resize', onResize);
    controller = {
      async refresh() {
        updateProgress();
        await refreshAccess();
      },
      leave() {
        checkout?.close();
        checkout = null;
        if (!reader.hidden) { originalClose(); delete reader.dataset.premium; }
      },
    };
    panel.__library = controller;
    void refreshAccess();
    return controller;
  })();
  // Evita montajes duplicados mientras carga.
  panel.__loading = true;
  try { return await promise; }
  catch (e) {
    const retry = button('gmb-btn gmb-btn--green', 'Reintentar', () => mountLibrary(panel));
    panel.replaceChildren(node('p', 'gmb-status', 'No se pudo abrir la biblioteca.'), retry);
  } finally {
    panel.__loading = false;
  }
}
