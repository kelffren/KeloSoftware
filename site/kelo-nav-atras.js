// KELO Business OS — navegación sin callejones (orden del fundador
// 2026-12-13 11:14 ET): toda pantalla, pestaña, hoja, ventana y diálogo
// lleva «← Atrás» (a la pantalla anterior real, con pila de historial) y
// «⌂ Inicio» (al menú Inicio en un toque), y cada sección enlaza con las
// relacionadas («conecta todo con todo», guías incluidas).
//
// Capa aparte: NO toca el dock (bos-dock.*), ni handlers, ni rutas. Solo
// observa qué pantalla está visible y reutiliza los botones existentes
// ([data-view], [data-act], ✕ de hojas/ventanas, cierre de diálogos).
// En Inicio la barra no aparece (no estorba). Rollback: revertir el PR.
(() => {
  'use strict';
  if (window.__keloNavAtras) return;
  window.__keloNavAtras = true;

  const VIEWS = ['home', 'inbox', 'connect', 'contacts', 'overview', 'roadmap', 'admin'];
  const $ = id => document.getElementById(id);
  const visible = el => !!el && !el.hidden && el.getClientRects().length > 0;

  // ---------- estilos (propios, prefijo knav-) ----------
  const css = document.createElement('style');
  css.textContent = `
  .knav-bar{position:fixed;left:0;right:0;top:0;z-index:1300;
    display:flex;gap:8px;padding:calc(env(safe-area-inset-top,0px) + 8px) 12px 8px;
    background:linear-gradient(180deg,rgba(247,242,233,.97),rgba(247,242,233,.88));
    -webkit-backdrop-filter:blur(12px) saturate(150%);backdrop-filter:blur(12px) saturate(150%);
    font-family:Inter,-apple-system,BlinkMacSystemFont,"SF Pro Text",system-ui,sans-serif}
  /* Dentro de una hoja la barra vive en su cabecera, fuera del scroll:
     siempre visible, nunca flotando sobre el contenido (2026-12-16). */
  .rd-sheet > .knav-bar{position:static;padding:12px 16px 0;background:none;
    -webkit-backdrop-filter:none;backdrop-filter:none}
  .knav-bar[hidden]{display:none!important}
  .knav-btn{appearance:none;border:1px solid rgba(122,90,40,.35);cursor:pointer;
    min-height:44px;padding:10px 16px;border-radius:999px;font:600 15px/1 inherit;color:#3d2c14;
    background:rgba(250,246,238,.92);-webkit-backdrop-filter:blur(12px) saturate(150%);backdrop-filter:blur(12px) saturate(150%);
    box-shadow:0 6px 18px rgba(60,45,20,.18),inset 0 1px 0 #fff}
  .knav-btn:active{transform:scale(.96)}
  .knav-btn:focus-visible{outline:3px solid #7a2b3a;outline-offset:2px}
  #workspace .knav-pad,.rd-sheet.knav-pad{padding-top:64px!important}
  #kmOverlay.knav-pad{padding-top:76px!important}
  .knav-inbar{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 12px;
    position:sticky;top:0;z-index:5;padding:6px 0;
    background:rgba(250,246,238,.95)}
  .knav-inbar .knav-btn{min-height:40px;padding:8px 14px;font-size:14px}
  .kp-head .knav-btn{min-height:34px;padding:6px 10px;font-size:13px;margin-right:6px;flex:none}
  .knav-links{margin:22px 4px 96px;padding:16px;border-radius:18px;
    border:1px solid rgba(122,90,40,.28);background:rgba(250,246,238,.75);
    font-family:Inter,-apple-system,system-ui,sans-serif;color:#3d2c14}
  .knav-links h3{margin:0 0 4px;font-size:15px}
  .knav-links p{margin:0 0 12px;font-size:13px;opacity:.75}
  .knav-chips{display:flex;flex-wrap:wrap;gap:8px}
  .knav-chip{appearance:none;cursor:pointer;min-height:44px;padding:10px 15px;border-radius:999px;
    border:1px solid rgba(122,90,40,.4);background:#fffdf8;color:#3d2c14;font:600 14px/1 inherit;
    box-shadow:0 3px 10px rgba(60,45,20,.10)}
  .knav-chip:active{transform:scale(.96)}
  .rd-sheet .knav-links{margin:18px 0 calc(10px + env(safe-area-inset-bottom,0px));padding:12px 14px}
  .rd-sheet .knav-links p{display:none}`;
  document.head.append(css);

  // ---------- barra flotante ----------
  const bar = document.createElement('nav');
  bar.className = 'knav-bar';
  bar.setAttribute('aria-label', 'Volver atrás o ir al menú Inicio');
  bar.hidden = true;
  const mkBtn = (text, fn) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'knav-btn'; b.textContent = text;
    b.addEventListener('click', fn); return b;
  };
  bar.append(mkBtn('← Atrás', () => goBack()), mkBtn('⌂ Inicio', () => goHome()));
  document.body.append(bar);

  // ---------- destinos (handlers existentes, sin rutas nuevas) ----------
  const clickView = v => document.querySelector(`[data-view="${v}"]`)?.click();
  const clickAct = a => document.querySelector(`.kdash [data-act="${a}"]`)?.click();
  const DEST = {
    whatsapp: ['💬 WhatsApp', () => clickView('inbox')],
    equipo: ['👥 Equipo', () => clickView('connect')],
    contactos: ['📇 Contactos', () => clickView('contacts')],
    metricas: ['📊 Métricas', () => clickView('overview')],
    operaciones: ['🧭 Operaciones', () => clickView('roadmap')],
    vender: ['🛍️ Vender', () => clickAct('vender')],
    agenda: ['🗓️ Agenda', () => clickAct('agenda')],
    contabilidad: ['🧮 Contabilidad', () => clickAct('cobrar')],
    guias: ['📚 Guías y recursos', () => { location.href = './recursos/'; }],
    inversiones: ['📈 Inversiones', () => { location.href = './investments/'; }],
    academia: ['🎓 Academia', () => window.KeloPhone?.open('academy')],
    telefono: ['📱 Mi teléfono', () => window.KeloPhone?.open('phone')],
    menu: ['☰ Menú', () => $('workspaceMenu')?.click()],
  };
  // Enlaces cruzados por pantalla: todo conectado con todo.
  const LINKS = {
    inbox: ['vender', 'contactos', 'equipo', 'guias'],
    connect: ['whatsapp', 'contactos', 'metricas', 'guias'],
    contacts: ['whatsapp', 'vender', 'equipo', 'guias'],
    overview: ['operaciones', 'contabilidad', 'inversiones', 'guias'],
    roadmap: ['metricas', 'vender', 'agenda', 'guias'],
    admin: ['equipo', 'whatsapp', 'contactos', 'guias'],
    sheetCrm: ['whatsapp', 'contabilidad', 'contactos', 'guias'],
    sheetCobros: ['vender', 'metricas', 'guias', 'menu'],
  };

  function linksCard(keys, beforeGo) {
    const card = document.createElement('section');
    card.className = 'knav-links';
    card.innerHTML = '<h3>Sigue por aquí</h3><p>Todo conectado: salta a la sección relacionada sin perderte. Arriba siempre tienes ← Atrás y ⌂ Inicio.</p>';
    const chips = document.createElement('div'); chips.className = 'knav-chips';
    for (const k of keys) {
      if (!DEST[k]) continue;
      const c = document.createElement('button');
      c.type = 'button'; c.className = 'knav-chip'; c.textContent = DEST[k][0];
      c.addEventListener('click', () => { if (beforeGo) beforeGo(); DEST[k][1](); });
      chips.append(c);
    }
    card.append(chips);
    return card;
  }

  // Tarjeta de enlaces al final de cada vista (menos Inicio, que ya es el menú).
  for (const v of VIEWS) {
    if (v === 'home' || !LINKS[v]) continue;
    const view = $(v + 'View');
    if (view && !view.querySelector(':scope > .knav-links')) view.append(linksCard(LINKS[v]));
  }

  // ---------- qué pantalla se ve ahora ----------
  const openDialog = () => [...document.querySelectorAll('dialog[open]')].pop() || null;
  const openKp = () => [...document.querySelectorAll('.kp-win')].filter(visible)
    .sort((a, b) => (Number(b.style.zIndex) || 0) - (Number(a.style.zIndex) || 0))[0] || null;
  const openSheet = () => document.querySelector('.rd-overlay.open');
  const menuOpen = () => visible($('kmOverlay')) ||
    $('workspaceMenu')?.getAttribute('aria-expanded') === 'true';
  const cuentaOpen = () => visible($('homeAccount')) &&
    $('homeAvatar')?.getAttribute('aria-expanded') === 'true';
  const currentView = () => VIEWS.find(v => { const el = $(v + 'View'); return el && !el.hidden; }) || null;

  function screen() {
    const dlg = openDialog();
    if (dlg) return { key: 'dialog:' + (dlg.id || dlg.getAttribute('aria-label') || dlg.className), kind: 'dialog', el: dlg };
    const kp = openKp();
    if (kp) return { key: 'kp:' + (kp.getAttribute('aria-label') || ''), kind: 'kp', el: kp };
    const sheet = openSheet();
    if (sheet) return { key: 'sheet:' + (sheet.getAttribute('aria-label') || sheet.querySelector('.hoja-titulo')?.textContent || ''), kind: 'sheet', el: sheet };
    if (menuOpen()) return { key: 'menu', kind: 'menu', el: $('kmOverlay') };
    if (cuentaOpen()) return { key: 'cuenta', kind: 'cuenta', el: null };
    const v = currentView();
    if (!v) return { key: 'fuera', kind: 'fuera', el: null }; // login u otra cosa: no estorbar
    if (v === 'inbox' && $('inboxView').classList.contains('ib-open'))
      return { key: 'inbox-hilo', kind: 'hilo', el: $('inboxView') };
    return { key: 'view:' + v, kind: 'view', view: v, el: $(v + 'View') };
  }

  // ---------- pila de historial ----------
  let stack = [];
  let current = screen().key;
  let suppressUntil = 0;
  const suppress = () => { suppressUntil = Date.now() + 700; };

  function closeTop(s) {
    if (s.kind === 'dialog') { try { s.el.close(); } catch { s.el.removeAttribute('open'); } return true; }
    if (s.kind === 'kp') {
      const x = [...s.el.querySelectorAll('.kp-head button')].find(b => b.textContent.trim() === '×');
      if (x) { x.click(); return true; } s.el.hidden = true; return true;
    }
    if (s.kind === 'sheet') { s.el.querySelector('.rd-close')?.click(); return true; }
    if (s.kind === 'menu') { $('workspaceMenu')?.click(); return true; }
    if (s.kind === 'cuenta') { $('homeAvatar')?.click(); return true; }
    if (s.kind === 'hilo') { $('ibBack')?.click(); return true; }
    return false;
  }

  function goBack() {
    suppress();
    const s = screen();
    if (closeTop(s)) { stack = stack.filter(k => k !== s.key); return; }
    // Vista: volver a la anterior real de la pila.
    while (stack.length) {
      const prev = stack.pop();
      if (prev === s.key) continue;
      if (prev.startsWith('view:')) { clickView(prev.slice(5)); return; }
      if (prev === 'inbox-hilo') { clickView('inbox'); return; }
      // hojas/diálogos/ventanas ya cerrados no se reabren: se sigue bajando.
    }
    clickView('home');
  }

  function goHome() {
    suppress();
    for (let i = 0; i < 8; i++) { const s = screen(); if (!closeTop(s)) break; }
    stack = [];
    clickView('home');
    window.scrollTo?.(0, 0);
  }

  // ---------- botones dentro de diálogos y ventanas (la barra flotante
  // queda bajo su capa, así que van dentro, con las mismas etiquetas) ----------
  function injectInbar(host, prependTo) {
    if (!host || host.querySelector(':scope .knav-inbar, :scope .knav-btn')) return;
    const row = document.createElement('div');
    row.className = 'knav-inbar';
    row.append(mkBtn('← Atrás', () => goBack()), mkBtn('⌂ Inicio', () => goHome()));
    (prependTo || host).prepend(row);
  }
  function injectKp(win) {
    const head = win.querySelector('.kp-head');
    if (!head || head.querySelector('.knav-btn')) return;
    const home = mkBtn('⌂ Inicio', () => goHome());
    const back = mkBtn('← Atrás', () => goBack());
    head.prepend(home); head.prepend(back);
  }

  // Enlaces cruzados dentro de la hoja abierta (Vender/Agenda o Cobros).
  function sheetLinks(sheet) {
    const inner = sheet.querySelector('.rd-scroll') || sheet.querySelector('.rd-sheet');
    if (!inner) return;
    const label = (sheet.getAttribute('aria-label') || '') +
      (sheet.querySelector('.hoja-titulo')?.textContent || '');
    const kind = /cobro|contabilidad|registro/i.test(label) ? 'sheetCobros' : 'sheetCrm';
    let card = inner.querySelector(':scope > .knav-links');
    if (card && card.dataset.kind === kind) return;
    card?.remove();
    card = linksCard(LINKS[kind], () => { suppress(); sheet.querySelector('.rd-close')?.click(); });
    card.dataset.kind = kind;
    inner.append(card);
  }

  // ---------- vigilancia: detectar cambios de pantalla ----------
  function check() {
    const ws = $('workspace');
    const s = screen();
    if (s.key !== current) {
      if (Date.now() > suppressUntil && current !== 'fuera' && s.key !== 'fuera')
        { if (stack[stack.length - 1] !== current) stack.push(current); stack = stack.slice(-30); }
      current = s.key;
    }
    if (s.kind === 'dialog') injectInbar(s.el);
    if (s.kind === 'kp') injectKp(s.el);
    if (s.kind === 'sheet') sheetLinks(s.el);

    const inWorkspace = ws && !ws.hidden;
    const showBar = inWorkspace && !['fuera', 'dialog', 'kp'].includes(s.kind) &&
      !(s.kind === 'view' && s.view === 'home');
    bar.hidden = !showBar;

    // En hoja: la barra va dentro, arriba del todo y fuera del scroll,
    // así «← Atrás» se ve siempre sin tapar ni flotar sobre el contenido.
    const sheetInner = s.kind === 'sheet' ? s.el.querySelector('.rd-sheet') : null;
    if (sheetInner) {
      if (bar.parentElement !== sheetInner) sheetInner.prepend(bar);
    } else if (bar.parentElement !== document.body) {
      document.body.append(bar);
    }

    // Hueco para que la barra fija nunca tape el contenido de la vista.
    document.querySelectorAll('.knav-pad').forEach(el => el.classList.remove('knav-pad'));
    if (showBar && s.kind !== 'sheet') {
      const target = s.kind === 'menu' ? s.el : s.el;
      target?.classList.add('knav-pad');
    }
  }

  new MutationObserver(() => requestAnimationFrame(check))
    .observe(document.body, { subtree: true, attributes: true, attributeFilter: ['hidden', 'class', 'open', 'aria-expanded'], childList: true });
  setInterval(check, 500);
  check();
})();
