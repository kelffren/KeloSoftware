// KELO Library · Cliente de entrega inmediata (workflow: link → landing → libro)
//
// GUÍA RÁPIDA
// -----------
// Se carga en la landing (site/kelobiblioteca/index.html) y se encarga de TODO
// el formulario: el handler viejo de captación se retira (ver diff en el PR).
//   · ?libro=slug      elige cuál de los 3 libros pide el formulario.
//   · ?entrega=TOKEN   enlace del correo: tarjeta de descarga directa.
//   · Submit → POST Render /library-api/lead (timeout 12 s, aviso si despierta).
//   · Si Render no responde (dormido/sin desplegar): cola local + intento
//     Supabase directo como antes, y AUN ASÍ el libro se entrega en pantalla.
// Principio: el libro llega siempre en la misma pantalla. Nada de fingir correos:
// el estado del correo se dice tal cual (enviado / se activa pronto / falló).
//
// Autocontenido: estilos propios con prefijo .ent- sobre la paleta editorial
// existente (crema #F5F0E6, verde #263D30, dorado #B59A69). iPhone primero.

const API = 'https://kelo-software-inbox.onrender.com';
// Grupo de WhatsApp del fundador (enlace público de invitación). Va también
// en el cliente para que el botón aparezca aunque el backend aún no despliegue
// o no responda (fallback): la confirmación siempre ofrece unirse al grupo.
const WHATSAPP_URL = 'https://chat.whatsapp.com/INM7pFrjq0G5iOP7OYiIk7?s=cl&p=i&iam=2';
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


/* ---------- iconos SVG en línea (sin emojis en la confirmación) ---------- */
const svgIcon = (inner, size = 26) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">${inner}</svg>`;
const ICONS = {
  // Burbuja de chat con teléfono: el gesto de WhatsApp, dibujado en SVG.
  wa: svgIcon('<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" stroke="#fff" stroke-width="1.9" stroke-linejoin="round"/>' +
    '<g transform="translate(6.1 6.1) scale(.49)"><path fill="#fff" d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/></g>', 28),
  lock: svgIcon('<rect x="4.5" y="10.5" width="15" height="10" rx="2.5" stroke="#D9BE8C" stroke-width="1.9"/>' +
    '<path d="M8 10.5V7.8a4 4 0 0 1 8 0v2.7" stroke="#D9BE8C" stroke-width="1.9"/>' +
    '<circle cx="12" cy="15.4" r="1.7" fill="#D9BE8C"/>', 24),
  download: svgIcon('<path d="M12 3.5v11m0 0 4.2-4.2M12 14.5 7.8 10.3" stroke="#F5F0E6" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<path d="M4.5 17.5v1.6A1.9 1.9 0 0 0 6.4 21h11.2a1.9 1.9 0 0 0 1.9-1.9v-1.6" stroke="#F5F0E6" stroke-width="2.1" stroke-linecap="round"/>', 26),
  check: svgIcon('<path d="m5 12.5 4.5 4.5L19 7.5" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>', 15),
  chevron: svgIcon('<path d="m9 5 7 7-7 7" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>', 20),
  chevronDark: svgIcon('<path d="m9 5 7 7-7 7" stroke="#2A2010" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>', 20),
  book: svgIcon('<path d="M5 3.5h13.5A1.5 1.5 0 0 1 20 5v15.5H6.5A1.5 1.5 0 0 1 5 19V3.5z" stroke="#D9BE8C" stroke-width="1.8"/>' +
    '<path d="M5 18.5A1.5 1.5 0 0 1 6.5 17H20" stroke="#D9BE8C" stroke-width="1.8"/>' +
    '<path d="M9 8h7" stroke="#D9BE8C" stroke-width="1.8" stroke-linecap="round"/>', 30),
};

/* ---------- estilos propios (prefijo .ent-) ---------- */
const style = document.createElement('style');
style.textContent = `
/* kelo-library-apple-3 · confirmación premium: tarjeta oscura KELO
   verde/dorada, portada protagonista, botón héroe WhatsApp con respiración
   y barrido de brillo, descarga bloqueada en cristal con candado.
   Sin emojis ni chips: iconos SVG y barra de progreso. Solo UI. */
.confirm{position:relative;overflow:hidden;border-radius:32px;padding:38px 22px 30px;
 scroll-margin-top:84px;color:#F5F0E6;border:1px solid rgba(181,154,105,.38);
 background:
  radial-gradient(120% 55% at 50% -8%,rgba(217,190,140,.30),rgba(217,190,140,0) 60%),
  radial-gradient(90% 45% at 85% 108%,rgba(37,211,102,.22),rgba(37,211,102,0) 62%),
  linear-gradient(165deg,#0E2A1F 0%,#14382A 52%,#1D4A34 100%);
 box-shadow:0 34px 80px rgba(10,32,22,.45),inset 0 1px 0 rgba(245,240,230,.14);
 font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text",Inter,system-ui,sans-serif}
.confirm>*{position:relative;z-index:1}
@keyframes ent-in{from{opacity:0;transform:translateY(18px) scale(.985)}to{opacity:1;transform:none}}
.confirm.show{animation:ent-in .65s cubic-bezier(.22,1,.36,1) both}
@keyframes ent-flash{0%{opacity:0}18%{opacity:1}100%{opacity:0}}
.ent-flash{position:absolute;inset:0;z-index:2;pointer-events:none;opacity:0;
 background:radial-gradient(90% 60% at 50% 42%,rgba(240,217,164,.55),rgba(240,217,164,0) 65%)}
.confirm.ent-celebrate .ent-flash{animation:ent-flash 1.1s ease-out both}
.ent-kicker{font-size:11px;font-weight:700;letter-spacing:.34em;color:#D9BE8C;text-align:center}
.ent-coverwrap{position:relative;width:136px;margin:24px auto 6px;perspective:760px}
.ent-coverglow{position:absolute;inset:12% -18% -6%;border-radius:50%;
 background:radial-gradient(closest-side,rgba(217,190,140,.5),rgba(37,211,102,.18) 62%,transparent);
 filter:blur(22px);animation:ent-glow 3.6s ease-in-out infinite}
@keyframes ent-glow{0%,100%{opacity:.65;transform:scale(1)}50%{opacity:1;transform:scale(1.09)}}
@keyframes ent-float{0%,100%{transform:perspective(760px) rotateY(-15deg) rotateZ(-2deg) translateY(0)}
 50%{transform:perspective(760px) rotateY(-11deg) rotateZ(-1.2deg) translateY(-7px)}}
.ent-cover{position:relative;width:136px;aspect-ratio:2/3;object-fit:cover;display:block;
 border-radius:5px 13px 13px 5px;border:1px solid rgba(217,190,140,.75);
 box-shadow:26px 34px 54px rgba(0,0,0,.58),inset 4px 0 10px rgba(255,255,255,.18);
 animation:ent-float 6s ease-in-out infinite}
.ent-title{font-family:"Cormorant Garamond",Georgia,serif;font-size:43px;font-weight:600;
 letter-spacing:-.01em;line-height:1.04;margin:16px 0 8px;color:#FBF7EC;text-align:center}
.ent-title{font-size:41px}
.ent-title em{font-style:italic;background:linear-gradient(100deg,#D9BE8C 20%,#FFF3D6 42%,#D9BE8C 64%);
 background-size:220% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;
 animation:ent-title-shine 4.5s ease-in-out infinite}
@keyframes ent-title-shine{0%,100%{background-position:110% 0}50%{background-position:-10% 0}}
.ent-bookmeta{text-align:center;font-size:11.5px;font-weight:600;letter-spacing:.12em;white-space:nowrap;
 text-transform:uppercase;color:rgba(245,240,230,.62);margin:0 0 4px}
.ent-progress{max-width:430px;margin:24px auto 4px}
.ent-bar{height:6px;border-radius:999px;background:rgba(245,240,230,.15);overflow:hidden;
 box-shadow:inset 0 1px 2px rgba(0,0,0,.35)}
@keyframes ent-barflow{0%{background-position:0 0}100%{background-position:56px 0}}
.ent-bar span{display:block;height:100%;width:66.6%;border-radius:999px;
 background:repeating-linear-gradient(115deg,rgba(255,255,255,.22) 0 14px,rgba(255,255,255,0) 14px 28px),
  linear-gradient(90deg,#25D366,#E7C98A);
 background-size:56px 100%,100% 100%;animation:ent-barflow 1.6s linear infinite;
 transition:width .9s cubic-bezier(.22,1,.36,1)}
.ent-progress-label{display:flex;justify-content:space-between;gap:10px;margin-top:9px;
 font-size:11px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:rgba(245,240,230,.72);white-space:nowrap}
.ent-progress-label b{color:#E7C98A;font-weight:800}
@keyframes ent-breathe{0%,100%{transform:scale(1);
  box-shadow:0 18px 40px rgba(18,183,106,.42),0 0 0 0 rgba(37,211,102,.5),
   inset 0 1px 0 rgba(255,255,255,.55),inset 0 0 0 1px rgba(255,255,255,.28)}
 50%{transform:scale(1.02);
  box-shadow:0 22px 48px rgba(18,183,106,.55),0 0 0 14px rgba(37,211,102,0),
   inset 0 1px 0 rgba(255,255,255,.55),inset 0 0 0 1px rgba(255,255,255,.28)}}
@keyframes ent-breathe-gold{0%,100%{transform:scale(1);
  box-shadow:0 18px 42px rgba(181,154,105,.45),0 0 0 0 rgba(231,201,138,.5),
   inset 0 1px 0 rgba(255,255,255,.65),inset 0 0 0 1px rgba(255,255,255,.35)}
 50%{transform:scale(1.02);
  box-shadow:0 22px 50px rgba(181,154,105,.58),0 0 0 14px rgba(231,201,138,0),
   inset 0 1px 0 rgba(255,255,255,.65),inset 0 0 0 1px rgba(255,255,255,.35)}}
@keyframes ent-shine{0%{left:-65%}38%,100%{left:135%}}
@keyframes ent-icon-ring{0%,100%{box-shadow:0 0 0 0 rgba(255,255,255,.45),0 6px 14px rgba(0,0,0,.28)}
 50%{box-shadow:0 0 0 7px rgba(255,255,255,0),0 6px 14px rgba(0,0,0,.28)}}
@keyframes ent-urge{0%,100%{transform:scale(1)}30%{transform:scale(1.045)}60%{transform:scale(1.015)}}
.ent-wa.ent-urge{animation:ent-urge .55s ease-in-out 2}
.ent-wa,.ent-dl,.ent-locked{position:relative;overflow:hidden;display:flex;align-items:center;gap:12px;
 width:100%;max-width:460px;min-height:74px;box-sizing:border-box;margin-left:auto;margin-right:auto;
 border-radius:999px;padding:9px 12px 9px 9px;text-align:left;text-decoration:none;font-family:inherit;
 will-change:transform;-webkit-tap-highlight-color:transparent;
 transition:transform .35s cubic-bezier(.34,1.56,.64,1)}
.ent-wa:focus-visible,.ent-dl:focus-visible,.ent-locked:focus-visible,.ent-btn:focus-visible{
 outline:3px solid #E7C98A;outline-offset:3px}
@keyframes ent-ripple{from{transform:scale(0);opacity:.55}to{transform:scale(2.6);opacity:0}}
.ent-ripple{position:absolute;width:120px;height:120px;margin:-60px 0 0 -60px;border-radius:50%;
 background:radial-gradient(closest-side,rgba(255,255,255,.65),rgba(255,255,255,0));
 pointer-events:none;animation:ent-ripple .65s ease-out both}
.ent-shine{position:absolute;top:-30%;bottom:-30%;left:-65%;width:42%;pointer-events:none;
 background:linear-gradient(100deg,transparent,rgba(255,255,255,.5),transparent);
 transform:skewX(-18deg);animation:ent-shine 3.2s ease-in-out infinite}
.ent-icon{flex:0 0 52px;width:52px;height:52px;border-radius:50%;display:flex;
 align-items:center;justify-content:center}
.ent-text{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.ent-main{font-size:18.5px;white-space:nowrap;font-weight:800;letter-spacing:-.01em;line-height:1.2}
.ent-small{font-size:12.5px;white-space:nowrap;font-weight:550;line-height:1.3}
.ent-chev{flex:0 0 38px;width:38px;height:38px;border-radius:50%;display:flex;
 align-items:center;justify-content:center}
@keyframes ent-nudge{0%,100%{transform:translateX(0)}50%{transform:translateX(3.5px)}}
.ent-wa .ent-chev svg,.ent-dl .ent-chev svg{animation:ent-nudge 1.5s ease-in-out infinite}
.ent-wa{background:linear-gradient(135deg,#1DB954 0%,#12994F 52%,#0C7A3E 100%);color:#fff;
 margin-top:20px;animation:ent-breathe 2.4s ease-in-out infinite}
.ent-wa .ent-icon{animation:ent-icon-ring 2.4s ease-in-out infinite;background:#0B3D24;box-shadow:inset 0 1px 0 rgba(255,255,255,.25),0 6px 14px rgba(0,0,0,.28)}
.ent-wa .ent-small{color:rgba(255,255,255,.88)}
.ent-wa .ent-chev{background:rgba(0,0,0,.20)}
.ent-wa:active{transform:scale(.965)}
.ent-wa-done{min-height:0;background:rgba(37,211,102,.13);color:#F5F0E6;animation:none;
 border:1px solid rgba(47,230,115,.4);box-shadow:none;padding:13px 18px;justify-content:center;gap:11px}
.ent-wa-done .ent-check svg path{stroke-dasharray:24;stroke-dashoffset:24;
 animation:ent-draw .6s .15s ease-out forwards}
@keyframes ent-draw{to{stroke-dashoffset:0}}
@keyframes ent-pop{0%{transform:scale(.94);opacity:.4}60%{transform:scale(1.03)}100%{transform:scale(1);opacity:1}}
.ent-dl.ent-pop{animation:ent-pop .55s cubic-bezier(.22,1,.36,1),ent-breathe-gold 2.4s .55s ease-in-out infinite}
.ent-wa-done .ent-check{flex:0 0 28px;width:28px;height:28px;border-radius:50%;
 background:#25D366;color:#07301A;display:flex;align-items:center;justify-content:center}
.ent-wa-done .ent-text{flex:0 1 auto}
.ent-wa-done .ent-main{font-size:15.5px}
.ent-wa-done .ent-small{color:rgba(245,240,230,.68);font-size:12.5px}
.ent-locked{margin-top:14px;background:rgba(245,240,230,.06);color:rgba(245,240,230,.72);
 border:1.5px dashed rgba(217,190,140,.55);cursor:not-allowed;box-shadow:none;
 backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
.ent-locked .ent-icon{background:rgba(245,240,230,.08);border:1px solid rgba(217,190,140,.3)}
.ent-locked .ent-small{color:rgba(245,240,230,.6)}
@keyframes ent-shake{0%,100%{transform:translateX(0)}20%{transform:translateX(-5px)}
 45%{transform:translateX(5px)}70%{transform:translateX(-3px)}90%{transform:translateX(2px)}}
.ent-locked.ent-shake{animation:ent-shake .42s ease-in-out}
.ent-hint{min-height:20px;margin:10px auto 0;text-align:center;font-size:13.5px;font-weight:650;
 color:#E7C98A;opacity:0}
@keyframes ent-hint-in{from{opacity:0;transform:translateY(-3px)}to{opacity:1;transform:none}}
.ent-hint.show{animation:ent-hint-in .3s ease-out both}
.ent-reward{margin:12px auto 0;text-align:center;font-size:13px;font-weight:600;
 color:rgba(245,240,230,.78)}
.ent-reward b{color:#E7C98A}
.ent-dl{margin-top:14px;border:0;cursor:pointer;color:#2A2010;
 background:linear-gradient(135deg,#F0D9A4 0%,#D9BE8C 48%,#B59A69 100%);
 animation:ent-breathe-gold 2.4s ease-in-out infinite}
.ent-dl .ent-icon{background:#2A2010;box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 6px 14px rgba(0,0,0,.3)}
.ent-dl .ent-small{color:rgba(42,32,16,.72)}
.ent-dl .ent-chev{background:rgba(42,32,16,.14)}
.ent-dl:active{transform:scale(.965)}
.ent-steps{list-style:none;margin:26px auto 4px;padding:0;max-width:430px;text-align:left;
 display:flex;flex-direction:column;gap:13px}
.ent-steps li{display:flex;gap:12px;align-items:center;font-size:14.5px;line-height:1.4;
 color:rgba(245,240,230,.86)}
.ent-steps .ent-dot{width:26px;height:26px;flex:0 0 26px;border-radius:50%;
 border:1px solid rgba(217,190,140,.65);color:#E7C98A;display:flex;align-items:center;
 justify-content:center;font-size:12.5px;font-weight:800}
.ent-steps li.done{color:rgba(245,240,230,.55)}
.ent-steps li.done .ent-dot{background:#D9BE8C;border-color:#D9BE8C;color:#2A2010}
.ent-steps li.now .ent-dot{animation:ent-dot-ring 1.8s ease-in-out infinite}
@keyframes ent-dot-ring{0%,100%{box-shadow:0 0 0 0 rgba(217,190,140,.55)}
 50%{box-shadow:0 0 0 7px rgba(217,190,140,0)}}
.ent-mail{font-size:12.5px;line-height:1.6;color:rgba(245,240,230,.58);
 margin:18px auto 4px;max-width:430px;text-align:center}
.ent-mail b{color:rgba(245,240,230,.92)}
.confirm .linkbtn{color:#E7C98A;text-underline-offset:3px;font-size:13.5px}
.ent-row{display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin:14px 0 4px}
.ent-btn{border:1px solid rgba(217,190,140,.45);background:rgba(245,240,230,.07);
 color:#F5F0E6;padding:11px 18px;border-radius:999px;font-size:13.5px;font-weight:650;
 cursor:pointer;text-decoration:none;display:inline-block;font-family:inherit}
.ent-status{font-size:14px;line-height:1.65;color:rgba(245,240,230,.72);margin:14px 0;text-align:center}
.ent-status b{color:#F5F0E6}
.ent-badge{width:74px;height:74px;margin:8px auto 4px;border-radius:50%;
 border:1px solid rgba(217,190,140,.55);background:rgba(245,240,230,.06);
 display:flex;align-items:center;justify-content:center}
.ent-others{margin-top:28px;border-top:1px solid rgba(217,190,140,.28);padding-top:22px;text-align:left}
.ent-others>p{color:rgba(245,240,230,.86);font-size:15px;line-height:1.55}
.ent-other{display:flex;gap:14px;align-items:center;width:100%;text-align:left;
 background:rgba(245,240,230,.06);border:1px solid rgba(217,190,140,.32);color:#F5F0E6;
 border-radius:20px;padding:12px 14px;margin:10px 0;cursor:pointer;font:inherit}
.ent-other img{width:44px;aspect-ratio:2/3;object-fit:cover;border-radius:3px 6px 6px 3px;
 border:1px solid rgba(217,190,140,.5)}
.ent-other b{display:block;font-size:15px}.ent-other span{font-size:13px;color:rgba(245,240,230,.62)}
.ent-offer{margin-top:26px;background:rgba(217,190,140,.12);
 border:1px solid rgba(217,190,140,.45);color:#F5F0E6;padding:26px 20px;
 text-align:center;border-radius:26px}
.ent-offer a{display:inline-block;background:linear-gradient(135deg,#F0D9A4,#B59A69);
 color:#2A2010;padding:15px 28px;border-radius:999px;text-decoration:none;
 font-weight:800;letter-spacing:.08em;margin-top:14px;font-size:14px}
.ent-wake{color:#8A6D2F;font-size:13.5px;margin-top:10px;text-align:center}
@media(prefers-reduced-motion:reduce){
 .ent-wa,.ent-dl,.ent-cover,.ent-bar span,.ent-coverglow,.ent-title em,
 .ent-wa .ent-icon,.ent-chev svg,.ent-steps li.now .ent-dot,.confirm.show{animation:none}
 .ent-shine,.ent-flash{display:none}
 .ent-bar span{transition:none}
 .ent-hint.show{animation:none;opacity:1}}`;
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

/* ---------- tarjeta de entrega (confirmación nueva) ---------- */
function showDelivery({name, email, book, downloadUrl, deliveryUrl, emailStatus, whatsappUrl = WHATSAPP_URL}) {
  whatsappUrl = whatsappUrl || WHATSAPP_URL; // backend viejo/sin desplegar: igual hay botón
  const form = $('#leadForm'), c = $('#confirm');
  if (form) form.style.display = 'none';
  if (!c) return;
  const first = (name || '').trim().split(' ')[0];
  const mailLine = emailStatus === 'sent'
    ? `También te escribimos a <b>${esc(email)}</b>. ¿No lo ves? Revisa Spam y Promociones.`
    : emailStatus === 'failed'
    ? `El correo a <b>${esc(email)}</b> no salió esta vez, pero no pasa nada: únete al grupo y al volver tu descarga estará aquí.`
    : `Únete al grupo y al volver tu descarga estará en esta misma página.`;
  const others = Object.values(BOOKS).filter(b => b.slug !== book.slug);
  c.innerHTML = `
    <div class="ent-flash" aria-hidden="true"></div>
    <div class="ent-kicker">KELO LIBRARY · TU LIBRO GRATIS</div>
    <div class="ent-coverwrap"><div class="ent-coverglow" aria-hidden="true"></div>
      <img class="ent-cover" src="${esc(book.cover || BOOKS[book.slug]?.cover || '')}" alt="Portada de ${esc(book.title)}"></div>
    <h2 class="ent-title">${first ? esc(first) + ', tu libro está' : 'Tu libro está'}<br>a <em>un toque.</em></h2>
    <p class="ent-bookmeta">${esc(book.title)} · ${book.pages} páginas</p>
    <div class="ent-progress" aria-hidden="true">
      <div class="ent-bar"><span id="entBarFill"></span></div>
      <div class="ent-progress-label"><span id="entProgressText"><b>Ya hiciste lo difícil</b> · Solo falta 1 paso</span><span id="entProgressPct">2 de 3</span></div>
    </div>
    <a class="ent-wa" id="entWa" href="${esc(whatsappUrl)}" target="_blank" rel="noopener">
      <span class="ent-icon">${ICONS.wa}</span>
      <span class="ent-text"><span class="ent-main">Unirme al grupo</span>
      <span class="ent-small">Gratis · 10 s · sin tarjeta</span></span>
      <span class="ent-chev">${ICONS.chevron}</span>
      <span class="ent-shine" aria-hidden="true"></span></a>
    <div id="entGate"></div>
    <p class="ent-hint" id="entHint" aria-live="polite"></p>
    <p class="ent-reward" id="entReward">Al unirte, <b>tu descarga se abre aquí mismo</b>.</p>
    <ol class="ent-steps">
      <li class="done"><span class="ent-dot">${ICONS.check}</span><span>Tu nombre y tu correo ya están guardados.</span></li>
      <li id="entStep2" class="now"><span class="ent-dot">2</span><span>Únete al grupo de estudiantes KELO Academy.</span></li>
      <li id="entStep3"><span class="ent-dot">3</span><span>Vuelve aquí y descarga tu libro.</span></li>
    </ol>
    <p class="ent-mail" role="status">${mailLine}</p>
    <div class="ent-row">
      <button class="linkbtn" id="entFix" type="button">Corregir mi correo</button>
      <button class="linkbtn" id="entResend" type="button">Reenviar el correo</button>
    </div>
    <p class="ent-status" id="entMsg"></p>
    ${lastLead ? `<div class="ent-others"><p style="margin:0 0 4px"><strong>¿Quieres otro libro gratis?</strong> Un toque y es tuyo, sin volver a escribir tus datos:</p>
      ${others.map(b => `<button class="ent-other" type="button" data-book="${b.slug}">
        <img src="${esc(b.cover)}" alt=""><span><b>${esc(b.title)}</b>
        <span>${b.pages} páginas · Comenta ${esc(b.keyword)} en los videos</span></span></button>`).join('')}
    </div>` : ''}
    <div class="ent-offer">
      <p style="margin:0;line-height:1.65">Ya tienes el conocimiento.<br><strong>Ahora entrénalo contra el reloj.</strong></p>
      <a href="../academy/biblioteca/">DESCUBRIR KELO ACADEMY</a>
    </div>`;
  c.classList.add('show');
  rememberBook(book.title);
  c.scrollIntoView({behavior:'smooth', block:'start'});
  // Puerta del grupo: sin descarga hasta tocar «Unirme». El desbloqueo se
  // guarda en sessionStorage para que al volver de WhatsApp siga abierto.
  const gate = $('#entGate');
  const joined = () => { try { return sessionStorage.getItem('kelo-wa-joined') === '1'; } catch { return false; } };
  const paintGate = () => {
    if (!gate) return;
    const wa = $('#entWa');
    const fill = $('#entBarFill'), pText = $('#entProgressText'), pPct = $('#entProgressPct');
    if (joined()) {
      if (fill) fill.style.width = '100%';
      if (pText) pText.innerHTML = '<b>3 de 3</b> · Tu libro está abierto';
      if (pPct) pPct.textContent = '100%';
      const reward = $('#entReward'); if (reward) reward.innerHTML = 'Descárgalo ahora y <b>empieza hoy mismo</b>.';
      const st2 = $('#entStep2');
      if (st2 && !st2.classList.contains('done')) {
        st2.classList.add('done');
        st2.querySelector('.ent-dot').innerHTML = ICONS.check;
      }
      if (wa && !wa.classList.contains('ent-wa-done')) {
        wa.classList.add('ent-wa-done');
        wa.innerHTML = `<span class="ent-check">${ICONS.check}</span>` +
          '<span class="ent-text"><span class="ent-main">Ya estás dentro del grupo</span>' +
          '<span class="ent-small">Toca para volver al grupo</span></span>';
      }
      gate.innerHTML = `<a class="ent-dl ent-pop" href="${esc(downloadUrl)}" download>
          <span class="ent-icon">${ICONS.download}</span>
          <span class="ent-text"><span class="ent-main">Descargar mi libro</span>
          <span class="ent-small">PDF listo${book.size ? ' · ' + esc(book.size) : ''}</span></span>
          <span class="ent-chev">${ICONS.chevronDark}</span>
          <span class="ent-shine" aria-hidden="true"></span></a>
        <div class="ent-row">
          <a class="ent-btn" href="${esc(downloadUrl)}" target="_blank" rel="noopener">Abrir en el teléfono</a>
          ${deliveryUrl ? '<button class="ent-btn" id="entCopy" type="button">Copiar mi enlace</button>' : ''}
          ${/@gmail\.com$/i.test(email || '') ? '<a class="ent-btn" href="https://mail.google.com" target="_blank" rel="noopener">Abrir Gmail</a>' : ''}
        </div>`;
      $('#entCopy')?.addEventListener('click', async e => {
        try { await navigator.clipboard.writeText(deliveryUrl); e.target.textContent = 'Enlace copiado'; }
        catch { $('#entMsg').textContent = deliveryUrl; }
      });
    } else {
      gate.innerHTML = `<button class="ent-locked" id="entLocked" type="button" aria-disabled="true"
        aria-label="Descargar mi libro, bloqueado hasta unirte al grupo">
        <span class="ent-icon">${ICONS.lock}</span>
        <span class="ent-text"><span class="ent-main">Descargar mi libro</span>
        <span class="ent-small">Bloqueado hasta unirte</span></span></button>`;
    }
  };
  paintGate();
  const buzz = pattern => { try { navigator.vibrate?.(pattern); } catch { /* sin háptica */ } };
  const ripple = (el, e) => {
    const r = el.getBoundingClientRect(), span = document.createElement('span');
    span.className = 'ent-ripple';
    span.style.left = ((e.clientX ?? r.left + r.width / 2) - r.left) + 'px';
    span.style.top = ((e.clientY ?? r.top + r.height / 2) - r.top) + 'px';
    el.append(span); setTimeout(() => span.remove(), 700);
  };
  let celebrated = false;
  const celebrate = () => {
    if (celebrated || !joined()) return; celebrated = true;
    c.classList.add('ent-celebrate'); buzz([10, 50, 14]);
    setTimeout(() => c.classList.remove('ent-celebrate'), 1200);
  };
  if (joined()) setTimeout(celebrate, 350);
  gate?.addEventListener('click', e => {
    const locked = e.target.closest('#entLocked');
    if (locked) {
      buzz(18);
      locked.classList.remove('ent-shake'); void locked.offsetWidth;
      locked.classList.add('ent-shake');
      const hint = $('#entHint');
      if (hint) { hint.textContent = 'Primero únete al grupo: toca el botón verde.'; hint.classList.add('show'); }
      const wa = $('#entWa');
      if (wa) { wa.classList.remove('ent-urge'); void wa.offsetWidth; wa.classList.add('ent-urge');
        setTimeout(() => wa.classList.remove('ent-urge'), 1200); }
      return;
    }
    const dl = e.target.closest('.ent-dl');
    if (dl) { ripple(dl, e); buzz(12); }
  });
  $('#entWa')?.addEventListener('pointerdown', e => { ripple(e.currentTarget, e); buzz(12); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) celebrate(); });
  $('#entWa')?.addEventListener('click', () => {
    try { sessionStorage.setItem('kelo-wa-joined', '1'); } catch { /* sin storage: desbloquea igual abajo */ }
    // Breve espera para que WhatsApp abra; al volver, ya está desbloqueado.
    setTimeout(() => { paintGate(); celebrate(); }, 1200);
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) paintGate(); });
  $('#entFix')?.addEventListener('click', () => {
    c.classList.remove('show'); if (form) { form.style.display = ''; $('#email')?.focus();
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
    } catch { msg.textContent = 'El servidor está despertando. Inténtalo en un minuto; tu paso al grupo sigue aquí arriba.'; }
  });
  c.querySelectorAll('[data-book]').forEach(btn => btn.addEventListener('click', () => {
    current = BOOKS[btn.dataset.book];
    submitLead(lastLead.name, lastLead.email, lastLead.marketing_consent);
  }));
}

/* ---------- envío del formulario (con fallback que igual entrega) ---------- */
async function submitLead(name, email, consent) {
  if (busy) return; busy = true;
  const btn = $('#submitBtn'), err = $('#formErr');
  if (btn) { btn.disabled = true; btn.textContent = 'PREPARANDO TU LIBRO…'; }
  if (err) err.textContent = '';
  const wake = setTimeout(() => { if (err) err.innerHTML =
    '<span class="ent-wake">Despertando el servidor… puede tardar unos segundos. Tu libro viene en camino.</span>'; }, 3000);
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
  try {
    const r = await fetch(`${API}/library-api/lead`, {method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({name, email, book:current.slug, consent:!!consent,
        utm:lead.utm, platform:lead.platform, campaign:lead.campaign,
        video_id:lead.video_id, website:$('#website')?.value || ''}),
      signal:AbortSignal.timeout(12000)});
    const d = await r.json().catch(() => null);
    if (!r.ok || !d?.ok) throw new Error(d?.error || 'backend');
    showDelivery({name, email, book:d.book, downloadUrl:d.downloadUrl,
      deliveryUrl:d.deliveryUrl, emailStatus:d.emailStatus, whatsappUrl:d.whatsappUrl});
  } catch (e) {
    // Backend dormido/sin desplegar o error de validación del servidor:
    // si es validación (mensaje claro) se muestra; si es red, se entrega igual.
    if (e.message && e.message !== 'backend' && !/fetch|abort|timeout|network/i.test(e.message)) {
      if (err) err.textContent = e.message;
    } else {
      await fallbackSave(lead);
      const book = BOOKS[current.slug];
      showDelivery({name, email, book, downloadUrl:RAW + book.file,
        deliveryUrl:null, emailStatus:'pending_provider', whatsappUrl:WHATSAPP_URL});
    }
  } finally {
    clearTimeout(wake); busy = false;
    if (btn) { btn.disabled = false; btn.textContent = 'QUIERO MI LIBRO GRATIS'; }
  }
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
async function openDeliveryToken(token) {
  const c = $('#confirm'); if (!c) return;
  $('#leadForm') && ($('#leadForm').style.display = 'none');
  c.innerHTML = `<div class="ent-badge" aria-hidden="true">${ICONS.book}</div>` +
    '<h2 class="ent-title">Abriendo tu libro…</h2>' +
    '<p class="ent-status">Un segundo, estamos verificando tu enlace.</p>';
  c.classList.add('show');
  try {
    const r = await fetch(`${API}/library-api/delivery/${encodeURIComponent(token)}`,
      {signal:AbortSignal.timeout(20000)});
    const d = await r.json().catch(() => null);
    if (!r.ok || !d?.ok) throw new Error(d?.error || 'invalid');
    current = BOOKS[d.book.slug] || current;
    showDelivery({name:'', email:'', book:d.book, downloadUrl:d.downloadUrl,
      deliveryUrl:location.href, emailStatus:'sent', whatsappUrl:d.whatsappUrl});
  } catch (e) {
    // Token opaco: sin backend no se puede saber qué libro es. Honestidad total.
    const invalid = e.message && e.message !== 'invalid' && !/fetch|abort|timeout|network/i.test(e.message);
    c.innerHTML = `<div class="ent-badge" aria-hidden="true">${ICONS.book}</div>
      <h2 class="ent-title">${invalid ? 'Este enlace ya no es válido' : 'El servidor está despertando'}</h2>
      <p class="ent-status">${invalid ? esc(e.message)
        : 'Tu enlace es correcto, pero el servidor tardó demasiado en responder. Espera un minuto y recarga esta página, o pide tu libro otra vez gratis aquí abajo.'}</p>
      <button class="ent-dl" type="button" id="entAgain">
        <span class="ent-icon">${ICONS.download}</span>
        <span class="ent-text"><span class="ent-main">Pedir mi libro gratis</span>
        <span class="ent-small">Gratis · sin tarjeta</span></span>
        <span class="ent-chev">${ICONS.chevronDark}</span>
        <span class="ent-shine" aria-hidden="true"></span></button>`;
    $('#entAgain')?.addEventListener('click', () => {
      c.classList.remove('show');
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
