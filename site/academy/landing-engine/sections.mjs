// KELO Landing Engine · page sections. One idea per section, short copy, real product visuals.
// Order and copy come from product.json; Hormozi mapping in docs/KELO-LANDING-PERSUASION.md.
// Every buy button calls ctx.buy(source) → the ONE checkout flow (checkout.mjs).
import { h, icon, money, reducedMotion, section } from './core.mjs';
import { track } from './analytics.mjs';

const usd = v => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(v);
const price = p => money(p.offer.introductoryPriceCents, p.currency);
const buyBtn = (ctx, source, text, extra = {}) => h('button.lx-btn.lx-btn-primary', { ...extra, on: { click: () => ctx.buy(source) } }, h('span', { text }));

/* ---------- reviews helpers (config-driven; invented items carry a discreet EJEMPLO tag) ---------- */
/** Real items always; example items only while reviews.showExamples is true. */
export function visibleReviews(r = {}) {
  const keep = x => x && (x.example !== true || r.showExamples === true);
  return { items: (r.items || []).filter(keep), summary: keep(r.summary) ? r.summary : null };
}
const tag = x => x?.example ? h('span.lx-tag', { title: 'Dato de ejemplo, no real', text: 'Ejemplo' }) : null;
export function stars(rating = 5, size = 14) {
  const wrap = h('span.lx-stars', { role: 'img', 'aria-label': String(rating).replace('.', ',') + ' de 5 estrellas' });
  for (let i = 1; i <= 5; i++) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 20 20'); s.setAttribute('width', size); s.setAttribute('height', size); s.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', 'M10 1.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.6 7.7l5.8-.8z');
    path.setAttribute('fill', rating >= i - 0.25 ? 'currentColor' : 'none'); path.setAttribute('stroke', 'currentColor'); path.setAttribute('stroke-width', '1.2');
    s.append(path); wrap.append(s);
  }
  return wrap;
}
const ratingLine = sum => sum ? h('p.lx-rating', {}, stars(sum.rating), h('span', {}, h('strong', { text: String(sum.rating).replace('.', ',') }), ' · ' + sum.count + ' ' + sum.label), tag(sum)) : null;
/** A single short quote, used near the hero and next to the offer. */
function pullQuote(p, index) {
  const { items } = visibleReviews(p.reviews); const r = p.reviews?.items?.[index];
  if (!r || !items.includes(r)) return null;
  return h('figure.lx-pull', {}, h('blockquote', { text: '«' + r.quote + '»' }), h('figcaption', {}, r.name + ', ' + r.job.toLowerCase() + ' en ' + r.city.split(',')[0], tag(r)));
}

/* ---------- header / hero ---------- */
export function header(p) {
  let signedIn = false; try { signedIn = !!sessionStorage.getItem('kelo.office.access'); } catch {}
  // Existing KELO sign-in (site root); no parallel auth system.
  const login = h('a.lx-nav-link', { href: signedIn ? '../' : '../../?from=academy-trailer', 'data-testid': 'login' }, signedIn ? 'Mi academia' : 'Iniciar sesión');
  const logo = h('a.lx-logo', { href: '#top', 'aria-label': p.brand + ', volver al inicio', on: { click: e => { e.preventDefault(); scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' }); } } }, h('span.lx-logo-mark', { 'aria-hidden': 'true', text: 'K' }), h('span', { text: p.brand }));
  const bar = h('header.lx-header', {}, h('div.lx-header-in', {}, logo, login));
  const onScroll = () => bar.classList.toggle('solid', scrollY > 24);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  return bar;
}

export function hero(p, ctx) {
  const c = p.hero, v = c.variants[ctx.variant] || Object.values(c.variants)[0], img = c.image;
  const cta = h('button.lx-btn.lx-btn-primary.lx-btn-hero', { 'data-testid': 'hero-cta', on: { click: () => { track('hero_cta_clicked'); ctx.buy('hero'); } } }, h('span', { text: c.cta }));
  const demo = h('button.lx-text-link', { on: { click: () => { track('demo_started', { from: 'hero' }); ctx.scrollTo('demo'); ctx.startDemo(); } } }, c.secondary);
  return h('section.lx-hero', { id: 'top', 'aria-label': p.name },
    h('picture.lx-hero-media', {}, h('source', { media: '(min-width: 900px)', srcset: ctx.asset(img.desktop) }), h('img', { src: ctx.asset(img.mobile), alt: img.alt, fetchpriority: 'high', decoding: 'async', width: 720, height: 934 })),
    h('div.lx-wrap.lx-hero-copy', {},
      h('p.lx-kicker', { text: c.eyebrow }),
      h('h1.lx-h1', { text: v.title }),
      h('p.lx-lede', { text: c.subtitle }),
      h('div.lx-hero-actions', {}, cta, demo),
      h('p.lx-fine', { text: c.fine }),
      ratingLine(visibleReviews(p.reviews).summary)));
}

/* ---------- pain + cost of inaction (one idea: waiting is what costs money) ---------- */
export function transformation(p, ctx) {
  const c = p.transformation, f = p.founder, month = r => usd(Math.round(r * c.hours * 52 / 12));
  const side = (x, cls) => h('div.lx-tf-side.' + cls, {},
    h('p.lx-tf-l', { text: x.label }), h('p.lx-tf-n', {}, '$' + x.rate, h('span', { text: ' la hora' })),
    h('p.lx-tf-m', { text: '≈ ' + month(x.rate) + ' al mes' }), h('p.lx-tf-c', { text: x.caption }));
  const founder = f && h('figure.lx-founder', { 'data-reveal': '', 'data-testid': 'founder' },
    h('blockquote', {}, h('p', { text: '«' + f.quote + '»' })),
    h('figcaption', {},
      f.photo ? h('img.lx-founder-img', { src: ctx.asset(f.photo), alt: f.name, width: 56, height: 56, loading: 'lazy' }) : h('span.lx-founder-img.lx-mono', { 'aria-hidden': 'true', text: f.name.slice(0, 1) }),
      h('span', {}, h('strong', { text: f.name }), h('span.lx-muted', { text: f.role }))));
  return section('transformacion', { eyebrow: c.eyebrow, title: c.title, cls: 'lx-tf' },
    h('p.lx-body.lx-measure', { 'data-reveal': '', text: c.text }),
    h('div.lx-tf-pair', { 'data-reveal': '', 'aria-label': 'Ejemplo: $' + c.before.rate + ' la hora sin inglés frente a $' + c.after.rate + ' la hora hablando inglés' },
      side(c.before, 'before'), h('span.lx-tf-arrow', { 'aria-hidden': 'true' }, icon('arrow', 22)), side(c.after, 'after')),
    h('p.lx-fine.lx-measure', { 'data-reveal': '', 'data-testid': 'tf-note' }, h('span.lx-tag.lx-tf-tag', { text: 'Ejemplo' }), ' ' + c.note),
    founder,
    h('div.lx-tf-cta', { 'data-reveal': '' }, buyBtn(ctx, 'transformation', c.cta)));
}

/** Thin accent bar at the very top that fills as the visitor scrolls (tells them there is more below). */
export function progressBar() {
  const fill = h('span');
  const bar = h('div.lx-progress', { 'aria-hidden': 'true', 'data-testid': 'scroll-progress' }, fill);
  let queued = false;
  const paint = () => { queued = false; const el = document.documentElement, max = el.scrollHeight - innerHeight; fill.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, scrollY / max) : 0).toFixed(4) + ')'; };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(paint); } };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask, { passive: true }); setTimeout(paint, 0);
  return bar;
}

/* ---------- how it works: 3 steps, each on a real screen of the course ---------- */
export function steps(p, ctx) {
  const c = p.steps;
  return section('como-funciona', { eyebrow: 'Cómo funciona', title: c.title, cls: 'lx-steps' },
    h('ol.lx-step-list', {}, ...c.items.map((s, i) => h('li.lx-step', { 'data-reveal': '' },
      h('div.lx-phone', {}, h('img', { src: ctx.asset(s.shot), alt: s.alt, loading: 'lazy', decoding: 'async', width: 390, height: 844 })),
      h('p.lx-step-n', { text: String(i + 1) }), h('h3.lx-h3', { text: s.title }), h('p.lx-body', { text: s.text })))),
    h('p.lx-outcome', { 'data-reveal': '', text: c.outcome }));
}

/* ---------- reviews ---------- */
export function reviews(p, ctx) {
  const r = p.reviews; if (!r) return null;
  const { items, summary } = visibleReviews(r);
  if (!items.length && !summary) return null; // nothing real yet and examples off → no section
  const visible = r.visible || items.length;
  const card = (x, i) => h('figure.lx-review', { hidden: i >= visible },
    h('div.lx-review-top', {}, stars(x.rating || 5), tag(x)),
    h('blockquote', { text: x.quote }),
    h('figcaption', {}, h('strong', { text: x.name }), h('span', { text: x.job + ' · ' + x.city })));
  const cards = items.map(card);
  const more = items.length > visible ? h('button.lx-text-link.lx-more', { 'aria-expanded': 'false', on: { click: () => { cards.forEach(n => { n.hidden = false; }); more.remove(); track('reviews_expanded'); } } }, 'Ver más reseñas') : null;
  return section('resenas', { cls: 'lx-reviews' },
    h('header.lx-head', { 'data-reveal': '' },
      summary ? h('p.lx-big-rating', {}, h('span', { text: String(summary.rating).replace('.', ',') }), stars(summary.rating, 22)) : null,
      summary ? h('p.lx-rating-sub', {}, summary.count + ' ' + summary.label, tag(summary)) : null,
      h('h2.lx-h2', { text: r.title })),
    h('div.lx-review-grid', { 'data-reveal': '' }, ...cards), more,
    r.showExamples && [...items, summary].some(x => x?.example) ? h('p.lx-fine.lx-note', { text: r.note }) : null);
}

/* ---------- offer: stack + guarantee in ONE card ---------- */
export function offer(p, ctx) {
  const s = p.offerSection, o = p.offer, total = s.rows.reduce((n, x) => n + x.value, 0); let seen = false;
  const card = h('div.lx-offer', { 'data-reveal': '' },
    h('p.lx-kicker', { text: s.eyebrow }),
    h('h2.lx-h2', { text: s.title }),
    h('p.lx-offer-name', { text: p.name + ' · ' + p.offerName }),
    h('ul.lx-rows', {}, ...s.rows.map(x => h('li', {}, h('span', { text: x.name }), h('span.lx-val', { text: usd(x.value) })))),
    h('p.lx-total', {}, h('span', { text: s.totalLabel }), h('s', { text: usd(total) })),
    h('div.lx-price', {}, h('span.lx-price-n', { text: price(p) }), h('span.lx-price-l', {}, 'hoy', h('br'), o.introductoryDays + ' días de acceso')),
    h('p.lx-body.lx-after', { text: 'Después ' + money(o.recurringPriceCents, p.currency) + ' al mes. Sin permanencia. Cancela cuando quieras.' }),
    s.note ? h('p.lx-fine.lx-note-line', { text: s.note }) : null,
    buyBtn(ctx, 'offer', s.cta, { 'data-testid': 'offer-cta', class: 'lx-btn lx-btn-primary lx-btn-wide' }),
    h('div.lx-guarantee', {}, h('p', {}, h('strong', { text: s.guaranteeTitle }), ' ' + s.guarantee)),
    h('p.lx-fine', { text: s.urgency + ' ' + o.legalNote }));
  if ('IntersectionObserver' in globalThis) { const io = new IntersectionObserver(([e]) => { if (e.isIntersecting && !seen) { seen = true; track('pricing_viewed'); io.disconnect(); } }); io.observe(card); }
  return h('section.lx-section.lx-offer-wrap', { id: 'oferta', 'aria-label': s.title }, h('div.lx-wrap', {}, card, pullQuote(p, s.quote)));
}

/* ---------- FAQ (absorbs the objections) ---------- */
export function faq(p) {
  const items = p.faq.map(([q, a], i) => {
    const body = h('div.lx-faq-a', { id: 'lx-faq-' + i, hidden: true }, h('p', { text: a }));
    const btn = h('button.lx-faq-q', { 'aria-expanded': 'false', 'aria-controls': 'lx-faq-' + i, on: { click: () => { const o = btn.getAttribute('aria-expanded') !== 'true'; btn.setAttribute('aria-expanded', String(o)); body.hidden = !o; if (o) track('faq_opened', { q }); } } }, h('span', { text: q }), icon('plus', 18));
    return h('div.lx-faq-item', {}, btn, body);
  });
  return section('preguntas', { title: 'Lo que te estás preguntando.', cls: 'lx-faq' }, h('div.lx-faq-list', { 'data-reveal': '' }, ...items));
}

/* ---------- close ---------- */
export function closing(p, ctx) {
  const c = p.closing;
  return h('section.lx-section.lx-closing', { id: 'cierre', 'aria-label': c.title },
    h('div.lx-wrap', { 'data-reveal': '' }, h('h2.lx-h2.lx-measure', { text: c.title }), h('p.lx-body.lx-measure', { text: c.text }),
      buyBtn(ctx, 'closing', c.cta, { 'data-final-cta': '' }), h('p.lx-fine', { text: p.hero.fine })));
}

/** In-page reader for the subscription and cancellation policies (plain text). */
export function openLegal(title, paragraphs) {
  const last = document.activeElement;
  const close = () => { wrap.remove(); document.body.removeAttribute('data-sheet-open'); removeEventListener('keydown', onKey); last?.focus?.(); };
  const onKey = e => { if (e.key === 'Escape') close(); };
  const btn = h('button.lx-icon-btn.lx-sheet-close', { 'aria-label': 'Cerrar', on: { click: close } }, icon('close'));
  const wrap = h('div.lx-sheet.open', {}, h('div.lx-sheet-scrim', { on: { click: close } }),
    h('div.lx-sheet-panel', { role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, btn, h('div.lx-sheet-body', {}, h('h2.lx-sheet-title', { text: title }), ...paragraphs.map(t => h('p.lx-body', { text: t })))));
  document.body.append(wrap); document.body.setAttribute('data-sheet-open', '1'); addEventListener('keydown', onKey); btn.focus();
}

export function footer(p) {
  const l = p.legal, mail = 'mailto:' + l.support;
  const link = (text, attrs) => h('li', {}, h('a.lx-foot-link', attrs, text));
  const btn = (text, fn) => h('li', {}, h('button.lx-foot-link', { on: { click: fn } }, text));
  return h('footer.lx-footer', {}, h('div.lx-wrap', {},
    h('p.lx-foot-brand', { text: p.brand }),
    h('ul.lx-foot-links', {},
      link('Términos', { href: l.terms }), link('Privacidad', { href: l.privacy }),
      btn('Suscripción', () => openLegal('Política de suscripción', l.subscription)),
      btn('Cancelación y reembolsos', () => openLegal('Cancelación y reembolsos', l.cancellation)),
      link('Soporte', { href: mail + '?subject=' + encodeURIComponent('Soporte · ' + p.name) }),
      p.links?.film ? link('Ver el tráiler', { href: p.links.film }) : null,
      link('Iniciar sesión', { href: '../../?from=academy-trailer' })),
    h('p.lx-fine', { text: '© ' + new Date().getFullYear() + ' ' + p.brand + '. ' + p.offer.legalNote })));
}

/** Mobile purchase bar: shows once the hero CTA has scrolled away; hides near the final CTA or with a sheet open. */
export function stickyBar(p, ctx) {
  const bar = h('div.lx-sticky', { 'aria-hidden': 'true', 'data-testid': 'sticky' },
    h('p.lx-sticky-price', {}, h('strong', { text: price(p) }), ' ' + p.offer.introductoryDays + ' días, luego ' + money(p.offer.recurringPriceCents, p.currency) + '/mes'),
    h('button.lx-btn.lx-btn-primary', { tabindex: '-1', on: { click: () => ctx.buy('sticky') } }, 'Empezar'));
  let heroOut = false, finalIn = false, demoIn = false, inlineIn = false;
  const set = () => { const show = heroOut && !finalIn && !demoIn && !inlineIn; /* the demo gets the whole screen */ bar.classList.toggle('show', show); bar.setAttribute('aria-hidden', String(!show)); bar.querySelector('button').tabIndex = show ? 0 : -1; };
  queueMicrotask(() => {
    const heroCta = document.querySelector('[data-testid=hero-cta]'), finalCta = document.querySelector('[data-final-cta]');
    if (!('IntersectionObserver' in globalThis)) return;
    if (heroCta) new IntersectionObserver(([e]) => { heroOut = !e.isIntersecting && e.boundingClientRect.top < 0; set(); }).observe(heroCta);
    if (finalCta) new IntersectionObserver(([e]) => { finalIn = e.isIntersecting; set(); }).observe(finalCta);
    const inline = document.querySelector('#transformacion .lx-wrap');
    if (inline) new IntersectionObserver(([e]) => { inlineIn = e.isIntersecting; set(); }, { rootMargin: '0px 0px -96px 0px' }).observe(inline);
    const app = document.querySelector('[data-testid=demo]');
    if (app) new IntersectionObserver(([e]) => { demoIn = e.intersectionRatio > 0.35; set(); }, { threshold: [0, 0.35, 0.6] }).observe(app);
  });
  return bar;
}

/** Pull quote shown right under the hero (social proof near the first CTA). */
export function heroQuote(p) { const q = pullQuote(p, p.hero.quote); return q ? h('div.lx-wrap.lx-hero-quote', {}, q) : null; }
