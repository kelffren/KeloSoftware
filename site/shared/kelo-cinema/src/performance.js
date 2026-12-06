// KeloPerformanceManager — decides how much motion the device can afford and pauses everything when the tab is hidden.
// Tiers (see TIERS in tokens.js): 'full' (60 fps target), 'reduced' (half the layers/intensity), 'still' (no motion).
// Inputs: prefers-reduced-motion, navigator.hardwareConcurrency, navigator.deviceMemory and measured frame times.
// Output: root.dataset.kcTier = tier, root.dataset.kcPaused = '1' while document.hidden. CSS reacts to both attributes.
import { PERF } from './tokens.js';

/** Static guess from device signals. Pure: pass plain values (tests do). */
export function deviceTier({ reducedMotion = false, cores, memory } = {}) {
  if (reducedMotion) return 'still';
  if ((cores && cores < PERF.lowCores) || (memory && memory < PERF.lowMemoryGb)) return 'reduced';
  return 'full';
}
/** Classifies measured frame durations (ms). Returns 'reduced' when too many frames are slow, else 'full'. */
export function frameTier(frameMs) {
  if (!frameMs.length) return 'full';
  const slow = frameMs.filter(ms => ms > PERF.slowFrameMs).length;
  return slow / frameMs.length > PERF.slowRatio ? 'reduced' : 'full';
}
const RANK = { full: 0, reduced: 1, still: 2 };
/** The more conservative of two tiers. */
export const worstTier = (a, b) => (RANK[a] >= RANK[b] ? a : b);

/**
 * Starts the manager on `root`. Returns { tier(), onChange(fn), stop() }.
 * Side effects: listens to visibilitychange and the reduced-motion media query; samples PERF.sampleFrames frames once.
 */
export function createPerformanceManager(root, { win = globalThis.window, doc = globalThis.document } = {}) {
  const listeners = new Set();
  const mq = win?.matchMedia?.('(prefers-reduced-motion: reduce)');
  const nav = win?.navigator || {};
  let measured = 'full', stopped = false, raf = 0;
  const compute = () => worstTier(deviceTier({ reducedMotion: !!mq?.matches, cores: nav.hardwareConcurrency, memory: nav.deviceMemory }), measured);
  let current = compute();
  const apply = () => {
    const next = compute();
    root.dataset.kcTier = next;
    if (next !== current) { current = next; listeners.forEach(fn => fn(next)); }
  };
  const visibility = () => { root.dataset.kcPaused = doc?.hidden ? '1' : '0'; listeners.forEach(fn => fn(current, { paused: !!doc?.hidden })); };
  root.dataset.kcTier = current;
  visibility();
  doc?.addEventListener?.('visibilitychange', visibility);
  mq?.addEventListener?.('change', apply);
  // Frame sampling: rAF deltas right after start (only when there is motion to measure and the tab is visible).
  if (current !== 'still' && win?.requestAnimationFrame) {
    const frames = []; let last = 0;
    const tick = t => {
      if (stopped) return;
      if (doc?.hidden) { last = 0; raf = win.requestAnimationFrame(tick); return; }
      if (last) frames.push(t - last);
      last = t;
      if (frames.length < PERF.sampleFrames) raf = win.requestAnimationFrame(tick);
      else { measured = frameTier(frames); root.dataset.kcFrameMs = (frames.reduce((a, b) => a + b, 0) / frames.length).toFixed(1); apply(); }
    };
    raf = win.requestAnimationFrame(tick);
  }
  return {
    tier: () => current,
    paused: () => !!doc?.hidden,
    onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    stop() { stopped = true; win?.cancelAnimationFrame?.(raf); doc?.removeEventListener?.('visibilitychange', visibility); mq?.removeEventListener?.('change', apply); },
  };
}
