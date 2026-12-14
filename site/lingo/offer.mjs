// KeloLingo · offer.mjs
// Enlace al curso de pago «Inglés para Ganar Más» (página de oferta que ya existe en site/academy/trailer/, con su propio
// checkout) + medición ligera. El texto del precio es el que ya publica esa página; no se cobra ni se simula pago aquí.
export const OFFER = {
  name: 'Inglés para Ganar Más',
  page: '../academy/trailer/',
  pitch: 'Comienza hoy por $1: 7 días de acceso, después $30/mes. Cancela cuando quieras.',
};

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** URL de la oferta con parámetros UTM (los mismos que conserva el landing-engine). */
export function offerHref(placement = 'app') {
  return OFFER.page + '?utm_source=kelolingo&utm_medium=app&utm_campaign=ganar-mas&utm_content=' + encodeURIComponent(placement);
}

/** Tarjeta de oferta. placement: 'home' | 'result'. En Academy (iframe) main.mjs pone target="_top". */
export function offerCardHTML(placement) {
  return `<div class="kl-card kl-offer" data-offer-card="${esc(placement)}">
    <p class="kl-eyebrow">KELO Academy</p>
    <h3>${esc(OFFER.name)}</h3>
    <p class="kl-muted">El curso completo para hablar inglés en el trabajo y en la calle. ${esc(OFFER.pitch)}</p>
    <a class="kl-btn kl-btn-gold kl-offer-cta" data-offer="${esc(placement)}" href="${esc(offerHref(placement))}">Ver el curso</a>
  </div>`;
}

/** Evento de medición: usa el helper del landing-engine (dataLayer + log de sesión + evento kelo:analytics); si no carga, equivalente local. */
export async function track(name, data = {}) {
  const payload = { source: 'kelolingo', ...data };
  try {
    const m = await import('../academy/landing-engine/analytics.mjs');
    return m.track(name, payload);
  } catch {
    try {
      const ev = { event: name, ...payload, t: Date.now() };
      (globalThis.dataLayer ||= []).push(ev);
      globalThis.dispatchEvent?.(new CustomEvent('kelo:analytics', { detail: ev }));
      return ev;
    } catch { return null; }
  }
}
