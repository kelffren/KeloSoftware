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

function build() {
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
export function openHojaCrm(titulo, subtitulo) {
  const crmView = document.getElementById('crmView');
  if (!crmView) return false;
  if (!root) build();
  clearTimeout(closeTimer);
  root.querySelector('.hoja-titulo').textContent = titulo;
  root.querySelector('.hoja-sub').textContent = subtitulo || '';
  root.setAttribute('aria-label', titulo);
  if (crmView.parentElement !== root.querySelector('.hoja-cuerpo')) {
    placeholder = document.createComment('crmView');
    crmView.replaceWith(placeholder);
    root.querySelector('.hoja-cuerpo').append(crmView);
  }
  crmView.hidden = false;
  document.body.classList.add('rd-lock');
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
      placeholder.replaceWith(crmView);
      placeholder = null;
    }
  }, 260);
}
