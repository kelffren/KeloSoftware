// KeloCinematicTransitions — the entrance (black → hacker → fog → K → headline → form) and the exit into the office.
// Implementation: the root gets data-kc-stage = <step> at each ENTRANCE delay; CSS reveals by stage with opacity and
// transform only. Input is NEVER blocked: the form is interactive from the first frame (it only fades), and a user
// keystroke or tap fast-forwards to the final stage.
import { ENTRANCE } from './tokens.js';

export const STAGES = Object.freeze(['black', 'hacker', 'fog', 'k', 'headline', 'form', 'done']);

/** Ordered [stage, delayMs] list for a tier (pure; tested). 'still' jumps straight to 'done'. */
export function entranceSteps(tier = 'full') {
  if (tier === 'still') return [['done', 0]];
  const scale = tier === 'reduced' ? 0.5 : 1;
  return STAGES.map(s => [s, Math.round(ENTRANCE[s] * scale)]);
}

/** Plays the entrance on `root`. Returns { skip() }. */
export function playEntrance(root, { tier = 'full', win = globalThis.window, doc = globalThis.document } = {}) {
  const timers = [];
  const set = s => { root.dataset.kcStage = s; root.dataset.kcStep = String(STAGES.indexOf(s)); };
  const skip = () => { timers.forEach(t => win.clearTimeout(t)); set('done'); cleanup(); };
  const events = ['keydown', 'pointerdown', 'focusin'];
  const cleanup = () => events.forEach(e => doc.removeEventListener(e, skip, true));
  for (const [stage, ms] of entranceSteps(tier)) {
    if (ms === 0) set(stage); else timers.push(win.setTimeout(() => { set(stage); if (stage === 'done') cleanup(); }, ms));
  }
  if (root.dataset.kcStage !== 'done') events.forEach(e => doc.addEventListener(e, skip, { capture: true, passive: true }));
  return { skip };
}

/**
 * Exit: a short blue-black veil with the K over the page while the office appears underneath. pointer-events:none, so
 * it never blocks. Resolves when finished. Skipped (resolves at once) for the 'still' tier.
 */
export function playExit({ tier = 'full', assetBase, win = globalThis.window, doc = globalThis.document } = {}) {
  if (tier === 'still' || !doc?.body) return Promise.resolve(false);
  const veil = doc.createElement('div');
  veil.className = 'kc-exit';
  veil.setAttribute('aria-hidden', 'true');
  if (assetBase) veil.style.setProperty('--kc-k-url', `url("${new URL('k-glow.webp', assetBase).href}")`);
  doc.body.append(veil);
  return new Promise(resolve => win.setTimeout(() => { veil.remove(); resolve(true); }, ENTRANCE.exit));
}
