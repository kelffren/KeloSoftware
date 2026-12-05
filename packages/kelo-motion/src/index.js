// @kelo/motion — one source of truth for KELO animations.
// Motion vocabulary (fade, pop-in, slide, rise, shimmer) and its timing curves adapted from Euron Open LMS
// packages/ui/tailwind-preset.ts @ 612cbe22461c58b99e44ddf8413eb7b49fe7f5c6 (MIT, see LICENSE-EURON-OPEN-LMS.txt).
// Same names, durations and curves as src/motion.css (a test keeps both in sync).
// Harvested from the reference lab (per-motion origin in ORIGINS below; details in NOTICE.md).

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
  spin: Object.freeze({ keyframes: frames({ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }), duration: 800, easing: 'linear', iterations: Infinity }),
  'pulse-dot': Object.freeze({ keyframes: Object.freeze([{ opacity: 1 }, { opacity: 0.3 }, { opacity: 1 }]), duration: 1400, easing: EASINGS.standard, iterations: Infinity }),
  'shimmer-sweep': Object.freeze({ keyframes: frames({ transform: 'translateX(-60%)' }, { transform: 'translateX(60%)' }), duration: 1600, easing: EASINGS.standard, iterations: Infinity }),
  'progress-sweep': Object.freeze({ keyframes: frames({ transform: 'translateX(-110%)' }, { transform: 'translateX(310%)' }), duration: 1400, easing: 'linear', iterations: Infinity }),
  'text-shimmer': Object.freeze({ keyframes: frames({ backgroundPosition: '200% 0' }, { backgroundPosition: '-200% 0' }), duration: 3200, easing: EASINGS.standard, iterations: Infinity }),
  orbit: Object.freeze({ keyframes: frames({ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }), duration: 3200, easing: 'linear', iterations: Infinity }),
  breathe: Object.freeze({ keyframes: Object.freeze([{ transform: 'scale(1)' }, { transform: 'scale(1.05)' }, { transform: 'scale(1)' }]), duration: 4800, easing: EASINGS.standard, iterations: Infinity }),
  'halo-pulse': Object.freeze({ keyframes: Object.freeze([{ opacity: 0.4, transform: 'scale(1)' }, { opacity: 0.62, transform: 'scale(1.12)' }, { opacity: 0.4, transform: 'scale(1)' }]), duration: 5000, easing: EASINGS.standard, iterations: Infinity }),
  float: Object.freeze({ keyframes: Object.freeze([{ transform: 'translateY(0)' }, { transform: 'translateY(-8px)' }, { transform: 'translateY(0)' }]), duration: 3000, easing: EASINGS.standard, iterations: Infinity }),
  wave: Object.freeze({ keyframes: Object.freeze([{ transform: 'rotate(-5deg)' }, { transform: 'rotate(5deg)' }, { transform: 'rotate(-5deg)' }]), duration: 1600, easing: EASINGS.standard, iterations: Infinity }),
  equalizer: Object.freeze({ keyframes: Object.freeze([{ transform: 'scaleY(0.25)' }, { transform: 'scaleY(1)' }, { transform: 'scaleY(0.25)' }]), duration: 1000, easing: EASINGS.standard, iterations: Infinity }),
  'question-fade': Object.freeze({ keyframes: frames({ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'translateY(0)' }), duration: 220, easing: 'ease-out' }),
});

/** Where each harvested motion comes from (project, file, upstream SHA, license). Euron Open LMS entries are the original set. */
export const ORIGINS = Object.freeze({
  'fade-in': 'Euron Open LMS packages/ui/tailwind-preset.ts @612cbe22 (MIT)', 'fade-out': 'Euron Open LMS @612cbe22 (MIT)', 'pop-in': 'Euron Open LMS @612cbe22 (MIT)',
  'slide-in-right': 'Euron Open LMS @612cbe22 (MIT)', 'slide-in-left': 'Euron Open LMS @612cbe22 (MIT)', 'slide-up': 'Euron Open LMS @612cbe22 (MIT)', rise: 'Euron Open LMS @612cbe22 (MIT)', shimmer: 'Euron Open LMS @612cbe22 (MIT)',
  spin: 'Euron Open LMS packages/ui/src/components/spinner.tsx @612cbe22 (MIT)',
  'pulse-dot': 'Headless LMS apps/student/src/app/globals.css pulseDot @9c484435 (MIT)',
  'shimmer-sweep': 'Mentingo apps/web/app/index.css shimmer-sweep-45deg @e09759f2 (MIT)',
  'progress-sweep': 'Mentingo apps/web/app/index.css evaluation-progress @e09759f2 (MIT)',
  'text-shimmer': 'Mentingo apps/web/app/index.css loading-text-shimmer @e09759f2 (MIT)',
  orbit: 'Euron Multi-Tenant apps/admin/src/app/globals.css onb-orbit @0ff040b8 (MIT)',
  breathe: 'Euron Multi-Tenant apps/admin onb-breathe @0ff040b8 (MIT)',
  'halo-pulse': 'Euron Multi-Tenant apps/admin onb-halo-pulse @0ff040b8 (MIT)',
  float: 'Euron Multi-Tenant apps/web home-page-client.tsx notfound-float @0ff040b8 (MIT)',
  wave: 'Euron Multi-Tenant apps/web home-page-client.tsx notfound-wave @0ff040b8 (MIT)',
  equalizer: 'Euron Multi-Tenant HeroMusicSection.tsx muEq @0ff040b8 (MIT)',
  'question-fade': 'Euron Multi-Tenant test attempt-client.tsx questionFade @0ff040b8 (MIT)',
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
