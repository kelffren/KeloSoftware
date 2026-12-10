// KELO · Kelffren animado — el personaje 3D del fundador VIVO en los juegos.
// ============================================================================
// Qué es: la máquina de reacciones Y PRESENCIA de Kelffren. El personaje no
// es una foto con saltitos CSS: son clips y pósters animados generados desde
// sus expresiones oficiales, que cambian según lo que hace el participante,
// por EVENTOS REALES del juego. Word Rush trae su copia en línea (su HTML es
// autónomo); este módulo es la versión reutilizable y la usa Time Rush.
//
// CATÁLOGO: 25 estados. Con clip del PACK ALFA (sin fondo, alfa real) en
// site/assets/kelffren-alfa/: idle (clip idle-loop), piensa, celebra,
// apura, anima, triste, campeon, baile. Reproductor: WebM VP9 con alfa en
// Chrome/Android; en Safari/iOS (no renderiza el alfa en <video>) WebP
// animado lite como <img>; póster lite de respaldo y en reduced-motion.
// Solo expresión fija lite (con balanceo leve): sorprendido, escucha,
//   orgulloso, guino, risa, concentrado, asentir, saludo, senala, pulgar,
//   preocupado, bostezo, determinado, corazon, fuego, cansado, explica.
//
// POOLS por evento (rotación sin repetir el mismo estado dos veces seguidas
// dentro del pool): el juego dispara EVENTOS (correct, wrong, question…) y
// el cerebro elige el estado del pool que menos se ha usado. Reglas duras
// del fundador: el PRIMER fallo de la sesión siempre es «triste» (le duele,
// breve ~1,6 s, y luego anima); jamás burla ni lástima.
//
// MODO COMPAÑERO: Kelffren está en TODAS las pantallas, saluda con memoria
// (kfGreeting: primera vez / mismo día / días fuera / hora / progreso),
// comenta el resultado con lo que pasó DE VERDAD (kfResultComment: aciertos,
// mejor racha, fallos del principio, remontada), acompaña mientras piensas
// (evento 'slow' → pool espera) y si nadie toca nada en partida ~20 s,
// bosteza y vuelve a idle. Las burbujas nunca tapan la palabra ni opciones.
//
// Cómo se usa (60 segundos):
//   import { mountKelffren, kelffrenEvent, kelffrenSay, kelffrenPreload } from './kelffren.mjs';
//   mountKelffren(el);                                  // cada montaje refleja el mismo estado
//   mountKelffren(elEnd, { lineEl, sticky: true });     // burbuja persistente (portada/final)
//   kelffrenEvent('question', { combo: 0 });            // → pool pregunta
//   kelffrenEvent('correct', { fast: true });           // → pool combo · sin fast → pool acierto
//   kelffrenEvent('wrong');                             // → triste la 1ª vez; luego rota
//   kelffrenSay('Mañana seguimos…');                    // comentario en montajes sticky
//   // tras la primera interacción: kelffrenPreload() baja los clips núcleo;
//   // el resto se calienta por pool bajo demanda (kelffrenWarm).
//
// Garantías: si el medio no puede reproducirse (autoplay bloqueado, ahorro
// de datos), queda el póster lite fijo y el juego sigue perfecto. Los clips
// se pausan fuera de pantalla (IntersectionObserver) y con la pestaña
// oculta (el WebP animado se cambia por su póster): no queman batería. Sin
// sonido (los clips van mudos; el audio del juego es otro motor). La escala
// por estado compensa el aire del encuadre alfa: presencia intacta, gorro y
// zapatos completos (el contenedor no recorta).
// Prueba: node --test tests/kelffren-reacciones.test.mjs

/** Base compartida desde site/academy/time-rush/ hasta site/assets/.
 *  OJO: pvp-kelffren.mjs importa KF_BASE para sus luchadores
 *  (KF_BASE + 'fighters/'): NO debe apuntar al pack alfa o el PvP 404. */
export const KF_BASE = '../../assets/';
/** Base del pack alfa del compañero (clips y expresiones sin fondo). */
export const KF_ALFA_BASE = KF_BASE + 'kelffren-alfa/';

/**
 * Mapa estado → clip del pack alfa. `clip: null` = expresión fija lite.
 * scale/y compensan el aire del encuadre alfa (transform-origin 50% 100%,
 * en los zapatos): la presencia no se encoge y gorro/zapatos quedan
 * completos; celebra/campeon traen más aire y `y` los apoya en el suelo.
 */
export const KF_STATES = {
  idle:        { clip: 'idle-loop', scale: 1.07, y: 0 },
  piensa:      { clip: 'piensa',    scale: 1.07, y: 0 },
  celebra:     { clip: 'celebra',   scale: 1.40, y: 11.7 },
  apura:       { clip: 'apura',     scale: 1.07, y: 0 },
  anima:       { clip: 'anima',     scale: 1.07, y: 0 },
  triste:      { clip: 'triste',    scale: 1.07, y: 0 },
  campeon:     { clip: 'campeon',   scale: 1.28, y: 0.9 },
  baile:       { clip: 'baile',     scale: 1.05, y: 0 },
  sorprendido: { clip: null }, escucha: { clip: null }, orgulloso: { clip: null },
  guino: { clip: null }, risa: { clip: null }, concentrado: { clip: null },
  asentir: { clip: null }, saludo: { clip: null }, senala: { clip: null },
  pulgar: { clip: null }, preocupado: { clip: null }, bostezo: { clip: null },
  determinado: { clip: null }, corazon: { clip: null }, fuego: { clip: null },
  cansado: { clip: null }, explica: { clip: null },
};

/** Burbujas cortas en español por estado (3–4 por estado); rotan sin repetir. */
export const KF_LINES = {
  idle: [],
  celebra: ['¡Eso es!', '¡Vamos! ¡Así se hace!', '¡Imparable!', '¡Esa es la actitud!'],
  pulgar: ['Bien. Así, tranquilo.', 'Eso. Paso a paso.', 'Bien hecho.'],
  asentir: ['Exacto, así es.', 'Ajá. Lo tienes.', 'Eso mismo.'],
  risa: ['¡Ja! ¡Qué rápido!', '¡Me encanta cuando pasa eso!', '¡Volaste!'],
  fuego: ['¡Estás en fuego!', '¡Nadie te sigue el paso!', '¡A romperla!'],
  anima: ['¡Casi! Tú puedes.', 'La próxima es tuya.', 'Sin miedo: otra vez.', 'Eso se aprende intentando.'],
  triste: ['Ay… esa dolió.', 'Uf. La tenías cerca.', 'Me dolió también. Seguimos.'],
  determinado: ['Otra vez. Vamos de nuevo.', 'De pie. Una más.', 'Esto no nos para.'],
  preocupado: ['Respira… todavía hay tiempo.', 'Calma, mírala otra vez.', 'No pasa nada, seguimos.'],
  piensa: ['Escucha bien…', 'Piensa… tú sabes.', 'Con calma, mírala bien.'],
  senala: ['Mira esta…', 'Fíjate en esta palabra.', 'Esta es de las buenas.'],
  concentrado: ['Modo serio. Tú puedes.', 'Enfocado. Vamos.', 'Esta se gana con cabeza fría.'],
  escucha: ['Escucha bien…', 'Oído atento: suena así.', 'Escúchala otra vez si quieres.'],
  sorprendido: ['¡Oh! ¡Palabra nueva!', '¡Mira lo que llegó!', '¡Esta no la tenías!'],
  apura: ['¡Rápido, tú sabes!', '¡El reloj no espera!', '¡Ahora, confía!'],
  campeon: ['¡CAMPEÓN!', '¡El trofeo es tuyo!', '¡Lo hiciste!'],
  baile: ['¡A celebrar bailando!', '¡Se ganó y se baila!', '¡Qué cierre!'],
  corazon: ['Estoy orgulloso de ti.', 'Esto lo hiciste tú.', 'Gracias por no rendirte.'],
  orgulloso: ['¡Mírate! Ya eres otro.', 'Eso es nivel.', 'Orgullo total.'],
  saludo: ['¡Hola! Aquí estoy.', '¡Llegaste! Vamos.', '¡Qué bueno verte!'],
  guino: ['Tómate tu tiempo.', 'Escúchala otra vez si quieres.', 'Sin prisa: respira y mira.'],
  explica: ['Mírala por partes.', 'La frase te da la pista.', 'Fíjate en cómo suena.'],
  bostezo: ['¿Seguimos? Aquí estoy.', 'Un bostezo y seguimos.', 'Cuando quieras, retomamos.'],
  cansado: ['Uf, buena pelea.', 'Descansamos y seguimos.', 'Lo dimos todo hoy.'],
};

/**
 * Pools por momento del juego. El primer elemento es la elección de la
 * primera vez (compatibilidad con la conducta clásica: el primer acierto
 * celebra, la primera pregunta piensa, la primera victoria es campeón).
 */
export const KF_POOLS = {
  acierto:   ['celebra', 'pulgar', 'asentir'],
  combo:     ['risa', 'fuego', 'celebra'],
  fallo:     ['triste', 'anima', 'determinado'],
  fallo2:    ['triste', 'preocupado'],
  timeout:   ['preocupado', 'triste'],
  pregunta:  ['piensa', 'senala', 'concentrado'],
  escucha:   ['escucha', 'piensa'],
  nueva:     ['sorprendido', 'concentrado'],
  jefe:      ['concentrado', 'fuego'],
  victoria:  ['campeon', 'baile'],
  logro:     ['corazon', 'orgulloso', 'campeon'],
  derrota:   ['triste', 'cansado'],
  entrada:   ['saludo', 'idle'],
  espera:    ['guino', 'explica'],
  mitadBien: ['orgulloso', 'fuego'],
  mitadMal:  ['preocupado', 'anima'],
  frase:     ['explica', 'senala'],
  racha:     ['orgulloso', 'fuego'],
  mapa:      ['senala', 'saludo'],
};

/** Estados «de pregunta» que se relajan a idle cuando su momento pasa. */
const KF_QUESTION_STATES = ['piensa', 'senala', 'concentrado', 'escucha', 'sorprendido'];

/**
 * Selector de pools puro: elige el miembro menos usado del pool (rotación
 * real: con pool de ≥2, dos elecciones seguidas del mismo pool nunca caen
 * en el mismo estado). `used` registra el uso global por estado.
 */
export function createPoolPicker() {
  const used = {};
  let tick = 0;
  return {
    pick(poolName) {
      const pool = KF_POOLS[poolName] || ['idle'];
      let best = pool[0], bestAt = Infinity;
      for (const st of pool) { const at = used[st] || 0; if (at < bestAt) { bestAt = at; best = st; } }
      used[best] = ++tick;
      return best;
    },
    mark(state) { used[state] = ++tick; },
  };
}

/**
 * Saludo con memoria (puro): ctx = { first, daysAway, hour, mastered, best }.
 * daysAway: días enteros desde la última visita (0 = hoy mismo).
 */
export function kfGreeting(ctx = {}) {
  const tod = ctx.hour < 12 ? 'Buenos días' : ctx.hour < 19 ? 'Buenas tardes' : 'Buenas noches';
  if (ctx.first) return '¡Hola! Soy Kelffren. Vamos juntos, paso a paso.';
  if ((ctx.daysAway || 0) >= 1) return '¡Volviste! Te estaba esperando.';
  let s = tod + '. Seguimos, ¿eh?';
  if (ctx.mastered) s += ' Ya llevas ' + ctx.mastered + (ctx.mastered === 1 ? ' palabra.' : ' palabras.');
  else if (ctx.best) s += ' Tu récord: ' + ctx.best + '. A romperlo.';
  return s;
}

/**
 * Comentario de resultado construido con datos REALES de la partida (puro):
 * st = { ok, bad, best (mejor racha), earlyBad (fallos en la 1ª mitad),
 * lateRun (racha con la que cerró), early (true si la sesión se cortó) }.
 */
export function kfResultComment(st = {}) {
  const ok = st.ok || 0, bad = st.bad || 0, best = st.best || 0;
  if (st.earlyBad > 0 && st.lateRun >= 3)
    return 'Fallaste ' + st.earlyBad + (st.earlyBad === 1 ? ' vez' : ' veces') + ' al principio pero cerraste con racha de ' + st.lateRun + '. Así se hace.';
  if (best >= 4) return 'Tu mejor racha: ' + best + ' seguidas. Eso ya es hablar inglés.';
  if (st.early) return 'Hoy no cayó, pero sumaste ' + ok + (ok === 1 ? ' acierto' : ' aciertos') + '. La próxima es tuya.';
  if (bad === 0 && ok > 0) return '¡Sin un solo fallo! ' + ok + (ok === 1 ? ' acierto' : ' aciertos') + ' limpio' + (ok === 1 ? '' : 's') + '.';
  return 'Aciertos: ' + ok + ' de ' + (ok + bad) + '. Cada ronda te deja más cerca.';
}

/**
 * ¿Puede este navegador reproducir el WebM con alfa? Solo si canPlayType
 * acepta VP9 Y no es Safari/iOS (Safari no renderiza el alfa en <video>:
 * allí va el WebP animado lite). Función pura, testeable.
 */
export function kfUseWebm(ua, canPlay) {
  const u = ua || '';
  const safari = /iP(hone|ad|od)/.test(u) || (/Safari/.test(u) && !/Chrome|Chromium|CriOS|Edg|OPR/.test(u));
  return !safari && !!canPlay;
}

let webmCache = null;
function kfEnv() { // entorno real del navegador (en Node: sin WebM)
  if (webmCache === null) {
    let canPlay = '';
    try {
      const v = document.createElement('video');
      canPlay = v.canPlayType ? v.canPlayType('video/webm; codecs="vp9"') : '';
    } catch (e) { /* sin DOM: queda el formato lite */ }
    webmCache = kfUseWebm((typeof navigator !== 'undefined' && navigator.userAgent) || '', canPlay);
  }
  let reduced = false;
  try { reduced = !!matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { /* noop */ }
  return { webm: webmCache, reduced };
}

/**
 * Resuelve el asset de un estado según el navegador:
 * { kind:'video'|'anim'|'poster'|'image', src, poster, scale, y }.
 * video = WebM alfa (Chrome/Android) · anim = WebP animado lite como <img>
 * (Safari/iOS) · poster = póster lite fijo (reduced-motion) · image =
 * expresión fija lite. `opts` { webm, reduced } inyectable para tests.
 */
export function kfAsset(state, base = KF_ALFA_BASE, opts) {
  const s = KF_STATES[state] || KF_STATES.idle;
  const env = opts || kfEnv();
  if (!s.clip) return {
    kind: 'image', src: base + 'expresiones-lite/kelffren-' + state + '.webp',
    poster: base + 'videos-lite/kelffren-idle-loop-poster.webp', scale: 1, y: 3,
  };
  const poster = base + 'videos-lite/kelffren-' + s.clip + '-poster.webp';
  if (env.reduced) return { kind: 'poster', src: poster, poster, scale: s.scale, y: s.y };
  if (env.webm) return { kind: 'video', src: base + 'videos/kelffren-' + s.clip + '-alfa.webm', poster, scale: s.scale, y: s.y };
  return { kind: 'anim', src: base + 'videos-lite/kelffren-' + s.clip + '-alfa.webp', poster, scale: s.scale, y: s.y };
}

/**
 * Cerebro puro de reacciones: event(nombre, ctx) → { state, line }.
 * No toca el DOM ni temporizadores (los TTL viven en la capa DOM); por eso
 * se puede probar en Node sin navegador.
 * Eventos clásicos: question, correct, wrong, timeout, lowtime, win, lose,
 * idle, clip-ended. Eventos de pool: listen, new, boss, logro, mid, slow,
 * enter, frase, racha, mapa.
 */
export function createKelffrenBrain() {
  let state = 'idle';
  let failStreak = 0, firstFailDone = false;
  const picker = createPoolPicker();
  const counters = {};
  const lineFor = st => {
    const lines = KF_LINES[st] || [];
    if (!lines.length) return '';
    counters[st] = (counters[st] || 0) + 1;
    return lines[(counters[st] - 1) % lines.length];
  };
  const go = st => { state = st; picker.mark(st); return { state, line: lineFor(state) }; };
  const goPool = pool => go(picker.pick(pool));
  return {
    get state() { return state; },
    /** Fija el estado sin aplicar reglas de evento (lo usa la capa DOM). */
    set(s) { if (KF_STATES[s]) { state = s; picker.mark(s); } return state; },
    event(name, ctx = {}) {
      switch (name) {
        case 'question': // pregunta nueva; con combo ≥3 se mantiene celebrando (clásico)
          if ((ctx.combo || 0) >= 3) return go('celebra');
          return goPool('pregunta');
        case 'correct': // acierto: rápido o en combo → pool combo; normal → pool acierto
          failStreak = 0;
          return (ctx.fast || (ctx.combo || 0) >= 3) ? goPool('combo') : goPool('acierto');
        case 'wrong': // FALLO: la 1ª vez de la sesión siempre triste; 2+ seguidos → fallo2
          failStreak++;
          if (!firstFailDone) { firstFailDone = true; return go('triste'); }
          return goPool(failStreak >= 2 ? 'fallo2' : 'fallo');
        case 'timeout': failStreak++; return goPool('timeout'); // se acabó el tiempo de la tarjeta
        case 'lowtime': // solo apura desde estados tranquilos: no pisa celebraciones ni ánimos
          if (KF_QUESTION_STATES.includes(state) || state === 'idle' || state === 'guino' || state === 'explica') state = 'apura';
          return { state, line: lineFor(state) };
        case 'win': return goPool('victoria');
        case 'lose': return goPool('derrota');
        case 'listen': return goPool('escucha');
        case 'new': return goPool('nueva');
        case 'boss': return goPool('jefe');
        case 'logro': return goPool('logro');
        case 'mid': return goPool(ctx.well === false ? 'mitadMal' : 'mitadBien');
        case 'slow': return goPool('espera'); // tardas en responder: compañía, cero presión
        case 'enter': return goPool('entrada');
        case 'frase': return goPool('frase');
        case 'racha': return goPool('racha');
        case 'mapa': return goPool('mapa');
        case 'idle': return go('idle');
        case 'clip-ended': // el momento de pregunta pasó y nadie respondió: a respirar
          if (KF_QUESTION_STATES.includes(state)) state = 'idle';
          return { state, line: '' };
        default: return { state, line: lineFor(state) };
      }
    },
  };
}

// ---------------------------------------------------------------------------
// Capa DOM: montajes que reflejan el estado del cerebro compartido.
// ---------------------------------------------------------------------------
const brain = createKelffrenBrain();
const mounts = new Set();
let relaxTimer = 0, tristeTimer = 0;
let io = null;
let lastActivity = Date.now(), companionOn = false, idleWatchStarted = false;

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
  m.video = null; m.anim = null;
  const putScale = el => { el.style.setProperty('--kf-s', a.scale); el.style.setProperty('--kf-y', a.y + '%'); };
  if (a.kind === 'video') {
    const v = document.createElement('video');
    v.className = 'kf-media'; putScale(v);
    v.src = a.src; v.poster = a.poster;
    v.muted = true; v.loop = true; v.autoplay = true; v.playsInline = true;
    v.setAttribute('playsinline', ''); v.setAttribute('disablepictureinpicture', '');
    v.preload = 'auto'; v.setAttribute('aria-hidden', 'true');
    m.el.append(v); m.video = v;
    const p = v.play && v.play(); if (p && p.catch) p.catch(() => {}); // si el autoplay se bloquea, queda el póster
    const obs = sharedIO(); if (obs) obs.observe(v);
  } else { // anim (WebP lite Safari), poster (reduced-motion) o expresión fija
    const img = document.createElement('img');
    img.className = 'kf-media' + (a.kind === 'image' ? ' kf-still' : '');
    img.src = a.src; img.alt = ''; img.decoding = 'async'; putScale(img);
    img.onerror = () => { img.onerror = null; img.src = a.poster; }; // respaldo final: póster lite
    if (a.kind === 'anim') m.anim = { img, src: a.src, poster: a.poster };
    m.el.append(img);
  }
  if (m.lineEl && !m.sticky) { // burbuja breve junto al personaje (en partida)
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
 * estado: portada, compañero de partida y pantalla final se mueven a la vez,
 * así Kelffren «camina» con el jugador entre pantallas sin reiniciarse.
 * Con { sticky:true } su burbuja no se auto-oculta: la escribe kelffrenSay.
 * Devuelve un controlador { set, state, unmount }.
 */
export function mountKelffren(el, { base = KF_ALFA_BASE, lineEl = null, sticky = false } = {}) {
  if (!el) return null;
  const m = { el, base, lineEl, sticky, lineIdx: 0, lineT: 0, video: null, anim: null };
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
  lastActivity = Date.now();
  clearTimeout(relaxTimer); clearTimeout(tristeTimer);
  for (const m of mounts) renderMount(m, state);
  if (KF_QUESTION_STATES.includes(state)) { // el clip/momento dura ~4 s: si nadie responde, vuelve a respirar
    relaxTimer = setTimeout(() => { const r = brain.event('clip-ended'); if (r.state !== state) applyState(r.state); }, 4200);
  }
  if (state === 'triste') { // tristeza suave y BREVE (~1,6 s): le duele, y enseguida anima
    tristeTimer = setTimeout(() => { if (brain.state === 'triste') { brain.set('anima'); applyState('anima'); } }, 1600);
  }
}

/**
 * Dispara un evento real del juego y aplica el estado resultante en todos
 * los montajes. Devuelve { state, line } por si el juego quiere la burbuja.
 */
export function kelffrenEvent(name, ctx = {}) {
  const r = brain.event(name, ctx);
  applyState(r.state);
  warmForEvent(name);
  return r;
}

/**
 * Comentario del compañero en los montajes con burbuja persistente
 * (portada y resultado): texto construido por el juego con datos reales.
 * Si se pasa un estado, también lo aplica.
 */
export function kelffrenSay(text, state) {
  if (state && KF_STATES[state]) kelffrenSet(state);
  for (const m of mounts) {
    if (!m.lineEl || !m.sticky) continue;
    m.lineEl.textContent = text; m.lineEl.hidden = !text;
  }
}

/** Estado lógico actual del personaje. */
export function kelffrenState() { return brain.state; }

/**
 * Modo Compañero en partida: si pasan ~20 s sin ningún evento del juego,
 * Kelffren bosteza una vez y a los ~4 s vuelve a respirar (idle).
 */
export function kelffrenCompanion(on) {
  companionOn = !!on; lastActivity = Date.now();
  if (!companionOn || idleWatchStarted || typeof setInterval === 'undefined') return;
  idleWatchStarted = true;
  setInterval(() => {
    if (!companionOn) return;
    const idleMs = Date.now() - lastActivity;
    if (idleMs > 20000 && brain.state !== 'bostezo' && brain.state === 'idle') applyState(brain.set('bostezo'));
    else if (idleMs > 24000 && brain.state === 'bostezo') applyState(brain.set('idle'));
  }, 2000);
}

// Precarga perezosa por pools: al inicio solo baja el clip del estado actual.
// Tras la primera interacción, kelffrenPreload() baja los clips NÚCLEO
// (piensa/celebra/apura/anima); el resto se calienta cuando su pool se acerca
// (kelffrenWarm) y queda cacheado. Los pósters (ligeros) se piden al montar.
const warmed = new Set();
function warmAsset(state, base) {
  if (!KF_STATES[state] || warmed.has(state)) return; warmed.add(state);
  const a = kfAsset(state, base); // calienta SOLO el formato de este navegador
  if (a.kind === 'video') {
    const l = document.createElement('link');
    l.rel = 'preload'; l.as = 'video'; l.href = a.src;
    document.head.append(l);
    const img = new Image(); img.src = a.poster;
  } else {
    const img = new Image(); img.src = a.src;
  }
}
/** Calienta (precarga) los assets de unos estados o pools, sin mostrar nada. */
export function kelffrenWarm(names, base = KF_ALFA_BASE) {
  if (typeof document === 'undefined') return;
  for (const n of names || []) {
    if (KF_POOLS[n]) for (const st of KF_POOLS[n]) warmAsset(st, base);
    else warmAsset(n, base);
  }
}
const WARM_ON_EVENT = { question: ['fallo', 'timeout'], correct: ['victoria', 'logro'], boss: ['victoria'] };
function warmForEvent(name) {
  const pools = WARM_ON_EVENT[name];
  if (pools) kelffrenWarm(pools);
}

let preloaded = false;
export function kelffrenPreload(base = KF_ALFA_BASE) {
  if (preloaded || typeof document === 'undefined') return; preloaded = true;
  for (const st of ['piensa', 'celebra', 'apura', 'anima']) warmAsset(st, base);
}

// Con la pestaña oculta, ningún clip sigue quemando batería (el WebP
// animado de Safari se cambia por su póster y vuelve al regresar).
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    for (const m of mounts) {
      if (m.video) {
        if (document.hidden) m.video.pause();
        else { const p = m.video.play && m.video.play(); if (p && p.catch) p.catch(() => {}); }
      }
      if (m.anim) m.anim.img.src = document.hidden ? m.anim.poster : m.anim.src;
    }
  });
}
