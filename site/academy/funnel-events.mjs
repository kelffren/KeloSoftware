// «Medición del embudo» de KELO Academy — el contador simple de la venta (pedido del fundador,
// 2026-12-10: «empieza por el checkout y la medición»).
//
// GUÍA RÁPIDA (60 segundos)
// --------------------------
// Qué es: UN solo sitio donde la web anota, en español simple, los pasos de una persona hasta
// pagar «Inglés para Ganar Más»: vio la oferta → pulsó empezar → dejó sus datos (lead) →
// empezó la prueba de $1 → pagó los $30 → canceló. Sin esto, cualquier meta de ventas es
// adivinar; con esto, el panel de `site/academy/medicion/` dice cada día dónde se pierde gente.
//
// Cómo se usa:
//   import { recordEvent, funnelSummary } from './funnel-events.mjs';
//   recordEvent(localStorage, 'vista_oferta', { source: 'portada-ganar-mas' });
//   const s = funnelSummary(readEvents(localStorage)); // conteos + tasas entre etapas
//
// Dónde vive el dato: clave propia `kelo-embudo-v1` en el almacenamiento local del navegador
// (mismo patrón que `kelo-mis-cursos-v1`). Es una COLA: `funnel-sync.mjs` la vacía hacia la
// tabla `funnel_events` de Supabase cuando esa tabla exista (migración en
// docs/KELO-CHECKOUT-Y-MEDICION.md). Hasta entonces los eventos NO salen del aparato y el
// panel lo dice tal cual: nada de fingir envíos.
//
// Privacidad: jamás se guarda nombre, correo, teléfono ni datos de tarjeta. Solo el paso, la
// fecha, un id de sesión anónimo (aleatorio, por navegador) y el origen publicitario
// (utm_source / utm_campaign / video) ya recortado y validado.
//
// Este módulo es puro (sin DOM): el almacenamiento se pasa como parámetro, como en
// my-courses.mjs. Las pruebas viven en tests/academy-funnel.test.mjs.

/** Los únicos pasos que se cuentan, en el orden en que ocurren. Las etiquetas son las que ve
 *  el fundador en el panel: español llano, sin tecnicismos. */
export const FUNNEL_STAGES = Object.freeze([
  Object.freeze({ id: 'vista_oferta', label: 'Vieron la oferta' }),
  Object.freeze({ id: 'clic_empezar', label: 'Pulsaron «empezar»' }),
  Object.freeze({ id: 'lead', label: 'Dejaron sus datos (libro / registro / WhatsApp)' }),
  Object.freeze({ id: 'inicio_prueba', label: 'Empezaron la prueba de $1' }),
  Object.freeze({ id: 'pago_30', label: 'Pagaron los $30' }),
  Object.freeze({ id: 'cancelacion', label: 'Cancelaron' }),
]);
export const FUNNEL_EVENT_IDS = Object.freeze(FUNNEL_STAGES.map(s => s.id));

/** Claves de almacenamiento propias (no se toca ninguna clave existente). */
export const EVENTS_KEY = 'kelo-embudo-v1';
export const SESSION_KEY = 'kelo-embudo-sesion-v1';
export const TRIAL_KEY = 'kelo-prueba-v1';

/** Parámetros de origen que se conservan (los mismos que ya usa landing-engine/analytics.mjs). */
export const UTM_KEYS = Object.freeze(['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term']);

const DAY_MS = 86400000;
const MAX_EVENTS = 2000; // techo de la cola local: se descartan los más viejos ya sincronizados primero
const cleanText = v => (typeof v === 'string' ? v.replace(/[<>"']/g, '').trim().slice(0, 120) : '');
const plain = v => v !== null && typeof v === 'object' && !Array.isArray(v);

/** Id de sesión anónimo y estable por navegador. Sin él no se puede distinguir «100 visitas de
 *  una persona» de «100 personas». Se crea una sola vez y se reutiliza; no identifica a nadie. */
export function sessionId(storage, random = Math.random) {
  try {
    const saved = storage.getItem(SESSION_KEY);
    if (typeof saved === 'string' && /^[a-z0-9-]{8,64}$/.test(saved)) return saved;
    const id = 's-' + Date.now().toString(36) + '-' + Math.floor(random() * 1e9).toString(36);
    storage.setItem(SESSION_KEY, id);
    return id;
  } catch { return 's-sin-almacen'; }
}

/** Recoge los parámetros utm_* de una URL (o de un objeto plano) y devuelve solo los válidos.
 *  Primera visita manda: si ya hay origen guardado en el evento, no se sobrescribe aquí. */
export function captureUtm(search = '') {
  const out = {};
  try {
    const p = new URLSearchParams(typeof search === 'string' ? search : '');
    for (const k of UTM_KEYS) { const v = cleanText(p.get(k)); if (v) out[k] = v; }
  } catch { /* búsqueda ilegible → sin origen */ }
  return out;
}

/** Lee la cola de eventos. Datos corruptos o ajenos → lista vacía (nunca rompe la app). */
export function readEvents(storage) {
  try {
    const raw = JSON.parse(storage.getItem(EVENTS_KEY) || 'null');
    if (!plain(raw) || !Array.isArray(raw.items)) return [];
    return raw.items.filter(e => plain(e) && FUNNEL_EVENT_IDS.includes(e.name) && Number.isFinite(e.at));
  } catch { return []; }
}

/** Guarda la cola. Devuelve false si el almacenamiento no está disponible. */
export function writeEvents(storage, items) {
  try { storage.setItem(EVENTS_KEY, JSON.stringify({ version: 1, items: items.slice(-MAX_EVENTS) })); return true; }
  catch { return false; }
}

/**
 * Anota un paso del embudo. Idempotente NO: cada llamada es un hecho nuevo (dos vistas = dos
 * eventos); quien no quiera duplicar (p. ej. el retorno de pago) debe comprobar antes.
 * `data` acepta solo: source, campaign, video (texto corto) y utm (objeto de captureUtm).
 * Devuelve el evento guardado, o null si el nombre no es un paso válido o no hay almacenamiento.
 */
export function recordEvent(storage, name, data = {}, { now = Date.now(), search = '' } = {}) {
  if (!FUNNEL_EVENT_IDS.includes(name) || !storage) return null;
  const d = plain(data) ? data : {};
  const utm = { ...captureUtm(search), ...(plain(d.utm) ? Object.fromEntries(UTM_KEYS.filter(k => cleanText(d.utm[k])).map(k => [k, cleanText(d.utm[k])])) : {}) };
  const ev = {
    id: sessionId(storage) + '-' + now.toString(36) + '-' + Math.floor(Math.random() * 1e6).toString(36),
    name, at: now, session: sessionId(storage),
    source: cleanText(d.source) || utm.utm_source || '',
    campaign: cleanText(d.campaign) || utm.utm_campaign || '',
    video: cleanText(d.video) || utm.utm_content || '',
    utm, synced: false,
  };
  const items = readEvents(storage);
  items.push(ev);
  return writeEvents(storage, items) ? ev : null;
}

/** Día local (YYYY-MM-DD) de una marca de tiempo: el panel cuenta «hoy» en hora del aparato. */
export const dayKey = (at, now = at) => {
  const d = new Date(at);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
};

const pct = (n, d) => (d > 0 ? Math.round(n * 1000 / d) / 10 : null);

/**
 * La foto del embudo que pinta el panel: conteos de hoy y acumulados por etapa, y las tasas
 * entre etapas seguidas (de cada 100 que vieron la oferta, cuántos dejaron datos, etc.).
 * Tasa sin denominador → null (el panel muestra «—», nunca un 0 inventado).
 */
export function funnelSummary(events, now = Date.now()) {
  const today = dayKey(now);
  const count = list => FUNNEL_STAGES.map(s => ({ ...s, n: list.filter(e => e.name === s.id).length }));
  const totals = count(events);
  const byId = Object.fromEntries(totals.map(s => [s.id, s.n]));
  return {
    today: count(events.filter(e => dayKey(e.at) === today)),
    total: totals,
    rates: {
      leadPorVista: pct(byId.lead, byId.vista_oferta),
      pruebaPorLead: pct(byId.inicio_prueba, byId.lead),
      pagoPorPrueba: pct(byId.pago_30, byId.inicio_prueba),
      pagoPorVista: pct(byId.pago_30, byId.vista_oferta),
    },
  };
}

/* ---------- La prueba de $1: registro y avisos de los días 5 y 6 ---------- */

/** Guarda cuándo empezó la prueba (lo escribe SOLO la página de retorno de pago verificado). */
export function writeTrial(storage, { startedAt, checkoutSession = '' } = {}) {
  if (!Number.isFinite(startedAt)) return false;
  try { storage.setItem(TRIAL_KEY, JSON.stringify({ version: 1, startedAt, checkoutSession: cleanText(checkoutSession) })); return true; }
  catch { return false; }
}

/** Lee el inicio de la prueba guardado; sin prueba (o datos rotos) → null. */
export function readTrial(storage) {
  try {
    const v = JSON.parse(storage.getItem(TRIAL_KEY) || 'null');
    return plain(v) && Number.isFinite(v.startedAt) ? { startedAt: v.startedAt, checkoutSession: cleanText(v.checkoutSession) } : null;
  } catch { return null; }
}

/** Día de la prueba en curso: el día en que se pagó el $1 es el día 1; la prueba dura 7 días. */
export const trialDay = (startedAt, now = Date.now()) =>
  (!Number.isFinite(startedAt) || startedAt > now) ? 0 : Math.floor((now - startedAt) / DAY_MS) + 1;

/**
 * Aviso de retención que toca hoy, o null. La regla (investigación de suscripciones, 2026-12-10):
 * quien llega al día 5 sin aviso cancela «por susto» al ver el cargo; avisar en los días 5 y 6
 * —«en 2 días / mañana se cobran $30; cancela en 1 clic si no quieres seguir»— convierte la
 * sorpresa en decisión. El mensaje es el texto exacto que muestra la app; el cobro lo hace el
 * proveedor de pago, nunca esta función.
 */
export function trialReminder(startedAt, now = Date.now()) {
  const day = trialDay(startedAt, now);
  if (day === 5) return { day, kind: 'dia5', message: 'Vas por el día 5 de tu prueba de $1. En 2 días (al terminar el día 7) se cobran $30 y sigues con «Inglés para Ganar Más» sin hacer nada. Si no quieres seguir, cancela en 1 clic: sin preguntas y sin permanencia.' };
  if (day === 6) return { day, kind: 'dia6', message: 'Mañana termina tu prueba de $1 y se cobran $30 para seguir con «Inglés para Ganar Más». Si te está sirviendo, no tienes que hacer nada. Si no quieres seguir, cancela en 1 clic antes del cobro.' };
  return null;
}

/** Fecha del primer cobro de $30 (fin del día 7 de la prueba), para mostrarla sin ambigüedad. */
export const firstChargeDate = startedAt => new Date(startedAt + 7 * DAY_MS);
