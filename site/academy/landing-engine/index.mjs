// KELO Landing Engine · entry. mountLanding(root, product, options) renders a whole product landing from ONE config
// (site/academy/products/<id>/product.json). To launch another course: new product.json + media, same engine.
import { h, reveal } from './core.mjs';
import { track, keepUtm, pickVariant } from './analytics.mjs';
import { openCheckout, isCheckoutOpen } from './checkout.mjs';
import * as story from './sections-story.mjs';
import * as learning from './sections-learning.mjs';
import * as commerce from './sections-commerce.mjs';
import * as offerKit from './sections-offer.mjs';

const SECTIONS = { hero: story.hero, trailer: story.trailer, demo: learning.demo, situations: learning.situations, product: learning.product, method: learning.method, plan: learning.plan, calculator: commerce.calculator, socialProof: commerce.socialProof, trust: commerce.trust, offer: commerce.offer, faq: commerce.faq, closing: story.closing, pain: offerKit.pain, problems: offerKit.problems, stack: offerKit.stack, guarantee: offerKit.guarantee, objections: offerKit.objections, costOfInaction: (p, ctx) => commerce.calculator(p, ctx, p.costOfInaction, 'costo') };
export { SECTIONS };

/**
 * @param {HTMLElement} root
 * @param {object} product  product.json
 * @param {{assetBase:string, checkoutUrl:string|null, planDays?:object[], lessonsBase:string, academyBase:string}} opts
 */
export function mountLanding(root, product, opts) {
  keepUtm();
  const variant = pickVariant(product.id, Object.keys(product.hero?.variants || { a: 1 }));
  const ctx = {
    variant, planDays: opts.planDays, lessonsBase: opts.lessonsBase, academyBase: opts.academyBase,
    asset: path => /^(https?:|\.\.\/|\/)/.test(path) ? path : opts.assetBase + path,
    buy: source => { if (!isCheckoutOpen()) openCheckout(product, { source, checkoutUrl: opts.checkoutUrl }); },
    scrollTo: id => document.getElementById(id)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }),
    startDemo: () => {},
  };
  const main = h('main.lx-main', { id: 'contenido' });
  for (const id of product.sectionOrder) { const fn = SECTIONS[id]; const node = fn?.(product, ctx); if (node) main.append(node); }
  root.replaceChildren(h('a.lx-skip', { href: '#oferta' }, 'Saltar a la oferta'), story.header(product, ctx), main, story.footer(product, ctx), story.stickyBar(product, ctx));
  reveal(root);
  track('landing_viewed', { product: product.id });
  return ctx;
}
