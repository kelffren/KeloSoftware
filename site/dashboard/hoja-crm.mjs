/**
 * Hoja desplegable de Reservar / Vender (orden del fundador 2026-12-12):
 * mismo comportamiento que Contabilidad — se despliega como hoja sobre
 * Inicio (sube desde abajo, ✕ o tocar fuera cierra) sin salir de Inicio.
 *
 * No duplica la pantalla de Ventas: mueve el #crmView real dentro de la
 * hoja y lo devuelve a su sitio al cerrar, así reservas, clientes y
 * agenda siguen siendo el flujo de siempre (commercial.js), con su
 * estado intacto. La hoja vive dentro de #workspace para conservar los
 * estilos `#workspace #crmView …` y las variables --work-*.
 * Visual: reutiliza las clases rd-* de Contabilidad
 * (site/cobros/registro-diario.css, ya cargada en index.html).
 */
let root = null, placeholder = null, closeTimer = 0;

// Cada hoja abre en SU trabajo (2026-12-16: las tres enseñaban los
// mismos bloques genéricos y el contenido quedaba enterrado).
const MODOS = {
  reservar: ['Reservar', 'Elige el cliente y guarda la reserva'],
  vender: ['Vender', 'Clientes, reservas y agenda comercial'],
  agenda: ['Agenda', 'Tus citas y entregas'],
};

function estilos() {
  if (document.getElementById('hojaCrmModos')) return;
  const css = document.createElement('style');
  css.id = 'hojaCrmModos';
  css.textContent = `
  .hoja-crm #crmView > .line{display:none!important}
  .hoja-crm #crmView > p.kc-subtitle:not(#crmHint){display:none!important}
  .hoja-crm .rd-scroll{padding-bottom:calc(20px + env(safe-area-inset-bottom))}
  .hoja-crm[data-modo="reservar"] .kc-actions,
  .hoja-crm[data-modo="reservar"] .kc-filters{display:none!important}
  .hoja-crm[data-modo="agenda"] .kc-filters,
  .hoja-crm[data-modo="agenda"] #crmAgenda,
  .hoja-crm[data-modo="agenda"] #crmAlerts{display:none!important}
  .hoja-crm[data-modo="vender"] #availableChats,
  .hoja-crm[data-modo="vender"] #activeChats,
  .hoja-crm[data-modo="vender"] #crmAlerts{display:none!important}
  .hoja-crm .kc-actions{margin:4px 0 12px}
  .hoja-crm .kc-filters{margin:0 0 12px}
  .hoja-crm #crmHint{margin:4px 0 12px;font-weight:600}
  .hoja-crm .crm-layout{grid-template-columns:1fr;margin:0}
  .hoja-crm .crm-layout aside{max-height:none;overflow:visible}
  .hoja-crm #crmQueueTitle{margin:14px 2px 8px;font-size:17px}
  .hoja-crm #crmSearch{width:100%;box-sizing:border-box;min-height:48px;
    padding:12px 14px;border:1px solid #d8cbb0;border-radius:14px;
    background:#fff;font:inherit;font-size:16px}`;
  document.head.append(css);
}

function build() {
  estilos();
  root = document.createElement('div');
  root.className = 'rd-overlay hoja-crm';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.innerHTML = `<div class="rd-sheet"><div class="rd-head">
    <div><h2 class="hoja-titulo"></h2><p class="hoja-sub"></p></div>
    <button type="button" class="rd-close" aria-label="Cerrar">✕</button></div>
    <div class="rd-scroll hoja-cuerpo"></div></div>`;
  root.querySelector('.rd-close').onclick = closeHojaCrm;
  root.addEventListener('click', ev => { if (ev.target === root) closeHojaCrm(); });
  document.addEventListener('keydown', ev => {
    if (ev.key === 'Escape' && root.classList.contains('open')) closeHojaCrm();
  });
  (document.getElementById('workspace') || document.body).append(root);
}

/** Despliega la hoja con la pantalla real de Ventas dentro. */
/** Cambia el modo de la hoja abierta (título, subtítulo y bloques). */
export function setModoHojaCrm(modo) {
  if (!root || !MODOS[modo]) return false;
  root.dataset.modo = modo;
  root.querySelector('.hoja-titulo').textContent = MODOS[modo][0];
  root.querySelector('.hoja-sub').textContent = MODOS[modo][1];
  root.setAttribute('aria-label', MODOS[modo][0]);
  const crmView = document.getElementById('crmView');
  if (crmView) crmView.dataset.modo = modo;
  return true;
}

export function openHojaCrm(titulo, subtitulo, modo) {
  const crmView = document.getElementById('crmView');
  if (!crmView) return false;
  if (!root) build();
  clearTimeout(closeTimer);
  const m = MODOS[modo] ? modo
    : Object.keys(MODOS).find(k => MODOS[k][0] === titulo) || 'vender';
  setModoHojaCrm(m);
  if (titulo && titulo !== MODOS[m][0]) {
    root.querySelector('.hoja-titulo').textContent = titulo;
    root.setAttribute('aria-label', titulo);
  }
  if (subtitulo) root.querySelector('.hoja-sub').textContent = subtitulo;
  if (crmView.parentElement !== root.querySelector('.hoja-cuerpo')) {
    placeholder = document.createComment('crmView');
    crmView.replaceWith(placeholder);
    root.querySelector('.hoja-cuerpo').append(crmView);
  }
  crmView.hidden = false;
  document.body.classList.add('rd-lock');
  root.querySelector('.hoja-cuerpo').scrollTop = 0;
  // Doble frame: la hoja nace abajo y sube, igual que Contabilidad.
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('open')));
  root.querySelector('.rd-close').focus({ preventScroll: true });
  return true;
}

/** Cierra la hoja y devuelve Ventas a su sitio, oculta como estaba. */
export function closeHojaCrm() {
  if (!root || !root.classList.contains('open')) return;
  root.classList.remove('open');
  document.body.classList.remove('rd-lock');
  const crmView = document.getElementById('crmView');
  clearTimeout(closeTimer);
  closeTimer = setTimeout(() => {
    if (crmView && placeholder && root.contains(crmView)) {
      crmView.hidden = true;
      delete crmView.dataset.modo;
      placeholder.replaceWith(crmView);
      placeholder = null;
    }
  }, 260);
}
