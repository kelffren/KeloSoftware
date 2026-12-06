// KeloLightingEngine — light that makes the art feel alive without touching the photo:
//  • K pulse: the separate K glow layer (k-glow.webp) breathes over the hood and the phone (CSS, LIGHT.kPulse).
//  • Phone reflection + card border sweep + Entrar energy + focus glow: pure CSS driven by --kc-* tokens.
//  • Screen flicker: discreet opacity dips on the code-screen glow layers at random gaps (this file). Never strobes:
//    gaps ≥ LIGHT.flicker.minGap, opacity never below LIGHT.flicker.dip.
import { LIGHT } from './tokens.js';

/** Next flicker gap in ms for a random value 0..1 (pure; tested). */
export const nextFlickerGap = (r = Math.random()) => Math.round(LIGHT.flicker.minGap + r * (LIGHT.flicker.maxGap - LIGHT.flicker.minGap));

/**
 * Builds the light layers inside `root`: K glows at the given positions (percent of the art box) and screen glows.
 * spots: { k: [{x,y,size}], screens: [{x,y,w,h}] }. Returns { stop }.
 */
export function createLighting(root, { assetBase, spots, isActive = () => true, win = globalThis.window, doc = globalThis.document } = {}) {
  const make = (cls, s) => {
    const n = doc.createElement('div');
    n.className = cls; n.setAttribute('aria-hidden', 'true');
    for (const [k, v] of Object.entries(s)) n.style.setProperty(k, v);
    root.append(n); return n;
  };
  const kUrl = `url("${new URL('k-glow.webp', assetBase).href}")`;
  for (const k of spots?.k || []) make('kc-k-glow', { left: k.x + '%', top: k.y + '%', width: k.size + '%', '--kc-k-url': kUrl });
  const screens = (spots?.screens || []).map(s => make('kc-screen-glow', { left: s.x + '%', top: s.y + '%', width: s.w + '%', height: s.h + '%' }));
  let timer = 0, stopped = false;
  const flick = () => {
    if (stopped) return;
    if (isActive() && screens.length) {
      const s = screens[Math.floor(Math.random() * screens.length)];
      s.animate?.([{ opacity: 1 }, { opacity: LIGHT.flicker.dip }, { opacity: 1 }], { duration: LIGHT.flicker.length, easing: 'steps(2,end)' });
    }
    timer = win.setTimeout(flick, nextFlickerGap());
  };
  timer = win.setTimeout(flick, nextFlickerGap());
  return { screens: screens.length, stop() { stopped = true; win.clearTimeout(timer); } };
}
