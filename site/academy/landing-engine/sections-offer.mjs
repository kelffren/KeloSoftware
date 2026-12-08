// KELO Landing Engine · Grand Slam Offer sections (Hormozi, $100M Offers): pain, problems → solutions, value stack with
// anchored values and named bonuses, risk reversal, objections. Mapping to principles: docs/KELO-LANDING-PERSUASION.md.
import { h, icon, money, section } from './core.mjs';
import { track } from './analytics.mjs';

const usd = v => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(v);
const cta = (p, ctx, source, text) => h('button.lx-btn.lx-btn-primary', { on: { click: () => ctx.buy(source) } }, h('span', { text: text || 'Empezar por ' + money(p.offer.introductoryPriceCents, p.currency) }), icon('arrow', 18));

/** Dream-outcome contrast: the visitor's day, in his words (owner's copy). */
export function pain(p, ctx) {
  const c = p.pain;
  return section('dolor', { eyebrow: c.eyebrow, title: c.title, cls: 'lx-pain' },
    h('ul.lx-pain-list', { 'data-reveal': '' }, ...c.lines.map(l => h('li', { text: l }))),
    h('p.lx-pain-turn', { 'data-reveal': '', text: c.turn }));
}

/** Problems the visitor already had → the specific mechanism that removes each one. */
export function problems(p, ctx) {
  const c = p.problems;
  return section('por-que', { eyebrow: c.eyebrow, title: c.title, cls: 'lx-problems' },
    h('div.lx-ps', { 'data-reveal': '' }, ...c.items.map(x => h('div.lx-ps-item', {}, h('p.lx-ps-problem', { text: x.problem }), h('p.lx-ps-solution', { text: x.solution })))),
    h('div.lx-center', {}, cta(p, ctx, 'problems')));
}

/** Value stack: each deliverable with an anchored value, bonuses, total vs today's price, honest launch-price urgency. */
export function stack(p, ctx) {
  const c = p.stack, all = [...c.items, ...c.bonuses], total = all.reduce((n, x) => n + (x.value || 0), 0);
  const row = (x, bonus) => h('li.lx-stack-row' + (bonus ? '.bonus' : ''), {}, h('span.lx-stack-check', { 'aria-hidden': 'true' }, icon('check', 16)),
    h('div.lx-stack-copy', {}, h('strong', { text: x.name }), h('span', { text: x.detail })), h('span.lx-stack-value', { text: x.value ? 'Valor ' + usd(x.value) : 'Incluido' }));
  return section('todo-incluido', { eyebrow: c.eyebrow, title: c.title, cls: 'lx-stack' },
    h('div.lx-stack-card', { 'data-reveal': '' },
      h('p.lx-offer-name', {}, h('span', { text: p.offerTag }), p.offerName),
      h('ul.lx-stack-list', {}, ...c.items.map(x => row(x))),
      h('ul.lx-stack-list.bonuses', { 'aria-label': 'Bonus' }, ...c.bonuses.map(x => row(x, true))),
      h('div.lx-stack-total', {}, h('span', { text: c.totalLabel }), h('s', { text: usd(total) })),
      h('div.lx-stack-today', {}, h('span', { text: c.todayLabel }), h('strong', { text: money(p.offer.introductoryPriceCents, p.currency) })),
      h('p.lx-renewal', { text: p.offer.renewalNote }),
      cta(p, ctx, 'stack'), h('p.lx-urgency', { text: c.urgency })));
}

/** Risk reversal. */
export function guarantee(p, ctx) {
  const c = p.guarantee;
  return section('garantia', { cls: 'lx-guarantee' },
    h('div.lx-guarantee-card', { 'data-reveal': '' },
      h('div.lx-seal', { 'aria-hidden': 'true' }, h('span', { text: '7' }), h('small', { text: 'DÍAS' })),
      h('div', {}, h('p.lx-eyebrow', { text: c.eyebrow }), h('h2.lx-h2', { text: c.title }), h('p.lx-sub', { text: c.text }),
        h('ul.lx-inline-checks', {}, ...c.points.map(x => h('li', {}, icon('check', 16), x))))));
}

/** The five objections, answered before they are asked. */
export function objections(p, ctx) {
  const c = p.objections;
  return section('objeciones', { eyebrow: c.eyebrow, title: c.title, cls: 'lx-objections' },
    h('div.lx-obj', { 'data-reveal': '' }, ...c.items.map(([q, a]) => h('div.lx-obj-item', {}, h('p.lx-obj-q', { text: q }), h('p.lx-obj-a', { text: a })))),
    h('div.lx-center', {}, cta(p, ctx, 'objections')));
}
