/**
 * Kelffren · escena completa con fondo fijo (v1).
 *
 * Qué hace: reproduce idle/saluda/piensa/celebra como una sola escena viva.
 * Todos los clips comparten encuadre, placa de fondo, pies y pose neutra;
 * por eso el cambio de reacción no redibuja el mundo. El reproductor usa
 * dos <video> (doble buffer): carga el siguiente clip oculto, espera a que
 * pueda reproducirse y recién entonces lo muestra. Al terminar una
 * reacción vuelve solo a idle. Sin dependencias y sin audio.
 *
 * Uso:
 *   import { createKelffrenScene } from '../assets/kelffren-escena/scene-player.mjs';
 *   const scene = createKelffrenScene(el, { base: '../assets/kelffren-escena/' });
 *   scene.set('saluda'); scene.preload(['piensa', 'celebra']);
 *
 * Entradas: contenedor DOM y base relativa a la página consumidora.
 * Salidas: controlador { set, preload, destroy, state }.
 * Efectos: crea póster + dos videos; pausa fuera de pantalla/pestaña oculta;
 * con prefers-reduced-motion deja solo el póster del primer fotograma.
 * Errores: si un MP4 falla, queda el póster y la app sigue funcionando.
 */
export const SCENE_VERSION = 'escena-v1';
export const SCENE_CLIPS = Object.freeze({
  idle: { file: 'kelffren-idle-escena-v1.mp4', durationMs: 6000, loop: true },
  saluda: { file: 'kelffren-saluda-escena-v1.mp4', durationMs: 4000, loop: false },
  piensa: { file: 'kelffren-piensa-escena-v1.mp4', durationMs: 4000, loop: false },
  celebra: { file: 'kelffren-celebra-escena-v1.mp4', durationMs: 4000, loop: false },
});
export const SCENE_POSTER = 'kelffren-escena-poster-v1.webp';

/** Normaliza cualquier estado lógico de las apps a uno de los 4 clips. */
export function sceneStateFor(state) {
  if (SCENE_CLIPS[state]) return state;
  if (['saludo', 'welcome', 'enter', 'entrada', 'lessonStart'].includes(state)) return 'saluda';
  if (['celebra', 'campeon', 'baile', 'corazon', 'orgulloso', 'fuego', 'risa', 'win', 'logro', 'racha', 'finish', 'perfect', 'chest', 'combo'].includes(state)) return 'celebra';
  if (['piensa', 'anima', 'triste', 'preocupado', 'concentrado', 'escucha', 'senala', 'sorprendido', 'apura', 'determinado', 'cansado', 'explica', 'wrong', 'timeout', 'slow', 'lose'].includes(state)) return 'piensa';
  return 'idle';
}

/** Evita repetir reacciones caras en microacciones seguidas. */
export function reactionAllowed(lastAt, now, cooldownMs = 8000) {
  return !lastAt || now - lastAt >= cooldownMs;
}

function playSafe(video) {
  try {
    const p = video.play && video.play();
    if (p && p.catch) p.catch(() => {});
  } catch { /* póster visible: nunca romper el juego por autoplay */ }
}

/**
 * Crea el reproductor dentro de `el`. `env` permite inyectar matchMedia,
 * IntersectionObserver y timers en pruebas; en navegador usa los reales.
 */
export function createKelffrenScene(el, { base = './', initial = 'idle', env = {} } = {}) {
  if (!el || typeof document === 'undefined') return null;
  const doc = el.ownerDocument || document;
  const win = doc.defaultView || (typeof window !== 'undefined' ? window : null);
  const reduced = env.reducedMotion ?? !!(win && win.matchMedia
    && win.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const Observer = env.IntersectionObserver ?? (win && win.IntersectionObserver);
  const setTimer = env.setTimeout ?? ((fn, ms) => setTimeout(fn, ms));
  const clearTimer = env.clearTimeout ?? (id => clearTimeout(id));
  let state = sceneStateFor(initial);
  let activeIndex = 0;
  let visible = true;
  let destroyed = false;
  let transition = 0;
  let returnTimer = null;

  el.classList.add('kf-scene');
  el.dataset.sceneState = state;
  el.dataset.sceneVersion = SCENE_VERSION;
  el.replaceChildren();

  const poster = doc.createElement('img');
  poster.className = 'kf-scene-poster';
  poster.src = base + SCENE_POSTER;
  poster.alt = '';
  poster.decoding = 'async';
  poster.setAttribute('aria-hidden', 'true');
  el.append(poster);

  const videos = [0, 1].map(() => {
    const v = doc.createElement('video');
    v.className = 'kf-scene-video';
    v.muted = true;
    v.defaultMuted = true;
    v.playsInline = true;
    v.setAttribute('playsinline', '');
    v.setAttribute('muted', '');
    v.setAttribute('disablepictureinpicture', '');
    v.setAttribute('aria-hidden', 'true');
    v.poster = base + SCENE_POSTER;
    v.preload = 'none';
    el.append(v);
    return v;
  });

  function clearReturn() {
    if (returnTimer !== null) { clearTimer(returnTimer); returnTimer = null; }
  }
  function armReturn(name) {
    clearReturn();
    if (name === 'idle' || reduced) return;
    // Respaldo por si `ended` no llega (iOS, clip en caché, pausa externa).
    returnTimer = setTimer(() => { returnTimer = null; set('idle'); }, SCENE_CLIPS[name].durationMs + 450);
  }
  function show(index) {
    videos.forEach((v, i) => v.classList.toggle('is-active', i === index));
    activeIndex = index;
  }
  function loadInto(video, name, preload = 'auto') {
    const src = base + SCENE_CLIPS[name].file;
    video.loop = SCENE_CLIPS[name].loop;
    video.preload = preload;
    if (video.dataset.sceneSrc !== src) {
      video.dataset.sceneSrc = src;
      video.dataset.sceneState = name;
      video.src = src;
      if (video.load) video.load();
    }
    return video;
  }
  function set(next, { force = false } = {}) {
    if (destroyed) return state;
    const name = sceneStateFor(next);
    if (name === state && !force && videos[activeIndex].dataset.sceneState === name) return state;
    state = name;
    el.dataset.sceneState = name;
    clearReturn();
    if (reduced) {
      videos.forEach(v => { v.pause && v.pause(); v.removeAttribute('src'); delete v.dataset.sceneSrc; });
      show(0);
      return state;
    }
    const token = ++transition;
    const nextIndex = videos[activeIndex].dataset.sceneState ? 1 - activeIndex : activeIndex;
    const incoming = loadInto(videos[nextIndex], name, 'auto');
    const outgoing = videos[activeIndex];
    incoming.currentTime = 0;
    let swapped = false;
    const swap = () => {
      if (destroyed || swapped || token !== transition) return;
      swapped = true;
      if (visible && !doc.hidden) playSafe(incoming);
      show(nextIndex);
      if (outgoing !== incoming && outgoing.pause) outgoing.pause();
      armReturn(name);
    };
    incoming.onended = () => { if (state !== 'idle') set('idle'); };
    incoming.onerror = () => { if (token === transition) { show(nextIndex); armReturn(name); } };
    if (incoming.readyState >= 2) swap();
    else {
      incoming.addEventListener('canplay', swap, { once: true });
      incoming.addEventListener('loadeddata', swap, { once: true });
      setTimer(swap, 750); // nunca dejar la reacción esperando red lenta
    }
    return state;
  }
  function preload(names = ['saluda', 'piensa', 'celebra']) {
    if (destroyed || reduced) return;
    // Un solo buffer libre: calienta en orden sin pisar el clip visible.
    const free = videos[1 - activeIndex];
    const queue = [...new Set(names.map(sceneStateFor))].filter(n => n !== state);
    const next = queue[0];
    if (next) loadInto(free, next, 'metadata');
  }
  let observer = null;
  if (typeof Observer === 'function') {
    observer = new Observer(entries => {
      for (const e of entries) {
        visible = !!e.isIntersecting;
        const v = videos[activeIndex];
        if (visible && !doc.hidden && !reduced) playSafe(v);
        else if (v.pause) v.pause();
      }
    }, { threshold: 0.05 });
    observer.observe(el);
  }
  const onVisibility = () => {
    const v = videos[activeIndex];
    if (doc.hidden) { if (v.pause) v.pause(); }
    else if (visible && !reduced) playSafe(v);
  };
  doc.addEventListener('visibilitychange', onVisibility);
  set(state, { force: true });
  return {
    set,
    preload,
    get state() { return state; },
    destroy() {
      destroyed = true;
      clearReturn();
      if (observer) observer.disconnect();
      doc.removeEventListener('visibilitychange', onVisibility);
      videos.forEach(v => { if (v.pause) v.pause(); });
    },
  };
}
