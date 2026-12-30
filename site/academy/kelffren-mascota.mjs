// Kelffren 3D — mascota animada (paquete kelffren-mascota). Sin librerías.
// API: montarKelffren(el, { tamano: 'bust'|'full', estado, etiqueta, respaldo }) ->
//   { el, estado(nombre), hablar(audioEl | ms), pararHablar(), clip('wave'|'celebrate'|'sad'|'talk'), destruir() }
// Si algo falla, deja visible el contenido previo de el (SVG o imagen de respaldo).

const BASE = new URL('./assets/kelffren/', import.meta.url).href;
const ESTADOS = ['idle', 'talk', 'happy', 'thumbsup', 'wave', 'think', 'sad', 'surprised'];
const ALIAS = { neutral: 'idle', feliz: 'happy', triste: 'sad', saluda: 'wave', celebra: 'thumbsup', parpadea: 'idle' };
const CLIPS = ['wave', 'celebrate', 'sad', 'talk'];
const BOCAS = ['mouth_closed', 'mouth_small', 'mouth_mid', 'mouth_wide', 'mouth_o'];
const SECUENCIA = ['mouth_small', 'mouth_mid', 'mouth_closed', 'mouth_wide', 'mouth_mid', 'mouth_o', 'mouth_small', 'mouth_mid', 'mouth_closed', 'mouth_small'];

let cssPromise = null;
function asegurarCss() {
  if (cssPromise) return cssPromise;
  cssPromise = new Promise((resolve) => {
    try {
      if (document.querySelector('link[data-kfm-css]')) return resolve();
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = new URL('./kelffren-mascota.css?v=mascota-4b', import.meta.url).href;
      link.dataset.kfmCss = '1';
      link.onload = () => resolve();
      link.onerror = () => resolve();
      document.head.append(link);
    } catch { resolve(); }
  });
  return cssPromise;
}

export function movimientoReducido() {
  try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
}

function normalizar(estado) {
  const s = String(estado || 'idle').toLowerCase();
  if (ESTADOS.includes(s)) return s;
  return ALIAS[s] || 'idle';
}

function rutaStill(tamano, estado) {
  return tamano === 'full' ? BASE + 'full/kelffren-' + estado + '.webp' : BASE + 'bust/kelffren-' + estado + '-bust.webp';
}
function rutaLip(tamano, nombre) {
  return BASE + 'lipsync/kelffren-' + (tamano === 'full' ? 'full' : 'bust') + '-' + nombre + '.webp';
}

let formatoClip; // 'webm' | 'mp4' | null
export function formatoDeClip() {
  if (formatoClip !== undefined) return formatoClip;
  formatoClip = null;
  try {
    const v = document.createElement('video');
    const ua = navigator.userAgent || '';
    const esSafari = /safari/i.test(ua) && !/chrome|chromium|crios|fxios|edg|android/i.test(ua);
    if (!esSafari && v.canPlayType('video/webm; codecs="vp9"')) formatoClip = 'webm';
    else if (v.canPlayType('video/mp4; codecs="hvc1"')) formatoClip = 'mp4';
    else if (v.canPlayType('video/webm; codecs="vp9"')) formatoClip = 'webm';
  } catch {}
  return formatoClip;
}

const precargadas = new Map();
function precargar(src) {
  if (!precargadas.has(src)) {
    precargadas.set(src, new Promise((resolve) => {
      const im = new Image();
      im.onload = () => resolve(true);
      im.onerror = () => resolve(false);
      im.src = src;
    }));
  }
  return precargadas.get(src);
}

export function montarKelffren(host, opts = {}) {
  if (!host || typeof document === 'undefined') return null;
  const tamano = opts.tamano === 'full' || opts['tamaño'] === 'full' ? 'full' : 'bust';
  const reducido = movimientoReducido();
  const respaldo = [...host.childNodes];
  let estadoActual = normalizar(opts.estado);
  let destruido = false;
  let hablando = false;
  let bocaTimer = 0, blinkTimer = 0, blinkOff = 0, hablaFin = 0, seq = 0;
  let video = null, clipToken = 0;
  let audioLimpieza = null;
  let visible = true;
  let cancelarClip = null;

  const root = document.createElement('span');
  root.className = 'kfm kfm--' + tamano + (reducido ? '' : ' kfm--breathe');
  root.dataset.estado = estadoActual;
  if (opts.ancho) root.style.setProperty('--kfm-w', typeof opts.ancho === 'number' ? opts.ancho + 'px' : String(opts.ancho));
  if (opts.etiqueta) { root.setAttribute('role', 'img'); root.setAttribute('aria-label', opts.etiqueta); }
  else root.setAttribute('aria-hidden', 'true');

  const stage = document.createElement('span');
  stage.className = 'kfm-stage';
  const img = document.createElement('img');
  img.className = 'kfm-img';
  img.alt = '';
  img.decoding = 'async';
  img.loading = opts.eager ? 'eager' : 'lazy';
  img.draggable = false;
  stage.append(img);
  root.append(stage);

  const pintar = (src) => { if (!destruido && img.getAttribute('src') !== src) img.src = src; };
  const pintarEstado = () => pintar(estadoActual === 'talk' ? rutaStill(tamano, 'talk') : rutaStill(tamano, estadoActual));

  // Respaldo: si la imagen base no carga, se restaura lo que había (SVG plano o foto).
  let listo = false;
  img.addEventListener('error', () => {
    if (listo || destruido) return;
    destruir(true);
    try { opts.onFallback?.(); } catch {}
  });
  img.addEventListener('load', () => { listo = true; });

  // Carga diferida con IntersectionObserver (además de loading=lazy).
  let io = null;
  const cargarBase = () => { pintar(rutaStill(tamano, estadoActual === 'talk' ? 'idle' : estadoActual)); };
  if (opts.eager || typeof IntersectionObserver === 'undefined') cargarBase();
  else {
    try {
      io = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) { cargarBase(); io.disconnect(); io = null; }
      }, { rootMargin: '120px' });
      io.observe(root);
    } catch { cargarBase(); }
  }
  let ioVis = null;
  if (typeof IntersectionObserver !== 'undefined') {
    try {
      ioVis = new IntersectionObserver((entries) => { visible = entries.some((e) => e.isIntersecting); }, { threshold: 0.05 });
      ioVis.observe(root);
    } catch {}
  }

  asegurarCss();
  host.replaceChildren(root);

  // ——— Parpadeo cada 3–5 s (solo en reposo, sin hablar ni clip) ———
  function programarBlink() {
    clearTimeout(blinkTimer);
    if (destruido || reducido && false) return;
    blinkTimer = setTimeout(() => {
      if (!destruido && visible && !hablando && !video && document.visibilityState !== 'hidden' && (estadoActual === 'idle' || estadoActual === 'talk')) {
        const antes = img.getAttribute('src');
        pintar(rutaLip(tamano, 'blink'));
        blinkOff = setTimeout(() => { if (!hablando && !video) pintar(antes || rutaStill(tamano, estadoActual)); }, 140);
      }
      programarBlink();
    }, 3000 + Math.random() * 2000);
  }
  programarBlink();

  // ——— Lipsync ———
  function nivelDesdeAnalyser(an, buf) {
    try { an.getByteTimeDomainData(buf); let sum = 0; for (let i = 0; i < buf.length; i++) { const v = (buf[i] - 128) / 128; sum += v * v; } return Math.sqrt(sum / buf.length); } catch { return -1; }
  }
  function bocaPorNivel(n) {
    if (n < 0.02) return 'mouth_closed';
    if (n < 0.06) return 'mouth_small';
    if (n < 12 / 100) return 'mouth_mid';
    if (n < 0.2) return 'mouth_o';
    return 'mouth_wide';
  }
  function iniciarBocas(analyser) {
    pararBocas();
    hablando = true;
    root.classList.add('kfm--hablando');
    root.classList.remove('kfm--breathe');
    BOCAS.forEach((b) => precargar(rutaLip(tamano, b)));
    const buf = analyser ? new Uint8Array(analyser.fftSize || 512) : null;
    const paso = () => {
      if (!hablando || destruido) return;
      let boca;
      if (analyser) {
        const n = nivelDesdeAnalyser(analyser, buf);
        boca = n < 0 ? SECUENCIA[seq++ % SECUENCIA.length] : bocaPorNivel(n);
      } else {
        boca = SECUENCIA[seq++ % SECUENCIA.length];
        if (Math.random() < 0.25) boca = BOCAS[Math.floor(Math.random() * BOCAS.length)];
      }
      if (visible) pintar(rutaLip(tamano, boca));
      bocaTimer = setTimeout(paso, reducido ? 160 : 100);
    };
    paso();
  }
  function pararBocas() {
    clearTimeout(bocaTimer);
    if (!hablando) return;
    hablando = false;
    root.classList.remove('kfm--hablando');
    if (!reducido) root.classList.add('kfm--breathe');
    if (!video) pintarEstado();
  }

  function analyserDe(audio) {
    try {
      if (!audio || typeof HTMLMediaElement === 'undefined' || !(audio instanceof HTMLMediaElement)) return null;
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      const mapa = (window.__kfmAudioCtx ||= { ctx: null, fuentes: new WeakMap() });
      mapa.ctx ||= new Ctx();
      let an = mapa.fuentes.get(audio);
      if (!an) {
        const src = mapa.ctx.createMediaElementSource(audio);
        an = mapa.ctx.createAnalyser();
        an.fftSize = 512;
        src.connect(an);
        an.connect(mapa.ctx.destination);
        mapa.fuentes.set(audio, an);
      }
      if (mapa.ctx.state === 'suspended') mapa.ctx.resume().catch(() => {});
      return an;
    } catch { return null; }
  }

  function hablar(audioODuracion, opciones = {}) {
    if (destruido) return;
    if (opciones.interrumpirClip && cancelarClip) { cancelarClip(); cancelarClip = null; }
    limpiarAudio();
    clearTimeout(hablaFin);
    let dur = 0;
    let analyser = opciones.analyser || null;
    if (typeof audioODuracion === 'number') dur = audioODuracion;
    else if (audioODuracion && typeof audioODuracion === 'object') {
      const audio = audioODuracion;
      analyser = analyser || analyserDe(audio);
      const onEnd = () => pararHablar();
      audio.addEventListener('ended', onEnd);
      audio.addEventListener('pause', onEnd);
      audioLimpieza = () => { audio.removeEventListener('ended', onEnd); audio.removeEventListener('pause', onEnd); };
      if (Number.isFinite(audio.duration) && audio.duration > 0) dur = (audio.duration - (audio.currentTime || 0)) * 1000 + 200;
    }
    estadoActual = 'talk';
    root.dataset.estado = 'talk';
    iniciarBocas(analyser);
    if (dur > 0) hablaFin = setTimeout(pararHablar, Math.min(dur, 30000));
  }
  function limpiarAudio() { if (audioLimpieza) { try { audioLimpieza(); } catch {} audioLimpieza = null; } }
  function pararHablar() {
    clearTimeout(hablaFin);
    limpiarAudio();
    if (estadoActual === 'talk') { estadoActual = 'idle'; root.dataset.estado = 'idle'; }
    pararBocas();
  }

  // ——— Clips ———
  function quitarVideo(inmediato) {
    const v = video;
    video = null;
    root.classList.remove('kfm--celebrate', 'kfm--mp4', 'kfm--clip');
    if (!v) return;
    const fin = () => { try { v.pause(); } catch {} v.remove(); };
    if (inmediato || reducido) return fin();
    v.classList.remove('is-on');
    setTimeout(fin, 170);
  }

  function clip(nombre, opciones = {}) {
    return new Promise((resolve) => {
      if (destruido || !CLIPS.includes(nombre)) return resolve(false);
      const despues = opciones.despues ? normalizar(opciones.despues) : null;
      const terminar = (ok) => { if (despues) api.estado(despues); resolve(ok); };
      if (reducido) {
        // Sin clips: still equivalente.
        const eq = { wave: 'wave', celebrate: 'happy', sad: 'sad', talk: 'talk' }[nombre];
        api.estado(eq);
        if (despues) setTimeout(() => api.estado(despues), 1400);
        return resolve(false);
      }
      const fmt = formatoDeClip();
      if (!fmt) return terminar(false);
      const token = ++clipToken;
      quitarVideo(true);
      const v = document.createElement('video');
      v.className = 'kfm-video';
      v.muted = true; v.defaultMuted = true;
      v.playsInline = true;
      v.setAttribute('playsinline', '');
      v.setAttribute('muted', '');
      v.preload = 'auto';
      v.setAttribute('aria-hidden', 'true');
      v.disablePictureInPicture = true;
      v.src = BASE + 'clips/kelffren-' + nombre + '.' + fmt + ((nombre === 'celebrate' || nombre === 'wave') ? '?v=mascota-2' : '');
      video = v;
      if (fmt === 'mp4') root.classList.add('kfm--mp4');
      if (nombre === 'celebrate') root.classList.add('kfm--celebrate');
      let cerrado = false;
      const cerrar = (ok) => {
        if (cerrado) return;
        cerrado = true;
        clearTimeout(tope);
        if (token === clipToken) { quitarVideo(false); setTimeout(() => { if (!video) pintarEstado(); }, 150); }
        terminar(ok);
      };
      const tope = setTimeout(() => cerrar(false), 9000);
      cancelarClip = () => {
        if (cerrado) return;
        cerrado = true;
        clearTimeout(tope);
        if (token === clipToken) quitarVideo(true);
        resolve(false);
      };
      v.addEventListener('ended', () => cerrar(true));
      v.addEventListener('error', () => cerrar(false));
      stage.append(v);
      const arrancar = () => {
        if (token !== clipToken || destruido) return;
        if (opciones.desde) { try { v.currentTime = opciones.desde; } catch {} }
        const p = v.play();
        const mostrar = () => { if (token === clipToken) requestAnimationFrame(() => { v.classList.add('is-on'); root.classList.add('kfm--clip'); }); };
        if (p && p.then) p.then(mostrar).catch(() => cerrar(false)); else mostrar();
      };
      if (v.readyState >= 2) arrancar(); else v.addEventListener('loadeddata', arrancar, { once: true });
    });
  }

  const api = {
    el: root,
    estado(nombre) {
      if (destruido) return api;
      const next = normalizar(nombre);
      if (hablando && next !== 'talk') pararHablar();
      estadoActual = next;
      root.dataset.estado = next;
      if (next === 'talk') { if (!hablando) pintar(rutaStill(tamano, 'talk')); }
      else if (!video || !video.classList.contains('is-on')) pintarEstado();
      precargar(rutaStill(tamano, next));
      return api;
    },
    hablar,
    pararHablar,
    clip,
    detenerClip() {
      if (destruido || !video) return api;
      if (cancelarClip) { cancelarClip(); cancelarClip = null; }
      pintarEstado();
      return api;
    },
    getEstado: () => estadoActual,
    destruir() { destruir(false); },
  };

  function destruir(restaurar) {
    if (destruido) return;
    destruido = true;
    clearTimeout(blinkTimer); clearTimeout(blinkOff); clearTimeout(hablaFin); clearTimeout(bocaTimer);
    limpiarAudio();
    try { io?.disconnect(); ioVis?.disconnect(); } catch {}
    quitarVideo(true);
    if (root.parentElement === host) {
      if (restaurar || respaldo.length) host.replaceChildren(...respaldo);
      else root.remove();
    }
  }

  return api;
}

/**
 * Monta la mascota dentro de host conservando el contenido previo como respaldo.
 * Devuelve la instancia o null si falla.
 */
export function ponerKelffren(host, opts = {}) {
  try {
    if (!host) return null;
    if (host.__kfm && !opts.forzar) return host.__kfm;
    const inst = montarKelffren(host, opts);
    if (inst) host.__kfm = inst;
    return inst;
  } catch { return null; }
}

let moduloFallo = false;
/** Carga perezosa del módulo desde otros archivos; nunca lanza. */
export default montarKelffren;
