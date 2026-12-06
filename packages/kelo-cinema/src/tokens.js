// KELO cinema tokens — the ONE place to tune the Dark Connect login look and motion.
// Every engine reads these values and writes them to CSS custom properties (--kc-*) on the login root, so CSS and JS
// never disagree. Change a number here, run `node scripts/sync-kelo-shared.mjs`, reload: that is the whole workflow.
//
// Units: durations in ms, opacity 0..1, intensity is a multiplier (1 = design value), depth is parallax pixels.

/** Colour palette taken from the approved reference (deep black + electric blue). */
export const COLOR = Object.freeze({
  void: '#020509',        // page background behind the art
  ink: '#05090f',         // glass card base
  blue: '#1e8bff',        // electric blue (headline, borders)
  blueHot: '#58b4ff',     // highlights, focus glow
  blueDeep: '#0a3f9e',    // button gradient bottom
  text: '#f2f6fb',
  textDim: '#a9b6c7',
  ok: '#2fd36b',          // connection dot "connected"
  warn: '#f5b83d',        // connection dot "checking"
  danger: '#ff5468',      // connection dot "offline"
});

/** Fog layers (KeloAtmosphereEngine). Each layer is a tileable transparent texture that drifts in a seamless loop. */
export const FOG = Object.freeze([
  // name: texture file in kelo-assets/src/cinema; loop: ms for one full tile (15–30 s); dx/dy: drift direction in tiles;
  // opacity: base alpha; depth: parallax px at max pointer offset; scale: tile width as a multiple of the viewport width (≥ 1); aspect: texture height/width;
  // band: low (bottom half) | mid (middle band) | full (whole screen, wisps cross the form).
  Object.freeze({ name: 'fog-cloud', loop: 30000, dx: 1, dy: 0, opacity: 0.30, depth: 6, scale: 1.6, aspect: 1, band: 'low' }),
  Object.freeze({ name: 'fog-drift', loop: 22000, dx: -1, dy: 0, opacity: 0.38, depth: 12, scale: 1.8, aspect: 0.5625, band: 'mid' }),
  Object.freeze({ name: 'fog-wisp', loop: 18000, dx: 1, dy: -1, opacity: 0.2, depth: 20, scale: 1.2, aspect: 1, band: 'full' }),
]);

/** Lighting (KeloLightingEngine). */
export const LIGHT = Object.freeze({
  kPulse: 4200,            // ms, slow breathing of the hood/phone K
  kPulseMin: 0.55, kPulseMax: 1,
  sweep: 6500,             // ms, light sweep travelling along the glass card border
  flicker: { minGap: 2600, maxGap: 7000, dip: 0.78, length: 140 }, // discreet screen flicker; dip = lowest opacity
  focusGlow: 0.55,         // alpha of the field focus halo
  energy: 2600,            // ms, energy shimmer across the Entrar button
});

/** Entrance sequence (KeloCinematicTransitions); delays in ms from page start. Input is never blocked. */
export const ENTRANCE = Object.freeze({
  black: 0, hacker: 150, fog: 500, k: 900, headline: 1150, form: 1450, done: 2200,
  exit: 650,               // ms, cinematic hand-off to the office after a successful login
});

/** Performance (KeloPerformanceManager). */
export const PERF = Object.freeze({
  targetFps: 60,
  slowFrameMs: 28,         // a frame slower than this counts as slow
  sampleFrames: 90,        // frames measured right after start
  slowRatio: 0.25,         // >25 % slow frames → reduced tier
  lowCores: 4, lowMemoryGb: 3,
});

/** Global intensity multiplier per tier: full | reduced | still (prefers-reduced-motion or hidden). */
export const TIERS = Object.freeze({ full: 1, reduced: 0.5, still: 0 });

/** Writes the tokens as CSS custom properties on `root` (an Element). Returns the map it wrote (useful in tests). */
export function applyTokens(root, { tier = 'full' } = {}) {
  const vars = {
    '--kc-void': COLOR.void, '--kc-ink': COLOR.ink, '--kc-blue': COLOR.blue, '--kc-blue-hot': COLOR.blueHot,
    '--kc-blue-deep': COLOR.blueDeep, '--kc-text': COLOR.text, '--kc-text-dim': COLOR.textDim,
    '--kc-ok': COLOR.ok, '--kc-warn': COLOR.warn, '--kc-danger': COLOR.danger,
    '--kc-k-pulse': LIGHT.kPulse + 'ms', '--kc-k-min': String(LIGHT.kPulseMin), '--kc-k-max': String(LIGHT.kPulseMax),
    '--kc-sweep': LIGHT.sweep + 'ms', '--kc-focus-glow': String(LIGHT.focusGlow), '--kc-energy': LIGHT.energy + 'ms',
    '--kc-exit': ENTRANCE.exit + 'ms', '--kc-intensity': String(TIERS[tier] ?? 1),
  };
  for (const [step, ms] of Object.entries(ENTRANCE)) vars['--kc-at-' + step] = ms + 'ms';
  if (root?.style) for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);
  return vars;
}
