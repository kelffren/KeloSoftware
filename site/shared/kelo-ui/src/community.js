// Community components: make a screen feel alive using only data the caller really has.
// Origins (MIT, re-implemented as DOM + KELO tokens; nothing copied verbatim):
//   avatarStack ......... Euron Open LMS packages/ui avatar.tsx + admin courses-page avatar group @612cbe22
//   countUp / liveCounter  Euron Multi-Tenant BespokeAccountingHero.tsx count-up KPI figures @0ff040b8
//   activityFeed ........ Euron Multi-Tenant apps/console activity-feed page (timeline list) @0ff040b8
//   brandPanel .......... Euron Multi-Tenant apps/admin components/auth/AuthBrandPanel.tsx (feature rows on hairlines) @0ff040b8
//   backdrop ............ Euron Multi-Tenant onboarding orbit/breathe/halo scene (onb-*) @0ff040b8
import { avatar, el, icon, liveDot } from './components.js';

const D = () => globalThis.document;
const reduced = win => { try { return !!win?.matchMedia?.('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };

/** Time-of-day greeting in Spanish (pure). */
export function greeting(date = new Date()) {
  const h = date.getHours();
  return h < 6 ? 'Buenas noches' : h < 12 ? 'Buenos días' : h < 20 ? 'Buenas tardes' : 'Buenas noches';
}
/** Overlapping avatars; shows at most `max` and a "+N" bubble. Empty list → null (caller shows an empty state). */
export function avatarStack(names, { max = 5, size = 34, label = 'Miembros', doc = D() } = {}) {
  const list = (names ?? []).filter(n => String(n ?? '').trim());
  if (!list.length) return null;
  const box = el('div', undefined, 'ku-stack', doc);
  box.setAttribute('role', 'img');
  box.setAttribute('aria-label', `${label}: ${list.slice(0, max).join(', ')}${list.length > max ? ` y ${list.length - max} más` : ''}`);
  for (const name of list.slice(0, max)) box.append(avatar(name, { size, doc }));
  if (list.length > max) { const more = el('span', `+${list.length - max}`, 'ku-avatar ku-stack-more', doc); more.style.setProperty('--ku-size', `${size}px`); box.append(more); }
  return box;
}
/** Animates a number from 0 to `value` (ease-out, ~700 ms). Reduced motion or no rAF → shows the final value at once. */
export function countUp(node, value, { duration = 700, win = globalThis.window, format = n => String(n) } = {}) {
  const target = Math.max(0, Math.round(Number(value) || 0));
  if (!win?.requestAnimationFrame || reduced(win) || target === 0) { node.textContent = format(target); return; }
  const start = win.performance?.now?.() ?? Date.now();
  const step = now => {
    const t = Math.min(1, (now - start) / duration);
    node.textContent = format(Math.round(target * (1 - (1 - t) ** 3)));
    if (t < 1) win.requestAnimationFrame(step);
  };
  win.requestAnimationFrame(step);
}
/** Big counter with label; value animates with countUp. */
export function liveCounter(value, label, { icon: iconName, doc = D(), win } = {}) {
  const box = el('div', undefined, 'ku-counter', doc);
  if (iconName) { const art = el('span', undefined, 'ku-counter-icon', doc); art.append(icon(iconName, 18, doc)); box.append(art); }
  const num = el('strong', '0', undefined, doc);
  box.append(num, el('span', label, undefined, doc));
  countUp(num, value, { win });
  return box;
}
/** "N en línea" style pill with a pulsing dot. */
export function presencePill(text, doc = D()) {
  const pill = el('span', undefined, 'ku-presence', doc);
  pill.append(liveDot(doc), doc.createTextNode(text));
  return pill;
}
/**
 * Timeline of real events. items: [{ text, at?: Date|string|number, icon?, tone? }]. Empty → null.
 * @param {{ max?: number; doc?: Document; locale?: string }} [options]
 */
export function activityFeed(items, { max = 6, locale = 'es', doc = D() } = {}) {
  const list = (items ?? []).filter(i => i && i.text).slice(0, max);
  if (!list.length) return null;
  const ol = el('ol', undefined, 'ku-feed', doc);
  for (const item of list) {
    const li = el('li', undefined, `ku-feed-item ${item.tone ?? ''}`.trim(), doc);
    const dot = el('span', undefined, 'ku-feed-dot', doc); dot.append(icon(item.icon ?? 'sparkles', 14, doc));
    const body = el('div', undefined, 'ku-feed-body', doc);
    body.append(el('span', item.text, undefined, doc));
    if (item.at !== undefined && item.at !== null) {
      const date = new Date(item.at);
      if (!Number.isNaN(date.getTime())) {
        const time = el('time', date.toLocaleString(locale, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }), undefined, doc);
        time.setAttribute('datetime', date.toISOString());
        body.append(time);
      }
    }
    li.append(dot, body); ol.append(li);
  }
  return ol;
}
/** Animated decorative scene (orbits, floating glows). Purely visual: aria-hidden, pointer-events none. */
export function backdrop({ doc = D() } = {}) {
  const scene = el('div', undefined, 'ku-backdrop', doc);
  scene.setAttribute('aria-hidden', 'true');
  for (const cls of ['ku-glow a kelo-motion-breathe', 'ku-glow b kelo-motion-float', 'ku-glow c kelo-motion-halo-pulse', 'ku-orbit a kelo-motion-orbit', 'ku-orbit b kelo-motion-orbit']) scene.append(el('span', undefined, cls, doc));
  return scene;
}
/** Brand side panel: headline, sub-copy and feature rows on hairlines. rows: [{ icon, text }]. */
export function brandPanel({ eyebrow, headline, subcopy, rows = [], footer, doc = D() }) {
  const panel = el('aside', undefined, 'ku-brand-panel', doc);
  if (eyebrow) panel.append(el('small', eyebrow, 'ku-eyebrow', doc));
  panel.append(el('h2', headline, undefined, doc));
  if (subcopy) panel.append(el('p', subcopy, undefined, doc));
  const list = el('ul', undefined, 'ku-brand-rows', doc);
  for (const row of rows) { const li = el('li', undefined, undefined, doc); const art = el('span', undefined, 'ku-brand-row-icon', doc); art.append(icon(row.icon, 16, doc)); li.append(art, el('span', row.text, undefined, doc)); list.append(li); }
  if (rows.length) panel.append(list);
  if (footer) panel.append(footer);
  return panel;
}
/** Tool card with icon tile, text and actions (Headless dashboard card language). */
export function toolCard({ icon: iconName, title, description, actions = [], tone = 'brand', doc = D() }) {
  const card = el('article', undefined, `ku-card ku-tool ku-tone-${tone}`, doc);
  const art = el('span', undefined, 'ku-tool-icon', doc); art.append(icon(iconName, 22, doc));
  card.append(art, el('h3', title, undefined, doc));
  if (description) card.append(el('p', description, 'ku-muted', doc));
  if (actions.length) { const row = el('div', undefined, 'ku-tool-actions', doc); row.append(...actions); card.append(row); }
  return card;
}
