// KELO Landing Engine · entry. mountLanding(root, product, options) renders a whole product landing from ONE config
// (site/academy/products/<id>/product.json). To launch another course: new product.json + media, same engine.
import { h, reveal } from './core.mjs';
import { track, keepUtm, pickVariant } from './analytics.mjs';
import { openCheckout, isCheckoutOpen } from './checkout.mjs';
import * as s from './sections.mjs';
import { demo } from './demo.mjs';

/** Section renderers by id (product.sectionOrder). The hero carries its own review quote right after it. */
export const SECTIONS = {
  hero: (p, ctx) => [s.hero(p, ctx), s.heroQuote(p)], demo, transformation: s.transformation, steps: s.steps, reviews: s.reviews,
  offer: s.offer, faq: s.faq, closing: s.closing,
};

/**
 * @param {HTMLElement} root
 * @param {object} product  product.json
 * @param {{assetBase:string, checkoutUrl:string|null}} opts
 */
export function mountLanding(root, product, opts) {
  keepUtm();
  const variant = pickVariant(product.id, Object.keys(product.hero?.variants || { a: 1 }));
  const ctx = {
    variant,
    asset: path => /^(https?:|\.\.\/|\/)/.test(path) ? path : opts.assetBase + path,
    buy: source => { if (!isCheckoutOpen()) openCheckout(product, { source, checkoutUrl: opts.checkoutUrl }); },
    scrollTo: id => document.getElementById(id)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }),
    startDemo: () => {},
  };
  const main = h('main.lx-main', { id: 'contenido' });
  for (const id of product.sectionOrder) { const node = SECTIONS[id]?.(product, ctx); if (node) main.append(...[node].flat().filter(Boolean)); }
  root.replaceChildren(s.progressBar(), h('a.lx-skip', { href: '#oferta' }, 'Saltar a la oferta'), s.header(product, ctx), main, s.footer(product, ctx), s.stickyBar(product, ctx));
  reveal(root);
  track('landing_viewed', { product: product.id });
  return ctx;
}
