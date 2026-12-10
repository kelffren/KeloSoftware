// KeloLingo · companion.mjs
// Kelffren, tu compañero 3D ANIMADO en KeloLingo (ruta destino: site/lingo/companion.mjs).
//
// Usa los clips reales ya publicados en el repo (site/assets/, PR #195):
//   idle/celebra/piensa/apura en .mp4 y anima en .webp animado, con kelffren-3d.webp
//   como póster/respaldo. La máquina de reacciones responde a EVENTOS REALES de la
//   lección (acierto, fallo, racha, poco tiempo de corazones, fin de lección),
//   igual que en Word Rush y Time Rush. Textos 100% originales KELO, cortos, en tú.
//
// POSE EN REPOSO SIN CORTES (arreglo 2026-12-10, pedido del fundador tras probar
// en su iPhone): el `loop` nativo de <video> reiniciaba el clip idle de 4 s con
// un salto seco visible. Ahora el reposo es un LOOP PERFECTO estilo Muse:
//   · Doble capa con crossfade: dos <video> apilados; cuando el activo llega a
//     0.45 s del final, el otro arranca desde 0 y la opacidad se cruza entre
//     ambos (LOOP.fadeSeconds), así el salto fin→inicio queda invisible.
//   · Las reacciones (celebra/piensa/apura) suenan UNA vez y al terminar se
//     cruza de vuelta al idle, que sigue en ping-pong infinito.
//   · Respiración CSS continua sobre el escenario (klf-breathe, 3.2 s
//     ease-in-out alternate): el personaje nunca queda congelado, ni siquiera
//     en el instante del crossfade.
// El montaje del loop vive en enhanceCompanions() y lo llama main.mjs tras
// cada render. El webp `anima` ya es animado en bucle por sí mismo.

export const CLIPS = {
  idle: { kind: 'video', src: '../assets/kelffren-idle.mp4' },
  celebra: { kind: 'video', src: '../assets/kelffren-celebra.mp4' },
  piensa: { kind: 'video', src: '../assets/kelffren-piensa.mp4' },
  apura: { kind: 'video', src: '../assets/kelffren-apura.mp4' },
  anima: { kind: 'image', src: '../assets/kelffren-anima.webp' },
};
export const POSTER = '../assets/kelffren-3d.webp';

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

/** Constantes del loop perfecto de la pose en reposo. */
export const LOOP = { fadeSeconds: 0.45, breatheSeconds: 3.2 };

/** La otra capa del crossfade (0↔1). */
export function otherLayer(i) { return i === 0 ? 1 : 0; }

/**
 * ¿Toca cruzar al otro <video>? Verdadero cuando al clip activo le queda
 * `fadeSeconds` o menos: el cruce de opacidad dura justo ese margen y el
 * salto fin→inicio nunca se ve.
 */
export function shouldCrossfade(currentTime, duration, fadeSeconds = LOOP.fadeSeconds) {
  return Number.isFinite(duration) && duration > fadeSeconds
    && Number.isFinite(currentTime) && currentTime >= duration - fadeSeconds;
}

/**
 * HTML del compañero: escenario retrato COMPLETO (sin máscara circular: los
 * clips son 480×640, 3:4, y la figura CSS usa ese mismo aspecto con
 * object-fit:contain, así la cabeza jamás se recorta) + burbuja de texto.
 * Los clips de video se pintan en DOBLE CAPA lista para el crossfade de
 * enhanceCompanions(): la capa A lleva el clip del momento y la B el idle,
 * al que siempre se vuelve.
 */
export function companionHTML(reaction, { size = 'md' } = {}) {
  const clip = CLIPS[reaction.clip] || CLIPS.idle;
  const media = clip.kind === 'video'
    ? `<div class="klf-stage" data-klf-stage data-clip="${reaction.clip}" data-clip-src="${clip.src}" data-idle-src="${CLIPS.idle.src}">
      <video class="klf-media klf-layer is-on" src="${clip.src}" poster="${POSTER}" autoplay muted playsinline preload="auto" aria-hidden="true"></video>
      <video class="klf-media klf-layer" src="${CLIPS.idle.src}" muted playsinline preload="auto" aria-hidden="true"></video>
    </div>`
    : `<div class="klf-stage" data-klf-stage data-clip="${reaction.clip}"><img class="klf-media klf-media-img" src="${clip.src}" alt="" aria-hidden="true"></div>`;
  return `<div class="klf klf-${size}" role="status">
    <div class="klf-figure">${media}</div>
    <p class="klf-bubble">${reaction.line}</p>
  </div>`;
}

/**
 * Monta el LOOP PERFECTO en cada escenario de video dentro de `scope`
 * (main.mjs lo llama tras cada render). Sin DOM utilizable devuelve 0.
 * - Modo loop (idle): ping-pong con crossfade entre las dos capas.
 * - Modo once (reacción): suena una vez; al terminar cruza al idle y sigue.
 * - Pausa el video activo cuando el escenario sale de pantalla
 *   (IntersectionObserver) y respeta prefers-reduced-motion (no reproduce).
 */
export function enhanceCompanions(scope) {
  if (!scope || typeof scope.querySelectorAll !== 'function') return 0;
  const doc = scope.ownerDocument || (typeof document !== 'undefined' ? document : null);
  const win = doc && doc.defaultView;
  if (!doc || !win) return 0;
  const reduce = typeof win.matchMedia === 'function'
    && win.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let mounted = 0;
  scope.querySelectorAll('[data-klf-stage]').forEach(stage => {
    if (stage.dataset.klfEnhanced) return;
    const layers = [...stage.querySelectorAll('video.klf-layer')];
    if (layers.length < 2) return; // webp animado: ya es bucle por sí mismo
    stage.dataset.klfEnhanced = '1';
    mounted += 1;
    if (reduce) {
      layers.forEach(v => { v.removeAttribute('autoplay'); try { v.pause(); } catch {} });
      return;
    }
    const idleSrc = stage.dataset.idleSrc;
    const layerSrc = [stage.dataset.clipSrc, idleSrc];
    let active = 0;
    let mode = stage.dataset.clip === 'idle' ? 'loop' : 'once';
    let switching = false;
    const playSafe = v => { const p = v.play(); if (p && p.catch) p.catch(() => {}); };
    const startLayer = (i, src) => {
      const v = layers[i];
      if (src && layerSrc[i] !== src) { v.src = src; layerSrc[i] = src; }
      try { v.currentTime = 0; } catch {}
      playSafe(v);
    };
    const crossfadeTo = (next, src) => {
      if (switching || next === active) return;
      switching = true;
      startLayer(next, src);
      layers[next].classList.add('is-on');
      layers[active].classList.remove('is-on');
      const prev = active;
      active = next;
      win.setTimeout(() => { try { layers[prev].pause(); } catch {} switching = false; }, LOOP.fadeSeconds * 1000 + 60);
    };
    layers.forEach((v, i) => {
      v.addEventListener('timeupdate', () => {
        if (i !== active || switching || mode !== 'loop') return;
        if (shouldCrossfade(v.currentTime, v.duration)) crossfadeTo(otherLayer(active), idleSrc);
      });
      v.addEventListener('ended', () => {
        if (i !== active || switching) return;
        // La reacción termina → vuelta al idle; en loop es el respaldo por
        // si el timeupdate final no llegó (pestaña en segundo plano).
        mode = 'loop';
        crossfadeTo(otherLayer(active), idleSrc);
      });
    });
    if (typeof win.IntersectionObserver === 'function') {
      const io = new win.IntersectionObserver(entries => {
        entries.forEach(e => {
          if (e.isIntersecting) { if (!doc.hidden) playSafe(layers[active]); }
          else { try { layers[active].pause(); } catch {} }
        });
      }, { threshold: 0.05 });
      io.observe(stage);
    }
    playSafe(layers[0]);
  });
  return mounted;
}
