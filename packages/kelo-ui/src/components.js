// KELO UI components: framework-free DOM builders. Styles: ui.css (classes prefixed `ku-`), tokens: tokens.css.
// Every component takes plain data and callbacks; none reads app state. `doc` is injectable for tests.
// Ported/adapted structure and look (re-themed to KELO tokens, vanilla DOM) — origins per component:
//   skeleton, spinner, empty state, badge, count badge, avatar ... Euron Open LMS packages/ui @612cbe22 (MIT)
//   course cover/card, continue hero, progress bar/ring, segmented control, status pill, stat chips, footer nav ... Headless LMS apps/student @9c484435 (MIT)
//   segmented lesson progress, status badges, text-sequence loader ... Mentingo apps/web @e09759f0 (MIT)
//   thumb-zone tab targets and accent indicator ... Paper LMS web/src/components/MobileBottomNav.jsx @543c3417 (MIT)
import { svgIcon } from '../../kelo-assets/src/index.js';
import { illustrationElement } from '../../kelo-assets/src/index.js';
import { avatarColor, initials } from './avatar.js';
import { coverGradient, coverLetter, toneForSeed } from './covers.js';
import { clampPercent, ringBackground, segments, STATUS } from './progress.js';
import { runTextSequence } from './sequence.js';

const D = () => globalThis.document;
export function el(tag, text, cls, doc = D()) {
  const node = doc.createElement(tag);
  if (text !== undefined && text !== null) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
export function button(text, onClick, cls, doc = D()) {
  const node = el('button', text, cls, doc);
  node.type = 'button';
  if (onClick) node.onclick = onClick;
  return node;
}
export const icon = (name, size = 18, doc = D()) => svgIcon(name, { size, doc });

/** Round avatar with stable colour and initials. `level` adds a small level bubble. */
export function avatar(name, { seed = name, size = 36, level, doc = D() } = {}) {
  const node = el('span', initials(name), 'ku-avatar', doc);
  node.style.setProperty('--ku-size', `${size}px`);
  node.style.background = avatarColor(seed);
  node.setAttribute('aria-hidden', 'true');
  if (level !== undefined) node.append(el('b', String(level), 'ku-avatar-level', doc));
  return node;
}

export function skeleton({ width = '100%', height = 12, radius, doc = D() } = {}) {
  const node = el('div', undefined, 'ku-skeleton kelo-motion-shimmer', doc);
  node.setAttribute('aria-hidden', 'true');
  node.style.width = typeof width === 'number' ? `${width}px` : width;
  node.style.height = typeof height === 'number' ? `${height}px` : height;
  if (radius) node.style.borderRadius = radius;
  return node;
}
/** A few lines of text placeholder, last line shorter. */
export function skeletonText(lines = 3, doc = D()) {
  const box = el('div', undefined, 'ku-skeleton-text', doc);
  box.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < lines; i += 1) box.append(skeleton({ width: i === lines - 1 ? '60%' : '100%', doc }));
  return box;
}
export function spinner({ label = 'Cargando', size = 20, doc = D() } = {}) {
  const node = el('span', undefined, 'ku-spinner kelo-motion-spin', doc);
  node.setAttribute('role', 'status');
  node.setAttribute('aria-label', label);
  node.style.setProperty('--ku-size', `${size}px`);
  return node;
}

/** Empty state: soft icon tile or illustration, title, hint, optional action. */
export function emptyState({ icon: iconName, illustration, title, description, action, compact = false, doc = D() } = {}) {
  const box = el('div', undefined, `ku-empty${compact ? ' compact' : ''}`, doc);
  if (illustration) box.append(illustrationElement(illustration, doc));
  else if (iconName) { const art = el('span', undefined, 'ku-empty-art', doc); art.append(icon(iconName, compact ? 20 : 26, doc)); box.append(art); }
  const text = el('div', undefined, 'ku-empty-text', doc);
  text.append(el('strong', title, undefined, doc));
  if (description) text.append(el('p', description, 'ku-muted', doc));
  box.append(text);
  if (action) box.append(action);
  return box;
}

export function badge(text, { tone = 'neutral', icon: iconName, doc = D() } = {}) {
  const node = el('span', undefined, `ku-badge ${tone}`, doc);
  if (iconName) node.append(icon(iconName, 12, doc));
  node.append(doc.createTextNode(text));
  return node;
}
/** Small count bubble; null at zero. */
export function countBadge(count, label, doc = D()) {
  if (!count || count <= 0) return null;
  const node = el('span', count > 99 ? '99+' : String(count), 'ku-count', doc);
  node.setAttribute('aria-label', label ?? `${count}`);
  return node;
}
export function statusPill(status, doc = D()) {
  const info = STATUS[status] ?? STATUS['not-started'];
  return badge(info.label, { tone: info.tone, icon: info.icon, doc });
}

/** Stat chip: value over label, optional icon (Headless greeting stats). */
export function statChip(value, label, { icon: iconName, tone = 'brand', doc = D() } = {}) {
  const node = el('div', undefined, `ku-stat ku-tone-${tone}`, doc);
  if (iconName) { const art = el('span', undefined, 'ku-stat-icon', doc); art.append(icon(iconName, 18, doc)); node.append(art); }
  const text = el('div', undefined, 'ku-stat-text', doc);
  text.append(el('strong', String(value), undefined, doc), el('span', label, undefined, doc));
  node.append(text);
  return node;
}

/** Thin rounded progress bar with progressbar semantics. */
export function progressBar(percent, { label = 'Progreso', doc = D() } = {}) {
  const value = clampPercent(percent);
  const track = el('div', undefined, 'ku-bar', doc);
  track.setAttribute('role', 'progressbar');
  track.setAttribute('aria-label', label);
  track.setAttribute('aria-valuenow', String(value));
  track.setAttribute('aria-valuemin', '0');
  track.setAttribute('aria-valuemax', '100');
  const fill = el('div', undefined, 'ku-bar-fill', doc);
  fill.style.width = `${value}%`;
  track.append(fill);
  return track;
}
/** Conic ring; children sit in the punched-out centre. */
export function progressRing(percent, { size = 64, label, children = [], doc = D() } = {}) {
  const value = clampPercent(percent);
  const ring = el('div', undefined, 'ku-ring', doc);
  ring.style.setProperty('--ku-size', `${size}px`);
  ring.style.background = ringBackground(value);
  if (label) { ring.setAttribute('role', 'img'); ring.setAttribute('aria-label', `${label}: ${value}%`); }
  const inner = el('div', undefined, 'ku-ring-inner', doc);
  inner.append(...children);
  ring.append(inner);
  return ring;
}
/** One slim segment per lesson (Mentingo). */
export function segmentedProgress(done, total, { label = 'Lecciones', completed = false, doc = D() } = {}) {
  const wrap = el('div', undefined, 'ku-segments', doc);
  wrap.setAttribute('role', 'img');
  wrap.setAttribute('aria-label', `${label}: ${done} de ${total}`);
  for (const part of segments(done, total, completed)) wrap.append(el('span', undefined, part.on ? 'on' : '', doc));
  return wrap;
}

/**
 * Scrollable pill tab bar (Headless segmented control + Paper LMS thumb-zone targets).
 * Buttons keep aria-pressed and their text as accessible name; icons are decorative.
 * @param {Array<{ value: string; label: string; icon?: string; count?: number }>} options
 */
export function segmentedControl(options, { value, onChange, label = 'Secciones', doc = D() } = {}) {
  const bar = el('nav', undefined, 'ku-tabs', doc);
  bar.setAttribute('aria-label', label);
  const buttons = new Map();
  const set = next => { for (const [key, node] of buttons) node.setAttribute('aria-pressed', String(key === next)); };
  for (const option of options) {
    const node = button(undefined, () => { set(option.value); onChange?.(option.value); }, 'ku-tab', doc);
    node.dataset.view = option.value;
    if (option.icon) node.append(icon(option.icon, 16, doc));
    node.append(el('span', option.label, undefined, doc));
    const count = option.count ? countBadge(option.count, undefined, doc) : null;
    if (count) node.append(count);
    node.setAttribute('aria-pressed', String(option.value === value));
    buttons.set(option.value, node);
    bar.append(node);
  }
  return { element: bar, set, scrollActiveIntoView() { for (const node of buttons.values()) if (node.getAttribute('aria-pressed') === 'true') node.scrollIntoView?.({ inline: 'nearest', block: 'nearest' }); } };
}

/** Tonal cover with faint giant initial and radial highlight (Headless course-cover). */
export function courseCover({ tone, seed, title, category, children = [], doc = D() } = {}) {
  const cover = el('div', undefined, 'ku-cover', doc);
  cover.style.background = coverGradient(tone ?? toneForSeed(seed ?? category ?? title));
  cover.append(el('span', coverLetter(title), 'ku-cover-letter', doc));
  if (category) cover.append(el('span', category, 'ku-cover-eyebrow', doc));
  cover.append(...children);
  return cover;
}

/**
 * Course card: cover, title, meta, progress and one primary action.
 * @param {{ title: string; category?: string; description?: string; meta?: string[]; percent?: number; done?: number; total?: number; actionLabel: string; onAction: () => void; tone?: string }} course
 */
export function courseCard(course, doc = D()) {
  const { title, category, description, meta = [], percent = 0, done = 0, total = 0, actionLabel, onAction, tone } = course;
  const card = el('article', undefined, 'ku-card ku-course card', doc);
  const status = total ? (done >= total ? 'completed' : done > 0 ? 'in-progress' : 'not-started') : null;
  const pill = status === 'completed' ? statusPill('completed', doc) : null;
  if (pill) pill.classList.add('ku-cover-pill');
  card.append(courseCover({ tone, seed: category, title, category, children: pill ? [pill] : [], doc }));
  const body = el('div', undefined, 'ku-course-body', doc);
  body.append(el('h2', title, undefined, doc));
  if (description) body.append(el('p', description, 'ku-muted ku-clamp', doc));
  if (meta.length) { const row = el('div', undefined, 'ku-meta', doc); for (const m of meta) row.append(el('small', m, undefined, doc)); body.append(row); }
  const progress = el('div', undefined, 'ku-course-progress', doc);
  progress.append(progressBar(percent, { label: `Progreso de ${title}`, doc }), el('span', `${clampPercent(percent)}%`, undefined, doc));
  body.append(progress, button(actionLabel, onAction, 'primary ku-block', doc));
  card.append(body);
  return card;
}

/** "Pick up where you left off" hero (Headless continue-hero). */
export function continueHero({ title, category, eyebrow = 'Retoma donde lo dejaste', subtitle, percent = 0, actionLabel, onAction, tone, doc = D() }) {
  const hero = el('section', undefined, 'ku-hero-continue', doc);
  const cover = courseCover({ tone, seed: category, title, category, doc });
  cover.append(sheen(doc));
  hero.append(cover);
  const body = el('div', undefined, 'ku-hero-body', doc);
  body.append(el('small', eyebrow, 'ku-eyebrow', doc), el('h2', title, undefined, doc));
  if (subtitle) body.append(el('p', subtitle, 'ku-muted', doc));
  const row = el('div', undefined, 'ku-course-progress', doc);
  row.append(progressBar(percent, { label: 'Progreso de la ruta', doc }), el('span', `${clampPercent(percent)}%`, undefined, doc));
  const play = button(undefined, onAction, 'primary ku-with-icon', doc);
  play.append(icon('play', 16, doc), el('span', actionLabel, undefined, doc));
  body.append(row, play);
  hero.append(body);
  return hero;
}

/** Achievement medal: earned shines gold, locked is muted. */
export function medal({ title, earned, doc = D() }) {
  const card = el('article', undefined, `ku-card ku-medal card badge-card ${earned ? 'earned' : 'locked'}`, doc);
  const art = el('span', undefined, 'ku-medal-art badge-icon', doc);
  art.append(icon(earned ? 'medal' : 'locked', 26, doc));
  card.append(art, el('h2', title, undefined, doc), el('p', earned ? 'Conseguido' : 'Pendiente', 'ku-muted muted', doc));
  return card;
}

/** Sticky footer navigation for lesson players (Headless footer-nav). */
export function footerNav({ onPrev, onNext, prevLabel = 'Anterior', nextLabel = 'Siguiente', doc = D() }) {
  const bar = el('div', undefined, 'ku-footer-nav', doc);
  const prev = button(undefined, onPrev, 'ku-with-icon', doc), next = button(undefined, onNext, 'primary ku-with-icon', doc);
  prev.append(icon('previous', 16, doc), el('span', prevLabel, undefined, doc));
  next.append(el('span', nextLabel, undefined, doc), icon('next', 16, doc));
  if (!onPrev) prev.disabled = true;
  bar.append(prev, next);
  return bar;
}

/** Spinner with text that changes over time on long waits (Mentingo). Call `stop()` when done. */
export function loaderWithTextSequence(steps, { doc = D(), timers } = {}) {
  const box = el('div', undefined, 'ku-loader-sequence', doc);
  const text = el('span', undefined, 'kelo-motion-text-shimmer', doc);
  text.setAttribute('role', 'status');
  box.append(spinner({ label: steps[0]?.text ?? 'Cargando', doc }), text);
  const stop = runTextSequence(steps, next => { text.textContent = next; }, timers);
  return { element: box, stop };
}

/** Indeterminate bar (Mentingo evaluation-progress): for waits with no known percentage. */
export function indeterminateBar({ label = 'Cargando', doc = D() } = {}) {
  const track = el('div', undefined, 'ku-bar', doc);
  track.setAttribute('role', 'progressbar');
  track.setAttribute('aria-label', label);
  track.append(el('div', undefined, 'ku-bar-fill ku-bar-indeterminate kelo-motion-progress-sweep', doc));
  return track;
}
/** Diagonal light sweep for a highlighted surface (Mentingo shimmer-sweep-45deg). Parent needs position:relative; overflow:hidden. */
export function sheen(doc = D()) {
  const node = el('span', undefined, 'ku-sheen kelo-motion-shimmer-sweep', doc);
  node.setAttribute('aria-hidden', 'true');
  return node;
}
/** Pulsing live-status dot (Headless pulseDot). */
export function liveDot(doc = D()) {
  const node = el('span', undefined, 'ku-live-dot kelo-motion-pulse-dot', doc);
  node.setAttribute('aria-hidden', 'true');
  return node;
}
/** Audio equaliser bars (Euron Multi-Tenant muEq). `setPlaying(false)` pauses the bars. */
export function equalizer({ bars = 4, doc = D() } = {}) {
  const box = el('span', undefined, 'ku-eq paused', doc);
  box.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < bars; i += 1) { const bar = el('i', undefined, 'kelo-motion-equalizer', doc); bar.style.animationDelay = `${(i * 170) % 700}ms`; box.append(bar); }
  return { element: box, setPlaying(on) { box.className = `ku-eq${on ? '' : ' paused'}`; } };
}

/** Staggered entrance for what a screen puts directly in `box`; CSS (motion.css) disables it for reduced motion. */
export function staggerIn(box, { max = 8, step = 35, MutationObserverImpl = globalThis.MutationObserver } = {}) {
  if (!MutationObserverImpl) return () => {};
  const observer = new MutationObserverImpl(() => {
    [...box.children].slice(0, max).forEach((node, i) => {
      if (node.dataset.in) return;
      node.dataset.in = '1';
      node.classList.add('kelo-motion-rise');
      node.style.animationDelay = `${i * step}ms`;
    });
  });
  observer.observe(box, { childList: true });
  return () => observer.disconnect();
}
