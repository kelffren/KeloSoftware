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
.ent-dl{display:block;background:var(--green,#263D30);color:#F5F0E6;text-decoration:none;text-align:center;
 padding:19px 18px;font-weight:800;letter-spacing:.1em;font-size:16px;margin:20px 0 12px;border:0;width:100%;cursor:pointer}
.ent-dl:active{transform:scale(.985)}
.ent-wa{display:block;background:#25D366;color:#0B2E1F;text-decoration:none;text-align:center;
 padding:19px 18px;font-weight:800;letter-spacing:.04em;font-size:17px;margin:20px 0 12px}
.ent-locked{display:block;width:100%;background:#E9E2D2;color:#756C5E;text-align:center;
 padding:19px 18px;font-weight:800;letter-spacing:.1em;font-size:16px;margin:0 0 12px;border:0;cursor:not-allowed}
.ent-wa:active{transform:scale(.985)}
.ent-row{display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin:10px 0}
.ent-btn{border:1px solid var(--line,#E3DCCB);background:var(--paper,#FFFDF7);padding:12px 18px;
 font-size:14px;font-weight:600;cursor:pointer;text-decoration:none;color:inherit;display:inline-block}
.ent-status{font-size:14px;line-height:1.6;color:var(--mut,#756C5E);margin:14px 0}
.ent-status b{color:var(--ink,#25241F)}
.ent-cover{width:128px;aspect-ratio:2/3;object-fit:cover;border-radius:2px 7px 7px 2px;
 box-shadow:16px 20px 38px rgba(37,36,31,.3);margin:6px auto 4px;display:block}
.ent-others{margin-top:26px;border-top:1px solid var(--line,#E3DCCB);padding-top:20px;text-align:left}
.ent-other{display:flex;gap:14px;align-items:center;width:100%;text-align:left;background:var(--bg,#F5F0E6);
 border:1px solid var(--line,#E3DCCB);padding:12px 14px;margin:10px 0;cursor:pointer;font:inherit}
.ent-other img{width:44px;aspect-ratio:2/3;object-fit:cover;border-radius:2px 4px 4px 2px}
.ent-other b{display:block;font-size:15px}.ent-other span{font-size:13px;color:var(--mut,#756C5E)}
.ent-offer{margin-top:24px;background:var(--green,#263D30);color:#F5F0E6;padding:24px 20px;text-align:center}
.ent-offer a{display:inline-block;background:#F5F0E6;color:var(--green,#263D30);padding:14px 26px;
 text-decoration:none;font-weight:800;letter-spacing:.08em;margin-top:12px}
.ent-wake{color:#8A6D2F;font-size:13.5px;margin-top:10px;text-align:center}`;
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
    ? `📩 También te escribimos a <b>${esc(email)}</b>. Si no lo ves, revisa Spam y Promociones.`
    : emailStatus === 'failed'
    ? `El correo a <b>${esc(email)}</b> no salió esta vez, pero no pasa nada: tu enlace está dentro del grupo, aquí arriba. Únete y al volver ya lo tienes.`
    : `Tu enlace de descarga está dentro del grupo: únete aquí arriba y al volver ya lo tienes en esta misma página.`;
  const others = Object.values(BOOKS).filter(b => b.slug !== book.slug);
  c.innerHTML = `
    <div class="envelope" aria-hidden="true">🎁</div>
    <h2 class="serif" style="font-size:38px;margin:10px 0">Casi listo${first ? ', ' + esc(first) : ''}: tu libro te espera en el grupo</h2>
    <img class="ent-cover" src="${esc(book.cover || BOOKS[book.slug]?.cover || '')}" alt="Portada de ${esc(book.title)}">
    <p style="color:var(--mut);line-height:1.65"><strong>${esc(book.title)}</strong> · ${book.pages} páginas · PDF ligero ${esc(book.size || '')} para tu teléfono.</p>
    <a class="ent-wa" id="entWa" href="${esc(whatsappUrl)}" target="_blank" rel="noopener">💬 Unirme al grupo de WhatsApp</a>
    <div id="entGate"></div>
    <p class="ent-status" role="status">${mailLine}</p>
    <p class="ent-status">Así de simple: <b>1)</b> ya dejaste tu nombre y tu correo, <b>2)</b> únete gratis al grupo de estudiantes, <b>3)</b> en cuanto entres te sale el enlace y descargas tu libro aquí mismo. Y no entras solo por un PDF: dentro practicas inglés con estudiantes que están en lo mismo que tú, todos los días.</p>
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
    if (joined()) {
      gate.innerHTML = `<a class="ent-dl" href="${esc(downloadUrl)}" download>⬇ DESCARGAR MI LIBRO</a>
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
      gate.innerHTML = '<button class="ent-locked" type="button" disabled>🔒 DESCARGAR MI LIBRO</button>' +
        '<p class="ent-status">Tu enlace está dentro del grupo: toca el botón verde, únete a los estudiantes y vuelve aquí; tu descarga se desbloquea sola.</p>';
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
  // Medición del embudo (site/academy/funnel-events.mjs): el lead de la Biblioteca es la
  // etapa «lead» de la venta de Academy. Se anota en la cola local del mismo navegador, con
  // el origen (campaña/video) que ya trae el lead; nunca bloquea ni cambia la entrega.
  try {
    const fe = await import('../academy/funnel-events.mjs');
    fe.recordEvent(localStorage, 'lead', { source: 'biblioteca-' + current.slug, campaign: lead.campaign || '', video: lead.video_id || '' });
  } catch { /* la medición es opcional: el libro se entrega igual */ }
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
      <button class="ent-dl" type="button" id="entAgain">PEDIR MI LIBRO GRATIS</button>`;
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
