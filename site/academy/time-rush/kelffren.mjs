// KELO · Kelffren animado — el personaje 3D del fundador VIVO en los juegos.
// ============================================================================
// Qué es: la máquina de reacciones de Kelffren. El personaje ya no es una
// foto con saltitos CSS: es un clip animado (generado desde sus expresiones
// oficiales) que cambia según lo que hace el participante, por EVENTOS
// REALES del juego. Word Rush trae su copia en línea (su HTML es autónomo);
// este módulo es la versión reutilizable y la usa Time Rush.
//
// Estados y assets (todos en site/assets/, una sola copia compartida):
//   idle    → kelffren-idle.mp4    (póster kelffren-3d.webp)   respira, parpadea
//   piensa  → kelffren-piensa.mp4  (póster kelffren-piensa.webp) pregunta nueva / escucha
//   celebra → kelffren-celebra.mp4 (póster kelffren-celebra.webp) acierto, combo, victoria
//   apura   → kelffren-apura.mp4   (póster kelffren-apura.webp)  poco tiempo / presión
//   anima   → kelffren-anima.webp  (PÓSTER VIVO por ahora)       fallo: anima, nunca se burla
//
// ⚠️ Clip de ANIMA pendiente: kelffren-anima.mp4 falló 2 veces en el servidor
// de video y aún no existe. El estado anima usa la imagen con un balanceo
// leve (es transitorio). PARA ENCHUFAR EL CLIP cuando se genere: dejar el
// archivo en site/assets/kelffren-anima.mp4 y cambiar `video: null` por
// `video: 'kelffren-anima.mp4'` en KF_STATES.anima. Nada más.
//
// Cómo se usa (60 segundos):
//   import { mountKelffren, kelffrenEvent, kelffrenPreload } from './kelffren.mjs';
//   mountKelffren(document.getElementById('trBuddy'));       // cada montaje refleja el mismo estado
//   kelffrenEvent('question', { combo: 0 });  // → piensa (o celebra si combo ≥ 3)
//   kelffrenEvent('correct');                 // → celebra
//   kelffrenEvent('wrong');                   // → anima
//   kelffrenEvent('lowtime');                 // → apura (solo desde piensa/idle)
//   kelffrenEvent('win');                     // → celebra · 'lose' → anima · 'idle' → idle
//   // tras la primera interacción del jugador: kelffrenPreload() baja el resto de clips.
//
// Garantías: si el video no puede reproducirse (autoplay bloqueado, ahorro de
// datos), queda el póster fijo y el juego sigue perfecto. Los clips se pausan
// fuera de pantalla (IntersectionObserver) y con la pestaña oculta: no queman
// batería. Sin sonido (los clips van mudos; el audio del juego es otro motor).
// Prueba: node --test tests/kelffren-reacciones.test.mjs

/** Base por defecto desde site/academy/time-rush/ hasta site/assets/. */
export const KF_BASE = '../../assets/';

/** Mapa estado → asset. `video: null` = todavía sin clip: se usa el póster. */
export const KF_STATES = {
  idle:    { video: 'kelffren-idle.mp4',    poster: 'kelffren-3d.webp' },
  piensa:  { video: 'kelffren-piensa.mp4',  poster: 'kelffren-piensa.webp' },
  celebra: { video: 'kelffren-celebra.mp4', poster: 'kelffren-celebra.webp' },
  apura:   { video: 'kelffren-apura.mp4',   poster: 'kelffren-apura.webp' },
  anima:   { video: null,                   poster: 'kelffren-anima.webp' }, // clip pendiente: ver cabecera
};

/** Burbujas cortas en español por estado; rotan para no repetir siempre la misma. */
export const KF_LINES = {
  celebra: ['¡Eso es!', '¡Vamos! ¡Así se hace!', '¡Imparable!', '¡Esa es la actitud!'],
  anima:   ['¡Casi! Tú puedes.', 'La próxima es tuya.', 'Sin miedo: otra vez.', 'Eso se aprende intentando.'],
  piensa:  ['Escucha bien…', 'Piensa… tú sabes.', 'Con calma, mírala bien.'],
  apura:   ['¡Rápido, tú sabes!', '¡El reloj no espera!', '¡Ahora, confía!'],
  idle:    [],
};

/**
 * Resuelve el asset de un estado: { kind:'video', src, poster } o
 * { kind:'image', src } cuando el estado aún no tiene clip (anima).
 * Función pura: es la mitad testeable de este módulo.
 */
export function kfAsset(state, base = KF_BASE) {
  const s = KF_STATES[state] || KF_STATES.idle;
  if (s.video) return { kind: 'video', src: base + s.video, poster: base + s.poster };
  return { kind: 'image', src: base + s.poster, poster: base + s.poster };
}

/**
 * Cerebro puro de reacciones: event(nombre, ctx) → { state, line }.
 * No toca el DOM ni temporizadores (el TTL de piensa vive en la capa DOM);
 * por eso se puede probar en Node sin navegador.
 * Eventos: question, correct, wrong, timeout, lowtime, win, lose, idle, clip-ended.
 */
export function createKelffrenBrain() {
  let state = 'idle';
  const counters = {};
  const lineFor = st => {
    const lines = KF_LINES[st] || [];
    if (!lines.length) return '';
    counters[st] = (counters[st] || 0) + 1;
    return lines[(counters[st] - 1) % lines.length];
  };
  return {
    get state() { return state; },
    /** Fija el estado sin aplicar reglas de evento (lo usa la capa DOM). */
    set(s) { if (KF_STATES[s]) state = s; return state; },
    event(name, ctx = {}) {
      switch (name) {
        case 'question': // pregunta/tarjeta nueva o modo escucha; con combo alto, sigue celebrando
          state = (ctx.combo || 0) >= 3 ? 'celebra' : 'piensa'; break;
        case 'correct': state = 'celebra'; break;
        case 'wrong': case 'timeout': state = 'anima'; break;
        case 'lowtime': // solo apura desde estados tranquilos: no pisa una celebración ni un ánimo
          if (state === 'piensa' || state === 'idle') state = 'apura'; break;
        case 'win': state = 'celebra'; break;
        case 'lose': state = 'anima'; break;
        case 'idle': state = 'idle'; break;
        case 'clip-ended': // el clip de piensa terminó y nadie respondió aún: a respirar
          if (state === 'piensa') state = 'idle'; break;
        default: break;
      }
      return { state, line: lineFor(state) };
    },
  };
}

// ---------------------------------------------------------------------------
// Capa DOM: montajes que reflejan el estado del cerebro compartido.
// ---------------------------------------------------------------------------
const brain = createKelffrenBrain();
const mounts = new Set();
let piensaTimer = 0;
let io = null;

function sharedIO() {
  if (io || typeof IntersectionObserver === 'undefined') return io;
  io = new IntersectionObserver(entries => {
    for (const e of entries) {
      const v = e.target;
      if (e.isIntersecting && !document.hidden) { const p = v.play && v.play(); if (p && p.catch) p.catch(() => {}); }
      else if (v.pause) v.pause();
    }
  }, { threshold: 0.15 });
  return io;
}

function renderMount(m, state) {
  const a = kfAsset(state, m.base);
  m.el.dataset.state = state;
  m.el.replaceChildren();
  m.video = null;
  if (a.kind === 'video') {
    const v = document.createElement('video');
    v.className = 'kf-media';
    v.src = a.src; v.poster = a.poster;
    v.muted = true; v.loop = true; v.autoplay = true; v.playsInline = true;
    v.setAttribute('playsinline', ''); v.setAttribute('disablepictureinpicture', '');
    v.preload = 'auto'; v.setAttribute('aria-hidden', 'true');
    m.el.append(v); m.video = v;
    const p = v.play && v.play(); if (p && p.catch) p.catch(() => {}); // si el autoplay se bloquea, queda el póster
    const obs = sharedIO(); if (obs) obs.observe(v);
  } else {
    const img = document.createElement('img');
    img.className = 'kf-media kf-still'; img.src = a.src; img.alt = ''; img.decoding = 'async';
    m.el.append(img);
  }
  if (m.lineEl) { // burbuja opcional junto al personaje
    const lines = KF_LINES[state] || [];
    if (lines.length) {
      m.lineEl.textContent = lines[m.lineIdx % lines.length]; m.lineIdx++;
      m.lineEl.hidden = false;
      clearTimeout(m.lineT); m.lineT = setTimeout(() => { m.lineEl.hidden = true; }, 1800);
    } else m.lineEl.hidden = true;
  }
}

/**
 * Monta el personaje en un contenedor (div). Todos los montajes comparten
 * estado: portada, compañero de partida y pantalla final se mueven a la vez.
 * Devuelve un controlador { set, state, unmount }.
 */
export function mountKelffren(el, { base = KF_BASE, lineEl = null } = {}) {
  if (!el) return null;
  const m = { el, base, lineEl, lineIdx: 0, lineT: 0, video: null };
  mounts.add(m);
  renderMount(m, brain.state);
  return {
    set: s => kelffrenSet(s),
    get state() { return brain.state; },
    unmount() { mounts.delete(m); },
  };
}

/** Fija un estado en todos los montajes (sin pasar por el cerebro de eventos). */
export function kelffrenSet(state) {
  if (!KF_STATES[state]) state = 'idle';
  brain.set(state);
  applyState(state);
  return state;
}

function applyState(state) {
  clearTimeout(piensaTimer);
  for (const m of mounts) renderMount(m, state);
  if (state === 'piensa') { // el clip dura 4 s: si nadie responde, vuelve a respirar
    piensaTimer = setTimeout(() => { const r = brain.event('clip-ended'); if (r.state !== state) applyState(r.state); }, 4200);
  }
}

/**
 * Dispara un evento real del juego y aplica el estado resultante en todos
 * los montajes. Devuelve { state, line } por si el juego quiere la burbuja.
 */
export function kelffrenEvent(name, ctx = {}) {
  const r = brain.event(name, ctx);
  applyState(r.state);
  return r;
}

/** Estado lógico actual del personaje. */
export function kelffrenState() { return brain.state; }

/**
 * Precarga en segundo plano los clips que no están en pantalla. Llamarla
 * tras la primera interacción del jugador (un pointerdown basta): antes de
 * eso solo se descarga el clip del estado actual, para no gastar datos.
 */
let preloaded = false;
export function kelffrenPreload(base = KF_BASE) {
  if (preloaded || typeof document === 'undefined') return; preloaded = true;
  for (const s of Object.values(KF_STATES)) {
    if (!s.video) continue;
    const l = document.createElement('link');
    l.rel = 'preload'; l.as = 'video'; l.href = base + s.video;
    document.head.append(l);
  }
}

// Con la pestaña oculta, ningún clip sigue quemando batería.
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    for (const m of mounts) {
      if (!m.video) continue;
      if (document.hidden) m.video.pause();
      else { const p = m.video.play && m.video.play(); if (p && p.catch) p.catch(() => {}); }
    }
  });
}
