// Game / gamified-learning components (KeloLingo and any other KELO practice surface).
// Origins (MIT, sanidhyy/duolingo-clone @d55da958, re-implemented as DOM + KELO tokens; nothing copied verbatim):
//   lessonNode ......... app/(main)/learn/lesson-button.tsx (zig-zag path offset, Start bubble, progress ring, check/star/crown)
//   optionCard ......... app/lesson/card.tsx (keyboard shortcut chip, selected/correct/wrong states, 3D bottom border)
//   heartsMeter, xpChip  components/user-progress.tsx + app/lesson/header.tsx (hearts / points / infinity for Pro)
//   questCard .......... components/quests.tsx + app/(main)/quests/page.tsx (XP goal with progress bar)
//   leaderboardRow ..... app/(main)/leaderboard/page.tsx (rank, avatar, name, XP)
//   celebrate .......... react-confetti burst on the finish screen (own lightweight DOM version; skipped under reduced motion)
import { avatar, el, icon, progressBar, progressRing } from './components.js';

const D = () => globalThis.document;
const reduced = win => { try { return !!win?.matchMedia?.('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };

/** Horizontal offset (in steps) for node `index` on the zig-zag path: 0,1,2,1,0,-1,-2,-1 … (lesson-button.tsx cycle of 8). */
export function pathOffset(index) {
  const c = ((index % 8) + 8) % 8;
  return c <= 2 ? c : c <= 6 ? 4 - c : c - 8;
}
/** Lesson node: state 'locked' | 'current' | 'done'; `last` shows a crown. Locked nodes are disabled buttons. */
export function lessonNode({ index = 0, state = 'locked', last = false, percent = 0, label = '', onClick, step = 40, doc = D() }) {
  const wrap = el('div', undefined, `ku-node ku-node-${state}`, doc);
  wrap.style.setProperty('--ku-node-shift', `${pathOffset(index) * step}px`);
  const btn = el('button', undefined, 'ku-node-btn', doc); btn.type = 'button';
  btn.setAttribute('aria-label', label || `Lección ${index + 1}`);
  if (state === 'locked') btn.disabled = true; else if (onClick) btn.onclick = onClick;
  btn.append(icon(state === 'done' ? 'done' : last ? 'crown' : state === 'locked' ? 'locked' : 'star', 30, doc));
  if (state === 'current') {
    const bubble = el('span', 'Empezar', 'ku-node-bubble kelo-motion-float', doc); bubble.setAttribute('aria-hidden', 'true');
    btn.setAttribute('aria-current', 'step');
    const ring = progressRing(Number.isFinite(percent) ? percent : 0, { size: 100, label: `${label || 'Lección'}: progreso`, children: [btn], doc });
    ring.classList.add('ku-node-ring'); wrap.append(bubble, ring);
    return wrap;
  }
  wrap.append(btn);
  return wrap;
}
/** Answer option. status: 'none' | 'correct' | 'wrong' (only shown when selected). image: element or null. */
export function optionCard({ text, shortcut, selected = false, status = 'none', image = null, assist = false, disabled = false, onSelect, doc = D() }) {
  const card = el('button', undefined, 'ku-option' + (assist ? ' ku-option-assist' : ''), doc); card.type = 'button';
  card.setAttribute('aria-pressed', selected ? 'true' : 'false');
  if (selected) card.classList.add('is-selected');
  if (selected && status !== 'none') card.classList.add('is-' + status);
  if (disabled) card.disabled = true;
  if (image) { const art = el('span', undefined, 'ku-option-art', doc); art.append(image); card.append(art); }
  const row = el('span', undefined, 'ku-option-row', doc);
  row.append(el('span', text, 'ku-option-text', doc));
  if (shortcut) { const k = el('kbd', String(shortcut), 'ku-option-key', doc); k.setAttribute('aria-hidden', 'true'); row.append(k); }
  card.append(row);
  if (onSelect) card.onclick = () => { if (!card.disabled) onSelect(); };
  return card;
}
/** Hearts counter; `unlimited` (Pro) shows ∞. */
export function heartsMeter(hearts, { max = 5, unlimited = false, doc = D(), mark = null } = {}) {
  const node = el('span', undefined, 'ku-game-chip ku-hearts' + (!unlimited && hearts === 0 ? ' is-empty' : ''), doc);
  node.append(mark || icon('heart', 20, doc), el('b', unlimited ? '∞' : String(hearts), undefined, doc));
  node.setAttribute('aria-label', unlimited ? 'Vidas ilimitadas' : `${hearts} de ${max} vidas`);
  return node;
}
/** Points / XP chip. */
export function xpChip(value, { label = 'XP', doc = D(), mark = null } = {}) {
  const node = el('span', undefined, 'ku-game-chip ku-xp', doc);
  node.append(mark || icon('bolt', 20, doc), el('b', String(value), undefined, doc));
  node.setAttribute('aria-label', `${value} ${label}`);
  return node;
}
/** Quest: XP goal with progress. */
export function questCard({ title, value, current, doc = D() }) {
  const done = current >= value, pct = Math.min(100, Math.round((current / value) * 100));
  const card = el('div', undefined, 'ku-quest' + (done ? ' is-done' : ''), doc);
  const art = el('span', undefined, 'ku-quest-icon', doc); art.append(icon(done ? 'done' : 'bolt', 22, doc));
  const body = el('div', undefined, 'ku-quest-body', doc);
  body.append(el('strong', title, undefined, doc), progressBar(pct, { label: `${title}: ${pct}%`, doc }));
  card.append(art, body);
  return card;
}
/** Leaderboard row: rank, avatar, name, XP. `me` highlights the current user. */
export function leaderboardRow({ rank, name, xp, me = false, doc = D() }) {
  const row = el('li', undefined, 'ku-rank-row' + (me ? ' is-me' : ''), doc);
  row.append(el('span', String(rank), 'ku-rank-n', doc), avatar(name, { size: 40, doc }), el('span', name, 'ku-rank-name', doc), el('span', `${xp} XP`, 'ku-rank-xp', doc));
  return row;
}
/** Confetti burst over `host` (removed after ~1.6 s). No-op under reduced motion. Returns the layer or null. */
export function celebrate(host, { pieces = 60, win = globalThis.window, doc = D() } = {}) {
  if (!host || reduced(win)) return null;
  const layer = el('div', undefined, 'ku-confetti', doc); layer.setAttribute('aria-hidden', 'true');
  const colors = ['var(--brand)', 'var(--brand-glow)', 'var(--gold)', '#6366f1', '#f43f5e'];
  for (let i = 0; i < pieces; i++) {
    const p = el('i', undefined, undefined, doc);
    p.style.setProperty('--ku-cx', `${Math.round(Math.random() * 100)}%`);
    p.style.setProperty('--ku-cdx', `${Math.round((Math.random() - 0.5) * 160)}px`);
    p.style.setProperty('--ku-cr', `${Math.round(Math.random() * 720)}deg`);
    p.style.setProperty('--ku-cd', `${Math.round(Math.random() * 300)}ms`);
    p.style.setProperty('--ku-cc', colors[i % colors.length]);
    layer.append(p);
  }
  host.append(layer);
  (win?.setTimeout ?? setTimeout)(() => layer.remove?.(), 1800);
  return layer;
}
