// KELO Library · Cliente de entrega inmediata (workflow: link → landing → libro)
//
// GUÍA RÁPIDA
// -----------
// Se carga en la landing (site/kelobiblioteca/index.html) y se encarga de TODO
// el formulario: el handler viejo de captación se retira (ver diff en el PR).
//   · ?libro=slug      elige cuál de los 3 libros pide el formulario.
//   · ?entrega=TOKEN   enlace del correo: tarjeta de descarga directa.
//   · Submit → libro en pantalla AL INSTANTE; POST Render /library-api/lead
//     va en segundo plano (registro + correo), sin hacer esperar a nadie.
//   · ?entrega=TOKEN se abre en local (el payload dice el libro) y la
//     descarga pasa por descargar.html (estática, beacon a Edge Function).
//   Orden fundador 2026-12-13: ningún clic visible espera a Render dormido.
// Principio: el libro llega siempre en la misma pantalla. Nada de fingir correos:
// el estado del correo se dice tal cual (enviado / se activa pronto / falló).
//
// Autocontenido: estilos propios con prefijo .ent- y variables CSS del
// sistema editorial del fundador (2026-12-11): fondo cálido #F8F7F4, verde
// institucional #174C39 usado con estrategia, serif editorial (Cormorant
// Garamond, ya cargada por la landing) + Inter. Sin neón ni brillos: la
// calma y la claridad son el diseño, con dos únicos movimientos en bucle
// ordenados por el fundador (respiración en pendiente, latido en
// disponible, nunca a la vez). iPhone primero.
// HONESTIDAD: no hay verificación de membresía de WhatsApp. El desbloqueo
// real es tocar «Unirme a la comunidad» y volver a esta página
// (sessionStorage); el copy lo explica tal cual, sin simular comprobación.

const API = 'https://kelo-software-inbox.onrender.com';
// Botón «Unirme a la comunidad» traqueado (orden fundador 2026-12-16):
// pasa por KELO Links (go/libro-grupo, cuenta el clic en OVH) y redirige
// al grupo de WhatsApp de estudiantes. Va en el cliente para que el botón
// aparezca aunque el backend no responda (fallback). Registro del código:
// workspace/kelo-links/REGISTRO-LINKS.md. El destino se cambia en el
// servidor (tracking_links), no aquí.
const WHATSAPP_URL = 'https://go.keloacademy.com/go/libro-grupo';
const RAW = 'https://raw.githubusercontent.com/kelffren/KeloSoftware/main/libros/';
// Copia mínima del catálogo SOLO para entregar sin backend (la verdad vive en
// src/library/delivery.mjs). Si un archivo cambia, cambiar en los dos sitios.
const BOOKS = {
  'el-codigo-del-ingles': {slug:'el-codigo-del-ingles', title:'El Código del Inglés', keyword:'100',
    pages:120, size:'8.4 MB', file:'libro-01-el-codigo-del-ingles-telefono.pdf',
    cover:'../academy/biblioteca/portada-codigo.webp'},
  'el-mapa-completo': {slug:'el-mapa-completo', title:'El Mapa Completo del Inglés', keyword:'MAPA',
    pages:138, size:'8.7 MB', file:'libro-10-el-mapa-completo-del-ingles-telefono.pdf',
    cover:'../academy/biblioteca/portada-mapa.webp'},
  'el-secreto-del-ingles-rapido': {slug:'el-secreto-del-ingles-rapido', title:'El Secreto del Inglés Rápido',
    keyword:'ESCUCHA', pages:57, size:'3.2 MB', file:'libro-03-el-secreto-del-ingles-rapido-telefono.pdf',
    cover:'../academy/biblioteca/portada-escucha.webp'},
};
const $ = s => document.querySelector(s);
const params = new URLSearchParams(location.search);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let current = BOOKS[params.get('libro')] || BOOKS['el-codigo-del-ingles'];
let lastLead = null, lastSend = 0, busy = false;


/* ---------- iconos SVG en línea (sin emojis) ---------- */
const svgIcon = (inner, size = 24) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">${inner}</svg>`;
const ICONS = {
  // WhatsApp: círculo con su verde oficial y glifo blanco. Es el único sitio
  // donde aparece el color de WhatsApp; no domina la identidad KELO.
  wa: `<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" focusable="false">` +
    '<circle cx="12" cy="12" r="12" fill="#25D366"/>' +
    '<g transform="translate(4.6 4.6) scale(.617)"><path fill="#fff" d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z"/></g></svg>',
  lock: svgIcon('<rect x="5" y="10.5" width="14" height="9.5" rx="2" stroke="currentColor" stroke-width="1.7"/>' +
    '<path d="M8.2 10.5V7.9a3.8 3.8 0 0 1 7.6 0v2.6" stroke="currentColor" stroke-width="1.7"/>' +
    '<circle cx="12" cy="15.2" r="1.4" fill="currentColor"/>', 18),
  download: svgIcon('<path d="M12 4v10.5m0 0 3.8-3.8M12 14.5 8.2 10.7" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<path d="M4.5 17.8v.9A2.3 2.3 0 0 0 6.8 21h10.4a2.3 2.3 0 0 0 2.3-2.3v-.9" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>', 20),
  check: svgIcon('<path d="m5.5 12.5 4.2 4.2L18.5 8" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>', 13),
  checkRow: svgIcon('<circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.6"/>' +
    '<path d="m8.5 12.4 2.4 2.4 4.6-5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>', 18),
  chevron: svgIcon('<path d="m9.5 5.5 6.5 6.5-6.5 6.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>', 16),
  book: svgIcon('<path d="M5 3.5h13.5A1.5 1.5 0 0 1 20 5v15.5H6.5A1.5 1.5 0 0 1 5 19V3.5z" stroke="currentColor" stroke-width="1.6"/>' +
    '<path d="M5 18.5A1.5 1.5 0 0 1 6.5 17H20" stroke="currentColor" stroke-width="1.6"/>', 28),
};

/* ---------- estilos propios (prefijo .ent-) ---------- */
const style = document.createElement('style');
style.textContent = `
/* kelo-library-editorial-4 · Pantalla de entrega editorial profesional.
   Sistema del fundador (2026-12-11): Apple Books + Stripe + iOS, identidad
   KELO propia. Variables centralizadas; si un color cambia, cambia aquí.
   Entrada 250ms, pulsar 0.98, estados 200ms. Únicos movimientos en
   bucle, ordenados por el fundador: respiración de la comunidad en
   pendiente y latido de la descarga en disponible. Nunca a la vez. */
.confirm{
 --ent-bg:#F8F7F4; --ent-surface:#FFFFFF; --ent-ink:#171C19;
 --ent-secondary:#68716C; --ent-green:#174C39; --ent-green-hover:#205C45;
 --ent-border:#E5E7E2; --ent-done:#258451; --ent-disabled:#EFEEEB;
 --ent-radius:14px; --ent-shadow:0 18px 36px rgba(23,28,25,.13);
 --ent-serif:"Cormorant Garamond",Georgia,"Times New Roman",serif;
 --ent-sans:Inter,-apple-system,BlinkMacSystemFont,"SF Pro Text",system-ui,sans-serif;
 width:min(440px,calc(100vw - 48px));position:relative;left:50%;
 transform:translateX(-50%);margin:28px 0;background:var(--ent-bg);color:var(--ent-ink);
 border:1px solid var(--ent-border);border-radius:24px;text-align:left;
 padding:26px 24px calc(28px + env(safe-area-inset-bottom));
 font-family:var(--ent-sans);-webkit-font-smoothing:antialiased;
 scroll-margin-top:84px;box-sizing:border-box}
.confirm *{box-sizing:border-box}
@keyframes ent-in{from{opacity:0;transform:translate(-50%,6px)}to{opacity:1;transform:translateX(-50%)}}
.confirm.show{animation:ent-in .25s ease-out both}
/* A · Encabezado institucional */
.ent-head{display:flex;align-items:center;justify-content:space-between;gap:16px;
 padding-bottom:16px;border-bottom:1px solid var(--ent-border)}
.ent-brand{font-size:15px;font-weight:600;letter-spacing:.01em}
.ent-access{font-size:13px;color:var(--ent-secondary);white-space:nowrap}
/* B · Progreso en tres etapas, líneas finas */
.ent-progress{display:flex;align-items:flex-start;margin:22px 0 6px}
.ent-stage{display:flex;flex-direction:column;align-items:center;gap:7px;flex:0 0 auto}
.ent-stage-dot{width:22px;height:22px;border-radius:50%;display:flex;align-items:center;
 justify-content:center;background:var(--ent-surface);border:1.5px solid var(--ent-border);
 color:var(--ent-secondary);transition:background .2s,border-color .2s,color .2s}
.ent-stage-label{font-size:12px;color:var(--ent-secondary);white-space:nowrap}
.ent-stage.done .ent-stage-dot{background:var(--ent-done);border-color:var(--ent-done);color:#fff}
.ent-stage.done .ent-stage-label{color:var(--ent-ink)}
.ent-stage.now .ent-stage-dot{border-color:var(--ent-green)}
.ent-stage.now .ent-stage-dot::after{content:"";width:8px;height:8px;border-radius:50%;
 background:var(--ent-green)}
.ent-stage.now .ent-stage-label{color:var(--ent-ink);font-weight:600}
.ent-connector{flex:1;height:1.5px;background:var(--ent-border);margin:11px 8px 0;
 transition:background .25s}
.ent-connector.done{background:var(--ent-done)}
/* C · Portada protagonista sobre superficie neutra, como en un estudio */
.ent-stage-cover{margin:22px 0 0;background:var(--ent-surface);
 border:1px solid var(--ent-border);border-radius:18px;padding:30px 0 34px;
 display:flex;justify-content:center}
.ent-cover{position:relative;height:220px;width:auto;aspect-ratio:2/3;object-fit:cover;
 display:block;border-radius:3px 7px 7px 3px;box-shadow:var(--ent-shadow)}
/* D · Información editorial */
.ent-edition{margin:26px 0 10px;font-size:11.5px;font-weight:600;letter-spacing:.09em;
 color:var(--ent-secondary)}
.ent-title{font-family:var(--ent-serif);font-size:32px;font-weight:600;line-height:1.12;
 letter-spacing:-.005em;margin:0;color:var(--ent-ink);overflow-wrap:break-word;hyphens:auto}
.ent-subtitle{font-size:15px;line-height:1.5;color:var(--ent-secondary);margin:12px 0 0}
/* E y F · Acciones. Una protagonista, una pendiente. Nada más compite. */
.ent-actions{margin-top:26px}
.ent-primary,.ent-secondary-btn{display:grid;grid-template-columns:24px 1fr 16px;
 align-items:center;gap:8px;width:100%;border-radius:var(--ent-radius);
 font-family:var(--ent-sans);font-size:16px;font-weight:600;text-decoration:none;
 cursor:pointer;-webkit-tap-highlight-color:transparent;
 transition:transform .18s ease,background .2s ease,border-color .2s ease,color .2s ease}
.ent-primary{height:56px;padding:0 16px;background:var(--ent-green);color:#fff;border:1px solid var(--ent-green)}
.ent-primary:hover{background:var(--ent-green-hover);border-color:var(--ent-green-hover)}
.ent-primary:active,.ent-secondary-btn:active{transform:scale(.98)}
/* Editorial-4 (orden del fundador 06:47 ET): en pendiente, «Unirme a la
   comunidad» RESPIRA — lenta y elegante, distinta del latido: sube a
   1.02 y vuelve, ciclo 3s, sombra verde muy suave que crece y decrece
   sin neón ni halo. Solo protagonista; la secundaria no respira. */
@keyframes ent-breathe{
 0%,100%{transform:scale(1);box-shadow:0 4px 12px rgba(23,76,57,.12)}
 50%{transform:scale(1.02);box-shadow:0 10px 24px rgba(23,76,57,.22)}}
.ent-primary.ent-breathing{transform-origin:center;
 animation:ent-breathe 3s ease-in-out infinite}
.ent-primary:focus-visible,.ent-secondary-btn:focus-visible,.ent-textbtn:focus-visible{
 outline:2px solid var(--ent-green-hover);outline-offset:3px}
.ent-btn-label{text-align:center;line-height:1.2}
.ent-btn-icon{display:flex;align-items:center;justify-content:center}
.ent-btn-chev{display:flex;align-items:center;justify-content:flex-end;color:rgba(255,255,255,.75)}
.ent-note{font-size:13px;line-height:1.5;color:var(--ent-secondary);text-align:center;margin:10px 0 0}
.ent-download{margin-top:22px}
.ent-secondary-btn{height:52px;padding:0 16px;background:var(--ent-disabled);
 color:var(--ent-secondary);border:1px solid transparent}
.ent-secondary-btn .ent-btn-chev{color:var(--ent-secondary)}
.ent-secondary-btn[aria-disabled="true"]{cursor:default}
/* Editorial-2/3 (órdenes del fundador 06:28 y 06:32 ET): al volver de
   WhatsApp la descarga es LA protagonista — más alta, marcada con anillo
   de completado e insignia — y la comunidad baja a secundaria blanca.
   El marcado es un LATIDO de corazón en bucle (doble golpe tum-tum con
   pausa): excepción ordenada por él a no-animaciones-infinitas, solo
   para este botón en estado disponible y sin tocar. Sin neón. */
.ent-primary.demoted{height:52px;background:var(--ent-surface);color:var(--ent-green);
 border-color:var(--ent-border)}
.ent-primary.demoted:hover{background:#F1F0EC;border-color:var(--ent-border)}
.ent-primary.demoted .ent-btn-chev{color:var(--ent-secondary)}
.ent-ready-badge{display:inline-flex;align-items:center;gap:6px;margin:0 0 10px;
 padding:5px 11px;border-radius:999px;background:#EAF3ED;color:var(--ent-done);
 font-size:12.5px;font-weight:600}
.ent-secondary-btn.ready{height:60px;background:var(--ent-green);color:#fff;
 border-color:var(--ent-green);
 box-shadow:0 0 0 2px var(--ent-bg),0 0 0 4px var(--ent-done)}
.ent-secondary-btn.ready:hover{background:var(--ent-green-hover)}
.ent-secondary-btn.ready .ent-btn-chev{color:rgba(255,255,255,.75)}
/* Latido: tum (1.03) · tum (1.02) · pausa. Ciclo 1.8s, transform-origin
   center, sin desplazar layout. La sombra verde acompaña muy suave. */
@keyframes ent-heartbeat{
 0%,24%,48%,100%{transform:scale(1);
  box-shadow:0 0 0 2px var(--ent-bg),0 0 0 4px var(--ent-done),0 6px 16px rgba(23,76,57,.14)}
 12%{transform:scale(1.03);
  box-shadow:0 0 0 2px var(--ent-bg),0 0 0 4px var(--ent-done),0 12px 26px rgba(23,76,57,.26)}
 36%{transform:scale(1.02);
  box-shadow:0 0 0 2px var(--ent-bg),0 0 0 4px var(--ent-done),0 10px 22px rgba(23,76,57,.21)}}
.ent-secondary-btn.ready.ent-heartbeat{transform-origin:center;
 animation:ent-heartbeat 1.8s ease-in-out infinite}
.ent-hint{min-height:20px;margin:8px 0 0;text-align:center;font-size:13px;
 color:var(--ent-green);opacity:0;transition:opacity .2s ease}
.ent-hint.show{opacity:1}
/* G · Confirmación de registro y correo, discretos */
.ent-registered{display:flex;align-items:center;gap:9px;margin-top:24px;
 font-size:13.5px;color:var(--ent-ink)}
.ent-registered svg{color:var(--ent-done);flex:0 0 auto}
.ent-mail{font-size:13px;line-height:1.55;color:var(--ent-secondary);margin:10px 0 0}
.ent-mail b{color:var(--ent-ink);font-weight:600;overflow-wrap:anywhere}
.ent-links{display:flex;gap:22px;flex-wrap:wrap;margin-top:12px}
.ent-textbtn{background:none;border:0;padding:6px 0;min-height:44px;font-family:var(--ent-sans);
 font-size:13.5px;font-weight:500;color:var(--ent-green);cursor:pointer;
 text-decoration:underline;text-underline-offset:3px}
.ent-status{font-size:13.5px;line-height:1.55;color:var(--ent-secondary);margin:10px 0 0}
.ent-status:empty{display:none}
/* H · Pie institucional */
.ent-foot{margin-top:30px;padding-top:20px;border-top:1px solid var(--ent-border)}
.ent-foot-brand{font-size:13px;font-weight:600}
.ent-foot p{font-size:13px;line-height:1.55;color:var(--ent-secondary);margin:5px 0 0}
.ent-foot a{color:var(--ent-green);text-decoration:none;font-size:13px;font-weight:500}
.ent-foot a:hover{text-decoration:underline;text-underline-offset:3px}
/* Estados de enlace (correo): carga real, error y no disponible */
.ent-state{padding:12px 0 4px}
.ent-state .ent-badge{width:56px;height:56px;border-radius:50%;background:var(--ent-surface);
 border:1px solid var(--ent-border);color:var(--ent-green);display:flex;
 align-items:center;justify-content:center;margin-bottom:20px}
.ent-spinner{width:22px;height:22px;border-radius:50%;border:2px solid var(--ent-border);
 border-top-color:var(--ent-green);animation:ent-spin .8s linear infinite}
@keyframes ent-spin{to{transform:rotate(360deg)}}
.ent-wake{color:var(--ent-secondary);font-size:13.5px}
@media(max-width:360px){.confirm{width:calc(100vw - 32px);padding:22px 18px calc(24px + env(safe-area-inset-bottom))}
 .ent-title{font-size:30px}.ent-stage-label{font-size:11.5px}
 .ent-primary,.ent-secondary-btn{padding:0 14px;gap:8px;grid-template-columns:24px 1fr 16px}}
@media(prefers-reduced-motion:reduce){
 .confirm.show{animation:none}.ent-spinner{animation:none}
 .ent-primary,.ent-secondary-btn,.ent-hint,.ent-connector,.ent-stage-dot{transition:none}
 .ent-secondary-btn.ready.ent-heartbeat,.ent-primary.ent-breathing{animation:none}}`;
document.head.append(style);

/* ---------- formulario según el libro elegido ---------- */
function paintForm() {
  const form = $('#leadForm'); if (!form) return;
  const h2 = form.querySelector('h2'), p = form.querySelector('p'), btn = $('#submitBtn');
  if (h2) h2.textContent = `Quiero «${current.title}» gratis`;
  if (p) p.textContent = `Tu libro te espera dentro de nuestro grupo de WhatsApp: un grupo de estudiantes como tú, que practican inglés entre ellos todos los días. Deja tu nombre y tu correo, únete gratis y, en cuanto entres, te sale el enlace para descargar tu libro (${current.pages} páginas, PDF ligero de ${current.size} para tu teléfono). Sin tarjeta y sin letra pequeña.`;
  if (btn) btn.textContent = 'QUIERO MI LIBRO GRATIS';
  const cover = document.querySelector('.book3d img.cover');
  if (cover && current.cover) { cover.src = current.cover; cover.alt = `Portada de ${current.title}`; }
  document.title = `KELO Library — ${current.title}, gratis`;
}

/* ---------- fallback sin backend: cola local + Supabase directo ---------- */
async function fallbackSave(lead) {
  let saved = 'local';
  try {
    const {base, pub} = await import('../core/seller-config.js');
    const r = await fetch(`${base}/rest/v1/library_leads`, {method:'POST',
      headers:{apikey:pub, Authorization:`Bearer ${pub}`, 'Content-Type':'application/json', Prefer:'return=minimal'},
      body:JSON.stringify(lead)});
    if (r.ok || r.status === 409) saved = 'supabase';
  } catch { /* sin red o sin config: queda la cola local */ }
  if (saved === 'local') {
    try {
      const q = JSON.parse(localStorage.getItem('kelo-library-queue') || '[]');
      if (!q.some(x => x.email === lead.email && x.book === lead.book)) q.push(lead);
      localStorage.setItem('kelo-library-queue', JSON.stringify(q));
    } catch { /* almacenamiento lleno: la entrega en pantalla ya ocurrió */ }
  }
  return saved;
}
function rememberBook(title) {
  try {
    const b = JSON.parse(localStorage.getItem('kelo-library-books') || '[]');
    if (!b.includes(title)) b.push(title);
    localStorage.setItem('kelo-library-books', JSON.stringify(b));
  } catch { /* opcional */ }
}

/* ---------- pantalla de entrega editorial ----------
   Composición A-H de la especificación: encabezado, progreso de tres
   etapas, portada, información editorial, acción principal, descarga,
   confirmación de registro y pie. El mecanismo real de desbloqueo no
   cambia: tocar «Unirme a la comunidad» guarda el paso en sessionStorage
   y al volver la descarga queda disponible. No se simula verificación. */
function progressHtml(state) {
  // state: 'community' (registro hecho, comunidad actual) o
  // 'download' (comunidad hecha, descarga actual).
  const stage = (label, cls, inner = '') =>
    `<div class="ent-stage ${cls}"><span class="ent-stage-dot">${inner}</span>` +
    `<span class="ent-stage-label">${label}</span></div>`;
  const communityDone = state === 'download';
  return `<div class="ent-progress" role="list" aria-label="Progreso de acceso">
    ${stage('Registro', 'done', ICONS.check)}
    <span class="ent-connector done" aria-hidden="true"></span>
    ${stage('Comunidad', communityDone ? 'done' : 'now', communityDone ? ICONS.check : '')}
    <span class="ent-connector ${communityDone ? 'done' : ''}" aria-hidden="true"></span>
    ${stage('Descarga', communityDone ? 'now' : '')}
  </div>`;
}

// El CTA fijo de la landing («Quiero mi libro gratis») no debe competir ni
// tapar la confirmación. El observer de index.html le quita el .hide al
// ocultarse el formulario, así que aquí se apaga de verdad y se restaura
// solo si la persona vuelve al formulario (corregir correo / reintentar).
function setStickyCta(visible) {
  const bar = $('#stickyCta');
  if (bar) bar.style.display = visible ? '' : 'none';
}

function showDelivery({name, email, book, downloadUrl, deliveryUrl, emailStatus,
                       whatsappUrl = WHATSAPP_URL, registered = true,
                       fromForm = false}) {
  whatsappUrl = whatsappUrl || WHATSAPP_URL; // backend viejo/sin desplegar: igual hay botón
  const form = $('#leadForm'), c = $('#confirm');
  if (form) form.style.display = 'none';
  setStickyCta(false);
  if (!c) return;
  const first = (name || '').trim().split(' ')[0];
  const title = first ? `${esc(first)}, tu libro está listo.` : 'Tu libro está listo.';
  const mailLine = !email ? ''
    : emailStatus === 'sent'
    ? `También te escribimos a <b>${esc(email)}</b>. Si no lo ves, revisa Spam y Promociones.`
    : emailStatus === 'failed'
    ? `El correo a <b>${esc(email)}</b> no salió esta vez. Tu acceso sigue disponible en esta página.`
    : `Te escribiremos a <b>${esc(email)}</b>. Tu acceso también queda en esta página.`;
  c.innerHTML = `
    <div class="ent-head">
      <span class="ent-brand">KELO Library</span>
      <span class="ent-access">Acceso gratuito</span>
    </div>
    <div id="entProgress">${progressHtml('community')}</div>
    <div class="ent-stage-cover">
      <img class="ent-cover" src="${esc(book.cover || BOOKS[book.slug]?.cover || '')}"
        alt="Portada de ${esc(book.title)}" width="147" height="220">
    </div>
    <p class="ent-edition">EDICIÓN DIGITAL · ${book.pages} PÁGINAS</p>
    <h2 class="ent-title">${title}</h2>
    <p class="ent-subtitle" id="entSubtitle">Únete a nuestra comunidad de inglés para acceder a tu ejemplar gratuito.</p>
    <div class="ent-actions">
      <a class="ent-primary" id="entWa" href="${esc(whatsappUrl)}" target="_blank" rel="noopener">
        <span class="ent-btn-icon">${ICONS.wa}</span>
        <span class="ent-btn-label" id="entWaLabel">Unirme a la comunidad</span>
        <span class="ent-btn-chev">${ICONS.chevron}</span></a>
      <p class="ent-note" id="entWaNote">Gratis. Sin tarjeta ni suscripción obligatoria.</p>
      <div class="ent-download" id="entGate"></div>
      <p class="ent-hint" id="entHint" aria-live="polite"></p>
    </div>
    ${registered ? `<div class="ent-registered">${ICONS.checkRow}<span>Tu registro se ha completado.</span></div>` : ''}
    ${mailLine ? `<p class="ent-mail" role="status">${mailLine}</p>` : ''}
    ${email ? `<div class="ent-links">
      <button class="ent-textbtn" id="entFix" type="button">Corregir mi correo</button>
      <button class="ent-textbtn" id="entResend" type="button">Reenviar el correo</button>
    </div>` : ''}
    <p class="ent-status" id="entMsg" role="status"></p>
    <div class="ent-foot">
      <span class="ent-foot-brand">KELO Library</span>
      <p>Una biblioteca para quienes quieren seguir aprendiendo.</p>
      <p><a href="#ayuda">Ayuda</a></p>
    </div>`;
  c.classList.add('show');
  rememberBook(book.title);
  // Tras enviar el correo, la confirmación entra desde arriba (se ven
  // progreso, portada y titular) y enseguida se desplaza hasta el botón
  // de comunidad: ver el desplazamiento más abajo. En la ruta del enlace
  // de correo se conserva el desplazamiento suave anterior.
  c.scrollIntoView({behavior: fromForm ? 'auto' : 'smooth', block:'start'});
  // Puerta de la comunidad: sin descarga hasta tocar «Unirme». El paso se
  // guarda en sessionStorage para que al volver de WhatsApp siga abierto.
  // No hay verificación de membresía: el copy describe el mecanismo real.
  const gate = $('#entGate');
  const joined = () => { try { return sessionStorage.getItem('kelo-wa-joined') === '1'; } catch { return false; } };
  let downloadStarted = false;
  let readyAnnounced = false; // pulso y scroll a la descarga: una sola vez
  const paintGate = () => {
    if (!gate) return;
    const progress = $('#entProgress');
    const subtitle = $('#entSubtitle');
    const waBtn = $('#entWa'), waNote = $('#entWaNote');
    if (joined()) {
      if (progress) progress.innerHTML = progressHtml('download');
      const waLabel = $('#entWaLabel');
      if (waLabel) waLabel.textContent = 'Volver a la comunidad';
      // Inversión de jerarquía: la comunidad baja a secundaria y el
      // subtítulo deja de pedir unirse; ahora manda la descarga.
      waBtn?.classList.add('demoted');
      waBtn?.classList.remove('ent-breathing'); // secundaria: no respira
      if (waNote) waNote.style.display = 'none';
      if (subtitle) subtitle.textContent =
        'Tu acceso está listo. Descarga tu ejemplar gratuito.';
      // El latido vive mientras la descarga espera sin tocar; al iniciar
      // la descarga el repintado ya no lo incluye y queda quieto.
      gate.innerHTML = `<p class="ent-ready-badge">${ICONS.check} Listo para descargar</p>
        <a class="ent-secondary-btn ready${downloadStarted ? '' : ' ent-heartbeat'}" id="entDownload"
          href="${esc(downloadUrl)}" download>
          <span class="ent-btn-icon">${ICONS.download}</span>
          <span class="ent-btn-label">${downloadStarted ? 'Descarga iniciada' : 'Descargar mi libro'}</span>
          <span class="ent-btn-chev">${ICONS.chevron}</span></a>
        <p class="ent-note">${downloadStarted
          ? 'Revisa la carpeta de descargas de tu teléfono.'
          : `PDF listo${book.size ? ' · ' + esc(book.size) : ''}. Guárdalo en tu teléfono.`}</p>
        <div class="ent-links" style="justify-content:center">
          <a class="ent-textbtn" href="${esc(downloadUrl)}" target="_blank" rel="noopener">Abrir en el teléfono</a>
          ${deliveryUrl ? '<button class="ent-textbtn" id="entCopy" type="button">Copiar mi enlace</button>' : ''}
          ${/@gmail\.com$/i.test(email || '') ? '<a class="ent-textbtn" href="https://mail.google.com" target="_blank" rel="noopener">Abrir Gmail</a>' : ''}
        </div>`;
      if (!readyAnnounced) {
        readyAnnounced = true;
        // Al volver de WhatsApp, dejar la descarga a la vista sin salto.
        const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
        requestAnimationFrame(() => $('#entDownload')?.scrollIntoView(
          {behavior: reduce ? 'auto' : 'smooth', block: 'center'}));
      }
      $('#entCopy')?.addEventListener('click', async e => {
        try { await navigator.clipboard.writeText(deliveryUrl); e.target.textContent = 'Enlace copiado'; }
        catch { $('#entMsg').textContent = deliveryUrl; }
      });
    } else {
      if (progress) progress.innerHTML = progressHtml('community');
      waBtn?.classList.remove('demoted');
      waBtn?.classList.add('ent-breathing'); // protagonista: respira
      if (waNote) waNote.style.display = '';
      if (subtitle) subtitle.textContent =
        'Únete a nuestra comunidad de inglés para acceder a tu ejemplar gratuito.';
      gate.innerHTML = `<button class="ent-secondary-btn" id="entLocked" type="button"
          aria-disabled="true" aria-label="Descargar mi libro, disponible después de completar el acceso a la comunidad">
          <span class="ent-btn-icon">${ICONS.lock}</span>
          <span class="ent-btn-label">Descargar mi libro</span>
          <span class="ent-btn-chev" aria-hidden="true"></span></button>
        <p class="ent-note">Disponible después de completar el acceso a la comunidad.<br>
        Al volver de WhatsApp, tu descarga quedará disponible en esta página.</p>`;
    }
  };
  paintGate();
  // Editorial-4: pequeño desplazamiento estilo Apple tras poner el
  // correo. Pausa breve para que se vea la entrada de la confirmación y
  // luego la vista baja suave hasta «Unirme a la comunidad», dejándolo
  // bien visible con el subtítulo encima y la descarga bloqueada debajo
  // si cabe. Si la persona ya está haciendo scroll manual, no se pelea
  // con ella: cualquier gesto cancela el desplazamiento.
  if (fromForm && !joined()) {
    let glideCancelled = false;
    const cancelGlide = () => { glideCancelled = true; };
    const gestures = ['wheel', 'touchmove', 'pointerdown', 'keydown'];
    gestures.forEach(ev => addEventListener(ev, cancelGlide,
      {once: true, passive: true}));
    setTimeout(() => {
      gestures.forEach(ev => removeEventListener(ev, cancelGlide));
      const wa = $('#entWa');
      if (glideCancelled || !wa || joined() || document.hidden) return;
      const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
      // Botón al ~38% de la pantalla: subtítulo visible encima y la
      // descarga bloqueada asomando debajo, sin salto brusco.
      const top = wa.getBoundingClientRect().top + scrollY
        - Math.round(innerHeight * 0.38);
      scrollTo({top: Math.max(0, top), behavior: reduce ? 'auto' : 'smooth'});
    }, 400);
  }
  gate?.addEventListener('click', e => {
    if (e.target.closest('#entLocked')) {
      const hint = $('#entHint');
      if (hint) {
        hint.textContent = 'Primero únete a la comunidad con el botón verde.';
        hint.classList.add('show');
      }
      return;
    }
    if (e.target.closest('#entDownload') && !downloadStarted) {
      downloadStarted = true;
      e.target.closest('#entDownload').classList.remove('ent-heartbeat'); // el latido se detiene al tocar
      setTimeout(paintGate, 400); // deja que la descarga arranque antes de repintar
    }
  });
  $('#entWa')?.addEventListener('click', () => {
    $('#entWa')?.classList.remove('ent-breathing'); // deja de respirar al tocar
    const label = $('#entWaLabel');
    if (label && !joined()) label.textContent = 'Abriendo WhatsApp…';
    try { sessionStorage.setItem('kelo-wa-joined', '1'); } catch { /* sin storage: desbloquea igual abajo */ }
    // Breve espera para que WhatsApp abra; al volver, ya está disponible.
    setTimeout(paintGate, 1200);
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) paintGate(); });
  $('#entFix')?.addEventListener('click', () => {
    c.classList.remove('show'); setStickyCta(true);
    if (form) { form.style.display = ''; $('#email')?.focus();
      form.scrollIntoView({behavior:'smooth'}); }
  });
  $('#entResend')?.addEventListener('click', async () => {
    const msg = $('#entMsg'); msg.textContent = 'Pidiendo el reenvío…';
    try {
      const r = await fetch(`${API}/library-api/resend`, {method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({email, book:book.slug}), signal:AbortSignal.timeout(12000)});
      const d = await r.json().catch(() => ({}));
      msg.textContent = d.message || 'Anotado. Revisa tu bandeja en unos minutos.';
    } catch { msg.textContent = 'No salió ahora. Inténtalo en un minuto; tu acceso sigue aquí arriba.'; }
  });
}

/* ---------- envío del formulario (con fallback que igual entrega) ---------- */
async function submitLead(name, email, consent) {
  if (busy) return; busy = true;
  const lead = {
    id: crypto.randomUUID(), name, email, book: current.slug,
    platform: params.get('utm_source') || document.referrer || 'directo',
    campaign: params.get('utm_campaign') || '',
    video_id: params.get('video') || params.get('utm_content') || '',
    utm: Object.fromEntries([...params].filter(([k]) => k.startsWith('utm_'))),
    marketing_consent: !!consent, consent_at: new Date().toISOString(),
    consent_version: 'v1-2026-12-09', email_status: 'pending_provider',
    created_at: new Date().toISOString(),
  };
  lastLead = lead;
  // Libro en pantalla al instante: nadie espera a que Render despierte.
  const book = BOOKS[current.slug];
  showDelivery({name, email, book, downloadUrl:RAW + book.file,
    deliveryUrl:null, emailStatus:'pending_provider', whatsappUrl:WHATSAPP_URL,
    registered:true, fromForm:true});
  // Registro + correo en segundo plano; al volver, se cambia el enlace de
  // descarga por el rastreado (página estática) sin tocar lo que se ve.
  try {
    const r = await fetch(`${API}/library-api/lead`, {method:'POST', keepalive:true,
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({name, email, book:current.slug, consent:!!consent,
        utm:lead.utm, platform:lead.platform, campaign:lead.campaign,
        video_id:lead.video_id, website:$('#website')?.value || ''}),
      signal:AbortSignal.timeout(60000)});
    const d = await r.json().catch(() => null);
    if (!r.ok || !d?.ok) throw new Error(d?.error || 'backend');
    if (d.downloadUrl) document.querySelectorAll('#entDownload, #entGate a.ent-textbtn')
      .forEach(a => { if (a.href.includes('raw.githubusercontent.com')) a.href = d.downloadUrl; });
    const msg = $('#entMsg');
    if (msg && d.emailStatus === 'sent')
      msg.textContent = 'También te escribimos a tu correo. Si no lo ves, revisa Spam y Promociones.';
  } catch {
    await fallbackSave(lead).catch(() => {});
  } finally { busy = false; }
}

function wireForm() {
  const form = $('#leadForm'); if (!form) return;
  form.addEventListener('submit', e => {
    e.preventDefault();
    const name = $('#name').value.trim(), email = $('#email').value.trim(), err = $('#formErr');
    if ($('#website')?.value) { err.textContent = 'No pudimos procesar el registro.'; return; }
    if (name.length < 2) { err.textContent = 'Escribe tu nombre para personalizar tu entrega.'; return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { err.textContent = 'Revisa tu correo: parece incompleto.'; return; }
    const now = Date.now();
    if (now - lastSend < 5000) { err.textContent = 'Espera unos segundos antes de intentarlo otra vez.'; return; }
    lastSend = now;
    submitLead(name, email, $('#consent')?.checked);
  });
}

/* ---------- enlace del correo: ?entrega=TOKEN ---------- */
function stateHtml({title, text, action = ''}) {
  return `<div class="ent-head"><span class="ent-brand">KELO Library</span>
      <span class="ent-access">Acceso gratuito</span></div>
    <div class="ent-state">
      <div class="ent-badge" aria-hidden="true">${action === 'loading'
        ? '<span class="ent-spinner"></span>' : ICONS.book}</div>
      <h2 class="ent-title">${title}</h2>
      <p class="ent-subtitle">${text}</p>
      ${action === 'retry' ? `<div class="ent-actions">
        <button class="ent-primary" type="button" id="entAgain">
          <span class="ent-btn-icon">${ICONS.download}</span>
          <span class="ent-btn-label">Pedir mi libro gratis</span>
          <span class="ent-btn-chev">${ICONS.chevron}</span></button>
        <p class="ent-note">Gratis. Sin tarjeta ni suscripción obligatoria.</p></div>` : ''}
    </div>
    <div class="ent-foot"><span class="ent-foot-brand">KELO Library</span>
      <p>Una biblioteca para quienes quieren seguir aprendiendo.</p>
      <p><a href="#ayuda">Ayuda</a></p></div>`;
}

async function openDeliveryToken(token) {
  const c = $('#confirm'); if (!c) return;
  // Instantáneo sin Render: el payload del token dice libro y caducidad;
  // la firma la verifica la Edge Function al registrar la descarga.
  try {
    const p = token.split('.')[0].replace(/-/g, '+').replace(/_/g, '/');
    const d = JSON.parse(decodeURIComponent(escape(atob(p))));
    const book = BOOKS[d.book];
    if (book && typeof d.exp === 'number' && d.exp > Date.now()) {
      current = book;
      showDelivery({name:'', email:'', book,
        downloadUrl:'descargar.html?entrega=' + encodeURIComponent(token),
        deliveryUrl:location.href, emailStatus:'sent', whatsappUrl:WHATSAPP_URL,
        registered:false});
      return;
    }
    if (book) { // caducado de verdad
      $('#leadForm') && ($('#leadForm').style.display = 'none');
      setStickyCta(false);
      c.innerHTML = stateHtml({title:'Este enlace ya caducó',
        text:'Pide tu libro otra vez gratis aquí abajo y te lo entregamos al instante.',
        action:'retry'});
      c.classList.add('show');
      $('#entAgain')?.addEventListener('click', () => {
        c.classList.remove('show'); setStickyCta(true);
        const f = $('#leadForm'); if (f) { f.style.display = ''; f.scrollIntoView({behavior:'smooth'}); }
      });
      return;
    }
  } catch { /* token ilegible: camino viejo con backend abajo */ }
  $('#leadForm') && ($('#leadForm').style.display = 'none');
  setStickyCta(false);
  c.innerHTML = stateHtml({title:'Abriendo tu libro…',
    text:'Un segundo, estamos verificando tu enlace.', action:'loading'});
  c.classList.add('show');
  try {
    const r = await fetch(`${API}/library-api/delivery/${encodeURIComponent(token)}`,
      {signal:AbortSignal.timeout(20000)});
    const d = await r.json().catch(() => null);
    if (!r.ok || !d?.ok) throw new Error(d?.error || 'invalid');
    current = BOOKS[d.book.slug] || current;
    showDelivery({name:'', email:'', book:d.book, downloadUrl:d.downloadUrl,
      deliveryUrl:location.href, emailStatus:'sent', whatsappUrl:WHATSAPP_URL, // botón siempre traqueado, no el directo del backend
      registered:false});
  } catch (e) {
    const invalid = e.message && e.message !== 'invalid' && !/fetch|abort|timeout|network/i.test(e.message);
    c.innerHTML = stateHtml({
      title: invalid ? 'Este enlace ya no es válido' : 'Tardó demasiado',
      text: invalid ? esc(e.message)
        : 'Espera un minuto y recarga esta página, o pide tu libro otra vez gratis aquí abajo.',
      action:'retry'});
    $('#entAgain')?.addEventListener('click', () => {
      c.classList.remove('show'); setStickyCta(true);
      const f = $('#leadForm'); if (f) { f.style.display = ''; f.scrollIntoView({behavior:'smooth'}); }
    });
  }
}

/* ---------- arranque ---------- */
paintForm();
wireForm();
const token = params.get('entrega');
if (token) openDeliveryToken(token);
// Sin ?entrega no se hace scroll aquí: la guía UX de index.html (auto-scroll
// suave y lento hasta el formulario, cancelable por la persona) es la única
// dueña de ese movimiento; dos scrolls compitiendo se sentían bruscos.
