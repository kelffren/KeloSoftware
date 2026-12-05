// @kelo/motion — one source of truth for KELO animations.
// Motion vocabulary (fade, pop-in, slide, rise, shimmer) and its timing curves adapted from Euron Open LMS
// packages/ui/tailwind-preset.ts @ 612cbe22461c58b99e44ddf8413eb7b49fe7f5c6 (MIT, see LICENSE-EURON-OPEN-LMS.txt).
// Same names, durations and curves as src/motion.css (a test keeps both in sync).

/** Durations in milliseconds. */
export const DURATIONS = Object.freeze({ instant: 120, fast: 150, base: 180, slow: 220, entrance: 600, loop: 1600 });

/** Easing curves. `out` is the default for UI that enters; `in` for UI that leaves. */
export const EASINGS = Object.freeze({
  out: 'cubic-bezier(0.16, 1, 0.3, 1)',
  in: 'cubic-bezier(0.4, 0, 1, 1)',
  gentle: 'cubic-bezier(0.2, 0.7, 0.2, 1)',
  standard: 'ease-in-out',
});

const frames = (from, to) => Object.freeze([Object.freeze(from), Object.freeze(to)]);

/** Keyframes (Web Animations API format) and their default timing. */
export const MOTIONS = Object.freeze({
  'fade-in': Object.freeze({ keyframes: frames({ opacity: 0 }, { opacity: 1 }), duration: DURATIONS.fast, easing: 'ease-out' }),
  'fade-out': Object.freeze({ keyframes: frames({ opacity: 1 }, { opacity: 0 }), duration: DURATIONS.instant, easing: 'ease-in' }),
  'pop-in': Object.freeze({ keyframes: frames({ opacity: 0, transform: 'scale(0.97) translateY(2px)' }, { opacity: 1, transform: 'none' }), duration: 160, easing: EASINGS.out }),
  'slide-in-right': Object.freeze({ keyframes: frames({ transform: 'translateX(100%)' }, { transform: 'none' }), duration: DURATIONS.slow, easing: EASINGS.out }),
  'slide-in-left': Object.freeze({ keyframes: frames({ transform: 'translateX(-100%)' }, { transform: 'none' }), duration: DURATIONS.slow, easing: EASINGS.out }),
  'slide-up': Object.freeze({ keyframes: frames({ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }), duration: DURATIONS.base, easing: EASINGS.out }),
  rise: Object.freeze({ keyframes: frames({ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }), duration: DURATIONS.entrance, easing: EASINGS.gentle }),
  shimmer: Object.freeze({ keyframes: Object.freeze([{ opacity: 1 }, { opacity: 0.55 }, { opacity: 1 }]), duration: DURATIONS.loop, easing: EASINGS.standard, iterations: Infinity }),
});

/** @returns {string[]} every motion name. */
export const motionNames = () => Object.keys(MOTIONS);

/** CSS class that plays `name` once (or in a loop for shimmer); defined in motion.css. */
export function motionClass(name) {
  if (!Object.hasOwn(MOTIONS, name)) throw new RangeError(`Unknown KELO motion: ${name}`);
  return `kelo-motion-${name}`;
}

/** True when the user asked the OS for less motion. Safe outside the browser (returns false). */
export function prefersReducedMotion(win = globalThis.window) {
  try { return Boolean(win?.matchMedia?.('(prefers-reduced-motion: reduce)').matches); } catch { return false; }
}

/**
 * Plays a named motion on an element with the Web Animations API.
 * Returns null (and does nothing) when reduced motion is requested or the element cannot animate.
 * @param {Element | null | undefined} element
 * @param {string} name
 * @param {{ duration?: number; delay?: number; easing?: string; iterations?: number; win?: unknown }} [options]
 */
export function playMotion(element, name, options = {}) {
  const motion = MOTIONS[motionClass(name).slice('kelo-motion-'.length)];
  const { win = globalThis.window, ...timing } = options;
  if (!element || typeof element.animate !== 'function' || prefersReducedMotion(win)) return null;
  return element.animate(motion.keyframes.map(frame => ({ ...frame })), {
    duration: timing.duration ?? motion.duration,
    delay: timing.delay ?? 0,
    easing: timing.easing ?? motion.easing,
    iterations: timing.iterations ?? motion.iterations ?? 1,
    fill: 'backwards',
  });
}
