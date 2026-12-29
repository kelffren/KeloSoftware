// kelo-haptics — sistema háptico central de KELO Academy (curso «Inglés para Ganar Más»).
//
// API semántica: tap(), acierto(), error(), combo(n), cofre(), dia(), semana(), certificado().
//
// Adaptadores intercambiables, detectados en este orden:
//   1) React Native  — window.ReactNativeWebView.postMessage(JSON.stringify({ type:'haptics', kind, n }))
//   2) Capacitor     — window.Capacitor.Plugins.Haptics (impact / notification). NO se añade @capacitor/haptics:
//                      solo se usa si la app nativa ya lo expone en window.Capacitor.
//   3) Web Android   — navigator.vibrate(patrón)
//   4) Web iPhone    — iOS 17.4+/18 Safari: <input type="checkbox" switch> oculto dentro de un <label>;
//                      label.click() dentro del gesto del usuario dispara un tic ligero del Taptic Engine.
//                      Solo si NO hay navigator.vibrate y el navegador es iOS Safari. Si no, no hace nada.
//   5) Sin soporte   — no hace nada.
//
// Mapeo de intensidades por adaptador
// ┌─────────────┬──────────────────────────────┬───────────────────────────────────────┬─────────────────────────────┐
// │ Evento      │ Web Android (vibrate, ms)    │ Capacitor                             │ iOS Safari (tics × separ.)  │
// ├─────────────┼──────────────────────────────┼───────────────────────────────────────┼─────────────────────────────┤
// │ tap         │ 10                           │ impact LIGHT                          │ 1                           │
// │ acierto     │ [12,40,12]  doble corto      │ notification SUCCESS                  │ 2 × 70 ms                   │
// │ error       │ 25  medio y suave            │ impact MEDIUM (suave, sin castigar)   │ 1                           │
// │ combo(2)    │ [12,40,12]                   │ impact LIGHT                          │ 2 × 80 ms                   │
// │ combo(3)    │ [14,40,18,40,22]             │ impact MEDIUM                         │ 3 × 80 ms                   │
// │ combo(4)    │ [16,40,22,40,28,40,30]       │ impact MEDIUM                         │ 4 × 80 ms                   │
// │ combo(5+)   │ [18,40,26,40,34,40,42]       │ impact HEAVY                          │ 4 × 80 ms                   │
// │ cofre       │ [14,35,20]                   │ notification SUCCESS                  │ 2 × 70 ms                   │
// │ dia         │ [30,50,30,50,80]  fuerte     │ impact HEAVY + SUCCESS (a 220 ms)     │ 3 × 110 ms                  │
// │ semana      │ [40,60,40,60,40,60,120,80,160] largo │ HEAVY, SUCCESS, HEAVY          │ 5 × 130 ms                  │
// │ certificado │ igual que semana             │ HEAVY, SUCCESS, HEAVY                 │ 5 × 130 ms                  │
// └─────────────┴──────────────────────────────┴───────────────────────────────────────┴─────────────────────────────┘
// React Native recibe { type:'haptics', kind, n } (n = nivel de combo) y la app decide el patrón nativo.
//
// Preferencia: toggle «Vibración» en «Yo», localStorage kelo-haptics-v1, activo por defecto.
// prefers-reduced-motion NO apaga la vibración (solo las animaciones). Todo va en try/catch.

export const HAPTICS_KEY = 'kelo-haptics-v1';

export const HAPTIC_PATTERNS = Object.freeze({
  tap: 10,
  acierto: [12, 40, 12],
  error: 25,
  cofre: [14, 35, 20],
  dia: [30, 50, 30, 50, 80],
  semana: [40, 60, 40, 60, 40, 60, 120, 80, 160],
  certificado: [40, 60, 40, 60, 40, 60, 120, 80, 160],
});

export function comboPattern(n = 2) {
  const c = Math.max(2, Math.min(5, Number(n) || 2));
  if (c === 2) return [12, 40, 12];
  if (c === 3) return [14, 40, 18, 40, 22];
  if (c === 4) return [16, 40, 22, 40, 28, 40, 30];
  return [18, 40, 26, 40, 34, 40, 42];
}

const patternFor = (kind, n) => kind === 'combo' ? comboPattern(n) : (HAPTIC_PATTERNS[kind] ?? HAPTIC_PATTERNS.tap);
const log = (entry) => { try { (globalThis.__keloHapticLog ||= []).push({ ...entry, t: Date.now() }); } catch {} };

/* ---------- 1) React Native ---------- */
const reactNativeAdapter = {
  name: 'react-native',
  available() { try { return typeof globalThis.ReactNativeWebView?.postMessage === 'function'; } catch { return false; } },
  play(kind, n) {
    globalThis.ReactNativeWebView.postMessage(JSON.stringify({ type: 'haptics', kind, n: kind === 'combo' ? Math.max(2, Math.min(5, Number(n) || 2)) : undefined }));
    return true;
  },
};

/* ---------- 2) Capacitor ---------- */
const later = (fn, ms) => setTimeout(() => { try { fn(); } catch {} }, ms);
const capacitorAdapter = {
  name: 'capacitor',
  haptics() { try { const c = globalThis.Capacitor; return c?.Plugins?.Haptics || null; } catch { return null; } },
  available() { return !!this.haptics(); },
  play(kind, n) {
    const H = this.haptics(); if (!H) return false;
    const impact = (style) => { try { H.impact?.({ style }); } catch {} };
    const notify = (type) => { try { H.notification?.({ type }); } catch {} };
    if (kind === 'tap') impact('LIGHT');
    else if (kind === 'acierto' || kind === 'cofre') notify('SUCCESS');
    else if (kind === 'error') impact('MEDIUM');
    else if (kind === 'combo') { const c = Math.max(2, Math.min(5, Number(n) || 2)); impact(c <= 2 ? 'LIGHT' : c <= 4 ? 'MEDIUM' : 'HEAVY'); }
    else if (kind === 'dia') { impact('HEAVY'); later(() => notify('SUCCESS'), 220); }
    else if (kind === 'semana' || kind === 'certificado') { impact('HEAVY'); later(() => notify('SUCCESS'), 220); later(() => impact('HEAVY'), 520); }
    else impact('LIGHT');
    return true;
  },
};

/* ---------- 3) Web Android ---------- */
const webVibrateAdapter = {
  name: 'web-vibrate',
  available() { try { return typeof globalThis.navigator?.vibrate === 'function'; } catch { return false; } },
  play(kind, n) { return !!globalThis.navigator.vibrate(patternFor(kind, n)); },
  stop() { try { globalThis.navigator?.vibrate?.(0); } catch {} },
};

/* ---------- 4) Web iPhone (iOS Safari 17.4+/18) ---------- */
export function isIOSSafari() {
  try {
    const nv = globalThis.navigator; if (!nv) return false;
    const ua = nv.userAgent || '';
    const ios = /iP(hone|ad|od)/.test(ua) || (nv.platform === 'MacIntel' && (nv.maxTouchPoints || 0) > 1);
    if (!ios) return false;
    // Safari en iOS; se excluyen navegadores iOS que no son WebKit-Safari con switch (Chrome/Firefox/Edge iOS usan WebKit igual, se permiten)
    return /Safari/.test(ua) || /CriOS|FxiOS|EdgiOS/.test(ua) || nv.platform === 'MacIntel';
  } catch { return false; }
}

let iosLabel = null;
let iosTimers = [];
let gestureActive = false;
let gestureHooked = false;

function hookGesture() {
  if (gestureHooked) return;
  gestureHooked = true;
  try {
    const mark = () => { gestureActive = true; };
    const end = () => { setTimeout(() => { gestureActive = false; }, 0); };
    document.addEventListener('pointerdown', mark, true);
    document.addEventListener('touchstart', mark, { capture: true, passive: true });
    document.addEventListener('keydown', mark, true);
    document.addEventListener('click', end, false);
  } catch {}
}

function ensureIosSwitch() {
  try {
    const doc = globalThis.document; if (!doc?.body) return null;
    if (iosLabel && iosLabel.isConnected) return iosLabel;
    const label = doc.createElement('label');
    label.className = 'kelo-haptic-switch';
    label.setAttribute('aria-hidden', 'true');
    // Fuera de pantalla, fijo: no ocupa espacio, no provoca scroll. No display:none (iOS no lo activaría).
    label.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0;overflow:hidden;pointer-events:none;';
    const input = doc.createElement('input');
    input.type = 'checkbox';
    input.setAttribute('switch', '');
    input.tabIndex = -1;
    input.setAttribute('aria-hidden', 'true');
    input.setAttribute('autocomplete', 'off');
    // No dispara change hacia los formularios del curso.
    input.addEventListener('change', (e) => { e.stopPropagation(); }, false);
    input.addEventListener('input', (e) => { e.stopPropagation(); }, false);
    label.append(input);
    doc.body.append(label);
    iosLabel = label;
    return label;
  } catch { return null; }
}

function iosTick() {
  try {
    const label = ensureIosSwitch(); if (!label) return;
    const doc = document;
    const active = doc.activeElement;
    const sx = globalThis.scrollX, sy = globalThis.scrollY;
    label.click(); // dentro del gesto (o de un temporizador corto iniciado en el gesto)
    if (active && doc.activeElement !== active && typeof active.focus === 'function') {
      try { active.focus({ preventScroll: true }); } catch { try { active.focus(); } catch {} }
    }
    if (globalThis.scrollX !== sx || globalThis.scrollY !== sy) { try { globalThis.scrollTo(sx, sy); } catch {} }
  } catch {}
}
function clearIosQueue() { for (const t of iosTimers) clearTimeout(t); iosTimers = []; }

function iosTicksFor(kind, n) {
  if (kind === 'tap' || kind === 'error') return { count: 1, gap: 0 };
  if (kind === 'acierto' || kind === 'cofre') return { count: 2, gap: 70 };
  if (kind === 'combo') return { count: Math.max(2, Math.min(4, Number(n) || 2)), gap: 80 };
  if (kind === 'dia') return { count: 3, gap: 110 };
  if (kind === 'semana' || kind === 'certificado') return { count: 5, gap: 130 };
  return { count: 1, gap: 0 };
}

const iosSafariAdapter = {
  name: 'ios-safari',
  available() { return isIOSSafari() && typeof globalThis.document !== 'undefined'; },
  play(kind, n) {
    hookGesture();
    // Limitado a gestos activos: el primer tic sale en el mismo gesto del usuario.
    if (!gestureActive) return false;
    const { count, gap } = iosTicksFor(kind, n);
    clearIosQueue();
    iosTick();
    for (let i = 1; i < count; i++) iosTimers.push(setTimeout(iosTick, i * gap));
    return true;
  },
  stop() { clearIosQueue(); },
};

export const ADAPTERS = [reactNativeAdapter, capacitorAdapter, webVibrateAdapter, iosSafariAdapter];

export function activeAdapter() {
  for (const a of ADAPTERS) { try { if (a.available()) return a; } catch {} }
  return null;
}
export function hapticPlatform() { return activeAdapter()?.name || 'none'; }

export function hapticsEnabled(storage = globalThis.localStorage) {
  try { return storage?.getItem?.(HAPTICS_KEY) !== 'off'; } catch { return true; }
}
export function setHapticsEnabled(on, storage = globalThis.localStorage) {
  try { storage?.setItem?.(HAPTICS_KEY, on ? 'on' : 'off'); } catch {}
  if (!on) { try { webVibrateAdapter.stop(); } catch {} clearIosQueue(); }
  return !!on;
}

/** Dispara el evento háptico semántico. */
export function haptic(kind = 'tap', opts = {}) {
  try {
    if (!hapticsEnabled()) return false;
    const a = activeAdapter();
    log({ kind, n: opts.n, pattern: patternFor(kind, opts.n), adapter: a?.name || 'none' });
    if (!a) return false;
    return !!a.play(kind, opts.n);
  } catch { return false; }
}

export const tap = () => haptic('tap');
export const acierto = () => haptic('acierto');
export const error = () => haptic('error');
export const combo = (n = 2) => haptic('combo', { n });
export const cofre = () => haptic('cofre');
export const dia = () => haptic('dia');
export const semana = () => haptic('semana');
export const certificado = () => haptic('certificado');

/** Traduce las llamadas antiguas buzz(ms|patrón) del reproductor a eventos semánticos. */
export function hapticFromLegacy(v) {
  try {
    if (Array.isArray(v)) {
      const sum = v.reduce((a, b) => a + (Number(b) || 0), 0);
      if (v.length >= 5 || sum >= 150) return dia();
      return acierto();
    }
    const ms = Number(v) || 10;
    if (ms >= 28) return error();
    if (ms >= 16) return acierto();
    return tap();
  } catch { return false; }
}

/** Toque ligero en todos los botones dentro de root (captura: sale dentro del gesto). */
export function installTapHaptics(root) {
  try {
    if (!root || root.__keloTapHaptics) return () => {};
    root.__keloTapHaptics = true;
    hookGesture();
    const onClick = (e) => {
      try {
        const c = e.target?.closest?.('button, summary, [role="button"], a.gml-btn');
        if (!c || !root.contains(c) || c.disabled || c.getAttribute('aria-disabled') === 'true') return;
        if (c.closest('.kelo-haptic-switch, .kc-layer')) return;
        gestureActive = true; // el click es un gesto del usuario
        tap();
      } catch {}
    };
    root.addEventListener('click', onClick, true);
    return () => { try { root.removeEventListener('click', onClick, true); delete root.__keloTapHaptics; } catch {} };
  } catch { return () => {}; }
}

/** Toggle «Vibración» para la pestaña «Yo». Fila abierta, sin tarjeta. */
export function renderHapticsToggle(storage = globalThis.localStorage) {
  const doc = globalThis.document;
  const row = doc.createElement('div');
  row.className = 'kh-toggle-row';
  const text = doc.createElement('div');
  text.className = 'kh-toggle-copy';
  const strong = doc.createElement('strong'); strong.textContent = '📳 Vibración';
  const small = doc.createElement('span'); small.textContent = 'Toques y celebraciones que se sienten en la mano.';
  text.append(strong, small);
  const sw = doc.createElement('button');
  sw.type = 'button';
  sw.className = 'kh-toggle';
  sw.setAttribute('role', 'switch');
  sw.setAttribute('aria-label', 'Vibración');
  const knob = doc.createElement('span'); knob.className = 'kh-toggle-knob'; knob.setAttribute('aria-hidden', 'true');
  const state = doc.createElement('span'); state.className = 'kh-toggle-state';
  sw.append(knob, state);
  const paint = () => {
    const on = hapticsEnabled(storage);
    sw.setAttribute('aria-checked', on ? 'true' : 'false');
    sw.classList.toggle('is-on', on);
    state.textContent = on ? 'Sí' : 'No';
  };
  sw.addEventListener('click', () => {
    const next = !hapticsEnabled(storage);
    setHapticsEnabled(next, storage);
    paint();
    if (next) { gestureActive = true; acierto(); }
  });
  paint();
  row.append(text, sw);
  return row;
}
