// Configuración del cobro de KELO Academy — EL ÚNICO punto que hay que tocar para encender
// el pago real (pedido del fundador, 2026-12-10: «empieza por el checkout y la medición»).
//
// GUÍA RÁPIDA (60 segundos)
// --------------------------
// Hoy el pago NO está activo: CHECKOUT_URL está vacío a propósito y la pantalla de checkout
// lo dice tal cual («El pago todavía no está activo. No se te cobrará nada.»), igual que ya
// hacía landing-engine/checkout.mjs. Nadie debe inventar claves, enlaces ni price IDs.
//
// PARA ACTIVAR EL COBRO REAL, el fundador hace solo esto (2 pasos, fuera del repo):
//   1. En Stripe (stripe.com): crear la suscripción «Inglés para Ganar Más» con prueba de
//      $1 por 7 días y después $30/mes, y crear su «Payment Link» (enlace de pago) con estas
//      dos direcciones de retorno (Stripe permite ponerlas en el propio enlace):
//        · Al pagar:   https://kelffren.github.io/KeloSoftware/academy/checkout/exito.html?cs={CHECKOUT_SESSION_ID}
//        · (El enlace de Stripe no vuelve solo si la persona cierra la ventana: la página
//          cancelado.html es el destino del botón «Volver» de la pantalla de checkout.)
//   2. Pegar ese enlace de pago en CHECKOUT_URL aquí abajo y mergear el PR que lo traiga.
// Nada más: sin claves secretas en el repo, sin tocar la app. La clave pública tampoco hace
// falta con Payment Links. La verificación DEFINITIVA de cada cobro (webhook del servidor)
// queda documentada como paso posterior en docs/KELO-CHECKOUT-Y-MEDICION.md; hasta entonces
// el alta «de pago verificado» exige el retorno firmado por el diseño de abajo, nunca un clic.
//
// Cómo se decide que un pago «volvió verificado» (classifyReturn):
//   a) La URL de retorno trae `cs` con forma de id de sesión de Stripe (cs_live_…/cs_test_…),
//      que solo Stripe puede poner ahí porque el enlace de pago lo sustituye él.
//   b) En este mismo navegador existe la intención de pago que la pantalla de checkout
//      guardó al pulsar «Ir a pagar» (writePendingIntent), de hace menos de 24 horas.
// Sin las dos cosas, la página de éxito NO inscribe el curso como pagado ni anota la prueba:
// dice «no pudimos confirmar tu pago». Un clic nunca marca pagado a nadie.

/** Proveedor asumido (el estándar del proyecto para pagos sin custodia propia). */
export const PAYMENT_PROVIDER = 'stripe';

/** ══ PENDIENTE DE ACTIVAR ══ Enlace de pago (Stripe Payment Link) de la suscripción.
 *  Vacío = el cobro está apagado y la web lo dice honestamente. Ver la guía de arriba. */
export const CHECKOUT_URL = '';

/** Precio de la oferta, en un solo sitio para la pantalla de checkout (espejo de
 *  site/academy/products/english/product.json; si cambia la oferta, cambian los dos). */
export const OFFER = Object.freeze({
  courseId: 'ingles-para-ganar-mas',
  courseTitle: 'Inglés para Ganar Más',
  todayCents: 100,        // hoy pagas $1
  trialDays: 7,           // …por 7 días de prueba
  monthlyCents: 3000,     // …y después $30 al mes, automático
});

/** Clave de la intención de pago pendiente (une el clic «Ir a pagar» con el retorno). */
export const PENDING_KEY = 'kelo-checkout-pendiente-v1';
const DAY_MS = 86400000;

/** ¿Hay enlace de pago real configurado? Solo https y con pinta de URL; nada más se acepta. */
export const checkoutReady = (url = CHECKOUT_URL) =>
  typeof url === 'string' && /^https:\/\/[^\s]{8,}$/.test(url.trim());

/** Guarda la intención de pago justo antes de salir hacia el proveedor. Sin datos personales:
 *  solo la sesión anónima del embudo y la hora. */
export function writePendingIntent(storage, { session = '', now = Date.now() } = {}) {
  try { storage.setItem(PENDING_KEY, JSON.stringify({ version: 1, session: String(session).slice(0, 64), at: now })); return true; }
  catch { return false; }
}

/** Lee la intención guardada; corrupta o vieja (>24 h) → null. */
export function readPendingIntent(storage, now = Date.now()) {
  try {
    const v = JSON.parse(storage.getItem(PENDING_KEY) || 'null');
    if (!v || !Number.isFinite(v.at) || now - v.at > DAY_MS || v.at > now) return null;
    return { session: String(v.session || ''), at: v.at };
  } catch { return null; }
}

/**
 * Clasifica el retorno del proveedor. `search` es la query de exito.html (?cs=…).
 * Devuelve { ok:true, checkoutSession } solo si se cumplen (a) y (b) de la guía; si no,
 * { ok:false, reason } con el motivo en clave corta para poder anotarlo y depurarlo.
 */
export function classifyReturn(search = '', pending = null) {
  let cs = '';
  try { cs = new URLSearchParams(search).get('cs') || ''; } catch { return { ok: false, reason: 'sin-parametros' }; }
  if (!/^cs_(live|test)_[A-Za-z0-9]{10,}$/.test(cs)) return { ok: false, reason: 'sin-sesion-de-pago' };
  if (!pending) return { ok: false, reason: 'sin-intencion-previa' };
  return { ok: true, checkoutSession: cs };
}

/** Borra la intención tras procesar el retorno (un retorno no se puede «reusar»). */
export function clearPendingIntent(storage) {
  try { storage.removeItem(PENDING_KEY); return true; } catch { return false; }
}
