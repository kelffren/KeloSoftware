// KELO RPG · ORDEN TOTAL (visual20): un solo patrón de volver atrás.
// Orden del fundador 2026-12-11: «hay cosas sin iconos, que no tienen botón
// de volver atrás, está todo desordenado». Sistema único:
//  - Cabecera pegajosa en toda pantalla que no sea la plaza: Volver pintado
//    (misma pieza, misma posición, siempre visible sin scroll), título claro
//    con icono pintado y botón Plaza como salida directa.
//  - Volver: ficha/detalle -> su lista; pantalla -> pantalla madre (o la
//    anterior real de la pila de navegación); madre -> plaza de Atenas.
//  - Hojas (avisos/misiones/crónicas/mapa/menú): mismo Volver pintado en la
//    cabecera de la hoja y cierre con X pintada. Sin callejones.
// Solo piel/navegación: reutiliza las pestañas del motor (data-tab), no toca
// mecánicas, datos ni contratos.

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// Título claro + icono pintado + pantalla madre de cada destino.
const SCREENS = {
  mochila: ['Mochila', 'Tu equipo y tus piezas', 'fiel/icono-mochila', 'personaje'],
  forja: ['Forja', 'Sube tus piezas de nivel', 'fiel/icono-forja', 'personaje'],
  tienda: ['Tienda', 'Piedras y tesoros', 'r8/ui/iconos/llave', 'personaje'],
  maestria: ['Aprender', 'Zona de Maestría · tus 721 palabras', 'fiel/icono-aprender', 'personaje'],
  tablero: ['Tablero de destino', 'El mapa de tus palabras', 'r7/ui/iconos/especial-rayo', 'maestria'],
  batalla: ['Batalla', 'Elige tu modo', 'fiel/icono-batalla', 'personaje'],
  jefes: ['Jefes', 'Un desafío por capítulo', 'fiel/icono-batalla', 'batalla'],
  equipo: ['Equipo', 'Mazmorras cooperativas', 'fiel/icono-clan', 'batalla'],
  mercado: ['Mercado', 'Compra y vende palabras', 'fiel/icono-mercado', 'personaje'],
  clan: ['Clan', 'Tu casa, reliquias y expediciones', 'fiel/icono-clan', 'personaje'],
  corona: ['Corona', 'Realeza KELO', 'r8/objetos/corona-5-puntas', 'personaje'],
  tops: ['Tops', 'Los mejores del reino', 'orden/icono-trofeo', 'personaje'],
  mundo: ['KELO World', 'Mapa, territorios y diplomacia', 'r7/ui/iconos/mapa', 'batalla'],
};
const NAMES = { personaje: 'la plaza', ...Object.fromEntries(
  Object.entries(SCREENS).map(([k, v]) => [k, v[0]])) };

const screen = $('#screen');
const stack = [];       // pila real de pantallas visitadas
let current = null;     // pestaña actual
let detail = false;     // ficha/detalle abierto dentro de la pantalla
let suppressPush = false;

const currentTab = () => $('.rpg-tabs button.on')?.dataset.tab
  || new URLSearchParams(location.search).get('tab') || 'personaje';
const hasProfile = () => !$('#tabs')?.hidden;
const goTab = (tab) => $(`.rpg-tabs [data-tab="${tab}"]`)?.click();

function headHtml(tab) {
  const [title, sub, art, mother] = SCREENS[tab];
  return `<button type="button" class="ko-back" aria-label="Volver a ${NAMES[mother] || 'la plaza'}">
      <img src="./assets/orden/icono-volver.webp" alt=""><span>Volver</span></button>
    <span class="ko-title"><img src="./assets/${art}.webp" alt="">
      <span><b>${title}</b><small>${sub}</small></span></span>
    <button type="button" class="ko-plaza" aria-label="Ir a la plaza de Atenas">
      <img src="./assets/fiel/icono-templo.webp" alt=""><span>Plaza</span></button>`;
}

function paintHead() {
  if (!screen) return;
  const tab = currentTab();
  const creating = document.body.classList.contains('k-crear') || !hasProfile();
  // Registro fiel (visual21): sin barra de orden; la placa KELO RPG es el
  // título y la escena lleva su Volver pintado a Time Rush.
  const show = !creating && tab !== 'personaje' && SCREENS[tab];
  document.body.classList.toggle('ko-on', Boolean(show));
  let head = screen.querySelector(':scope > .ko-head');
  if (!show) { head?.remove(); return; }
  if (!head) {
    head = document.createElement('div');
    head.className = 'ko-head';
    screen.prepend(head);
  }
  const key = creating ? 'crear' : tab;
  if (head.dataset.key !== key) {
    head.dataset.key = key;
    head.innerHTML = creating
      ? `<a class="ko-back" href="../academy/time-rush/" aria-label="Volver a Time Rush">
           <img src="./assets/orden/icono-volver.webp" alt=""><span>Volver</span></a>
         <span class="ko-title"><img src="./assets/fiel/icono-templo.webp" alt="">
           <span><b>Crear personaje</b><small>Atenas te espera, héroe</small></span></span>`
      : headHtml(tab);
    head.querySelector('.ko-back')?.addEventListener('click', goBack);
    head.querySelector('.ko-plaza')?.addEventListener('click', () => {
      stack.length = 0; detail = false; goTab('personaje');
    });
  } else if (screen.firstElementChild !== head) {
    screen.prepend(head);
  }
}

function goBack() {
  // 1) Hoja abierta: volver = cerrarla y quedarse donde estabas.
  const sheet = $('.k-game-sheet-back, .k-sheet-back');
  if (sheet) { sheet.remove(); return; }
  const tab = currentTab();
  // 2) Ficha/detalle dentro de la pantalla: volver a su lista.
  if (detail) { detail = false; suppressPush = true; goTab(tab); return; }
  // 3) Pantalla anterior real, o su madre, o la plaza.
  let target = null;
  while (stack.length) { const t = stack.pop(); if (t !== tab) { target = t; break; } }
  if (!target) target = SCREENS[tab]?.[3] || 'personaje';
  suppressPush = true;
  goTab(target);
}

// Pila de navegación + detección de fichas/detalles abiertos.
window.addEventListener('kelo:screen', (e) => {
  const tab = e.detail?.tab || currentTab();
  if (current && tab !== current && !suppressPush) stack.push(current);
  if (tab !== current) detail = false;
  suppressPush = false;
  current = tab;
  requestAnimationFrame(paintHead);
});
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-open],[data-word],[data-rank],[data-territory],'
    + '[data-act="start"],[data-action="boss-start"],.f2-boss-card button')) detail = true;
  // Hojas: mismo Volver pintado + X pintada, en cuanto aparecen.
  requestAnimationFrame(polishSheets);
}, true);

// Hojas del juego: cabecera con Volver (izquierda) y cerrar pintado (derecha);
// fuera salidas duplicadas que sacan del juego desde dentro de una hoja.
function polishSheets() {
  $$('.k-game-sheet, .k-sheet').forEach((sheet) => {
    const head = sheet.querySelector('.k-sheet-head') || sheet.querySelector('h2')?.parentElement;
    const close = sheet.querySelector('.k-sheet-close');
    if (close && !close.dataset.ko) {
      close.dataset.ko = '1';
      close.innerHTML = '<img src="./assets/orden/icono-cerrar.webp" alt="">';
      close.setAttribute('aria-label', 'Cerrar y volver');
    }
    if (head && !head.querySelector('.ko-sheet-back')) {
      const back = document.createElement('button');
      back.type = 'button';
      back.className = 'ko-sheet-back';
      back.setAttribute('aria-label', 'Volver atrás');
      back.innerHTML = '<img src="./assets/orden/icono-volver.webp" alt="">';
      back.addEventListener('click', () => {
        sheet.closest('.k-game-sheet-back, .k-sheet-back')?.remove();
      });
      head.prepend(back);
    }
    sheet.querySelectorAll('.k-sheet-back-link').forEach((a) => a.remove());
  });
}

// La pantalla se repinta por dentro: la cabecera se repone sola, sin tocar
// el motor. Observador acotado a hijos directos de #screen.
if (screen) {
  new MutationObserver(() => { paintHead(); polishSheets(); })
    .observe(screen, { childList: true });
  new MutationObserver(polishSheets).observe(document.body, { childList: true });
}
paintHead();
window.__keloOrden = { goBack, stack: () => [...stack] };
