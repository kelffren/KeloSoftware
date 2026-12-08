// KELO Landing Engine · commerce sections: opportunity calculator, social proof (config-driven, example items tagged),
// trust, offer, FAQ. No fake urgency, no hidden conditions.
import { h, icon, money, reducedMotion, section } from './core.mjs';
import { track } from './analytics.mjs';

/** Same formulas as the spec §13 (and the old trailer calculator). Pure, tested. */
export function calc(current, potential, hours) {
  const c = clamp(current, 0, 500), pt = clamp(potential, 0, 500), hr = clamp(hours, 0, 80);
  const weekly = (pt - c) * hr; return { weekly, monthly: weekly * 52 / 12, annual: weekly * 52 };
}
const clamp = (v, a, b) => Number.isFinite(+v) ? Math.min(b, Math.max(a, +v)) : 0;
const usd = v => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(v);

export function calculator(p, ctx, c = p.calculator, id = 'calculadora') {
  let used = false;
  const field = (id, label, value, max) => { const i = h('input.lx-input', { id: 'lx-c-' + id, type: 'number', inputmode: 'decimal', min: 0, max, step: id === 'hours' ? 1 : 0.5, value }); return [h('label.lx-field', { for: 'lx-c-' + id }, h('span', { text: label }), i), i]; };
  const [l1, cur] = field('current', 'Salario actual por hora ($)', c.current, 500), [l2, pot] = field('potential', 'Salario hipotético de otro empleo ($)', c.potential, 500), [l3, hrs] = field('hours', 'Horas por semana', c.hours, 80);
  const out = { weekly: h('strong'), monthly: h('strong'), annual: h('strong') };
  const shown = { weekly: 0, monthly: 0, annual: 0 };
  const animate = (k, to) => { const from = shown[k]; shown[k] = to; if (reducedMotion()) { out[k].textContent = usd(to); return; } const t0 = performance.now(); const f = now => { const q = Math.min(1, (now - t0) / 320), e = 1 - Math.pow(1 - q, 3); out[k].textContent = usd(from + (to - from) * e); if (q < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); };
  const update = () => { const r = calc(cur.value, pot.value, hrs.value); for (const k of ['weekly', 'monthly', 'annual']) animate(k, r[k]); if (!used) { used = true; track('calculator_used'); } };
  for (const i of [cur, pot, hrs]) i.addEventListener('input', update);
  const r0 = calc(c.current, c.potential, c.hours); for (const k in out) { shown[k] = r0[k]; out[k].textContent = usd(r0[k]); }
  const compare = c.compareLabel ? h('div.lx-compare', {}, h('span', { text: c.compareLabel }), h('strong', { text: money(p.offer.introductoryPriceCents, p.currency) })) : null;
  return section(id, { eyebrow: c.eyebrow || 'Hagamos números', title: c.title, cls: 'lx-calc' },
    h('div.lx-calc-grid', { 'data-reveal': '' },
      h('div.lx-calc-fields', {}, l1, l2, l3),
      h('div.lx-calc-out', { 'aria-live': 'polite' }, h('div', {}, h('span', { text: 'Diferencia semanal' }), out.weekly), h('div', {}, h('span', { text: 'Diferencia mensual' }), out.monthly), h('div.big', {}, h('span', { text: 'Diferencia anual' }), out.annual), compare)),
    h('p.lx-fine.lx-disclaimer', { text: c.disclaimer }),
    h('button.lx-btn.lx-btn-primary', { on: { click: () => { track('calculator_cta_clicked'); ctx.buy('calculator'); } } }, h('span', { text: c.cta }), icon('arrow', 18)));
}

/** Items to show: real ones always; example ones only while showExamples is true. */
export function visibleProof(sp) {
  const keep = x => x && (x.example !== true || sp.showExamples === true);
  return { stats: (sp.stats || []).filter(keep), testimonials: (sp.testimonials || []).filter(keep) };
}
export function socialProof(p, ctx) {
  const sp = p.socialProof; if (!sp) return null;
  const { stats, testimonials } = visibleProof(sp);
  if (!stats.length && !testimonials.length) return null; // nothing real yet and examples off → no section at all
  const tag = x => x.example ? h('span.lx-example-tag', { title: 'Dato de ejemplo, no real', text: 'EJEMPLO' }) : null;
  const stars = r => h('span.lx-stars', { 'aria-label': r + ' de 5' }, ...[1, 2, 3, 4, 5].map(i => h('span.lx-star' + (r >= i - 0.25 ? '.on' : ''), { 'aria-hidden': 'true' })));
  const initials = n => n.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
  return section('testimonios', { eyebrow: 'Estudiantes', title: sp.title, cls: 'lx-proof' },
    stats.length ? h('div.lx-stats', { 'data-reveal': '' }, ...stats.map(s => h('div.lx-stat', {}, tag(s), h('strong', { text: s.value }), s.rating ? stars(s.rating) : null, h('span', { text: s.label })))) : null,
    testimonials.length ? h('div.lx-quotes', { 'data-reveal': '' }, ...testimonials.map(t => h('figure.lx-quote', {}, tag(t),
      h('div.lx-quote-who', {}, t.photo ? h('img.lx-avatar', { src: ctx.asset(t.photo), alt: t.name, loading: 'lazy' }) : h('span.lx-avatar.empty', { 'aria-hidden': 'true', text: initials(t.name) }),
        h('figcaption', {}, h('strong', { text: t.name }), h('span', { text: t.job + ' · ' + t.city }))),
      h('blockquote', { text: t.story }),
      h('dl.lx-ba', {}, h('div', {}, h('dt', { text: 'Antes' }), h('dd', { text: t.before })), h('div', {}, h('dt', { text: 'Ahora' }), h('dd', { text: t.after })))))) : null,
    sp.showExamples && (stats.some(x => x.example) || testimonials.some(x => x.example)) ? h('p.lx-fine', { text: sp.note }) : null);
}

export function trust(p) {
  return section('confianza', { eyebrow: 'Transparencia', title: p.trust.title, cls: 'lx-trust' },
    h('div.lx-trust-grid', { 'data-reveal': '' }, ...p.trust.points.map((t, i) => h('div.lx-trust-item', {}, h('span.lx-step-n', { text: String(i + 1).padStart(2, '0') }), h('h3.lx-h4', { text: t.title }), h('p.lx-muted', { text: t.text })))),
    h('p.lx-trust-contact', {}, 'Contacto: ', h('a.lx-link', { href: 'mailto:' + p.legal.support, text: p.legal.support })));
}

export function offer(p, ctx) {
  const o = p.offer, s = p.offerSection; let seen = false;
  const box = h('div.lx-offer', { 'data-reveal': '' },
    h('h2.lx-h2', { text: s.title }),
    h('div.lx-price', {}, h('span.lx-price-big', { text: money(o.introductoryPriceCents, p.currency) }), h('span.lx-price-for', { text: 'Tus primeros ' + o.introductoryDays + ' días' })),
    h('p.lx-price-after', { text: 'Después ' + money(o.recurringPriceCents, p.currency) + ' USD al mes.' }),
    h('ul.lx-checks', {}, ...s.includes.map(x => h('li', {}, icon('check', 16), x))),
    h('button.lx-btn.lx-btn-primary.lx-btn-wide', { 'data-testid': 'offer-cta', on: { click: () => ctx.buy('offer') } }, h('span', { text: s.cta }), icon('arrow', 18)),
    h('p.lx-legal', { text: o.legalNote }));
  if ('IntersectionObserver' in globalThis) { const io = new IntersectionObserver(([e]) => { if (e.isIntersecting && !seen) { seen = true; track('pricing_viewed'); io.disconnect(); } }); io.observe(box); }
  return h('section.lx-section.lx-offer-wrap', { id: 'oferta', 'aria-label': s.title }, h('div.lx-wrap', {}, box));
}

export function faq(p) {
  const items = p.faq.map(([q, a], i) => {
    const body = h('div.lx-faq-a', { id: 'lx-faq-' + i, hidden: true }, h('p', { text: a }));
    const btn = h('button.lx-faq-q', { 'aria-expanded': 'false', 'aria-controls': 'lx-faq-' + i, on: { click: () => { const o = btn.getAttribute('aria-expanded') !== 'true'; btn.setAttribute('aria-expanded', String(o)); body.hidden = !o; if (o) track('faq_opened', { q: q }); } } }, h('span', { text: q }), h('span.lx-step-i', {}, icon('plus', 18)));
    return h('div.lx-faq-item', {}, btn, body);
  });
  return section('preguntas', { eyebrow: 'Preguntas', title: 'Preguntas frecuentes', cls: 'lx-faq' }, h('div.lx-faq-list', { 'data-reveal': '' }, ...items));
}
