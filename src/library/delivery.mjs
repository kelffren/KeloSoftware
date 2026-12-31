// KELO Library · Motor de entrega de libros gratuitos (workflow completo)
//
// GUÍA RÁPIDA (60 segundos)
// --------------------------
// Qué hace: recibe el formulario de la landing, guarda el contacto (best-effort),
// firma un enlace de entrega personal (HMAC, 30 días), envía el correo si hay
// proveedor conectado y SIEMPRE devuelve la descarga en la misma respuesta.
// Principio: el libro llega aunque falle Supabase, aunque no haya correo y
// aunque el correo falle. Nunca se finge un envío: emailStatus dice la verdad.
//
// Dónde vive: se monta en server.mjs (Render) junto a mountMeet/mountPvp.
//   import {mountLibrary, createEmailSender} from './src/library/delivery.mjs';
//   mountLibrary(app,{secret,saveLead,sendEmail:createEmailSender(process.env),
//                     whatsappUrl:resolveWhatsappUrl(process.env)});
//
// Proveedor de correo (prioridad en createEmailSender):
//   1. Google Apps Script del fundador: el correo sale de su Gmail (gratis,
//      ~100/día). Solo hace falta APPS_SCRIPT_TOKEN en Render (el mismo valor
//      guardado en Propiedades del script; secreto, nunca en el repo).
//      APPS_SCRIPT_URL es opcional: sin ella se usa DEFAULT_APPS_SCRIPT_URL
//      (la URL /exec es pública; sin el token el script rechaza todo).
//   2. Resend, si existen RESEND_API_KEY + LIBRARY_FROM.
//   3. Ninguno: emailStatus='pending_provider' honesto, libro en pantalla igual.
// Comunidad de WhatsApp: el enlace de invitación del fundador va por defecto
// en código (DEFAULT_WHATSAPP_URL, público); WHATSAPP_COMMUNITY_URL en Render
// solo hace falta para cambiarlo sin desplegar código nuevo.
// Sin dependencias nuevas: solo node:crypto y fetch global.
//
// Rutas (todas JSON, Cache-Control: no-store):
//   POST /library-api/lead            formulario → {ok,book,downloadUrl,deliveryUrl,emailStatus,saved}
//   GET  /library-api/delivery/:token enlace del correo → {book,downloadUrl} | 410
//   POST /library-api/resend          {email,book} → respuesta genérica siempre
//   GET  /library-api/health          {ok,emailProvider,emailProviderName,lastEmail,whatsapp,books}
//   lastEmail = último intento de correo {at,provider,ok,book,to(máscara),error}
//   para diagnosticar sin logs de Render; nunca token ni correo completo.
//
// Seguridad: honeypot, rate limit por IP y por correo, token firmado con
// timingSafeEqual, el correo nunca se expone en respuestas de terceros y
// /resend no revela si un correo existe.
import {createHmac, randomUUID, timingSafeEqual} from 'node:crypto';

/** Base pública de los PDF ligeros (versiones teléfono) en el repo. */
const RAW_BASE = 'https://raw.githubusercontent.com/kelffren/KeloSoftware/main/libros/';
/** Landing pública: el enlace de entrega del correo apunta aquí con ?entrega=TOKEN. */
const LANDING = 'https://kelffren.github.io/KeloSoftware/kelobiblioteca/';

/**
 * Catálogo de libros gratuitos de captación. Única fuente de verdad del servidor:
 * el cliente trae su copia mínima solo para el fallback sin backend.
 * `file` = PDF ligero para teléfono; `size` = tamaño aproximado para la UI.
 */
export const BOOKS = [
  {slug:'el-codigo-del-ingles', title:'El Código del Inglés', keyword:'100', pages:120,
   file:'libro-01-el-codigo-del-ingles-telefono.pdf', size:'8.4 MB',
   cover:'https://kelffren.github.io/KeloSoftware/academy/biblioteca/portada-codigo.webp',
   tagline:'100 estructuras para construir miles de oraciones.'},
  {slug:'el-mapa-completo', title:'El Mapa Completo del Inglés', keyword:'MAPA', pages:138,
   file:'libro-10-el-mapa-completo-del-ingles-telefono.pdf', size:'8.7 MB',
   cover:'https://kelffren.github.io/KeloSoftware/academy/biblioteca/portada-mapa.webp',
   tagline:'Todo lo que necesitas estudiar, en el orden correcto.'},
  {slug:'el-secreto-del-ingles-rapido', title:'El Secreto del Inglés Rápido', keyword:'ESCUCHA', pages:57,
   file:'libro-03-el-secreto-del-ingles-rapido-telefono.pdf', size:'3.2 MB',
   cover:'https://kelffren.github.io/KeloSoftware/academy/biblioteca/portada-escucha.webp',
   tagline:'Entiende a los estadounidenses a velocidad real.'},
  {slug:'ingles-para-conseguir-trabajo', title:'Inglés para Conseguir Trabajo', keyword:'TRABAJO', pages:64,
   file:'libro-04-ingles-para-conseguir-trabajo-telefono.pdf', size:'3.0 MB',
   cover:'https://kelffren.github.io/KeloSoftware/academy/biblioteca/portada-trabajo.webp',
   tagline:'Las frases exactas para buscar empleo, pasar la entrevista y quedarte con el trabajo.'},
];
const bySlug = slug => BOOKS.find(b => b.slug === slug) || null;
/** URL directa del PDF ligero (destino final del rastreador de descarga). */
export const bookDownloadUrl = slug => { const b = bySlug(slug); return b ? RAW_BASE + b.file : null; };
/** Vista pública de un libro (sin campos internos) + URL de descarga directa. */
const publicBook = b => ({slug:b.slug, title:b.title, keyword:b.keyword, pages:b.pages,
  size:b.size, cover:b.cover, tagline:b.tagline, downloadUrl:RAW_BASE + b.file});

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const clean = (v, max=200) => typeof v === 'string' ? v.trim().slice(0, max) : '';
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---------------- Token de entrega firmado (HMAC-SHA256) ----------------
   Formato: base64url(JSON{book,email,exp}) + '.' + base64url(HMAC).
   No guarda estado en el servidor: verificar = recalcular la firma.       */
const TOKEN_TTL_MS = 30 * 24 * 3600 * 1000; // 30 días
export function signDeliveryToken({book, email}, secret, now = Date.now()) {
  const payload = Buffer.from(JSON.stringify({book, email, exp: now + TOKEN_TTL_MS})).toString('base64url');
  const sig = createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}
/** Devuelve {book,email,exp} si la firma y la caducidad son válidas; si no, null. */
export function verifyDeliveryToken(token, secret, now = Date.now()) {
  if (typeof token !== 'string' || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  const expected = createHmac('sha256', secret).update(payload).digest();
  let given; try { given = Buffer.from(sig, 'base64url'); } catch { return null; }
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!bySlug(data.book) || typeof data.exp !== 'number' || data.exp < now) return null;
    return data;
  } catch { return null; }
}

/* ---------------- Correo de entrega ----------------
   Estructura investigada (orden del fundador 2026-12-14, tras ver
   «??????» en iPhone): cero emojis (el emoji de regalo se rompía al codificarse),
   asunto claro, preheader, HTML ligero de aspecto personal, UN solo
   CTA a todo ancho visible sin scroll y WhatsApp subordinado como
   enlace de texto. El link DIRECTO rastreado del libro va sí o sí. */
export function buildEmail({name, book, deliveryUrl, whatsappUrl, downloadUrl}) {
  const first = clean(name, 60).split(' ')[0] || '';
  const subject = 'Tu libro gratuito de inglés está listo';
  const preheader = 'Descárgalo en un toque y guárdalo en tu teléfono.';
  const link = downloadUrl || deliveryUrl; // rastreado descargar.html o PDF directo
  const saludo = first ? `Tu libro está listo, ${esc(first)}` : 'Tu libro está listo';
  const wa = whatsappUrl
    ? `<p style="margin:0 0 18px;font-size:15px;line-height:1.6">¿Quieres practicar con otros estudiantes? <a href="${EMAIL_WHATSAPP_URL}" style="color:#263D30;font-weight:700">Únete gratis al grupo de WhatsApp</a> (opcional, tu libro ya es tuyo).</p>`
    : '';
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="color-scheme" content="light"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;background:#FFFFFF;font-family:Georgia,'Times New Roman',serif;color:#25241F">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${preheader}</div>
<div style="max-width:560px;margin:0 auto;padding:28px 22px;font-size:16px;line-height:1.6">
  <p style="letter-spacing:.28em;font-size:11px;color:#B59A69;font-weight:700;font-family:Arial,sans-serif;margin:0 0 18px">KELO LIBRARY</p>
  <h1 style="font-size:24px;line-height:1.25;margin:0 0 12px">${saludo}</h1>
  <p style="margin:0 0 20px">Aquí tienes <strong>${esc(book.title)}</strong>. ${esc(book.tagline)}</p>
  <p style="margin:0 0 10px"><a href="${esc(link)}" style="display:block;text-align:center;background:#263D30;color:#F5F0E6;text-decoration:none;padding:16px 20px;border-radius:10px;font-family:Arial,sans-serif;font-weight:700;font-size:16px;line-height:1.3">Descargar mi libro gratis (PDF)</a></p>
  <p style="margin:0 0 18px;font-size:13px;color:#756C5E;text-align:center">${book.pages} páginas · PDF ligero para tu teléfono (${book.size}) · edición completa y gratuita</p>
  <p style="margin:0 0 18px">Guarda este correo para volver a descargarlo cuando quieras.</p>
  ${wa}
  <p style="margin:0 0 4px">Kelffren, KELO Academy</p>
  <p style="margin:0 0 18px"><strong>P.D.</strong> Si el botón no abre, responde a este correo y te lo reenvío.</p>
  <hr style="border:0;border-top:1px solid #E3DCCB;margin:22px 0 14px">
  <p style="color:#756C5E;font-size:13px;line-height:1.6;margin:0">Recibiste este correo porque pediste este libro gratis en KELO Library. Sin tarjeta, sin suscripción obligatoria.</p>
</div></body></html>`;
  const text = `${first ? `Tu libro está listo, ${first}` : 'Tu libro está listo'}

Aquí tienes ${book.title}. ${book.tagline}

Descargar mi libro gratis (PDF): ${link}
${book.pages} páginas · PDF ligero para tu teléfono (${book.size}) · edición completa y gratuita

Guarda este correo para volver a descargarlo cuando quieras.
${whatsappUrl ? `
¿Quieres practicar con otros estudiantes? Únete gratis al grupo de WhatsApp (opcional, tu libro ya es tuyo): ${EMAIL_WHATSAPP_URL}
` : ''}
Kelffren, KELO Academy

P.D. Si el enlace no abre, responde a este correo y te lo reenvío.

Recibiste este correo porque pediste este libro gratis en KELO Library. Sin tarjeta, sin suscripción obligatoria.`;
  return {subject, html, text};
}

/**
 * Remitente con Resend (gratis hasta 3.000 correos/mes). Si faltan
 * RESEND_API_KEY o LIBRARY_FROM devuelve null = «sin proveedor» y el
 * workflow responde pending_provider sin fingir el envío.
 * fetchImpl inyectable para tests.
 */
export function createResendSender(env = process.env, fetchImpl = fetch) {
  const key = clean(env.RESEND_API_KEY, 500), from = clean(env.LIBRARY_FROM, 300);
  if (!key || !from) return null;
  const send = async ({to, subject, html, text}) => {
    const r = await fetchImpl('https://api.resend.com/emails', {
      method:'POST',
      headers:{Authorization:`Bearer ${key}`, 'Content-Type':'application/json'},
      body:JSON.stringify({from, to:[to], subject, html, text}),
      signal:AbortSignal.timeout(10000),
    });
    if (!r.ok) throw new Error('Resend ' + r.status);
    return r.json().catch(() => ({}));
  };
  send.provider = 'resend';
  return send;
}

/**
 * Enlace de la comunidad EN LOS CORREOS, traqueado (orden fundador
 * 2026-12-16): pasa por KELO Links (go/correo-whatsapp, cuenta el clic
 * en OVH) y redirige al grupo. Distinto del de la página del libro
 * (go/libro-grupo) para no mezclar orígenes. El destino se cambia en
 * el servidor (tracking_links), no aquí. Registro: kelo-links.
 */
export const EMAIL_WHATSAPP_URL = 'https://go.keloacademy.com/go/correo-whatsapp';

/** Enlace público de invitación al grupo de WhatsApp del fundador (2026-12-09). */
export const DEFAULT_WHATSAPP_URL =
  'https://chat.whatsapp.com/INM7pFrjq0G5iOP7OYiIk7?s=cl&p=i&iam=2';

/**
 * Enlace de la comunidad a usar: WHATSAPP_COMMUNITY_URL de Render si existe
 * (override, con trim), si no el enlace por defecto del fundador.
 */
export function resolveWhatsappUrl(env = process.env) {
  return clean(env.WHATSAPP_COMMUNITY_URL, 500) || DEFAULT_WHATSAPP_URL;
}

/** URL pública del Apps Script de entrega (sin el token no sirve de nada). */
export const DEFAULT_APPS_SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbw4qGWeaGv7HD9Aq-49CJe1mkW76o5KjgLmX6BZSEHUIXmo18agnhmBhrIy8LH1_2or/exec';

/**
 * Remitente con el Google Apps Script del fundador. Con correo ya
 * compuesto (subject/html/text) va por la rama probada tipo:'secuencia'
 * {tipo,correo,nombre,asunto,cuerpoHtml,cuerpoTexto,token} — así el correo
 * real lleva el link directo del libro sin tocar el script de Google.
 * Sin html, respaldo viejo {nombre,correo,libro,token}.
 * Sin APPS_SCRIPT_TOKEN devuelve null = «sin proveedor».
 * APPS_SCRIPT_URL solo hace falta si se reimplementa el script (nueva URL).
 *
 * Ojo redirección: Apps Script responde 302 a script.googleusercontent.com;
 * fetch con redirect:'follow' lo sigue convirtiendo el POST en GET (así
 * funciona Apps Script; verificado contra el endpoint real: responde el
 * JSON final {ok:true|false}). ok:false (p. ej. token_invalido) lanza:
 * emailStatus pasa a 'failed', nunca se finge el envío.
 * fetchImpl inyectable para tests.
 */
export function createAppsScriptSender(env = process.env, fetchImpl = fetch) {
  const token = clean(env.APPS_SCRIPT_TOKEN, 500); // trim: pegar con espacios no debe romper el envío
  if (!token) return null;
  const url = clean(env.APPS_SCRIPT_URL, 500) || DEFAULT_APPS_SCRIPT_URL;
  const send = async ({to, name = '', bookSlug = '', subject, html, text}) => {
    const payload = html
      ? {tipo:'secuencia', correo:to, nombre:name, asunto:subject,
         cuerpoHtml:html, cuerpoTexto:text, token}
      : {nombre:name, correo:to, libro:bookSlug, token};
    const r = await fetchImpl(url, {
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify(payload),
      redirect:'follow',
      signal:AbortSignal.timeout(15000),
    });
    if (!r.ok) throw new Error('Apps Script HTTP ' + r.status);
    let data = null;
    try { data = JSON.parse(await r.text()); } catch { /* respuesta no JSON */ }
    if (!data || data.ok !== true)
      throw new Error('Apps Script ' + (data?.error || 'respuesta_invalida'));
    return data;
  };
  send.provider = 'apps-script';
  return send;
}

/**
 * Proveedor de correo activo según el entorno, en orden de prioridad:
 * Apps Script (Gmail del fundador) → Resend → null (pending_provider).
 */
export function createEmailSender(env = process.env, fetchImpl = fetch) {
  return createAppsScriptSender(env, fetchImpl) || createResendSender(env, fetchImpl);
}

/* ---------------- Rate limit sencillo en memoria ---------------- */
function limiter(max, windowMs, now) {
  const hits = new Map();
  return key => {
    const t = now(), list = (hits.get(key) || []).filter(x => t - x < windowMs);
    if (list.length >= max) { hits.set(key, list); return false; }
    list.push(t); hits.set(key, list);
    if (hits.size > 5000) for (const [k, v] of hits) if (!v.some(x => t - x < windowMs)) hits.delete(k);
    return true;
  };
}


/** Máscara segura para diagnóstico: k***@gmail.com (nunca el correo completo). */
export function maskEmail(email) {
  const e = clean(email, 200).toLowerCase();
  const at = e.indexOf('@');
  if (at < 1) return '***';
  return e[0] + '***@' + e.slice(at + 1);
}
/** Resumen de error seguro para health: sin correos, sin URLs, máx. 160 chars. */
export function summarizeEmailError(err) {
  let msg = String(err?.message || err || 'error_desconocido');
  msg = msg.replace(/[^\s@]+@[^\s@]+/g, '***').replace(/https?:\/\/\S+/g, '[url]');
  return msg.replace(/\s+/g, ' ').trim().slice(0, 160) || 'error_desconocido';
}

/**
 * Monta las rutas de entrega en la app Express existente.
 * @param {object} app            app de Express (ya con express.json y CORS)
 * @param {object} opts
 * @param {string} opts.secret    secreto HMAC (LIBRARY_SECRET o ADMIN_KEY)
 * @param {Function} [opts.saveLead]  async (lead) => void; si lanza, se ignora
 * @param {Function} [opts.sendEmail] async ({to,name,bookSlug,subject,html,text}); null = sin proveedor
 * @param {string} [opts.whatsappUrl] enlace comunidad; por defecto DEFAULT_WHATSAPP_URL; '' explícito = no se menciona
 * @param {Function} [opts.now]   reloj inyectable para tests
 */
export function mountLibrary(app, {secret, legacySecret = null, saveLead, sendEmail, whatsappUrl = DEFAULT_WHATSAPP_URL, now = Date.now, countLeads = null, authorizeCount = null, onLead = null, trackDownloadUrl = null} = {}) {
  if (!secret || secret.length < 16) throw new Error('mountLibrary: secret de 16+ caracteres requerido');
  const ipLimit = limiter(10, 10 * 60 * 1000, now);      // 10 envíos / 10 min por IP
  const emailLimit = limiter(5, 24 * 3600 * 1000, now);   // 5 libros / día por correo
  const resendLimit = limiter(3, 60 * 60 * 1000, now);    // 3 reenvíos / hora por IP+correo
  const memory = []; // respaldo si saveLead falla: el lead no se pierde en silencio total
  let lastEmail = null; // diagnóstico del último intento (ver health)
  const recordEmail = (provider, ok, book, email, err) => {
    lastEmail = {at:new Date(now()).toISOString(), provider:provider || null,
      ok, book:book?.slug || null, to:maskEmail(email),
      error: ok ? null : summarizeEmailError(err)};
  };
  /** Link de descarga del correo: rastreado descargar.html si hay, si no PDF directo. */
  const trackedDownload = (email, book) => {
    let url = RAW_BASE + book.file;
    if (trackDownloadUrl) { try { url = trackDownloadUrl({email, book:book.slug}) || url; } catch { /* directo */ } }
    return url;
  };
  const ipOf = q => (q.get?.('x-forwarded-for')?.split(',').at(-1)?.trim()) || q.ip || 'unknown';
  const noStore = s => s.set('Cache-Control', 'no-store');

  /** Entrega completa para un lead válido: guardar + firmar + correo (todo best-effort salvo la descarga). */
  async function deliver(lead) {
    const book = bySlug(lead.book);
    let saved = 'memory';
    if (saveLead) { try { await saveLead(lead); saved = 'supabase'; } catch { /* nunca bloquea */ } }
    if (saved === 'memory') memory.push(lead);
    // Secuencia de correos: el lead con consentimiento entra solo; si el
    // motor falla, la entrega del libro nunca se rompe por eso.
    if (onLead && lead.marketing_consent) { try { await onLead(lead); } catch { /* best-effort */ } }
    const token = signDeliveryToken({book:book.slug, email:lead.email}, secret, now());
    const deliveryUrl = `${LANDING}?entrega=${token}`;
    const downloadUrl = trackedDownload(lead.email, book); // antes del correo: va dentro
    let emailStatus = 'pending_provider';
    if (!sendEmail) recordEmail(null, false, book, lead.email, new Error('pending_provider'));
    if (sendEmail) {
      try {
        const mail = buildEmail({name:lead.name, book, deliveryUrl, whatsappUrl, downloadUrl});
        await sendEmail({to:lead.email, name:lead.name, bookSlug:book.slug, ...mail});
        emailStatus = 'sent';
        recordEmail(sendEmail.provider, true, book, lead.email);
      } catch (err) {
        emailStatus = 'failed';
        recordEmail(sendEmail.provider, false, book, lead.email, err);
      }
    }
    return {ok:true, book:publicBook(book), downloadUrl,
            deliveryUrl, emailStatus, saved, whatsappUrl: whatsappUrl || null};
  }

  app.post('/library-api/lead', async (q, s) => {
    noStore(s);
    const b = q.body || {};
    if (clean(b.website)) return s.status(400).json({error:'No pudimos procesar el registro.'}); // honeypot
    const name = clean(b.name, 120), email = clean(b.email, 200).toLowerCase();
    const book = bySlug(clean(b.book, 80));
    if (name.length < 2) return s.status(400).json({error:'Escribe tu nombre para personalizar tu entrega.'});
    if (!EMAIL_RE.test(email)) return s.status(400).json({error:'Revisa tu correo: parece incompleto.'});
    if (!book) return s.status(400).json({error:'Ese libro no está en el catálogo gratuito.'});
    if (!ipLimit(ipOf(q))) return s.status(429).json({error:'Demasiados intentos. Espera unos minutos.'});
    if (!emailLimit(email)) return s.status(429).json({error:'Ya pediste varios libros hoy con este correo. Revisa tu bandeja o vuelve mañana.'});
    const lead = {
      id: randomUUID(), name, email, book: book.slug,
      platform: clean(b.platform, 120) || clean(b.utm?.utm_source, 120) || 'directo',
      campaign: clean(b.campaign, 120) || clean(b.utm?.utm_campaign, 120),
      video_id: clean(b.video_id, 120) || clean(b.utm?.utm_content, 120),
      utm: (b.utm && typeof b.utm === 'object') ? Object.fromEntries(
        Object.entries(b.utm).filter(([k]) => k.startsWith('utm_')).slice(0, 8)
          .map(([k, v]) => [k, clean(String(v), 200)])) : {},
      marketing_consent: b.consent === true,
      consent_at: new Date(now()).toISOString(), consent_version: 'v1-2026-12-09',
      email_status: sendEmail ? 'queued' : 'pending_provider',
      created_at: new Date(now()).toISOString(),
    };
    return s.json(await deliver(lead));
  });

  app.get('/library-api/delivery/:token', (q, s) => {
    noStore(s);
    const data = verifyDeliveryToken(q.params.token, secret, now()) || (legacySecret ? verifyDeliveryToken(q.params.token, legacySecret, now()) : null);
    if (!data) return s.status(410).json({
      error:'Este enlace de entrega ya no es válido o caducó. Pide tu libro otra vez gratis en la página principal.'});
    const book = bySlug(data.book);
    const downloadUrl = trackedDownload(data.email, book);
    return s.json({ok:true, book:publicBook(book), downloadUrl,
                   whatsappUrl: whatsappUrl || null});
  });

  app.post('/library-api/resend', async (q, s) => {
    noStore(s);
    const email = clean(q.body?.email, 200).toLowerCase();
    const book = bySlug(clean(q.body?.book, 80));
    // Respuesta genérica SIEMPRE: no revela si el correo existe ni si el libro es válido.
    const generic = {ok:true, message:'Si ese correo pidió este libro, te reenviamos el enlace. Revisa tu bandeja, Spam y Promociones.'};
    if (!EMAIL_RE.test(email) || !book) return s.json(generic);
    if (!resendLimit(ipOf(q) + '|' + email)) return s.json(generic);
    if (sendEmail) {
      const token = signDeliveryToken({book:book.slug, email}, secret, now());
      try {
        const mail = buildEmail({name:'', book, deliveryUrl:`${LANDING}?entrega=${token}`,
          whatsappUrl, downloadUrl:trackedDownload(email, book)});
        await sendEmail({to:email, name:'', bookSlug:book.slug, ...mail});
        recordEmail(sendEmail.provider, true, book, email);
      } catch (err) { recordEmail(sendEmail.provider, false, book, email, err); }
    }
    return s.json(generic);
  });


  // Conteo de correos para Business OS: SOLO agregados, jamás direcciones
  // ni nombres. Exige la autenticación inyectada (admin/equipo); sin ella
  // no se expone nada. Sin countLeads/authorizeCount montados = 503 honesto.
  app.get('/library-api/leads/count', async (q, s) => {
    noStore(s);
    if (!countLeads || !authorizeCount) return s.status(503).json({ok:false, error:'conteo_no_configurado'});
    let allowed = false;
    try { allowed = await authorizeCount(q); } catch { allowed = false; }
    if (!allowed) return s.status(401).json({ok:false, error:'no_autorizado'});
    try {
      const c = await countLeads();
      const porLibro = {};
      for (const b of BOOKS) porLibro[b.slug] = Math.max(0, Math.trunc(+c?.porLibro?.[b.slug]) || 0);
      const total = Math.max(0, Math.trunc(+c?.total) || 0);
      const ultimo = typeof c?.ultimo === 'string' && c.ultimo ? c.ultimo : null;
      return s.json({ok:true, total, porLibro, ultimo});
    } catch { return s.status(503).json({ok:false, error:'conteo_no_disponible'}); }
  });

  app.get('/library-api/health', (q, s) => {
    noStore(s);
    s.json({ok:true, emailProvider:!!sendEmail, emailProviderName:sendEmail?.provider || null,
            whatsapp:!!whatsappUrl, lastEmail,
            books:BOOKS.map(b => b.slug), memoryLeads:memory.length});
  });
  return {memory, get lastEmail() { return lastEmail; }};
}
