// KELO Landing Engine · core helpers (no framework, no build). Element builder, icons (own SVG paths, no emoji),
// reveal-on-scroll and the motion tokens. The Reveal pattern and the easing curves are ported from the Kelo Diamonds
// site (kelffren/kelodiamonds.com, frontend/src/components/Reveal.jsx + index.css), rewritten without React/framer.

/** h('button.cls', {attrs}, ...children) — tiny DOM builder. Text is always set with textContent (no innerHTML = no XSS). */
export function h(tag, attrs = {}, ...kids) {
  const [name, ...cls] = tag.split('.');
  const n = document.createElement(name || 'div');
  if (cls.length) n.className = cls.join(' ');
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'on') for (const [ev, fn] of Object.entries(v)) n.addEventListener(ev, fn);
    else if (k === 'style') Object.assign(n.style, v);
    else if (k === 'text') n.textContent = v;
    else n.setAttribute(k, v === true ? '' : String(v));
  }
  for (const k of kids.flat()) if (k != null && k !== false) n.append(k instanceof Node ? k : document.createTextNode(String(k)));
  if (name === 'button' && !n.hasAttribute('type')) n.type = 'button';
  return n;
}

const SVG = 'http://www.w3.org/2000/svg';
const PATHS = {
  arrow: 'M5 12h14M13 6l6 6-6 6', play: 'M8 5.5v13l11-6.5z', pause: 'M8 5h3v14H8zM13 5h3v14h-3z',
  sound: 'M4 9.5h3.5L12 5.5v13l-4.5-4H4zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11', mute: 'M4 9.5h3.5L12 5.5v13l-4.5-4H4zM16 9.5l5 5M21 9.5l-5 5',
  cc: 'M3.5 6.5h17v11h-17zM10 10.2a2.2 2.2 0 1 0 0 3.6M16.5 10.2a2.2 2.2 0 1 0 0 3.6', restart: 'M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5',
  full: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', close: 'M6 6l12 12M18 6L6 18', plus: 'M12 5v14M5 12h14', check: 'M5 12.5l4.5 4.5L19 7.5',
  undo: 'M9 7L4 12l5 5M4 12h11a5 5 0 0 1 0 10h-2', chevron: 'M9 6l6 6-6 6', lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
};
/** Decorative stroke icon (aria-hidden). */
export function icon(name, size = 20) {
  const s = document.createElementNS(SVG, 'svg');
  for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' })) s.setAttribute(k, v);
  const p = document.createElementNS(SVG, 'path'); p.setAttribute('d', PATHS[name] || ''); if (name === 'play') p.setAttribute('fill', 'currentColor'); s.append(p);
  return s;
}

export const reducedMotion = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Reveal: fade + 16 px rise the first time an element enters the viewport (port of kelodiamonds Reveal). */
export function reveal(root = document) {
  const items = [...root.querySelectorAll('[data-reveal]')];
  if (reducedMotion() || !('IntersectionObserver' in globalThis)) { items.forEach(n => n.classList.add('in')); return; }
  const io = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  items.forEach(n => io.observe(n));
}

/** Money from cents: 100 → "$1", 3000 → "$30", 1550 → "$15.50". */
export function money(cents, currency = 'USD', locale = 'en-US') {
  const v = cents / 100;
  return new Intl.NumberFormat(locale, { style: 'currency', currency, minimumFractionDigits: Number.isInteger(v) ? 0 : 2, maximumFractionDigits: 2 }).format(v);
}

/** Section shell: <section id> with eyebrow/title/subtitle, all optional. */
export function section(id, { title, subtitle, eyebrow, cls = '' } = {}, ...body) {
  const head = (title || subtitle || eyebrow) ? h('header.lx-head', { 'data-reveal': '' }, eyebrow && h('p.lx-eyebrow', { text: eyebrow }), title && h('h2.lx-h2', { text: title }), subtitle && h('p.lx-sub', { text: subtitle })) : null;
  return h('section.lx-section' + (cls ? '.' + cls : ''), { id, 'aria-label': title || id }, h('div.lx-wrap', {}, head, ...body));
}
