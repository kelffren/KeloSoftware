// KeloAtmosphereEngine — volumetric-looking fog built from 3+ tileable TRANSPARENT textures (not blurred circles).
// Each layer is a 200 %-sized element with a repeating texture; CSS translates it by exactly one tile per loop
// (15–30 s), so the loop is seamless. A wrapper adds parallax (pointer or device tilt) through --kc-px/--kc-py.
// Only transform and opacity animate → compositor-only, GPU friendly. Layers come from FOG in tokens.js.
import { FOG } from './tokens.js';

/** Inline style values for one fog layer (pure; tested). */
export function fogLayerStyle(layer, assetBase) {
  const url = new URL(layer.name + '.webp', assetBase).href;
  const tile = `calc(${layer.scale} * 100vw)`, tileH = `calc(${layer.scale * layer.aspect} * 100vw)`;
  // The texture element is 3 tiles wide (and 3 tiles tall when drifting vertically) and starts one tile to the
  // left/up, so moving exactly one tile in any direction never shows an edge → seamless loop.
  return {
    '--kc-fog-url': `url("${url}")`,
    '--kc-fog-loop': layer.loop + 'ms',
    '--kc-tile': tile,
    '--kc-tile-h': tileH,
    '--kc-dx': String(layer.dx),
    '--kc-dy': String(layer.dy),
    '--kc-y0': layer.dy ? `calc(${tileH} * -1)` : '0px',
    '--kc-tex-h': layer.dy ? `calc(${tileH} * 3)` : '100%',
    '--kc-fog-opacity': String(layer.opacity),
    '--kc-depth': String(layer.depth),
  };
}

/** Clamp a pointer position to -1..1 around the viewport centre (pure). */
export function parallaxOffset(x, y, width, height) {
  const c = v => Math.max(-1, Math.min(1, v));
  return { x: c((x / width) * 2 - 1), y: c((y / height) * 2 - 1) };
}

/**
 * Mounts the fog into `root` (an element positioned behind the UI). Returns { layers, stop }.
 * `layers` limits how many layers mount (the performance manager passes fewer on weak devices).
 */
export function createAtmosphere(root, { assetBase, layers = FOG.length, win = globalThis.window, doc = globalThis.document } = {}) {
  const box = doc.createElement('div');
  box.className = 'kc-fog';
  box.setAttribute('aria-hidden', 'true');
  for (const layer of FOG.slice(0, Math.max(0, layers))) {
    const wrap = doc.createElement('div');
    wrap.className = 'kc-fog-layer kc-band-' + layer.band;
    const tex = doc.createElement('div');
    tex.className = 'kc-fog-tex';
    for (const [k, v] of Object.entries(fogLayerStyle(layer, assetBase))) wrap.style.setProperty(k, v);
    wrap.append(tex);
    box.append(wrap);
  }
  root.append(box);
  // Parallax: one rAF-coalesced write of two CSS variables. No layout reads besides the viewport size.
  let pending = null, raf = 0;
  const flush = () => { raf = 0; if (!pending) return; root.style.setProperty('--kc-px', pending.x.toFixed(3)); root.style.setProperty('--kc-py', pending.y.toFixed(3)); pending = null; };
  const queue = off => { pending = off; if (!raf) raf = win.requestAnimationFrame(flush); };
  const onPointer = e => { if (e.pointerType === 'touch') return; queue(parallaxOffset(e.clientX, e.clientY, win.innerWidth, win.innerHeight)); };
  // Device tilt only where it needs no permission prompt (Android Chrome). iOS asks for permission → skipped on purpose.
  const onTilt = e => { if (e.gamma == null) return; queue({ x: Math.max(-1, Math.min(1, e.gamma / 30)), y: Math.max(-1, Math.min(1, (e.beta - 45) / 30)) }); };
  win.addEventListener('pointermove', onPointer, { passive: true });
  const tiltOk = 'DeviceOrientationEvent' in win && typeof win.DeviceOrientationEvent.requestPermission !== 'function';
  if (tiltOk) win.addEventListener('deviceorientation', onTilt, { passive: true });
  return {
    element: box,
    layers: box.children.length,
    stop() { win.removeEventListener('pointermove', onPointer); if (tiltOk) win.removeEventListener('deviceorientation', onTilt); if (raf) win.cancelAnimationFrame(raf); box.remove(); },
  };
}
