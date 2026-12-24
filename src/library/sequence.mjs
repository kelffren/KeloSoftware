// KELO Library · Secuencia automática de correos con videos de YouTube
//
// Qué hace: a cada lead que pidió un libro Y aceptó correos
// (marketing_consent=true) le envía 4 historias de YouTube, una cada 2 días
// en ventana 10:00–11:00 ET. Los leads actuales se enrolan al activarse el
// motor; cada lead nuevo con consentimiento entra solo al pedir el libro
// (hook onLead de delivery.mjs). Sin consentimiento o dado de baja: nunca.
//
// Seguridad/idempotencia: registro de envíos único (email,paso) en Supabase;
// se reclama la fila ANTES de enviar, así un reintento nunca duplica. Si las
// tablas de la migración aún no existen, el motor degrada honesto: no envía
// nada a ciegas (sin poder registrar, no se envía). Límite 80 correos/día,
// bajo el tope ~100/día de Apps Script/Gmail.
//
// Envío: Apps Script del fundador con payload tipo:'secuencia'
// {tipo,correo,nombre,asunto,cuerpoHtml,cuerpoTexto,token} — contrato exacto
// en docs/CONTRATO-APPS-SCRIPT-SECUENCIA.md. Baja con enlace firmado HMAC
// (mismo secreto que la entrega de libros), sin login.
//
// Rutas:
//   GET  /library-api/sequence/status       admin: elegibles/enviados/próximo/bajas
//   POST /library-api/sequence/test         admin {email,step?}: SOLO a ese correo
//   POST /library-api/sequence/tick         admin: fuerza un chequeo (respeta ventana)
//   GET  /library-api/sequence/unsubscribe/:token  baja sin login (respaldo viejo)
//   GET  /library-api/sequence/open?t=...    píxel 1×1 (respaldo viejo)
// Orden fundador 2026-12-13: ningún clic visible espera a Render dormido.
// Enlaces NUEVOS: baja/descarga = páginas estáticas GitHub Pages (instantáneas,
// beacon en 2º plano a la Edge Function); píxel = Edge Function Supabase
// (siempre despierta). Las rutas Render quedan solo para correos ya enviados.
import {createHmac, timingSafeEqual} from 'node:crypto';
import {DEFAULT_APPS_SCRIPT_URL, maskEmail, summarizeEmailError, bookDownloadUrl} from './delivery.mjs';

const clean = (v, max=200) => typeof v === 'string' ? v.trim().slice(0, max) : '';
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const SEQUENCE_DAILY_LIMIT = 80;

/** Pasos de la secuencia: copy persuasivo aprobado por el fundador (2026-12-13). */
export const SEQUENCE_STEPS = [
  {step:1, offsetDays:0, slug:'restaurante', title:'Cap. 1 · En el restaurante',
   url:'https://youtu.be/TQBBN3VYcZI',
   subject:'te grabé la escena del restaurante',
   story:'Ayer grabé una historia corta: un latino en un restaurante de Nueva York que no sabe pedir y termina comiendo lo que no quería. Me reí porque eso nos ha pasado a todos.',
   ps:'Si te pasa lo mismo en los restaurantes, respóndeme y te digo cuál es la frase que más te salva.'},
  {step:2, offsetDays:3, slug:'jefe', title:'Cap. 2 · Con tu jefe',
   url:'https://youtu.be/lhS251bO3E0',
   subject:'grabé lo que pasa cuando el jefe te habla rápido',
   story:'Esta semana grabé la escena del jefe: te habla rápido, tú dices "yes" a todo y después no sabes ni qué aceptaste. A mí me pasó trabajando, por eso la hice.',
   ps:'¿Tu jefe te habla así de rápido? Respóndeme y te paso la frase para pedirle que repita sin quedar mal.'},
  {step:3, offsetDays:7, slug:'apartamento', title:'Cap. 3 · El apartamento',
   url:'https://youtu.be/zcg2phVURwc',
   subject:'la escena del apartamento que casi me cuesta dinero',
   story:'Grabé la historia de firmar un apartamento sin entender el contrato. Esa escena la viví de cerca y casi sale cara, así que la dejé paso a paso, despacio.',
   ps:'Si estás buscando apartamento, respóndeme y te digo qué preguntar antes de firmar.'},
  {step:4, offsetDays:10, slug:'doctor', title:'Ep. 4 · En el doctor',
   url:'https://youtu.be/mDB5r4c37Ok',
   subject:'te grabé la escena del doctor',
   story:'Hoy te dejo la del doctor: llegar con un dolor y no saber decir dónde ni desde cuándo. Es de las escenas que más me piden, y quedó cortita.',
   ps:'Respóndeme si quieres y practicamos cómo decir lo que te duele, en dos frases.'},
  // Enlaces 5-7 públicos verificados en memoria 2026-12-12 (escuela Cap.4,
  // entrevista Ep.5 y banco Ep.6 en «kelo english»). Configurables aquí.
  {step:5, offsetDays:14, slug:'escuela', title:'Cap. 4 · La escuela de tu hijo',
   url:'https://youtu.be/aq0VvJhqDaY',
   subject:'te grabé la escena de la escuela',
   story:'Grabé la historia de cuando la escuela llama y uno no entiende qué le están diciendo de su hijo. Esa llamada pone nervioso a cualquiera, así que la dejé despacio, frase por frase.',
   ps:'Si tienes hijos en la escuela aquí, respóndeme y te digo la frase para pedir una reunión con la maestra.'},
  {step:6, offsetDays:17, slug:'entrevista', title:'Ep. 5 · La entrevista de trabajo',
   url:'https://youtu.be/s68h5QU5NtI',
   subject:'grabé la entrevista de trabajo, tal cual pasa',
   story:'Esta es la escena de la entrevista: te preguntan de tu experiencia y la cabeza se queda en blanco. La grabé como pasa de verdad, sin palabras raras.',
   ps:'¿Estás buscando trabajo? Respóndeme y practicamos tu primera respuesta, cortita.'},
  {step:7, offsetDays:21, slug:'banco', title:'Ep. 6 · En el banco',
   url:'https://youtu.be/PdROZfI3LIQ',
   subject:'la escena del banco que me pidieron grabar',
   story:'La última por ahora es la del banco: abrir tu cuenta y entender qué te están cobrando. La grabé porque a mucha gente le da vergüenza preguntar ahí dentro.',
   ps:'Respóndeme si quieres y te digo qué preguntar antes de abrir la cuenta.'},
];

/* ---------------- Hora ET (America/New_York) sin dependencias ---------------- */
const ET = 'America/New_York';
const etFmt = new Intl.DateTimeFormat('en-US', {timeZone:ET, hourCycle:'h23',
  year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', second:'2-digit'});
export function etParts(ms) {
  const p = Object.fromEntries(etFmt.formatToParts(new Date(ms)).map(x => [x.type, +x.value]));
  return {year:p.year, month:p.month, day:p.day, hour:p.hour % 24, minute:p.minute, second:p.second};
}
function etOffsetMs(ms) {
  const p = etParts(ms);
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(ms / 1000) * 1000;
}
/** Instante UTC de una hora de pared ET (p. ej. 10:00 AM ET de un día dado). */
export function etWallToUtc(year, month, day, hour = 10) {
  const guess = Date.UTC(year, month - 1, day, hour);
  return guess - etOffsetMs(guess - etOffsetMs(guess));
}
/** Inicio de la primera ventana 10:00 ET tras enrolarse (si se enrola dentro
 *  de la ventana 10–11, esa misma ventana cuenta). */
export function firstWindowStart(enrolledMs) {
  const p = etParts(enrolledMs);
  if (p.hour < 11) return etWallToUtc(p.year, p.month, p.day, 10);
  const next = new Date(Date.UTC(p.year, p.month - 1, p.day + 1));
  return etWallToUtc(next.getUTCFullYear(), next.getUTCMonth() + 1, next.getUTCDate(), 10);
}
export const isSendWindow = ms => etParts(ms).hour === 10;
/** Vencimiento del paso n: primera ventana + (n-1) × 2 días. */
export const stepDueMs = (enrolledMs, step) => {
  const s = SEQUENCE_STEPS.find(x => x.step === step);
  return firstWindowStart(enrolledMs) + (s?.offsetDays ?? (step - 1) * 3) * 24 * 3600 * 1000;
};
export function nextWindowMs(ms) {
  if (isSendWindow(ms)) return ms;
  const p = etParts(ms);
  if (p.hour < 10) return etWallToUtc(p.year, p.month, p.day, 10);
  const next = new Date(Date.UTC(p.year, p.month - 1, p.day + 1));
  return etWallToUtc(next.getUTCFullYear(), next.getUTCMonth() + 1, next.getUTCDate(), 10);
}
const etDateKey = ms => { const p = etParts(ms);
  return `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`; };

/* ---------------- Recordatorio clase en vivo (orden fundador 2026-12-16) ----------------
   Cada 3 días 7:30 PM ET, cita 8:00 PM ET, UN solo destino concentrado:
   YouTube en vivo vía código propio go/correo-clase-vivo (reapuntable a Kick
   en la BD del OVH sin tocar correos ya enviados). Solo marketing_consent,
   baja respetada, anti-colisión con la secuencia de videos (nunca dos
   correos el mismo día: se corre al día siguiente), puerta de directo vivo
   (si YouTube no está en vivo no se envía «entra hoy»), idempotente por
   lead+ciclo en library_live_reminder_sends. Sin tabla aplicada degrada
   honesto: no envía nada a ciegas y la secuencia de videos no se afecta. */
export const LIVE_REMINDER_LINK = 'https://go.keloacademy.com/go/correo-clase-vivo';
export const LIVE_REMINDER_ANCHOR = {year:2026, month:12, day:16}; // primer ciclo
export const LIVE_REMINDER_VARIANTS = [
  {variant:1, slug:'restaurante', subject:'hoy practicamos la escena del restaurante en vivo',
   scene:'Hoy practicamos en vivo cómo pedir en un restaurante sin quedarte en blanco cuando el mesero te pregunta.',
   ps:'Si entras, dime en el chat qué es lo que más te cuesta pedir y lo practicamos ahí mismo.'},
  {variant:2, slug:'jefe', subject:'hoy en vivo: lo que le dices a tu jefe',
   scene:'Hoy practicamos en vivo qué decirle a tu jefe cuando te habla rápido, sin decir "yes" a todo.',
   ps:'Respóndeme si tu jefe te habla así de rápido y practicamos tu frase esta noche.'},
  {variant:3, slug:'banco', subject:'esta noche practicamos la escena del banco',
   scene:'Hoy practicamos en vivo qué preguntar en el banco para que no te cobren cosas que no entiendes.',
   ps:'Si alguna vez saliste del banco sin entender un cargo, respóndeme y lo vemos en la clase.'},
  {variant:4, slug:'doctor', subject:'hoy en vivo: cómo decirle al doctor qué te duele',
   scene:'Hoy practicamos en vivo cómo decirle al doctor dónde te duele y desde cuándo, en dos frases cortitas.',
   ps:'Respóndeme si quieres y preparamos tu frase antes de tu próxima cita.'},
  {variant:5, slug:'apartamento', subject:'esta noche: la escena del apartamento, en vivo',
   scene:'Hoy practicamos en vivo qué preguntar antes de firmar un apartamento, para que no te salga caro.',
   ps:'Si estás buscando apartamento, dime en el chat y practicamos las preguntas esta noche.'},
  {variant:6, slug:'escuela', subject:'hoy practicamos la llamada de la escuela',
   scene:'Hoy practicamos en vivo qué decir cuando la escuela te llama y no entiendes qué te están diciendo de tu hijo.',
   ps:'Respóndeme si tienes hijos en la escuela aquí y practicamos cómo pedir una reunión con la maestra.'},
];
const dayNum = (y, m, d) => Date.UTC(y, m - 1, d) / 86400000;
const keyOfDayNum = n => { const d = new Date(n * 86400000);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`; };
/** Ciclo vigente: ancla 2026-12-16 + cada 3 días. offset 0 = día de envío,
 *  offset 1 = solo corrimiento anti-colisión, offset 2 = descanso. */
export function liveReminderCycle(ms) {
  const p = etParts(ms);
  const diff = dayNum(p.year, p.month, p.day)
    - dayNum(LIVE_REMINDER_ANCHOR.year, LIVE_REMINDER_ANCHOR.month, LIVE_REMINDER_ANCHOR.day);
  if (diff < 0) return null;
  const idx = Math.floor(diff / 3), cycleNum = dayNum(LIVE_REMINDER_ANCHOR.year,
    LIVE_REMINDER_ANCHOR.month, LIVE_REMINDER_ANCHOR.day) + idx * 3;
  return {idx, offset:diff - idx * 3, cycleDate:keyOfDayNum(cycleNum),
    variant:(idx % LIVE_REMINDER_VARIANTS.length) + 1,
    nextCycleDate:keyOfDayNum(cycleNum + 3)};
}
/** Ventana 7:30–8:29 PM ET (el tick corre cada 15 min; cita 8:00 PM). */
export const isLiveReminderWindow = ms => { const p = etParts(ms);
  return (p.hour === 19 && p.minute >= 30) || (p.hour === 20 && p.minute < 30); };
export function buildLiveReminderEmail({name, variant = 1, unsubscribeUrl, link = LIVE_REMINDER_LINK}) {
  const v = LIVE_REMINDER_VARIANTS.find(x => x.variant === variant) || LIVE_REMINDER_VARIANTS[0];
  const first = clean(name, 60).split(' ')[0] || 'Hola';
  const lines = [
    `Hola, ${first}. Soy Kelffren.`,
    'Este es tu recordatorio para que entres a tu clase en vivo hoy.',
    v.scene,
    'Nos vemos esta noche a las 8:00 PM (hora de Nueva York). Entra por aquí:',
  ];
  const html = `<!doctype html><html lang="es"><body style="margin:0;background:#ffffff;font-family:Georgia,'Times New Roman',serif;color:#25241F">
<div style="max-width:560px;margin:0 auto;padding:28px 22px;font-size:17px;line-height:1.65">
  ${lines.map(l => `<p style="margin:0 0 14px">${esc(l)}</p>`).join('\n  ')}
  <p style="margin:0 0 14px"><a href="${esc(link)}" style="color:#263D30">${esc(link)}</a></p>
  <p style="margin:0 0 14px">Kelffren</p>
  <p style="margin:0 0 14px">P.D. ${esc(v.ps)}</p>
  <p style="color:#8a8378;font-size:12px;line-height:1.6;margin:22px 0 0">Recibes esto porque pediste un libro en KeloBiblioteca y aceptaste recibir correos de KELO Academy. Si no quieres más, <a href="${esc(unsubscribeUrl)}" style="color:#8a8378">date de baja aquí</a> o responde STOP.</p>
</div></body></html>`;
  const text = [...lines, link, '', 'Kelffren', '', `P.D. ${v.ps}`, '',
    `Recibes esto porque pediste un libro en KeloBiblioteca y aceptaste recibir correos de KELO Academy. Baja: ${unsubscribeUrl} (o responde STOP).`].join('\n');
  return {subject:v.subject, html, text, variant:v.variant, url:link};
}
/** Puerta de directo vivo: la página /live de YouTube declara isLive solo
 *  cuando hay directo; cualquier fallo = no enviar (nunca «entra hoy» a ciegas). */
export function createYoutubeLiveCheck({fetchImpl = fetch,
    url = 'https://www.youtube.com/@keloenglish/live'} = {}) {
  return async () => {
    try {
      const r = await fetchImpl(url, {headers:{'User-Agent':'Mozilla/5.0'},
        signal:AbortSignal.timeout(10000)});
      if (!r.ok) return false;
      return (await r.text()).includes('"isLive":true');
    } catch { return false; }
  };
}


/* ---------------- Campaña cupón suscripción (orden fundador 2026-12-22) ----------------
   Correo ÚNICO a los leads del libro gratis con consentimiento: cupón
   SUSCRITOKELO para el curso «Inglés para Ganar Más» gratis cuando esté
   listo; condición única declarada: pulsar el enlace de suscripción y
   luego «Suscribirse». Idempotente SIN migración nueva: el registro vive
   en library_sequence_sends con step=8 (la tabla admite 1..20; los pasos
   de video son 1..7 y el tick de videos nunca toca el 8). Sin píxel de
   apertura (el token de apertura solo firma pasos 1..7). Disparo manual
   por endpoint admin Y disparo automático ÚNICO desde dentro del
   servidor (ruta del fundador 2026-12-22: la Shell de Render no existe
   en el plan Free y la ADMIN_KEY no sale del servidor, así que el tick
   se auto-dispara una sola vez — ver couponAutoTick).
   Anti-colisión: si hoy ya salió un correo de secuencia a ese lead, se
   salta y se reporta (nunca dos correos el mismo día a la misma persona). */
export const COUPON_CAMPAIGN = {
  step:8, code:'SUSCRITOKELO',
  link:'https://www.youtube.com/@keloenglish?sub_confirmation=1',
  subject:'Tu cupón para mi curso de inglés GRATIS está en este correo',
};
export function buildCouponEmail({name, unsubscribeUrl, link = COUPON_CAMPAIGN.link}) {
  const first = clean(name, 60).split(' ')[0] || 'Hola';
  const lines = [
    `Hola, ${first}. Soy Kelffren, de KELO Academy.`,
    'Estoy terminando mi curso Inglés para Ganar Más: 30 días, paso a paso, con las frases que usas en el trabajo para pedir un aumento, más horas y un mejor sueldo, explicado en español, sin jerga.',
    'Cuando esté listo, te lo quiero dar GRATIS con un cupón. La única condición es una sola: pulsa el enlace de abajo y luego pulsa «Suscribirse» en la ventana que te abre YouTube.',
  ];
  const html = `<!doctype html><html lang="es"><body style="margin:0;background:#ffffff;font-family:Georgia,'Times New Roman',serif;color:#25241F">
<div style="max-width:560px;margin:0 auto;padding:28px 22px;font-size:17px;line-height:1.65">
  ${lines.map(l => `<p style="margin:0 0 14px">${esc(l)}</p>`).join('\n  ')}
  <p style="margin:0 0 14px"><a href="${esc(link)}" style="color:#263D30">${esc(link)}</a></p>
  <p style="margin:0 0 14px">Si ya estás suscrito, también cuenta: confírmalo pulsando el enlace.</p>
  <p style="margin:0 0 14px">Tu cupón: <strong>${COUPON_CAMPAIGN.code}</strong>. Guárdalo. Cuando el curso esté listo te escribo otro correo y con ese cupón lo obtienes gratis, sin pagar. Sin suscripción, no hay cupón válido.</p>
  <p style="margin:0 0 14px">Gracias por apoyar el canal desde el principio. Nos vemos en YouTube, en los directos y en las lecciones.</p>
  <p style="margin:0 0 14px">Kelffren<br>KELO Academy<br>YouTube: @keloenglish · Instagram: @keloacademy</p>
  <p style="color:#8a8378;font-size:12px;line-height:1.6;margin:22px 0 0">Recibes esto porque pediste un libro en KeloBiblioteca y aceptaste recibir correos de KELO Academy. Si no quieres más, <a href="${esc(unsubscribeUrl)}" style="color:#8a8378">date de baja aquí</a> o responde STOP.</p>
</div></body></html>`;
  const text = [...lines, link, '',
    'Si ya estás suscrito, también cuenta: confírmalo pulsando el enlace.', '',
    `Tu cupón: ${COUPON_CAMPAIGN.code}. Guárdalo. Cuando el curso esté listo te escribo otro correo y con ese cupón lo obtienes gratis, sin pagar. Sin suscripción, no hay cupón válido.`, '',
    'Gracias por apoyar el canal desde el principio. Nos vemos en YouTube, en los directos y en las lecciones.', '',
    'Kelffren', 'KELO Academy', 'YouTube: @keloenglish · Instagram: @keloacademy', '',
    `Recibes esto porque pediste un libro en KeloBiblioteca y aceptaste recibir correos de KELO Academy. Baja: ${unsubscribeUrl} (o responde STOP).`].join('\n');
  return {subject:COUPON_CAMPAIGN.subject, html, text, code:COUPON_CAMPAIGN.code, url:link};
}

/* ---------------- Campaña guía de phrasal verbs (orden fundador 2026-12-23) ----------------
   Correo ÚNICO a los leads del libro gratis con consentimiento anunciando
   la guía «Phrasal verbs en inglés explicados fácil» (página verificada en
   keloacademy.com el 2026-12-23) y el reel que la explica. Idempotente SIN
   migración nueva: el registro vive en library_sequence_sends con step=9
   (la tabla admite 1..20; el tick de videos nunca toca el 9). Sin píxel de
   apertura. Disparo manual por endpoint admin Y disparo automático ÚNICO
   desde dentro del servidor (misma ruta que el cupón: ver guideAutoTick).
   CAMBIO DE RUTA DEL FUNDADOR (2026-12-23 23:10 ET): la campaña iba a
   salir por el conector de Gmail uno a uno y él ordenó pararlo y sacarla
   SOLO por este sistema en lote. Antes de la orden ya habían salido 5
   copias por Gmail (constan en la carpeta Enviados de
   kelffrenenglish@gmail.com y en el registro de la campaña); esas 5
   direcciones van en `alreadySentGmail` y la ronda en lote las salta:
   nadie recibe la guía dos veces.
   SIN anti-colisión de mismo día a propósito: la orden expresa del
   fundador fue enviarla el 2026-12-23 aunque ese día ya salieron el cupón
   (step=8) y el recordatorio de clase en vivo. La protección
   anti-duplicado de ESTA campaña es step=9 + claimSend, como el cupón. */
export const GUIDE_CAMPAIGN = {
  step:9,
  link:'https://keloacademy.com/aprende/phrasal-verbs-en-ingles-explicados-facil/',
  reel:'https://www.instagram.com/reel/DhPrvCksP5s/',
  subject:'Ya está tu guía de phrasal verbs: no se traducen palabra por palabra',
  alreadySentGmail:[
    'kelffrencc@gmail.com', 'adrian820315@gmail.com',
    'alejandroromeroross001@gmail.com', 'any.vodopic@gmail.com',
    'bgravina1965@gmail.com'],
};
export function buildGuideEmail({name, unsubscribeUrl, link = GUIDE_CAMPAIGN.link,
    reel = GUIDE_CAMPAIGN.reel}) {
  const first = clean(name, 60).split(' ')[0] || 'Hola';
  const lines = [
    `Hola, ${first}. Soy Kelffren, de KELO Academy.`,
    'Te escribo porque ya está publicada una guía que para mí es de las importantes: la de los phrasal verbs.',
    'La idea es simple y te ahorra memorizar listas: los phrasal verbs no se traducen palabra por palabra. La segunda palabra —la partícula— manda y cambia el significado: «give up» no es «dar arriba», es rendirse; «fill up» es llenar del todo; «take off» es quitarse algo o despegar.',
    'En la guía te dejo 5 frases listas para usar hoy, con su pronunciación: Don\'t give up · The plane takes off · Fill up the tank · Pick up the phone · Turn up the volume.',
    'También el error que tienes que evitar (traducir «pick up» literal) y dos que preguntan mucho: «look up» = buscar información, y «find out» = descubrir, averiguar.',
    'Al final tienes juegos gratis de KELO para practicarlos, sin registrarte.',
  ];
  const html = `<!doctype html><html lang="es"><body style="margin:0;background:#ffffff;font-family:Georgia,'Times New Roman',serif;color:#25241F">
<div style="max-width:560px;margin:0 auto;padding:28px 22px;font-size:17px;line-height:1.65">
  ${lines.map(l => `<p style="margin:0 0 14px">${esc(l)}</p>`).join('\n  ')}
  <p style="margin:0 0 14px">Lee la guía completa aquí:<br><a href="${esc(link)}" style="color:#263D30">${esc(link)}</a></p>
  <p style="margin:0 0 14px">Y si quieres verla en video, aquí está el reel donde la explico:<br><a href="${esc(reel)}" style="color:#263D30">${esc(reel)}</a></p>
  <p style="margin:0 0 14px">Kelffren<br>KELO Academy<br>YouTube: @keloenglish · Instagram: @keloacademy</p>
  <p style="color:#8a8378;font-size:12px;line-height:1.6;margin:22px 0 0">Recibes esto porque pediste un libro en KeloBiblioteca y aceptaste recibir correos de KELO Academy. Si no quieres más, <a href="${esc(unsubscribeUrl)}" style="color:#8a8378">date de baja aquí</a> o responde STOP.</p>
</div></body></html>`;
  const text = [...lines, '',
    'Lee la guía completa aquí:', link, '',
    'Y si quieres verla en video, aquí está el reel donde la explico:', reel, '',
    'Kelffren', 'KELO Academy', 'YouTube: @keloenglish · Instagram: @keloacademy', '',
    `Recibes esto porque pediste un libro en KeloBiblioteca y aceptaste recibir correos de KELO Academy. Baja: ${unsubscribeUrl} (o responde STOP).`].join('\n');
  return {subject:GUIDE_CAMPAIGN.subject, html, text, url:link, reel};
}

/* ---------------- Token de baja firmado (HMAC, sin caducidad) ---------------- */
export function signUnsubscribeToken(email, secret) {
  const payload = Buffer.from(JSON.stringify({email:clean(email).toLowerCase(), purpose:'secuencia-baja'})).toString('base64url');
  const sig = createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}
export function verifyUnsubscribeToken(token, secret) {
  if (typeof token !== 'string' || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  const expected = createHmac('sha256', secret).update(payload).digest();
  let given; try { given = Buffer.from(sig, 'base64url'); } catch { return null; }
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return data.purpose === 'secuencia-baja' && EMAIL_RE.test(data.email || '') ? data.email : null;
  } catch { return null; }
}

/* ---------------- Rastreadores firmados (clic = verdad) ----------------
   Token HMAC {kind:'video'|'descarga',email,step?,book?}: el destino NUNCA
   viene del token ni de la URL — sale de la lista fija de pasos/libros, así
   no hay open-redirect. Firma inválida = 410, sin registrar ni redirigir. */
export function signTrackToken(data, secret) {
  const payload = Buffer.from(JSON.stringify({...data,
    email:clean(data.email).toLowerCase(), purpose:'track'})).toString('base64url');
  const sig = createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}
export function verifyTrackToken(token, secret) {
  if (typeof token !== 'string' || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  const expected = createHmac('sha256', secret).update(payload).digest();
  let given; try { given = Buffer.from(sig, 'base64url'); } catch { return null; }
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    const d = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (d.purpose !== 'track' || !EMAIL_RE.test(d.email || '')) return null;
    if ((d.kind === 'video' || d.kind === 'apertura') && SEQUENCE_STEPS.some(x => x.step === d.step)) return d;
    if (d.kind === 'descarga' && bookDownloadUrl(d.book)) return d;
    return null;
  } catch { return null; }
}

/* ---------------- Correo de cada paso ---------------- */
export function buildSequenceEmail({name, step, unsubscribeUrl, videoUrl, openPixelUrl, bookUrl}) {
  const s = SEQUENCE_STEPS.find(x => x.step === step) || SEQUENCE_STEPS[0];
  const first = clean(name, 60).split(' ')[0] || 'Hola';
  const subject = s.subject.replace('{nombre}', first);
  const link = videoUrl || s.url;
  const lines = [
    `Hola, ${first}. Soy Kelffren.`,
    s.story,
    'Te la dejo aquí, dura 9 minutos y el inglés va despacio:',
  ];
  const html = `<!doctype html><html lang="es"><body style="margin:0;background:#ffffff;font-family:Georgia,'Times New Roman',serif;color:#25241F">
<div style="max-width:560px;margin:0 auto;padding:28px 22px;font-size:17px;line-height:1.65">
  ${lines.map(l => `<p style="margin:0 0 14px">${esc(l)}</p>`).join('\n  ')}
  <p style="margin:0 0 14px"><a href="${esc(link)}" style="color:#263D30">${esc(link)}</a></p>
  <p style="margin:0 0 14px">Mírala con calma y repite las frases en voz alta cuando salgan.</p>
  <p style="margin:0 0 14px">Kelffren</p>
  <p style="margin:0 0 14px">P.D. ${esc(s.ps)}</p>
${bookUrl ? `  <p style="margin:0 0 14px">Y tu libro, por si aún no lo descargaste: <a href="${esc(bookUrl)}" style="color:#263D30">descargarlo aquí</a>.</p>` : ''}
  <p style="color:#8a8378;font-size:12px;line-height:1.6;margin:22px 0 0">Recibes esto porque pediste un libro en KeloBiblioteca y aceptaste recibir correos de KELO Academy. Si no quieres más, <a href="${esc(unsubscribeUrl)}" style="color:#8a8378">date de baja aquí</a> o responde STOP.</p>
${openPixelUrl ? `<img src="${esc(openPixelUrl)}" width="1" height="1" alt="" style="display:block;width:1px;height:1px;border:0">` : ''}
</div></body></html>`;
  const text = [...lines, link, '',
    'Mírala con calma y repite las frases en voz alta cuando salgan.', '',
    'Kelffren', '', `P.D. ${s.ps}`, '',
    ...(bookUrl ? [`Y tu libro, por si aún no lo descargaste: ${bookUrl}`, ''] : []),
    `Recibes esto porque pediste un libro en KeloBiblioteca y aceptaste recibir correos de KELO Academy. Baja: ${unsubscribeUrl} (o responde STOP).`].join('\n');
  return {subject, html, text, step:s.step, url:s.url};
}

/**
 * Remitente de secuencia vía Apps Script: payload tipo:'secuencia' con el
 * correo ya compuesto en el servidor. Sin APPS_SCRIPT_TOKEN devuelve null
 * y el motor no envía (honesto, nunca finge).
 */
export function createSequenceAppsScriptSender(env = process.env, fetchImpl = fetch) {
  const token = clean(env.APPS_SCRIPT_TOKEN, 500);
  if (!token) return null;
  const url = clean(env.APPS_SCRIPT_URL, 500) || DEFAULT_APPS_SCRIPT_URL;
  const send = async ({to, name = '', subject, html, text}) => {
    const r = await fetchImpl(url, {
      method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({tipo:'secuencia', correo:to, nombre:name, asunto:subject,
        cuerpoHtml:html, cuerpoTexto:text, token}),
      redirect:'follow', signal:AbortSignal.timeout(15000),
    });
    if (!r.ok) throw new Error('Apps Script HTTP ' + r.status);
    let data = null;
    try { data = JSON.parse(await r.text()); } catch { /* no JSON */ }
    if (!data || data.ok !== true) throw new Error('Apps Script ' + (data?.error || 'respuesta_invalida'));
    return data;
  };
  send.provider = 'apps-script';
  return send;
}

/* ---------------- Motor ----------------
   store inyectado (Supabase con service key en server.mjs):
     listConsentedLeads() -> [{name,email,book,created_at}] solo marketing_consent=true
     listEnrollments()    -> [{email,name,enrolled_at}]
     enroll({email,name,enrolled_at,source}) -> bool (false si ya existía)
     listOptouts()        -> [{email}] · addOptout(email,source)
     listSends()          -> [{email,step,status,attempts,sent_at,attempted_at}]
     claimSend({email,step,attempted_at}, {reclaim}) -> bool
     finishSend(email,step,{status,sent_at,error})
   Cualquier error del store (p. ej. migración sin aplicar) aborta el tick
   sin enviar: nunca se envía sin poder registrar.                        */
export const PAGES_BASE = 'https://kelffren.github.io/KeloSoftware';
export const EDGE_BASE = 'https://ypsxzgblhgoadofzqdzc.supabase.co/functions/v1/kelo-library';
export function createSequence({store, sendEmail, secret, legacySecret = null, now = Date.now,
    publicBaseUrl = PAGES_BASE, edgeBaseUrl = EDGE_BASE,
    dailyLimit = SEQUENCE_DAILY_LIMIT, liveCheck = null,
    liveReminderLink = LIVE_REMINDER_LINK,
    couponAutoFire = false, couponTestEmail = 'kelffrencc@gmail.com',
    couponTestName = 'Kelffren',
    guideAutoFire = false, guideTestEmail = 'kelffrencc@gmail.com',
    guideTestName = 'Kelffren'} = {}) {
  const isLiveNow = liveCheck || createYoutubeLiveCheck();
  let lastLiveSkip = null; // {ciclo, motivo, en} último salto registrado
  if (!secret || secret.length < 16) throw new Error('createSequence: secret de 16+ caracteres requerido');
  let running = false;
  // Estado EN PROCESO del auto-disparo del cupón: 'pendiente' | 'hecho' |
  // 'bloqueado_prueba'. La guarda durable es la tabla (¿existe step=8?);
  // esto solo evita repetir la prueba al fundador dentro del mismo
  // proceso si la prueba falló o si la ronda salió con 0 envíos.
  let couponAutoState = 'pendiente';
  // Mismo estado en proceso para el auto-disparo de la guía (step=9).
  let guideAutoState = 'pendiente';
  const base = clean(publicBaseUrl, 300).replace(/\/$/, '');
  const edge = clean(edgeBaseUrl, 300).replace(/\/$/, '');
  const unsubscribeUrl = email =>
    `${base}/kelobiblioteca/baja.html?t=${signUnsubscribeToken(email, secret)}`;
  // Orden del fundador 2026-12-13: el enlace del video va DIRECTO a YouTube
  // (youtu.be/...), sin acortador/rastreador por Render. La ruta
  // /library-api/track/video/:token se mantiene solo para que los correos
  // ya enviados con el enlace viejo sigan llegando al video.
  const downloadTrackUrl = ({email, book}) =>
    `${base}/kelobiblioteca/descargar.html?t=${signTrackToken({kind:'descarga', email, book}, secret)}`;
  const openPixelUrl = (email, step) =>
    `${edge}?action=open&t=${signTrackToken({kind:'apertura', email, step}, secret)}`;

  /** Elegibles: consentimiento, correo único (minúsculas), sin baja. */
  async function eligible() {
    const [leads, optouts] = await Promise.all([store.listConsentedLeads(), store.listOptouts()]);
    const out = new Set(optouts.map(o => clean(o.email).toLowerCase()));
    const byEmail = new Map();
    for (const l of leads) {
      const email = clean(l.email).toLowerCase();
      if (!EMAIL_RE.test(email) || out.has(email) || byEmail.has(email)) continue;
      byEmail.set(email, {email, name:clean(l.name, 120),
        book:bookDownloadUrl(clean(l.book, 80)) ? clean(l.book, 80) : 'el-codigo-del-ingles'});
    }
    return [...byEmail.values()];
  }

  /** Enrola a los elegibles que aún no están (los actuales entran al activarse). */
  async function syncEnrollments(source = 'sync') {
    const [people, enrolled] = await Promise.all([eligible(), store.listEnrollments()]);
    const have = new Set(enrolled.map(e => clean(e.email).toLowerCase()));
    let added = 0;
    for (const p of people) {
      if (have.has(p.email)) continue;
      if (await store.enroll({email:p.email, name:p.name,
        enrolled_at:new Date(now()).toISOString(), source})) added++;
    }
    return {elegibles:people.length, nuevos:added};
  }

  /** Hook al crearse un lead: entra solo si aceptó correos; nunca rompe la entrega. */
  async function enrollLead(lead) {
    if (!lead?.marketing_consent) return {enrolled:false, reason:'sin_consentimiento'};
    const email = clean(lead.email).toLowerCase();
    if (!EMAIL_RE.test(email)) return {enrolled:false, reason:'correo_invalido'};
    const optouts = await store.listOptouts();
    if (optouts.some(o => clean(o.email).toLowerCase() === email))
      return {enrolled:false, reason:'dado_de_baja'};
    const inserted = await store.enroll({email, name:clean(lead.name, 120),
      enrolled_at:new Date(now()).toISOString(), source:'lead_nuevo'});
    return {enrolled:inserted, reason:inserted ? 'ok' : 'ya_estaba'};
  }

  async function snapshot() {
    const [people, enrolled, sends, optouts] = await Promise.all([
      eligible(), store.listEnrollments(), store.listSends(), store.listOptouts()]);
    const out = new Set(optouts.map(o => clean(o.email).toLowerCase()));
    const sentKey = new Set(sends.filter(s => s.status === 'sent')
      .map(s => `${clean(s.email).toLowerCase()}|${s.step}`));
    const enviadosPorPaso = {};
    for (const s of SEQUENCE_STEPS) enviadosPorPaso[s.step] = 0;
    for (const s of sends) if (s.status === 'sent' && enviadosPorPaso[s.step] != null) enviadosPorPaso[s.step]++;
    let proximo = null;
    // Elegibles aún sin enrolar cuentan como enrolados ahora (entran al activarse).
    const enrolledEmails = new Set(enrolled.map(e => clean(e.email).toLowerCase()));
    const all = [...enrolled, ...people.filter(p => !enrolledEmails.has(p.email))
      .map(p => ({email:p.email, enrolled_at:new Date(now()).toISOString()}))];
    for (const e of all) {
      const email = clean(e.email).toLowerCase();
      if (out.has(email)) continue;
      const enrolledMs = Date.parse(e.enrolled_at) || now();
      for (const s of SEQUENCE_STEPS) {
        if (sentKey.has(`${email}|${s.step}`)) continue;
        const due = stepDueMs(enrolledMs, s.step);
        const when = due <= now() ? nextWindowMs(now()) : due;
        if (proximo == null || when < proximo) proximo = when;
        break; // solo el siguiente paso pendiente de cada persona
      }
    }
    let descargas = {unicas:0, total:0}, videoClics = null;
    try {
      const clicks = await store.listClicks();
      const dl = clicks.filter(c => c.kind === 'descarga');
      descargas = {unicas:new Set(dl.map(c => clean(c.email).toLowerCase())).size,
        total:dl.reduce((n, c) => n + (+c.clicks || 1), 0)};
      const porPaso = {};
      let clicUnicos = 0, entregados = 0;
      for (const s of SEQUENCE_STEPS) {
        const unicos = new Set(clicks.filter(c => c.kind === 'video' && c.step === s.step)
          .map(c => clean(c.email).toLowerCase())).size;
        const ent = enviadosPorPaso[s.step] || 0;
        porPaso[s.step] = {clicsUnicos:unicos, entregados:ent,
          porcentaje:ent ? Math.round(unicos / ent * 1000) / 10 : null};
        clicUnicos += unicos; entregados += ent;
      }
      videoClics = {unicos:clicUnicos, entregados, porPaso,
        porcentaje:entregados ? Math.round(clicUnicos / entregados * 1000) / 10 : null};
    } catch { /* sin tabla de clics aún: stats honestas en cero/null */ }
    // Aperturas: % solo sobre envíos CON píxel (el paso 1 salió sin él).
    // Apple Mail precarga imágenes: el % es aproximado, la píldora lleva ~.
    let aperturas = null;
    try {
      const opens = await store.listOpens();
      const conPixel = sends.filter(s => s.status === 'sent' && s.pixel);
      const porPaso = {}; let unicos = 0, total = 0;
      for (const s of SEQUENCE_STEPS) {
        const ent = conPixel.filter(x => x.step === s.step).length;
        const rows = opens.filter(o => o.step === s.step &&
          sentKey.has(`${clean(o.email).toLowerCase()}|${s.step}`));
        const u = new Set(rows.map(o => clean(o.email).toLowerCase())).size;
        const t = rows.reduce((n, o) => n + (+o.opens || 1), 0);
        porPaso[s.step] = {unicos:u, total:t, entregados:ent,
          porcentaje:ent ? Math.round(u / ent * 1000) / 10 : null};
        unicos += u; total += t;
      }
      aperturas = {unicos, total, entregados:conPixel.length, porPaso,
        porcentaje:conPixel.length ? Math.round(unicos / conPixel.length * 1000) / 10 : null};
    } catch { /* sin tabla de aperturas aún: null honesto */ }
    return {elegibles:people.length, enrolados:enrolled.length, bajas:optouts.length,
      enviadosPorPaso, descargas, videoClics, aperturas,
      proximoEnvio:proximo ? new Date(proximo).toISOString() : null,
      proveedor:sendEmail?.provider || null, ventanaAbierta:isSendWindow(now())};
  }

  /** Recordatorio clase en vivo: ventana 7:30–8:29 PM ET en día de ciclo
   *  (offset 0) o corrimiento anti-colisión (offset 1). Nunca rompe el tick
   *  de videos: cualquier fallo queda en reason y no se envía a ciegas. */
  async function liveReminderTick() {
    try {
      const cycle = liveReminderCycle(now());
      if (!cycle) return {enviados:0, reason:'antes_del_primer_ciclo'};
      if (cycle.offset === 2) return {enviados:0, reason:'dia_de_descanso', ciclo:cycle.cycleDate};
      if (!isLiveReminderWindow(now()))
        return {enviados:0, reason:'fuera_de_ventana', ciclo:cycle.cycleDate, variante:cycle.variant};
      if (!sendEmail) return {enviados:0, reason:'sin_proveedor', ciclo:cycle.cycleDate};
      if (!store.listLiveReminders || !store.claimLiveReminder || !store.finishLiveReminder)
        return {enviados:0, reason:'tabla_no_aplicada', ciclo:cycle.cycleDate};
      const [people, sends, reminders] = await Promise.all([
        eligible(), store.listSends(), store.listLiveReminders()]);
      const today = etDateKey(now());
      const videoSentOn = (email, dateKey) => sends.some(x =>
        clean(x.email).toLowerCase() === email && x.status === 'sent' && x.sent_at
        && etDateKey(Date.parse(x.sent_at)) === dateKey);
      const byKey = new Map(reminders.map(r =>
        [`${clean(r.email).toLowerCase()}|${String(r.cycle_date).slice(0, 10)}`, r]));
      const due = [];
      for (const person of people) {
        const prev = byKey.get(`${person.email}|${cycle.cycleDate}`);
        if (prev?.status === 'sent' || prev?.status === 'sending') continue;
        if (prev?.status === 'failed' && (prev.attempts || 0) >= 3) continue;
        if (cycle.offset === 0) {
          if (videoSentOn(person.email, today)) continue; // anti-colisión: mañana
        } else if (!videoSentOn(person.email, cycle.cycleDate)) continue; // solo corridos
        due.push({email:person.email, name:person.name, reclaim:prev?.status === 'failed',
          attempts:prev?.attempts || 0});
      }
      if (!due.length) return {enviados:0, reason:'nada_vencido', ciclo:cycle.cycleDate, variante:cycle.variant};
      if (!await isLiveNow()) {
        lastLiveSkip = {ciclo:cycle.cycleDate, motivo:'directo_no_en_vivo',
          en:new Date(now()).toISOString()};
        console.log('[clase-vivo] salto', JSON.stringify(lastLiveSkip));
        return {enviados:0, reason:'directo_no_en_vivo', ciclo:cycle.cycleDate,
          variante:cycle.variant, vencidos:due.length};
      }
      let sentToday = sends.filter(x => x.status === 'sent' && x.sent_at
          && etDateKey(Date.parse(x.sent_at)) === today).length
        + reminders.filter(r => r.status === 'sent' && r.sent_at
          && etDateKey(Date.parse(r.sent_at)) === today).length;
      let enviados = 0, fallidos = 0;
      for (const d of due) {
        if (sentToday >= dailyLimit) break;
        const claimed = await store.claimLiveReminder(
          {email:d.email, cycle_date:cycle.cycleDate, variant:cycle.variant,
           attempts:d.attempts + 1, attempted_at:new Date(now()).toISOString()},
          {reclaim:d.reclaim});
        if (!claimed) continue; // otro proceso lo reclamó: nunca duplicar
        try {
          const mail = buildLiveReminderEmail({name:d.name, variant:cycle.variant,
            unsubscribeUrl:unsubscribeUrl(d.email), link:liveReminderLink});
          await sendEmail({to:d.email, name:d.name, ...mail});
          await store.finishLiveReminder(d.email, cycle.cycleDate,
            {status:'sent', sent_at:new Date(now()).toISOString(), error:null});
          enviados++; sentToday++;
        } catch (err) {
          await store.finishLiveReminder(d.email, cycle.cycleDate,
            {status:'failed', sent_at:null, error:summarizeEmailError(err)});
          fallidos++;
        }
      }
      return {enviados, fallidos, vencidos:due.length, ciclo:cycle.cycleDate, variante:cycle.variant};
    } catch (err) {
      return {enviados:0, reason:'tabla_no_aplicada', detalle:summarizeEmailError(err)};
    }
  }

  async function liveReminderStatus() {
    const cycle = liveReminderCycle(now());
    const people = await eligible();
    let enviadosCiclo = null, tabla = true;
    try {
      const reminders = await store.listLiveReminders();
      enviadosCiclo = cycle ? reminders.filter(r => r.status === 'sent'
        && String(r.cycle_date).slice(0, 10) === cycle.cycleDate).length : 0;
    } catch { tabla = false; }
    const nextDate = !cycle ? keyOfDayNum(dayNum(LIVE_REMINDER_ANCHOR.year,
        LIVE_REMINDER_ANCHOR.month, LIVE_REMINDER_ANCHOR.day))
      : (cycle.offset === 0 && !isLiveReminderWindow(now())
          && etParts(now()).hour < 19 ? cycle.cycleDate : cycle.nextCycleDate);
    const [y, m, d] = nextDate.split('-').map(Number);
    return {elegibles:people.length, tablaAplicada:tabla,
      cicloActual:cycle?.cycleDate || null, variante:cycle?.variant || null,
      ventanaAbierta:isLiveReminderWindow(now()),
      proximoEnvio:new Date(etWallToUtc(y, m, d, 19) + 30 * 60000).toISOString(),
      enviadosCicloActual:enviadosCiclo, ultimoSalto:lastLiveSkip,
      enlace:liveReminderLink, proveedor:sendEmail?.provider || null};
  }

  /** Prueba admin del recordatorio: SOLO al correo indicado, sin registrar. */
  async function testLiveReminderSend(email, variant = 1, name = 'Kelffren') {
    const to = clean(email).toLowerCase();
    if (!EMAIL_RE.test(to)) throw new Error('correo_prueba_invalido');
    if (!sendEmail) throw new Error('sin_proveedor');
    const mail = buildLiveReminderEmail({name, variant,
      unsubscribeUrl:unsubscribeUrl(to), link:liveReminderLink});
    await sendEmail({to, name, ...mail, subject:'[Prueba] ' + mail.subject});
    return {ok:true, to:maskEmail(to), variant:mail.variant};
  }


  /** Estado campaña cupón: elegibles, enviados (step 8), fallidos, bajas. */
  async function couponStatus() {
    const [people, sends, optouts] = await Promise.all([
      eligible(), store.listSends(), store.listOptouts()]);
    const rows = sends.filter(x => x.step === COUPON_CAMPAIGN.step);
    return {campana:'cupon-suscripcion', paso:COUPON_CAMPAIGN.step,
      codigo:COUPON_CAMPAIGN.code, enlace:COUPON_CAMPAIGN.link,
      elegibles:people.length, bajas:optouts.length,
      enviados:rows.filter(x => x.status === 'sent').length,
      fallidos:rows.filter(x => x.status === 'failed').length,
      pendientes:people.filter(p => !rows.some(x =>
        clean(x.email).toLowerCase() === p.email && x.status === 'sent')).length,
      proveedor:sendEmail?.provider || null};
  }

  /** Prueba admin del cupón: SOLO al correo indicado, sin registrar envío. */
  async function testCouponSend(email, name = 'Kelffren') {
    const to = clean(email).toLowerCase();
    if (!EMAIL_RE.test(to)) throw new Error('correo_prueba_invalido');
    if (!sendEmail) throw new Error('sin_proveedor');
    const mail = buildCouponEmail({name, unsubscribeUrl:unsubscribeUrl(to)});
    await sendEmail({to, name, ...mail, subject:'[Prueba] ' + mail.subject});
    return {ok:true, to:maskEmail(to), codigo:mail.code};
  }

  /** Envío ÚNICO de la campaña cupón (disparo manual admin). Idempotente
   *  por (email, step 8): quien ya lo recibió no lo recibe otra vez. */
  async function sendCouponCampaign() {
    if (!sendEmail) return {ok:false, error:'sin_proveedor', enviados:0};
    const [people, sends] = await Promise.all([eligible(), store.listSends()]);
    const byKey = new Map(sends.map(x => [`${clean(x.email).toLowerCase()}|${x.step}`, x]));
    const today = etDateKey(now());
    const sentTodayTo = email => sends.some(x =>
      clean(x.email).toLowerCase() === email && x.status === 'sent' && x.sent_at
      && etDateKey(Date.parse(x.sent_at)) === today);
    let sentTodayTotal = sends.filter(x => x.status === 'sent' && x.sent_at
      && etDateKey(Date.parse(x.sent_at)) === today).length;
    let enviados = 0, fallidos = 0, yaEnviados = 0, corridos = 0;
    for (const p of people) {
      const prev = byKey.get(`${p.email}|${COUPON_CAMPAIGN.step}`);
      if (prev?.status === 'sent' || prev?.status === 'sending') { yaEnviados++; continue; }
      if (prev?.status === 'failed' && (prev.attempts || 0) >= 3) { fallidos++; continue; }
      if (sentTodayTo(p.email)) { corridos++; continue; } // anti-colisión
      if (sentTodayTotal >= dailyLimit) break;
      const claimed = await store.claimSend(
        {email:p.email, step:COUPON_CAMPAIGN.step, pixel:false,
         attempts:(prev?.attempts || 0) + 1, attempted_at:new Date(now()).toISOString()},
        {reclaim:prev?.status === 'failed'});
      if (!claimed) continue; // otro proceso lo reclamó: nunca duplicar
      try {
        const mail = buildCouponEmail({name:p.name, unsubscribeUrl:unsubscribeUrl(p.email)});
        await sendEmail({to:p.email, name:p.name, ...mail});
        await store.finishSend(p.email, COUPON_CAMPAIGN.step,
          {status:'sent', sent_at:new Date(now()).toISOString(), error:null});
        enviados++; sentTodayTotal++;
      } catch (err) {
        await store.finishSend(p.email, COUPON_CAMPAIGN.step,
          {status:'failed', sent_at:null, error:summarizeEmailError(err)});
        fallidos++;
      }
    }
    return {ok:true, elegibles:people.length, enviados, fallidos, yaEnviados,
      corridosAnticolision:corridos, codigo:COUPON_CAMPAIGN.code};
  }

  /** Auto-disparo ÚNICO de la campaña cupón desde dentro del servidor
   *  (orden fundador 2026-12-22, ruta sin Shell ni ADMIN_KEY: en el plan
   *  Free de Render no hay Shell, así que nadie puede llamar a los
   *  endpoints admin desde fuera; el propio tick se dispara a sí mismo).
   *  Idempotencia durable: si en library_sequence_sends existe CUALQUIER
   *  fila step=8, la campaña ya salió y esto no hace nada nunca más.
   *  Orden interno: (1) prueba al fundador SIN registrar (testCouponSend)
   *  y (2) solo si la prueba sale, la ronda a elegibles reutilizando
   *  sendCouponCampaign (misma función del disparo manual, sin duplicar
   *  lógica). Si la prueba falla: NO hay ronda, el intento queda en el
   *  log del servidor y el proceso no lo reintenta (un redeploy/restart
   *  es el reintento); tampoco se marca step=8 de ningún lead.
   *  Activación: opt-in `couponAutoFire` (mountSequence lo activa por
   *  defecto; createSequence directo queda apagado para no alterar
   *  otros usos/tests). Nunca lanza: cualquier fallo vuelve en reason. */
  async function couponAutoTick() {
    if (!couponAutoFire) return {disparado:false, reason:'desactivado'};
    if (!sendEmail) return {disparado:false, reason:'sin_proveedor'};
    let sends;
    try { sends = await store.listSends(); }
    catch (err) { return {disparado:false, reason:'store_no_disponible',
      detalle:summarizeEmailError(err)}; }
    // La guarda durable manda: si la tabla ya tiene step=8, nunca más.
    if (sends.some(x => x.step === COUPON_CAMPAIGN.step)) {
      couponAutoState = 'hecho';
      return {disparado:false, reason:'campana_ya_enviada'};
    }
    if (couponAutoState === 'hecho')
      return {disparado:false, reason:'ya_hecho_en_proceso'};
    if (couponAutoState === 'bloqueado_prueba')
      return {disparado:false, reason:'prueba_fallida_previa'};
    try {
      await testCouponSend(couponTestEmail, couponTestName);
    } catch (err) {
      couponAutoState = 'bloqueado_prueba';
      const intento = {motivo:'prueba_fundador_fallo',
        en:new Date(now()).toISOString(), detalle:summarizeEmailError(err)};
      console.log('[cupon-auto] ronda BLOQUEADA', JSON.stringify(intento));
      return {disparado:false, reason:'prueba_fallida', detalle:intento.detalle};
    }
    let r;
    try { r = await sendCouponCampaign(); }
    catch (err) { return {disparado:false, reason:'campana_error',
      detalle:summarizeEmailError(err)}; }
    couponAutoState = 'hecho';
    console.log('[cupon-auto] campaña disparada desde el servidor',
      JSON.stringify(r));
    return {disparado:true, prueba:'ok', ...r};
  }

  /** Estado campaña guía: elegibles, enviados (step 9), fallidos, bajas. */
  async function guideStatus() {
    const [people, sends, optouts] = await Promise.all([
      eligible(), store.listSends(), store.listOptouts()]);
    const rows = sends.filter(x => x.step === GUIDE_CAMPAIGN.step);
    const yaGmail = new Set(GUIDE_CAMPAIGN.alreadySentGmail);
    return {campana:'guia-phrasal-verbs', paso:GUIDE_CAMPAIGN.step,
      enlace:GUIDE_CAMPAIGN.link, reel:GUIDE_CAMPAIGN.reel,
      elegibles:people.length, bajas:optouts.length,
      enviados:rows.filter(x => x.status === 'sent').length,
      fallidos:rows.filter(x => x.status === 'failed').length,
      yaPorGmail:people.filter(p => yaGmail.has(p.email)).length,
      pendientes:people.filter(p => !yaGmail.has(p.email)
        && !rows.some(x => clean(x.email).toLowerCase() === p.email
          && x.status === 'sent')).length,
      proveedor:sendEmail?.provider || null};
  }

  /** Prueba admin de la guía: SOLO al correo indicado, sin registrar envío. */
  async function testGuideSend(email, name = 'Kelffren') {
    const to = clean(email).toLowerCase();
    if (!EMAIL_RE.test(to)) throw new Error('correo_prueba_invalido');
    if (!sendEmail) throw new Error('sin_proveedor');
    const mail = buildGuideEmail({name, unsubscribeUrl:unsubscribeUrl(to)});
    await sendEmail({to, name, ...mail, subject:'[Prueba] ' + mail.subject});
    return {ok:true, to:maskEmail(to), enlace:mail.url};
  }

  /** Envío ÚNICO de la campaña guía (disparo manual admin). Idempotente
   *  por (email, step 9). Salta las direcciones que ya recibieron esta
   *  misma guía por la ruta Gmail abortada (GUIDE_CAMPAIGN.alreadySentGmail)
   *  para que nadie la reciba dos veces. Sin anti-colisión de mismo día
   *  contra otras campañas: orden expresa del fundador (ver GUIDE_CAMPAIGN). */
  async function sendGuideCampaign() {
    if (!sendEmail) return {ok:false, error:'sin_proveedor', enviados:0};
    const [people, sends] = await Promise.all([eligible(), store.listSends()]);
    const byKey = new Map(sends.map(x => [`${clean(x.email).toLowerCase()}|${x.step}`, x]));
    const yaGmail = new Set(GUIDE_CAMPAIGN.alreadySentGmail);
    const today = etDateKey(now());
    let sentTodayTotal = sends.filter(x => x.status === 'sent' && x.sent_at
      && etDateKey(Date.parse(x.sent_at)) === today).length;
    let enviados = 0, fallidos = 0, yaEnviados = 0, yaPorGmail = 0;
    for (const p of people) {
      if (yaGmail.has(p.email)) { yaPorGmail++; continue; }
      const prev = byKey.get(`${p.email}|${GUIDE_CAMPAIGN.step}`);
      if (prev?.status === 'sent' || prev?.status === 'sending') { yaEnviados++; continue; }
      if (prev?.status === 'failed' && (prev.attempts || 0) >= 3) { fallidos++; continue; }
      if (sentTodayTotal >= dailyLimit) break;
      const claimed = await store.claimSend(
        {email:p.email, step:GUIDE_CAMPAIGN.step, pixel:false,
         attempts:(prev?.attempts || 0) + 1, attempted_at:new Date(now()).toISOString()},
        {reclaim:prev?.status === 'failed'});
      if (!claimed) continue; // otro proceso lo reclamó: nunca duplicar
      try {
        const mail = buildGuideEmail({name:p.name, unsubscribeUrl:unsubscribeUrl(p.email)});
        await sendEmail({to:p.email, name:p.name, ...mail});
        await store.finishSend(p.email, GUIDE_CAMPAIGN.step,
          {status:'sent', sent_at:new Date(now()).toISOString(), error:null});
        enviados++; sentTodayTotal++;
      } catch (err) {
        await store.finishSend(p.email, GUIDE_CAMPAIGN.step,
          {status:'failed', sent_at:null, error:summarizeEmailError(err)});
        fallidos++;
      }
    }
    return {ok:true, elegibles:people.length, enviados, fallidos, yaEnviados,
      yaPorGmail, enlace:GUIDE_CAMPAIGN.link};
  }

  /** Auto-disparo ÚNICO de la campaña guía desde dentro del servidor
   *  (misma ruta que el cupón, orden fundador 2026-12-23: la campaña sale
   *  SOLO por este sistema en lote, en un único envío, sin tarjetas
   *  individuales). Idempotencia durable: si en library_sequence_sends
   *  existe CUALQUIER fila step=9, la campaña ya salió y esto no hace
   *  nada nunca más. Orden interno: (1) prueba al fundador SIN registrar
   *  (testGuideSend) y (2) solo si la prueba sale, la ronda a elegibles
   *  reutilizando sendGuideCampaign. Si la prueba falla: NO hay ronda y
   *  el proceso no lo reintenta (un redeploy/restart es el reintento).
   *  Activación: opt-in `guideAutoFire` (mountSequence lo activa por
   *  defecto). Nunca lanza: cualquier fallo vuelve en reason. */
  async function guideAutoTick() {
    if (!guideAutoFire) return {disparado:false, reason:'desactivado'};
    if (!sendEmail) return {disparado:false, reason:'sin_proveedor'};
    let sends;
    try { sends = await store.listSends(); }
    catch (err) { return {disparado:false, reason:'store_no_disponible',
      detalle:summarizeEmailError(err)}; }
    if (sends.some(x => x.step === GUIDE_CAMPAIGN.step)) {
      guideAutoState = 'hecho';
      return {disparado:false, reason:'campana_ya_enviada'};
    }
    if (guideAutoState === 'hecho')
      return {disparado:false, reason:'ya_hecho_en_proceso'};
    if (guideAutoState === 'bloqueado_prueba')
      return {disparado:false, reason:'prueba_fallida_previa'};
    try {
      await testGuideSend(guideTestEmail, guideTestName);
    } catch (err) {
      guideAutoState = 'bloqueado_prueba';
      const intento = {motivo:'prueba_fundador_fallo',
        en:new Date(now()).toISOString(), detalle:summarizeEmailError(err)};
      console.log('[guia-auto] ronda BLOQUEADA', JSON.stringify(intento));
      return {disparado:false, reason:'prueba_fallida', detalle:intento.detalle};
    }
    let r;
    try { r = await sendGuideCampaign(); }
    catch (err) { return {disparado:false, reason:'campana_error',
      detalle:summarizeEmailError(err)}; }
    guideAutoState = 'hecho';
    console.log('[guia-auto] campaña disparada desde el servidor',
      JSON.stringify(r));
    return {disparado:true, prueba:'ok', ...r};
  }

  /** Un chequeo: enrola nuevos y, solo en ventana 10–11 ET, envía lo vencido. */
  async function tick() {
    if (running) return {ok:true, skipped:'ya_corriendo'};
    running = true;
    try {
      const sync = await syncEnrollments();
      // Cupón primero: si hoy toca su disparo único, sale antes que los
      // videos y la anti-colisión de abajo lo respeta en ambos sentidos.
      const cuponAuto = await couponAutoTick();
      const guiaAuto = await guideAutoTick();
      const claseVivo = await liveReminderTick();
      if (!isSendWindow(now()))
        return {ok:true, ...sync, enviados:0, reason:'fuera_de_ventana', claseVivo, cuponAuto, guiaAuto};
      if (!sendEmail) return {ok:true, ...sync, enviados:0, reason:'sin_proveedor', claseVivo, cuponAuto, guiaAuto};
      const [enrolled, sends, optouts, people] = await Promise.all([
        store.listEnrollments(), store.listSends(), store.listOptouts(), eligible()]);
      const bookByEmail = new Map(people.map(p => [p.email, p.book]));
      const out = new Set(optouts.map(o => clean(o.email).toLowerCase()));
      const byKey = new Map(sends.map(s => [`${clean(s.email).toLowerCase()}|${s.step}`, s]));
      const today = etDateKey(now());
      let sentToday = sends.filter(s => s.status === 'sent' && s.sent_at
        && etDateKey(Date.parse(s.sent_at)) === today).length;
      const due = [];
      for (const e of enrolled) {
        const email = clean(e.email).toLowerCase();
        if (out.has(email)) continue;
        // Anti-colisión inversa: si el cupón (step=8) ya salió hoy a este
        // lead, su video de hoy se corre (la cadencia lo recoge luego).
        if (sends.some(x => clean(x.email).toLowerCase() === email
          && x.step === COUPON_CAMPAIGN.step && x.status === 'sent' && x.sent_at
          && etDateKey(Date.parse(x.sent_at)) === today)) continue;
        const enrolledMs = Date.parse(e.enrolled_at) || now();
        for (const s of SEQUENCE_STEPS) {
          const prev = byKey.get(`${email}|${s.step}`);
          if (prev?.status === 'sent' || prev?.status === 'sending') continue;
          if (prev?.status === 'failed' && (prev.attempts || 0) >= 3) continue;
          if (stepDueMs(enrolledMs, s.step) <= now())
            due.push({email, name:e.name || '', step:s.step, reclaim:prev?.status === 'failed',
              book:bookByEmail.get(email) || 'el-codigo-del-ingles'});
          break;
        }
      }
      let enviados = 0, fallidos = 0;
      for (const d of due) {
        if (sentToday >= dailyLimit) break;
        const claimed = await store.claimSend(
          {email:d.email, step:d.step, pixel:true, attempts:(byKey.get(`${d.email}|${d.step}`)?.attempts || 0) + 1, attempted_at:new Date(now()).toISOString()},
          {reclaim:d.reclaim});
        if (!claimed) continue; // otro proceso lo reclamó: nunca duplicar
        try {
          const mail = buildSequenceEmail({name:d.name, step:d.step,
            unsubscribeUrl:unsubscribeUrl(d.email),
            // sin videoUrl: buildSequenceEmail usa la URL directa de YouTube
            bookUrl:downloadTrackUrl({email:d.email, book:d.book}),
            openPixelUrl:openPixelUrl(d.email, d.step)});
          await sendEmail({to:d.email, name:d.name, ...mail});
          await store.finishSend(d.email, d.step,
            {status:'sent', sent_at:new Date(now()).toISOString(), error:null});
          enviados++; sentToday++;
        } catch (err) {
          await store.finishSend(d.email, d.step,
            {status:'failed', sent_at:null, error:summarizeEmailError(err)});
          fallidos++;
        }
      }
      return {ok:true, ...sync, enviados, fallidos, vencidos:due.length, claseVivo, cuponAuto, guiaAuto};
    } catch (err) {
      // Migración sin aplicar u otro fallo del store: no se envió nada a ciegas.
      return {ok:false, error:'secuencia_no_disponible', detalle:summarizeEmailError(err)};
    } finally { running = false; }
  }

  /** Prueba admin: SOLO al correo indicado, nunca a leads, sin registrar envío. */
  async function testSend(email, step = 1, name = 'Kelffren', book = 'el-codigo-del-ingles') {
    const to = clean(email).toLowerCase();
    if (!EMAIL_RE.test(to)) throw new Error('correo_prueba_invalido');
    if (!sendEmail) throw new Error('sin_proveedor');
    const slug = bookDownloadUrl(clean(book, 80)) ? clean(book, 80) : 'el-codigo-del-ingles';
    const mail = buildSequenceEmail({name, step, unsubscribeUrl:unsubscribeUrl(to),
      bookUrl:downloadTrackUrl({email:to, book:slug}), openPixelUrl:openPixelUrl(to, step)});
    await sendEmail({to, name, ...mail, subject:'[Prueba] ' + mail.subject});
    return {ok:true, to:maskEmail(to), step:mail.step};
  }

  async function unsubscribe(token) {
    const email = verifyUnsubscribeToken(token, secret) || (legacySecret ? verifyUnsubscribeToken(token, legacySecret) : null);
    if (!email) return {ok:false};
    await store.addOptout(email, 'enlace_correo');
    return {ok:true, email:maskEmail(email)};
  }

  /** Registra un clic rastreado y devuelve el destino fijo (o null si inválido). */
  async function recordTrack(token) {
    const d = verifyTrackToken(token, secret) || (legacySecret ? verifyTrackToken(token, legacySecret) : null);
    if (!d) return null;
    const at = new Date(now()).toISOString();
    try {
      await store.recordClick({email:d.email, kind:d.kind, step:d.step || 0,
        book:d.book || '', first_clicked_at:at, last_clicked_at:at});
      if (d.kind === 'descarga') await store.markDownloaded?.(d.email, d.book, at);
    } catch { /* el clic no bloquea el destino: el libro/video igual llega */ }
    return d.kind === 'video'
      ? SEQUENCE_STEPS.find(x => x.step === d.step).url
      : bookDownloadUrl(d.book);
  }

  /** Registra una apertura del píxel. Inválida o sin tabla: no registra,
      nunca lanza (el GIF sale igual, el correo no se rompe). */
  async function recordOpen(token) {
    const d = verifyTrackToken(token, secret) || (legacySecret ? verifyTrackToken(token, legacySecret) : null);
    if (!d || d.kind !== 'apertura') return false;
    const at = new Date(now()).toISOString();
    try {
      await store.recordOpen({email:d.email, step:d.step,
        first_opened_at:at, last_opened_at:at});
      return true;
    } catch { return false; }
  }

  return {tick, snapshot, enrollLead, syncEnrollments, testSend, unsubscribe,
    unsubscribeUrl, downloadTrackUrl, openPixelUrl, recordTrack, recordOpen,
    liveReminderTick, liveReminderStatus, testLiveReminderSend,
    couponStatus, testCouponSend, sendCouponCampaign, couponAutoTick,
    guideStatus, testGuideSend, sendGuideCampaign, guideAutoTick};
}

/** Monta rutas + chequeo interno cada 15 min (la ventana manda: 10–11 ET). */
/** Kick público: parsea el canal; sin livestream = sin directo ahora. */
export function parseKickChannel(d) {
  if (!d || typeof d !== 'object') return null;
  const live = d.livestream && typeof d.livestream === 'object' ? d.livestream : null;
  return {enVivo:!!live,
    espectadores:live && Number.isFinite(+live.viewer_count) ? +live.viewer_count : null,
    seguidores:Number.isFinite(+d.followers_count) ? +d.followers_count : null,
    titulo:live ? clean(live.session_title, 140) || null : null};
}
/** Estado Kick con caché corta; si Kick bloquea/falla devuelve null honesto. */
export function createKickStatus({fetchImpl = fetch, now = Date.now, cacheMs = 45000,
    slug = 'keloenglish'} = {}) {
  let cache = null, cacheAt = 0;
  return async () => {
    if (cache && now() - cacheAt < cacheMs) return cache;
    try {
      const r = await fetchImpl(`https://kick.com/api/v2/channels/${slug}`, {
        headers:{Accept:'application/json'}, signal:AbortSignal.timeout(8000)});
      if (!r.ok) throw new Error('kick_http_' + r.status);
      const parsed = parseKickChannel(await r.json());
      if (!parsed) throw new Error('kick_respuesta_invalida');
      cache = {...parsed, canal:slug, actualizado:new Date(now()).toISOString()};
      cacheAt = now();
      return cache;
    } catch { return cache; } // último dato bueno o null: nunca inventar
  };
}

export function mountSequence(app, {store, sendEmail, secret, legacySecret = null, authorizeAdmin,
    now = Date.now, publicBaseUrl, edgeBaseUrl, dailyLimit, scheduler = true, kickStatus,
    couponAutoFire = true, guideAutoFire = true} = {}) {
  const getKick = kickStatus || createKickStatus({now});
  // Producción (Render): el auto-disparo del cupón va ARMADO por defecto —
  // el boot del scheduler llama a tick() a los 20 s y luego cada 15 min,
  // y el primer tick sin filas step=8 dispara prueba+ronda una sola vez.
  // Igual la guía de phrasal verbs con step=9 (guideAutoFire).
  const seq = createSequence({store, sendEmail, secret, legacySecret, now, publicBaseUrl, edgeBaseUrl, dailyLimit, couponAutoFire, guideAutoFire});
  const noStore = s => s.set('Cache-Control', 'no-store');
  const guard = async (q, s) => {
    if (!authorizeAdmin) { s.status(503).json({ok:false, error:'secuencia_no_configurada'}); return false; }
    let allowed = false;
    try { allowed = await authorizeAdmin(q); } catch { allowed = false; }
    if (!allowed) s.status(401).json({ok:false, error:'no_autorizado'});
    return allowed;
  };

  app.get('/library-api/sequence/status', async (q, s) => {
    noStore(s); if (!await guard(q, s)) return;
    try { return s.json({ok:true, ...(await seq.snapshot())}); }
    catch { return s.status(503).json({ok:false, error:'secuencia_no_disponible'}); }
  });
  app.get('/library-api/kick/status', async (q, s) => {
    noStore(s); if (!await guard(q, s)) return;
    const kick = await getKick().catch(() => null);
    return s.json(kick ? {ok:true, ...kick} : {ok:false, error:'kick_sin_dato'});
  });
  app.post('/library-api/sequence/test', async (q, s) => {
    noStore(s); if (!await guard(q, s)) return;
    try {
      const step = Math.min(SEQUENCE_STEPS.length, Math.max(1, Math.trunc(+q.body?.step) || 1));
      return s.json(await seq.testSend(q.body?.email, step, clean(q.body?.name, 60) || 'Kelffren',
        clean(q.body?.book, 80) || 'el-codigo-del-ingles'));
    } catch (err) {
      return s.status(400).json({ok:false, error:summarizeEmailError(err)});
    }
  });
  app.post('/library-api/sequence/tick', async (q, s) => {
    noStore(s); if (!await guard(q, s)) return;
    const r = await seq.tick();
    return s.status(r.ok ? 200 : 503).json(r);
  });
  app.get('/library-api/live-reminder/status', async (q, s) => {
    noStore(s); if (!await guard(q, s)) return;
    try { return s.json({ok:true, ...(await seq.liveReminderStatus())}); }
    catch { return s.status(503).json({ok:false, error:'recordatorio_no_disponible'}); }
  });
  app.post('/library-api/live-reminder/test', async (q, s) => {
    noStore(s); if (!await guard(q, s)) return;
    try {
      const variant = Math.min(LIVE_REMINDER_VARIANTS.length,
        Math.max(1, Math.trunc(+q.body?.variant) || 1));
      return s.json(await seq.testLiveReminderSend(q.body?.email, variant,
        clean(q.body?.name, 60) || 'Kelffren'));
    } catch (err) {
      return s.status(400).json({ok:false, error:summarizeEmailError(err)});
    }
  });

  app.get('/library-api/coupon/status', async (q, s) => {
    noStore(s); if (!await guard(q, s)) return;
    try { return s.json({ok:true, ...(await seq.couponStatus())}); }
    catch { return s.status(503).json({ok:false, error:'cupon_no_disponible'}); }
  });
  app.post('/library-api/coupon/test', async (q, s) => {
    noStore(s); if (!await guard(q, s)) return;
    try {
      return s.json(await seq.testCouponSend(q.body?.email,
        clean(q.body?.name, 60) || 'Kelffren'));
    } catch (err) {
      return s.status(400).json({ok:false, error:summarizeEmailError(err)});
    }
  });
  app.post('/library-api/coupon/send', async (q, s) => {
    noStore(s); if (!await guard(q, s)) return;
    const r = await seq.sendCouponCampaign();
    return s.status(r.ok ? 200 : 503).json(r);
  });
  app.get('/library-api/guide/status', async (q, s) => {
    noStore(s); if (!await guard(q, s)) return;
    try { return s.json({ok:true, ...(await seq.guideStatus())}); }
    catch { return s.status(503).json({ok:false, error:'guia_no_disponible'}); }
  });
  app.post('/library-api/guide/test', async (q, s) => {
    noStore(s); if (!await guard(q, s)) return;
    try {
      return s.json(await seq.testGuideSend(q.body?.email,
        clean(q.body?.name, 60) || 'Kelffren'));
    } catch (err) {
      return s.status(400).json({ok:false, error:summarizeEmailError(err)});
    }
  });
  app.post('/library-api/guide/send', async (q, s) => {
    noStore(s); if (!await guard(q, s)) return;
    const r = await seq.sendGuideCampaign();
    return s.status(r.ok ? 200 : 503).json(r);
  });
  app.get('/library-api/sequence/unsubscribe/:token', async (q, s) => {
    noStore(s);
    let r = {ok:false};
    try { r = await seq.unsubscribe(q.params.token); } catch { /* página honesta abajo */ }
    const msg = r.ok
      ? `<h1 style="font-size:30px;margin:0 0 12px">Listo, ya estás fuera.</h1>
         <p style="line-height:1.65">No recibirás más correos de la secuencia de KELO Academy. Tu libro sigue siendo tuyo.</p>`
      : `<h1 style="font-size:30px;margin:0 0 12px">Este enlace no es válido.</h1>
         <p style="line-height:1.65">Responde STOP a cualquier correo nuestro y te sacamos de la lista a mano.</p>`;
    return s.status(r.ok ? 200 : 410).type('html').send(
      `<!doctype html><html lang="es"><head><meta name="viewport" content="width=device-width"><title>KELO Academy</title></head>
<body style="margin:0;background:#F5F0E6;font-family:Georgia,serif;color:#25241F"><div style="max-width:520px;margin:0 auto;padding:48px 22px">
<p style="letter-spacing:.3em;font-size:11px;color:#B59A69;font-weight:700;font-family:Arial,sans-serif">KELO ACADEMY</p>${msg}</div></body></html>`);
  });

  const trackRoute = async (q, s) => {
    noStore(s);
    const dest = await seq.recordTrack(q.params.token).catch(() => null);
    if (!dest) return s.status(410).type('html').send(
      '<!doctype html><html lang="es"><head><meta name="viewport" content="width=device-width"><title>KELO Academy</title></head>' +
      '<body style="margin:0;background:#F5F0E6;font-family:Georgia,serif;color:#25241F"><div style="max-width:520px;margin:0 auto;padding:48px 22px">' +
      '<h1 style="font-size:28px">Este enlace no es válido.</h1><p style="line-height:1.65">Pide tu libro otra vez en KeloBiblioteca y te lo entregamos al instante.</p></div></body></html>');
    return s.redirect(302, dest);
  };
  const PIXEL_GIF = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');
  app.get('/library-api/sequence/open', async (q, s) => {
    s.set({'Cache-Control':'no-store, no-cache, must-revalidate, private',
      'Pragma':'no-cache', 'Expires':'0'});
    await seq.recordOpen(q.query?.t).catch(() => false);
    return s.type('image/gif').send(PIXEL_GIF);
  });
  app.get('/library-api/track/video/:token', trackRoute);
  app.get('/library-api/track/download/:token', trackRoute);

  let timer = null, boot = null;
  if (scheduler) {
    boot = setTimeout(() => { seq.tick().catch(() => {}); }, 20000);
    timer = setInterval(() => { seq.tick().catch(() => {}); }, 15 * 60 * 1000);
    boot.unref?.(); timer.unref?.();
  }
  return {...seq, stop:() => { clearTimeout(boot); clearInterval(timer); }};
}
