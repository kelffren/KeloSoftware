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

/* ---------- estilos propios (prefijo .ent-) ---------- */
const style = document.createElement('style');
style.textContent = `
/* kelo-library-apple-1 · confirmación estilo Apple: una acción evidente
   (WhatsApp respira), descarga cerrada sin duda hasta unirse. Solo UI. */
.confirm{border-radius:28px;padding:34px 22px 28px;box-shadow:0 24px 60px rgba(37,36,31,.12);
 font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text",Inter,system-ui,sans-serif}
.ent-title{font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display",Inter,system-ui,sans-serif;
 font-size:30px;font-weight:700;letter-spacing:-.02em;line-height:1.15;margin:8px 0 6px}
.ent-sub{color:var(--mut,#756C5E);font-size:15px;line-height:1.55;margin:0 auto 4px;max-width:420px}
@keyframes ent-breathe{0%,100%{transform:scale(1);box-shadow:0 10px 26px rgba(37,211,102,.35),0 0 0 0 rgba(37,211,102,.45)}
 50%{transform:scale(1.025);box-shadow:0 14px 34px rgba(37,211,102,.45),0 0 0 12px rgba(37,211,102,0)}}
@keyframes ent-breathe-dl{0%,100%{transform:scale(1);box-shadow:0 12px 28px rgba(38,61,48,.35),0 0 0 0 rgba(38,61,48,.35)}
 50%{transform:scale(1.025);box-shadow:0 16px 36px rgba(38,61,48,.45),0 0 0 12px rgba(38,61,48,0)}}
.ent-wa,.ent-dl,.ent-locked{display:flex;flex-direction:column;align-items:center;gap:3px;width:100%;
 box-sizing:border-box;text-align:center;text-decoration:none;border-radius:20px;padding:16px 18px 15px;
 font-family:inherit;will-change:transform}
.ent-chip{font-size:11px;font-weight:800;letter-spacing:.14em;padding:4px 10px;border-radius:999px;margin-bottom:5px}
.ent-main{font-size:18px;font-weight:700;letter-spacing:-.01em;line-height:1.25}
.ent-small{font-size:13px;font-weight:500;opacity:.85;line-height:1.35}
.ent-wa{background:linear-gradient(180deg,#2BE06E,#1EBE5B);color:#fff;margin:22px 0 12px;
 animation:ent-breathe 2.2s ease-in-out infinite}
.ent-wa .ent-chip{background:rgba(255,255,255,.22);color:#fff}
.ent-wa:active{transform:scale(.98)}
.ent-wa-done{background:#EDF3EE;color:var(--green,#263D30);animation:none;box-shadow:none;
 border:1px solid #CBDCCF;margin:22px 0 12px}
.ent-wa-done .ent-chip{background:#DCE9DE;color:var(--green,#263D30)}
.ent-dl{background:linear-gradient(180deg,#2E4A3A,var(--green,#263D30));color:#F5F0E6;border:0;cursor:pointer;
 margin:0 0 12px;animation:ent-breathe-dl 2.2s ease-in-out infinite}
.ent-dl .ent-chip{background:rgba(245,240,230,.18);color:#F5F0E6}
.ent-dl:active{transform:scale(.98)}
.ent-locked{background:#EFE9DA;color:#9A917E;border:1.5px dashed #CFC4A8;margin:0 0 6px;
 cursor:not-allowed;opacity:.75;filter:grayscale(.35);-webkit-tap-highlight-color:transparent}
.ent-locked .ent-chip{background:#E2D9C4;color:#8A7F68}
.ent-locked .ent-main{font-weight:600}
.ent-steps{list-style:none;margin:22px auto 6px;padding:0;max-width:400px;text-align:left;
 display:flex;flex-direction:column;gap:12px}
.ent-steps li{display:flex;gap:12px;align-items:center;font-size:15px;line-height:1.45;color:#3D3A33}
.ent-steps b{width:28px;height:28px;flex:0 0 28px;border-radius:50%;background:var(--green,#263D30);
 color:#fff;display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:700}
.ent-steps li.done{color:var(--mut,#756C5E)}
.ent-steps li.done b{background:#B9C4BA}
.ent-mail{font-size:12.5px;line-height:1.55;color:var(--mut,#756C5E);margin:14px auto 4px;max-width:420px}
.ent-mail b{color:#3D3A33}
.ent-row{display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin:10px 0}
.ent-btn{border:1px solid var(--line,#E3DCCB);background:var(--paper,#FFFDF7);padding:12px 18px;border-radius:999px;
 font-size:14px;font-weight:600;cursor:pointer;text-decoration:none;color:inherit;display:inline-block}
.ent-status{font-size:14px;line-height:1.6;color:var(--mut,#756C5E);margin:14px 0}
.ent-status b{color:var(--ink,#25241F)}
.ent-cover{width:104px;aspect-ratio:2/3;object-fit:cover;border-radius:4px 10px 10px 4px;
 box-shadow:14px 18px 34px rgba(37,36,31,.28);margin:14px auto 10px;display:block}
.ent-others{margin-top:26px;border-top:1px solid var(--line,#E3DCCB);padding-top:20px;text-align:left}
.ent-other{display:flex;gap:14px;align-items:center;width:100%;text-align:left;background:var(--bg,#F5F0E6);
 border:1px solid var(--line,#E3DCCB);border-radius:18px;padding:12px 14px;margin:10px 0;cursor:pointer;font:inherit}
.ent-other img{width:44px;aspect-ratio:2/3;object-fit:cover;border-radius:2px 4px 4px 2px}
.ent-other b{display:block;font-size:15px}.ent-other span{font-size:13px;color:var(--mut,#756C5E)}
.ent-offer{margin-top:24px;background:var(--green,#263D30);color:#F5F0E6;padding:24px 20px;
 text-align:center;border-radius:24px}
.ent-offer a{display:inline-block;background:#F5F0E6;color:var(--green,#263D30);padding:14px 26px;border-radius:999px;
 text-decoration:none;font-weight:800;letter-spacing:.08em;margin-top:12px}
.ent-wake{color:#8A6D2F;font-size:13.5px;margin-top:10px;text-align:center}
@media(prefers-reduced-motion:reduce){.ent-wa,.ent-dl{animation:none}}`;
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
    ? `📩 También te escribimos a <b>${esc(email)}</b>. ¿No lo ves? Revisa Spam y Promociones.`
    : emailStatus === 'failed'
    ? `El correo a <b>${esc(email)}</b> no salió esta vez, pero no pasa nada: únete al grupo y al volver tu descarga estará aquí.`
    : `Únete al grupo y al volver tu descarga estará en esta misma página.`;
  const others = Object.values(BOOKS).filter(b => b.slug !== book.slug);
  c.innerHTML = `
    <div class="envelope" aria-hidden="true">🎁</div>
    <h2 class="ent-title">Casi listo${first ? ', ' + esc(first) : ''}</h2>
    <p class="ent-sub">Tu libro te espera en el grupo de estudiantes.</p>
    <img class="ent-cover" src="${esc(book.cover || BOOKS[book.slug]?.cover || '')}" alt="Portada de ${esc(book.title)}">
    <p class="ent-sub"><strong>${esc(book.title)}</strong> · ${book.pages} páginas · PDF ligero ${esc(book.size || '')}</p>
    <a class="ent-wa" id="entWa" href="${esc(whatsappUrl)}" target="_blank" rel="noopener">
      <span class="ent-chip">PASO 1 · TOCA AQUÍ</span>
      <span class="ent-main">💬 Unirme al grupo de WhatsApp</span>
      <span class="ent-small">Gratis · tardas unos segundos</span></a>
    <div id="entGate"></div>
    <ol class="ent-steps">
      <li class="done"><b>✓</b><span>Ya dejaste tu nombre y tu correo.</span></li>
      <li><b>2</b><span>Únete gratis al grupo de estudiantes.</span></li>
      <li><b>3</b><span>Vuelve aquí y descarga tu libro. Dentro practicas inglés todos los días.</span></li>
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
  c.scrollIntoView({behavior:'smooth', block:'center'});
  // Puerta del grupo: sin descarga hasta tocar «Unirme». El desbloqueo se
  // guarda en sessionStorage para que al volver de WhatsApp siga abierto.
  const gate = $('#entGate');
  const joined = () => { try { return sessionStorage.getItem('kelo-wa-joined') === '1'; } catch { return false; } };
  const paintGate = () => {
    if (!gate) return;
    const wa = $('#entWa');
    if (joined()) {
      if (wa && !wa.classList.contains('ent-wa-done')) {
        wa.classList.add('ent-wa-done');
        wa.innerHTML = '<span class="ent-chip">PASO 1 · HECHO ✓</span>' +
          '<span class="ent-main">Ya estás dentro del grupo</span>' +
          '<span class="ent-small">Ahora descarga tu libro aquí abajo</span>';
      }
      gate.innerHTML = `<a class="ent-dl" href="${esc(downloadUrl)}" download>
          <span class="ent-chip">PASO 2 · YA PUEDES</span>
          <span class="ent-main">⬇ Descargar mi libro</span>
          <span class="ent-small">PDF listo para tu teléfono</span></a>
        <div class="ent-row">
          <a class="ent-btn" href="${esc(downloadUrl)}" target="_blank" rel="noopener">Abrir en el teléfono</a>
          ${deliveryUrl ? '<button class="ent-btn" id="entCopy" type="button">Copiar mi enlace</button>' : ''}
          ${/@gmail\.com$/i.test(email || '') ? '<a class="ent-btn" href="https://mail.google.com" target="_blank" rel="noopener">Abrir Gmail</a>' : ''}
        </div>`;
      $('#entCopy')?.addEventListener('click', async e => {
        try { await navigator.clipboard.writeText(deliveryUrl); e.target.textContent = '✓ Enlace copiado'; }
        catch { $('#entMsg').textContent = deliveryUrl; }
      });
    } else {
      gate.innerHTML = '<button class="ent-locked" type="button" disabled aria-disabled="true">' +
        '<span class="ent-chip">PASO 2</span>' +
        '<span class="ent-main">🔒 Descargar mi libro</span>' +
        '<span class="ent-small">Se desbloquea al unirte al grupo</span></button>';
    }
  };
  paintGate();
  $('#entWa')?.addEventListener('click', () => {
    try { sessionStorage.setItem('kelo-wa-joined', '1'); } catch { /* sin storage: desbloquea igual abajo */ }
    // Breve espera para que WhatsApp abra; al volver, ya está desbloqueado.
    setTimeout(paintGate, 1200);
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
  c.innerHTML = '<div class="envelope" aria-hidden="true">🎁</div>' +
    '<h2 class="serif" style="font-size:34px;margin:10px 0">Abriendo tu libro…</h2>' +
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
    c.innerHTML = `<div class="envelope" aria-hidden="true">📚</div>
      <h2 class="serif" style="font-size:34px;margin:10px 0">${invalid ? 'Este enlace ya no es válido' : 'El servidor está despertando'}</h2>
      <p class="ent-status">${invalid ? esc(e.message)
        : 'Tu enlace es correcto, pero el servidor tardó demasiado en responder. Espera un minuto y recarga esta página, o pide tu libro otra vez gratis aquí abajo.'}</p>
      <button class="ent-dl" type="button" id="entAgain"><span class="ent-main">Pedir mi libro gratis</span></button>`;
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
