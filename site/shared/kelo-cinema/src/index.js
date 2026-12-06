// @kelo/cinema — entry point. `mountDarkConnect(root)` wires the five engines onto the login root:
//   KeloPerformanceManager → tier + hidden-tab pause   (performance.js)
//   KeloResponsiveLogin    → layout, safe areas, keyboard (responsive.js)
//   KeloAtmosphereEngine   → texture fog, parallax       (atmosphere.js)
//   KeloLightingEngine     → K pulse, flicker, sweeps     (lighting.js)
//   KeloCinematicTransitions → entrance + exit           (transitions.js)
// Art comes from KeloVisualAssets (@kelo/assets cinema.js). Tokens: tokens.js. Styles: cinema.css.
export * from './tokens.js';
export * from './performance.js';
export * from './atmosphere.js';
export * from './lighting.js';
export * from './transitions.js';
export * from './responsive.js';
import { applyTokens, FOG } from './tokens.js';
import { createPerformanceManager } from './performance.js';
import { createAtmosphere } from './atmosphere.js';
import { createLighting } from './lighting.js';
import { playEntrance } from './transitions.js';
import { bindResponsive } from './responsive.js';

/**
 * Builds the art stage (<picture> plate + lights + fog) as the first child of `root` and starts the engines.
 * opts: { assetBase: URL of kelo-assets/src/cinema/, backdrops: BACKDROPS, sources(kind) → {avif,webp,jpg,lqip} }.
 * Returns { perf, stop() }. Never touches forms, inputs or auth.
 */
export function mountDarkConnect(root, { assetBase, backdrops, sources, win = globalThis.window, doc = globalThis.document } = {}) {
  root.classList.add('kc-root');
  const perf = createPerformanceManager(root, { win, doc });
  applyTokens(root, { tier: perf.tier() });
  const responsive = bindResponsive(root, { win, doc });
  const stage = doc.createElement('div');
  stage.className = 'kc-stage';
  stage.setAttribute('aria-hidden', 'true');
  const stops = [];
  // One <picture>: the browser downloads ONLY the plate whose media query matches (portrait ≤ 1:1, wide > 1:1),
  // AVIF → WebP → JPG. The LQIP (≈400 B) paints first as a CSS background; the hi-res plate fades in once decoded.
  const art = doc.createElement('div');
  art.className = 'kc-art';
  const portrait = sources('portrait'), wide = sources('desktop');
  art.style.setProperty('--kc-lqip-portrait', `url("${portrait.lqip}")`);
  art.style.setProperty('--kc-lqip-desktop', `url("${wide.lqip}")`);
  const pic = doc.createElement('picture');
  for (const [src, media] of [[wide, '(min-aspect-ratio: 1001/1000)'], [portrait, '(max-aspect-ratio: 1/1)']]) {
    for (const [type, key] of [['image/avif', 'avif'], ['image/webp', 'webp'], ['image/jpeg', 'jpg']]) {
      const s = doc.createElement('source'); s.type = type; s.srcset = src[key]; s.media = media; pic.append(s);
    }
  }
  const img = doc.createElement('img');
  img.alt = ''; img.decoding = 'async'; img.className = 'kc-plate'; img.fetchPriority = 'high';
  img.addEventListener('load', () => img.classList.add('is-loaded'), { once: true });
  img.src = portrait.jpg;
  pic.append(img);
  art.append(pic);
  // Light layers for both plates; CSS shows only the group matching the current plate.
  for (const kind of ['portrait', 'desktop']) {
    const group = doc.createElement('div');
    group.className = 'kc-lights kc-lights-' + kind;
    stops.push(createLighting(group, { assetBase, spots: backdrops[kind].spots, isActive: () => !doc.hidden && perf.tier() !== 'still' && group.offsetParent !== null, win, doc }));
    art.append(group);
  }
  stage.append(art);
  const vignette = doc.createElement('div'); vignette.className = 'kc-vignette'; stage.append(vignette);
  root.prepend(stage);
  const fogCount = { full: FOG.length, reduced: 2, still: 1 }[perf.tier()];
  const atmosphere = createAtmosphere(stage, { assetBase, layers: fogCount, win, doc });
  perf.onChange(tier => applyTokens(root, { tier }));
  const entrance = playEntrance(root, { tier: perf.tier(), win, doc });
  return { perf, atmosphere, entrance, stop() { stops.forEach(s => s.stop()); atmosphere.stop(); responsive.stop(); perf.stop(); stage.remove(); } };
}
