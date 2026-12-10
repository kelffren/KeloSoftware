// KeloLingo · companion.mjs
// Kelffren, tu compañero 3D ANIMADO en KeloLingo (ruta destino: site/lingo/companion.mjs).
//
// Pack ALFA (site/assets/kelffren-alfa/, PR #223 + variantes lite): el personaje
// viene SIN fondo, suelto sobre la tarjeta o el héroe verde, sin máscara CSS.
// Clips: idle-loop (6 s, nace en loop sin corte), celebra/piensa/apura/anima
// (4 s; anima por fin también es clip alfa, ya no webp con fondo).
//
// REPRODUCTOR DE UNA SOLA CAPA (fuera el crossfade dual de la era mp4: el idle
// alfa ya es un loop perfecto, no hay salto que esconder):
//   · Chrome/Android (VP9 con alfa real): <video> WebM; idle con loop nativo,
//     la reacción suena UNA vez y al evento `ended` se vuelve al idle.
//   · Safari/iOS (su <video> NO renderiza el alfa de VP9): <img> con el WebP
//     animado lite (videos-lite/, 320px/12fps, loop nativo del archivo); la
//     reacción vuelve al idle con un timer de la duración del clip.
//   · Respaldo final: póster lite con alfa (poster= del video, onerror de la
//     img, y prefers-reduced-motion = póster fijo, sin animación).
// companionHTML() pinta solo el póster (sin src: no descarga ningún clip);
// enhanceCompanions() —lo llama main.mjs tras cada render— elige formato y
// carga SOLO el clip en pantalla: el idle de entrada es la precarga, las
// reacciones se piden bajo demanda y quedan en caché del navegador.
// Los mp4/webp viejos con fondo quedan en el repo sin referenciar.

export const ALFA_BASE = '../assets/kelffren-alfa/';

// scale/dy: compensación de presencia del encuadre alfa (SPEC del pack).
// El personaje ocupa ~93% del alto en idle/piensa/apura/anima y ~71% en
// celebra (viene con más aire). Se escala desde los pies (origin 50% 100%)
// para que la presencia no se encoja frente a los clips viejos; dy baja el
// celebra para que los zapatos queden a la misma altura que en idle en vez
// de flotar (su margen inferior es mayor). Verificado en simulación 390px:
// gorro y zapatos completos en figura 104px, sm 72px y héroe 128px.
export const CLIPS = {
  idle: { file: 'idle-loop', durationMs: 6000, scale: 1.07, dy: 0 },
  celebra: { file: 'celebra', durationMs: 4000, scale: 1.40, dy: 11.7 },
  piensa: { file: 'piensa', durationMs: 4000, scale: 1.07, dy: 0 },
  apura: { file: 'apura', durationMs: 4000, scale: 1.07, dy: 0 },
  anima: { file: 'anima', durationMs: 4000, scale: 1.07, dy: 0 },
};

/** URLs del pack alfa para un clip: WebM máster, WebP lite y póster lite. */
export function clipUrls(name) {
  const { file } = CLIPS[name] || CLIPS.idle;
  return {
    webm: `${ALFA_BASE}videos/kelffren-${file}-alfa.webm`,
    lite: `${ALFA_BASE}videos-lite/kelffren-${file}-alfa.webp`,
    poster: `${ALFA_BASE}videos-lite/kelffren-${file}-poster.webp`,
  };
}
export const POSTER = clipUrls('idle').poster;

/** Safari/iOS: su <video> no compone el canal alfa de VP9 (fondo negro). */
export function isSafariOrIOS(userAgent = '') {
  const ua = String(userAgent);
  return /iP(hone|ad|od)/.test(ua)
    || (/Safari/.test(ua) && !/Chrome|Chromium|CriOS|Edg|OPR/.test(ua));
}

/**
 * Formato que usará este navegador: 'webm' solo con VP9 reproducible y
 * fuera de Safari/iOS; 'lite' (WebP animado en <img>) en el resto;
 * 'poster' fijo si el usuario pide movimiento reducido.
 */
export function alphaFormat({ userAgent = '', canPlayType = null, reducedMotion = false } = {}) {
  if (reducedMotion) return 'poster';
  let vp9 = '';
  try { vp9 = typeof canPlayType === 'function' ? canPlayType('video/webm; codecs="vp9"') : ''; } catch { vp9 = ''; }
  return vp9 && !isSafariOrIOS(userAgent) ? 'webm' : 'lite';
}

// Frases de Kelffren por momento. Cortas, como habla él: directo, cálido, sin rodeos.
export const LINES = {
  welcome: [
    '¡Hola! Soy Kelffren. Hoy hablamos inglés de verdad, el de la calle.',
    'Qué bueno verte. Diez minutos hoy y tu inglés sube de nivel.',
    'Vamos paso a paso. Yo te acompaño en cada lección.',
  ],
  lessonStart: [
    'Escucha primero, repite después. Así se aprende.',
    'Sin pena: equivocarse aquí es parte del plan.',
    'Esta lección es de la vida real. Vamos.',
  ],
  thinking: [
    'Piensa en la escena: ¿dónde estás, con quién hablas?',
    'Léelo en voz alta. Tu oído también aprende.',
    'Despacio, sin prisa. Tú puedes.',
  ],
  correct: [
    '¡Eso es! Así mismo se dice.',
    '¡Bien! Eso fue inglés de verdad.',
    'Perfecto. Guárdalo: lo vas a usar esta semana.',
    '¡Duro! Vas subiendo.',
  ],
  combo: [
    '¡Racha de aciertos! Estás encendido.',
    '¡Tres seguidas! Así se construye un idioma.',
    'Nadie te para hoy. ¡Sigue!',
  ],
  wrong: [
    'Casi. Escucha la respuesta correcta y repítela.',
    'No pasa nada: ese error ya entró a tu repaso.',
    'Tranquilo, así aprende todo el mundo aquí.',
    'Esa palabra vuelve en el repaso. La vas a dominar.',
  ],
  heartsLow: [
    'Te queda un corazón. Respira y vamos con calma.',
    'Si te quedas sin corazones, practica una lección vieja y recuperas uno.',
  ],
  noHearts: [
    'Sin corazones por ahora. Practica una lección completada y vuelves con uno.',
    'Los corazones vuelven solos, uno cada 30 minutos. Tu racha no se pierde.',
  ],
  finish: [
    '¡Lección completa! Esto ya es tuyo.',
    'Lo lograste. Mañana, otro escalón.',
    'Orgulloso de ti. Esto es constancia de verdad.',
  ],
  perfect: [
    '¡Sin un solo fallo! Nivel Bronx desbloqueado.',
    'Perfecta. Esa lección quedó grabada.',
  ],
  review: [
    'Esto es lo que fallaste antes. Ahora sí sale.',
    'El repaso es donde el inglés se queda para siempre.',
  ],
  league: [
    'La liga es semanal: cada XP de hoy cuenta.',
    'Compite contigo primero. La tabla viene sola.',
  ],
  chest: [
    '¡Unidad completa! Abre tu cofre, te lo ganaste.',
    'Cofre desbloqueado: gemas KELO para ti.',
  ],
};

function pick(lines, seedText) {
  let h = 0; const t = String(seedText || '');
  for (let i = 0; i < t.length; i++) h = (Math.imul(h, 31) + t.charCodeAt(i)) >>> 0;
  return lines[h % lines.length];
}

/**
 * Reacción del compañero ante un evento real.
 * event: 'welcome'|'lessonStart'|'thinking'|'correct'|'combo'|'wrong'|'heartsLow'|
 *        'noHearts'|'finish'|'perfect'|'review'|'league'|'chest'
 * Devuelve { clip, line } con clip ∈ CLIPS.
 */
export function reactionFor(event, seed = '') {
  const map = {
    welcome: 'idle', lessonStart: 'piensa', thinking: 'piensa', correct: 'celebra',
    combo: 'celebra', wrong: 'anima', heartsLow: 'apura', noHearts: 'anima',
    finish: 'celebra', perfect: 'celebra', review: 'piensa', league: 'idle', chest: 'celebra',
  };
  const clip = map[event] || 'idle';
  return { clip, line: pick(LINES[event] || LINES.welcome, seed + event) };
}

/**
 * HTML del compañero: escenario retrato COMPLETO (los clips alfa son
 * 480×640, 3:4, y la figura CSS usa ese mismo aspecto con
 * object-fit:contain + overflow visible: gorro y zapatos jamás se
 * recortan) + burbuja de texto. UNA sola capa de medio, sin src: solo se
 * descarga el póster lite hasta que enhanceCompanions() elige formato
 * (WebM o WebP lite) y carga el clip en pantalla. Las variables
 * --klf-scale/--klf-dy llevan la compensación de presencia del clip.
 */
export function companionHTML(reaction, { size = 'md' } = {}) {
  const name = CLIPS[reaction.clip] ? reaction.clip : 'idle';
  const clip = CLIPS[name];
  return `<div class="klf klf-${size}" role="status">
    <div class="klf-figure"><div class="klf-stage" data-klf-stage data-clip="${name}" style="--klf-scale:${clip.scale};--klf-dy:${clip.dy}%">
      <video class="klf-media" data-klf-media poster="${clipUrls(name).poster}"${name === 'idle' ? ' loop' : ''} muted playsinline preload="none" aria-hidden="true"></video>
    </div></div>
    <p class="klf-bubble">${reaction.line}</p>
  </div>`;
}

/**
 * Monta el reproductor alfa en cada escenario dentro de `scope` (main.mjs
 * lo llama tras cada render; `env` permite inyectar navegador/timers en
 * pruebas). Sin DOM utilizable devuelve 0.
 * - idle: loop nativo (WebM loop / WebP animado en bucle), sin crossfade.
 * - reacción: una vez; vuelta al idle por `ended` (WebM) o por timer de
 *   la duración del clip desde que la img carga (WebP lite).
 * - error de WebM → cae al WebP lite; error de la img → póster lite.
 * - reduced-motion: póster fijo. Pausa el video fuera de pantalla
 *   (IntersectionObserver); la img lite no se puede pausar, solo sustituir.
 */
export function enhanceCompanions(scope, env = {}) {
  if (!scope || typeof scope.querySelectorAll !== 'function') return 0;
  const doc = scope.ownerDocument || (typeof document !== 'undefined' ? document : null);
  const win = (doc && doc.defaultView) || (typeof window !== 'undefined' ? window : null);
  if (!doc || !win) return 0;
  const userAgent = env.userAgent ?? (win.navigator && win.navigator.userAgent) ?? '';
  const canPlayType = env.canPlayType ?? (type => {
    try { return doc.createElement('video').canPlayType(type); } catch { return ''; }
  });
  const reducedMotion = env.reducedMotion ?? (typeof win.matchMedia === 'function'
    && win.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const setTimer = env.setTimeout ?? win.setTimeout.bind(win);
  const clearTimer = env.clearTimeout ?? win.clearTimeout.bind(win);
  const Observer = env.IntersectionObserver ?? win.IntersectionObserver;
  const format0 = alphaFormat({ userAgent, canPlayType, reducedMotion });
  let mounted = 0;
  scope.querySelectorAll('[data-klf-stage]').forEach(stage => {
    if (stage.dataset.klfEnhanced) return;
    let media = stage.querySelector('[data-klf-media]');
    if (!media) return;
    stage.dataset.klfEnhanced = '1';
    mounted += 1;
    let format = format0;
    let current = CLIPS[stage.dataset.clip] ? stage.dataset.clip : 'idle';
    let timer = null;
    stage.dataset.klfFormat = format;
    const playSafe = v => { const p = v.play(); if (p && p.catch) p.catch(() => {}); };
    const applyScale = name => {
      if (stage.style && typeof stage.style.setProperty === 'function') {
        stage.style.setProperty('--klf-scale', String(CLIPS[name].scale));
        stage.style.setProperty('--klf-dy', `${CLIPS[name].dy}%`);
      }
    };
    const showImg = src => {
      if (!media || media.tagName !== 'IMG') {
        const img = doc.createElement('img');
        img.className = 'klf-media';
        img.alt = '';
        if (img.setAttribute) { img.setAttribute('aria-hidden', 'true'); img.setAttribute('data-klf-media', ''); }
        if (media && media.parentNode && media.parentNode.replaceChild) media.parentNode.replaceChild(img, media);
        else if (media && media.replaceWith) media.replaceWith(img);
        media = img;
      }
      media.onerror = () => {
        const poster = clipUrls(current).poster;
        if (media.dataset.klfSrc !== poster) {
          media.onerror = null; media.dataset.klfSrc = poster; media.src = poster;
        }
      };
      if (media.dataset.klfSrc !== src) { media.dataset.klfSrc = src; media.src = src; }
      return media;
    };
    const scheduleReturn = () => {
      if (timer !== null) clearTimer(timer);
      timer = current === 'idle' ? null
        : setTimer(() => { timer = null; setClip('idle'); }, CLIPS[current].durationMs);
    };
    function setClip(name) {
      current = name;
      stage.dataset.clip = name;
      applyScale(name);
      if (timer !== null) { clearTimer(timer); timer = null; }
      const urls = clipUrls(name);
      if (format === 'poster') { showImg(urls.poster); return; }
      if (format === 'webm' && media && media.tagName === 'VIDEO') {
        media.poster = urls.poster;
        media.loop = name === 'idle';
        media.muted = true;
        media.playsInline = true;
        media.preload = 'auto'; // solo el clip en pantalla; nada más se precarga
        if (media.dataset.klfSrc !== urls.webm) { media.dataset.klfSrc = urls.webm; media.src = urls.webm; }
        playSafe(media);
        return;
      }
      const img = showImg(urls.lite);
      // La reacción lite vuelve al idle tras su duración, contada desde
      // que la img termina de cargar (si ya estaba en caché, desde ya).
      if (name !== 'idle') {
        if (img.complete) scheduleReturn();
        else if (img.addEventListener) img.addEventListener('load', scheduleReturn, { once: true });
        else scheduleReturn();
      }
    }
    if (media.tagName === 'VIDEO') {
      media.addEventListener('ended', () => { if (current !== 'idle') setClip('idle'); });
      media.addEventListener('error', () => {
        if (format !== 'webm') return;
        format = 'lite'; // WebM falló: mismo clip en WebP lite, luego póster
        stage.dataset.klfFormat = 'lite';
        setClip(current);
      });
    }
    if (typeof Observer === 'function') {
      const io = new Observer(entries => {
        if (stage.isConnected === false) { io.disconnect(); return; } // pantalla ya sustituida
        entries.forEach(e => {
          if (!media || media.tagName !== 'VIDEO') return;
          if (e.isIntersecting) { if (!doc.hidden && format === 'webm') playSafe(media); }
          else { try { media.pause(); } catch {} }
        });
      }, { threshold: 0.05 });
      io.observe(stage);
    }
    setClip(current);
  });
  return mounted;
}
