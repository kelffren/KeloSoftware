// KELO Landing Engine · checkout sheet (spec §16). ONE flow for every buy button. There is no payment provider in this
// site yet: when `checkoutUrl` is empty the sheet says so plainly and offers to start the course without charging.
// It never simulates a payment, never stores card data and never grants paid access from the browser.
import { h, icon, money } from './core.mjs';
import { track, withUtm } from './analytics.mjs';

let openSheet = null;
export const isCheckoutOpen = () => !!openSheet;

export function openCheckout(product, { source = 'unknown', checkoutUrl = null, now = Date.now() } = {}) {
  if (openSheet) return openSheet; // repeated taps never open two sheets
  const o = product.offer, fmt = c => money(c, product.currency);
  const next = new Date(now + o.introductoryDays * 86400000).toLocaleDateString('es-US', { day: 'numeric', month: 'long', year: 'numeric' });
  const last = document.activeElement;
  track('checkout_opened', { source });
  const panel = h('div.lx-sheet-panel', { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'lx-sheet-title', tabindex: '-1' });
  const close = () => { if (!openSheet) return; openSheet = null; wrap.classList.remove('open'); document.body.removeAttribute('data-sheet-open'); setTimeout(() => wrap.remove(), 260); document.removeEventListener('keydown', onKey); last?.focus?.(); };
  const onKey = e => { if (e.key === 'Escape') close(); if (e.key === 'Tab') { const f = [...panel.querySelectorAll('button,a[href]')].filter(x => !x.disabled); if (!f.length) return; if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f.at(-1).focus(); } else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); } } };
  const wrap = h('div.lx-sheet', {}, h('div.lx-sheet-scrim', { on: { click: close } }), panel);
  const closeBtn = h('button.lx-icon-btn.lx-sheet-close', { 'aria-label': 'Cerrar', on: { click: close } }, icon('close'));
  const rows = [['Hoy pagas', fmt(o.introductoryPriceCents)], ['Acceso inicial', o.introductoryDays + ' días'], ['Después', fmt(o.recurringPriceCents) + ' al mes'], ['Próximo cobro estimado', next], ['Permanencia', 'Ninguna. Cancela cuando quieras.']];
  if (product.offerSection?.guaranteeTitle) rows.push(['Garantía', o.introductoryDays + ' días: si no te gusta, te devolvemos tu ' + fmt(o.introductoryPriceCents)]);
  const summary = h('div.lx-sheet-body', {},
    h('p.lx-eyebrow', { text: product.brand }), h('h2.lx-sheet-title', { id: 'lx-sheet-title', text: product.name }),
    h('dl.lx-summary', {}, rows.map(([k, v]) => h('div', {}, h('dt', { text: k }), h('dd', { text: v })))),
    h('p.lx-fine', { text: o.legalNote }));
  const go = h('button.lx-btn.lx-btn-primary.lx-btn-wide', { on: { click: () => step2() } }, h('span', { text: 'Continuar' }), icon('arrow', 18));
  summary.append(go);
  panel.append(closeBtn, summary);
  function step2() {
    go.disabled = true; go.classList.add('loading');
    if (checkoutUrl) { track('checkout_started', { source }); location.href = withUtm(checkoutUrl); return; }
    // Production lock (spec §16): no provider configured → say it, do not fake a payment.
    track('checkout_unavailable', { source });
    const start = h('a.lx-btn.lx-btn-primary.lx-btn-wide', { href: withUtm(product.offer.startCourseUrl), on: { click: () => track('first_lesson_started', { source: 'checkout-sheet' }) } }, h('span', { text: 'Empezar el curso' }), icon('arrow', 18));
    summary.replaceChildren(
      h('p.lx-eyebrow', { text: product.brand }), h('h2.lx-sheet-title', { id: 'lx-sheet-title', text: 'El pago todavía no está activo.' }),
      h('p.lx-sub', { text: 'Estamos terminando de conectar el pago seguro. No se te cobrará nada. Mientras tanto, puedes empezar el curso desde ahora.' }),
      start, h('a.lx-btn.lx-btn-ghost.lx-btn-wide', { href: 'mailto:' + product.legal.support + '?subject=' + encodeURIComponent('Avísame cuando abra ' + product.name) }, 'Avísame cuando se active el pago'));
    start.focus();
  }
  document.body.append(wrap); document.body.setAttribute('data-sheet-open', '1');
  requestAnimationFrame(() => { wrap.classList.add('open'); go.focus(); });
  document.addEventListener('keydown', onKey);
  return (openSheet = { close, panel });
}
