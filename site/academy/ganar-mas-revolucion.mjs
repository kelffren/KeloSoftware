// «Inglés para Ganar Más» — REVOLUCIÓN: la lección como cine vertical (orden del fundador
// 2026-12-27, tras aprobar la muestra «KELO Revolución»: «dale ejecuta»).
// Qué es: el día completo (las 5 frases de ganar-mas-days.mjs) vivido a pantalla completa,
// sin tarjetas ni cabeceras de web: la escena ocupa el teléfono entero (100dvh, sin scroll)
// y la interfaz flota encima solo cuando toca. Flujo por frase, el aprobado por el fundador:
//   1 PRESENTA — Kelffren a pantalla entera presenta la frase; al tocar «Escuchar» suena la
//      voz del curso y la frase se enciende palabra por palabra, con su traducción debajo.
//   2 SITUACIÓN — la escena del día (thumb-dia-N) a pantalla entera con zoom lento; la frase
//      suena otra vez dentro de la situación. Botón: «Te toca a ti».
//   3 ELIGE — la escena se congela y oscurece: «¿Qué dices tú?» con 3 opciones grandes (la
//      frase buena + 2 frases hermanas del mismo día). Fallar sacude, marca en rojo suave,
//      corrige en una línea y deja reintentar; acertar enciende el dorado y sigue.
//   4 CIERRE — «Día completado» con las 5 frases ganadas (tocables para oírlas) y el guardado
//      de progreso de siempre.
// Entradas: mountRevolucion(box, { day, storage, onExit, onDone, onNext }) — day YA viene
// personalizado por ganar-mas-player.mjs (personalizeDay); storage es el mismo storage del
// plan (localStorage de la app). La raíz se monta como PORTAL en document.body (nunca
// dentro de box): así ningún ancestro con transform/filter puede confinar su
// position:fixed ni su z-index frente al chrome de la app. Salida: función dispose() que
// para la voz, limpia temporizadores, retira la capa VIVO y quita la pantalla del body.
// Progreso: el cierre escribe con los MISMOS helpers y la MISMA clave de siempre
// (readPlan/writePlan/srsCardsFor de ganar-mas-days.mjs, PLAN_KEY): día hecho, XP solo la
// primera vez, tarjetas SRS +1/+3/+7/+14 sin duplicar, actividad de ruta y limpieza de la
// clave de reanudación — idéntico al completeDay del reproductor clásico. No se toca el
// formato de guardado ni ganar-mas-model.mjs.
// Audio: siempre por courseVoice()/clipFor() de ganar-mas-audio.mjs (índice por texto →
// clip grabado, con respaldo TTS del sistema). NUNCA se crean controles nativos: esta
// pantalla no crea ningún elemento <audio> visible (solo uno oculto de metadatos para
// medir la duración del clip y sincronizar el encendido de palabras; si falla, se estima).
// Háptica/sonido de toque: se instalan las capas de la casa sobre la raíz (installGanarMasVivo
// + wireCourseButtons), igual que en el reproductor clásico.
// Ronda 2 (tras el click-through real del fundador con la bandera): la frase de PRESENTA
// se VE desde el inicio «por revelar» (blur) con pista «Escúchala primero»; las palabras
// encendidas van en dorado con escala y una línea dorada se llena con la duración del
// clip; tras la primera escucha aparece «Más lento 🐢» (rate 0,7); en SITUACIÓN la frase
// se toca para oírla otra vez; opciones y frases ganadas entran en cascada; el segmento
// de progreso se llena con resorte y el cierre lleva insignia dorada «✓ Día completado».
// Ronda 2b (re-prueba en vivo): candado single-flight en playPhrase — con una frase
// sonando, los demás disparadores se ignoran (nunca dos voces solapadas) — y el
// autoplay de SITUACIÓN suena exactamente una vez por entrada (un doble toque en
// «A la situación →» no remonta la pantalla ni relanza la voz).
import { courseVoice, stopCourseVoice, clipFor, sfx, wireCourseButtons, warmEffects } from './ganar-mas-audio.mjs?v=madera7';
import { DAYS, readPlan, writePlan, srsCardsFor, recordRouteActivity } from './ganar-mas-days.mjs?v=escena-premium-1';
import { installGanarMasVivo } from './ganar-mas-vivo.mjs?v=vivo-1';

const KELFFREN_IMG = './assets/ganar-mas-espacio/kelffren-leccion.webp';
const sceneImg = (n) => './assets/ganar-mas-espacio/thumb-dia-' + n + '.webp';
const RESUME_KEY = 'kelo-ganar-mas-resume-v1'; // misma clave que limpia completeDay clásico
const reduced = () => { try { return globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };

/** Baraja (Fisher-Yates): la opción correcta nunca vive en una posición predecible. */
function shuffled(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** Mini-fábrica DOM local (la pantalla es autocontenida: no depende del kit de UI). */
function h(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}

export function mountRevolucion(box, { day: d, storage, onExit, onDone, onNext }) {
  warmEffects();
  const phrases = d.phrases || [];
  let disposed = false;
  let vivoDispose = null;
  const timers = new Set();
  const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); if (!disposed) fn(); }, ms); timers.add(t); return t; };
  let phraseAudio = null; // Audio oculto SOLO de metadatos (duración); jamás suena ni se muestra.
  /* Candado single-flight de la voz: mientras una frase suena —o su clip se está
   * midiendo—, cualquier otro disparador (autoplay + toque en SITUACIÓN, filas del
   * cierre, corrección de ELIGE) se IGNORA: nunca dos courseVoice a la vez. playSeq
   * es el token de la reproducción aceptada y solo ella libera el candado al cerrar,
   * para que un cierre tardío de una llamada vieja no lo reabra por error. */
  let playBusy = false;
  let playSeq = 0;
  let situacionLiveFor = -1; // frase cuya SITUACIÓN ya está montada: su autoplay suena una sola vez por entrada

  /* ——— Raíz a pantalla completa ——— */
  const root = h('div', 'gmr-root');
  root.setAttribute('role', 'region');
  root.setAttribute('aria-label', 'Día ' + d.n + ': ' + d.title + ' · lección a pantalla completa');
  const bgA = h('div', 'gmr-bg'); const bgImgA = h('img', 'gmr-bg-img'); bgImgA.alt = ''; bgA.append(bgImgA);
  const bgB = h('div', 'gmr-bg'); const bgImgB = h('img', 'gmr-bg-img'); bgImgB.alt = ''; bgB.append(bgImgB);
  let bgFront = bgA, bgBack = bgB, imgFront = bgImgA, imgBack = bgImgB;
  const shade = h('div', 'gmr-shade');
  const top = h('header', 'gmr-top');
  const segs = h('div', 'gmr-segs'); segs.setAttribute('role', 'progressbar'); segs.setAttribute('aria-label', 'Frases ganadas del día');
  const segNodes = phrases.map(() => { const s = h('span', 'gmr-seg'); s.append(h('i', 'gmr-seg-fill')); segs.append(s); return s; });
  const exitBtn = h('button', 'gmr-exit', '✕'); exitBtn.type = 'button'; exitBtn.setAttribute('aria-label', 'Salir de la lección');
  top.append(segs, exitBtn);
  const stage = h('div', 'gmr-stage');
  const dock = h('div', 'gmr-dock');
  root.append(bgA, bgB, shade, top, stage, dock);
  document.body.append(root); // PORTAL: la raíz vive en body, fuera de cualquier ancestro confinante
  wireCourseButtons(root);
  vivoDispose = installGanarMasVivo(root); // tick háptico en cada toque, como en el clásico
  const prevOverflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden'; // la lección es una sola pantalla: nada rueda detrás
  document.documentElement.classList.add('gmr-lock'); // candado html+body (CSS): sin scroll tras la lección
  document.body.classList.add('gmr-lock');

  function dispose() {
    if (disposed) return; disposed = true;
    stopCourseVoice();
    timers.forEach(clearTimeout); timers.clear();
    try { phraseAudio?.pause(); } catch {} phraseAudio = null;
    try { vivoDispose?.(); } catch {}
    document.body.style.overflow = prevOverflow;
    document.documentElement.classList.remove('gmr-lock');
    document.body.classList.remove('gmr-lock');
    root.remove();
  }
  exitBtn.addEventListener('click', () => { dispose(); onExit?.(); });

  /** Cambia la foto de fondo con fundido cruzado (dos capas que se alternan). */
  function setScene(src, { kenBurns = false, portrait = false } = {}) {
    imgBack.src = src;
    bgBack.classList.toggle('is-kenburns', kenBurns && !reduced());
    bgBack.classList.toggle('is-portrait', portrait);
    bgBack.classList.add('is-on');
    bgFront.classList.remove('is-on');
    [bgFront, bgBack] = [bgBack, bgFront];
    [imgFront, imgBack] = [imgBack, imgFront];
  }
  function paintSegs(done, current = -1) {
    segNodes.forEach((s, i) => {
      s.classList.toggle('is-done', i < done);
      s.classList.toggle('is-now', i === current);
    });
    segs.setAttribute('aria-valuenow', String(done));
  }

  /** Duración real del clip de la frase (metadatos, sin reproducir) para encender las
   *  palabras al ritmo de la voz; si no se puede medir, estima por nº de palabras. */
  function phraseDuration(en) {
    const words = en.split(/\s+/).filter(Boolean).length;
    const estimate = Math.max(1.1, words * 0.42 + 0.35);
    const url = (() => { try { return clipFor(en, 'en'); } catch { return null; } })();
    if (!url) return Promise.resolve(estimate);
    return new Promise((resolve) => {
      let done = false;
      const finish = (v) => { if (!done) { done = true; resolve(v); } };
      try {
        phraseAudio = new Audio();
        phraseAudio.preload = 'metadata';
        phraseAudio.src = new URL(url, import.meta.url).href;
        phraseAudio.onloadedmetadata = () => finish(Number.isFinite(phraseAudio.duration) && phraseAudio.duration > 0.3 ? phraseAudio.duration : estimate);
        phraseAudio.onerror = () => finish(estimate);
        setTimeout(() => finish(estimate), 1200);
      } catch { finish(estimate); }
    });
  }

  /** Suena la frase con la voz del curso y enciende sus palabras una a una (dorado +
   *  escala, imposibles de no ver) mientras la línea dorada bajo la frase se llena
   *  con la duración real del clip. `rate` < 1 = repetición lenta («Más lento»): la
   *  duración efectiva se estira en la misma proporción para que luz y línea sigan
   *  casadas con la voz. `progFill` es el relleno de esa línea (opcional).
   *  Devuelve una promesa que se resuelve al terminar de sonar (o al fallar la voz).
   *  SINGLE-FLIGHT: si ya hay una reproducción en curso, la llamada se ignora y
   *  devuelve false sin tocar la voz — jamás arrancan dos courseVoice a la vez. */
  async function playPhrase(en, wordNodes, progFill = null, rate = 1) {
    if (playBusy) return false; // ya suena (o se está midiendo) una frase: este disparador se ignora
    playBusy = true;
    const mySeq = ++playSeq;
    try {
      stopCourseVoice();
      if (progFill) { progFill.style.transition = 'none'; progFill.style.width = '0%'; }
      const dur = await phraseDuration(en);
      if (disposed) return false;
      const effDur = dur / (rate > 0 ? rate : 1);
      let lit = false;
      const ok = await courseVoice(en, {
        owner: 'revolucion',
        rate,
        onPlaying: (playing) => {
          if (!playing || lit || disposed) return;
          lit = true;
          if (progFill) { // la línea arranca con la voz: reset sin transición y llenado lineal
            progFill.style.transition = 'none'; progFill.style.width = '0%';
            void progFill.offsetWidth;
            progFill.style.transition = 'width ' + effDur + 's linear';
            progFill.style.width = '100%';
          }
          if (!wordNodes?.length) return;
          const step = (effDur * 1000) / wordNodes.length;
          wordNodes.forEach((w, i) => later(() => w.classList.add('is-lit'), Math.round(i * step * 0.92)));
          later(() => wordNodes.forEach(w => w.classList.add('is-lit')), Math.round(effDur * 1000));
        },
      });
      wordNodes?.forEach(w => w.classList.add('is-lit'));
      if (progFill) { progFill.style.transition = 'width .3s ease'; progFill.style.width = '100%'; }
      return ok;
    } finally {
      if (mySeq === playSeq) playBusy = false; // solo la reproducción vigente libera el candado
    }
  }

  /** Bloque de frase grande: EN palabra por palabra + ES debajo + línea dorada de
   *  progreso del audio. Con `wait: true` la frase SE VE desde el primer instante
   *  pero «por revelar»: EN difuminada (blur + opacity) y ES como «…», para que el
   *  alumno sepa que hay una frase esperando antes de oírla; `_reveal()` la destapa.
   *  Devuelve los nodos de palabra y el relleno de la línea (`_prog`). */
  function phraseBlock(en, es, { wait = false } = {}) {
    const wrap = h('div', 'gmr-phrase');
    const enNode = h('p', 'gmr-en');
    const words = en.split(/\s+/).filter(Boolean).map(w => {
      const s = h('span', 'gmr-word', w);
      enNode.append(s, document.createTextNode(' '));
      return s;
    });
    const esNode = h('p', 'gmr-es', es);
    const prog = h('div', 'gmr-prog'); const progFill = h('i', 'gmr-prog-fill'); prog.append(progFill);
    if (wait) {
      enNode.classList.add('is-waiting');
      esNode.dataset.full = es; esNode.textContent = '…'; esNode.classList.add('is-waiting');
    }
    wrap.append(enNode, prog, esNode);
    wrap._words = words;
    wrap._prog = progFill;
    wrap._reveal = () => {
      enNode.classList.remove('is-waiting');
      if (esNode.classList.contains('is-waiting')) { esNode.textContent = esNode.dataset.full || es; esNode.classList.remove('is-waiting'); }
    };
    return wrap;
  }

  function bigButton(label, onClick, cls = '') {
    const b = h('button', 'gmr-big ' + cls, label);
    b.type = 'button';
    b.addEventListener('click', onClick);
    return b;
  }
  function clearStage() { stage.replaceChildren(); dock.replaceChildren(); stage.classList.remove('is-scroll'); }

  /* ——— Momento 1 · PRESENTA ——— */
  function presenta(i) {
    situacionLiveFor = -1; // fuera de SITUACIÓN: su próxima entrada vuelve a montar y a sonar una vez
    const [en, es] = phrases[i];
    clearStage();
    setScene(KELFFREN_IMG, { portrait: true });
    paintSegs(i, i);
    stage.append(
      h('p', 'gmr-kicker', 'DÍA ' + d.n + ' · ' + (d.place || '').toUpperCase() + ' · FRASE ' + (i + 1) + ' DE ' + phrases.length),
      h('p', 'gmr-hook', i === 0 ? d.hook : 'Seguimos: la frase ' + (i + 1) + ' de hoy. Escúchala y hazla tuya.'),
      h('p', 'gmr-teacher', i === 0 ? 'Kelffren te la presenta:' : 'Kelffren sigue contigo:'),
    );
    const block = phraseBlock(en, es, { wait: true }); // visible pero «por revelar»: nunca un hueco vacío
    const hint = h('p', 'gmr-hint', '👂 Escúchala primero');
    stage.append(block, hint);
    const btn = bigButton('Escuchar ▶', async () => {
      btn.disabled = true; btn.textContent = 'Escuchando…';
      hint.hidden = true;
      block._reveal();
      await playPhrase(en, block._words, block._prog);
      if (disposed) return;
      // Tras la primera escucha completa, la casa ofrece su segunda escucha: lenta.
      dock.replaceChildren();
      const slow = bigButton('Más lento 🐢', async () => {
        slow.disabled = true; adv.disabled = true;
        block._words.forEach(w => w.classList.remove('is-lit'));
        await playPhrase(en, block._words, block._prog, 0.7);
        if (disposed) return;
        slow.disabled = false; adv.disabled = false;
      }, 'is-ghost');
      const adv = bigButton('A la situación →', () => situacion(i));
      dock.append(slow, adv);
    });
    dock.append(btn);
  }

  /* ——— Momento 2 · SITUACIÓN ——— */
  function situacion(i) {
    if (situacionLiveFor === i) return; // doble toque en «A la situación →»: la pantalla ya está montada y su autoplay ya sonó
    situacionLiveFor = i;
    const [en, es] = phrases[i];
    clearStage();
    setScene(sceneImg(d.n), { kenBurns: true });
    paintSegs(i, i);
    stage.append(
      h('p', 'gmr-kicker', (d.place || '').toUpperCase() + ' · LA SITUACIÓN'),
      h('p', 'gmr-hook', i === 0 ? 'Ya estás ahí. La frase suena dentro de la escena:' : 'La escena sigue. Tu frase, otra vez:'),
    );
    const block = phraseBlock(en, es);
    block.classList.add('is-tappable');
    block.setAttribute('role', 'button');
    block.setAttribute('aria-label', 'Oír la frase otra vez: ' + en);
    block.addEventListener('click', () => { // tocar la frase la vuelve a sonar, con su luz
      if (playBusy) return; // ya está sonando: no apagar las luces ni relanzar la voz encima
      block._words.forEach(w => w.classList.remove('is-lit'));
      playPhrase(en, block._words, block._prog);
    });
    stage.append(block, h('p', 'gmr-hint gmr-replay-hint', '↻ oír otra vez'));
    const btn = bigButton('Te toca a ti', () => elige(i));
    dock.append(btn);
    playPhrase(en, block._words, block._prog); // suena al entrar: el alumno ya dio su primer toque (política iOS)
  }

  /* ——— Momento 3 · ELIGE ——— */
  function elige(i) {
    situacionLiveFor = -1; // fuera de SITUACIÓN: su próxima entrada vuelve a montar y a sonar una vez
    const [en, es] = phrases[i];
    clearStage();
    bgFront.classList.remove('is-kenburns'); // la escena se congela
    root.classList.add('is-choosing');
    paintSegs(i, i);
    const usesDecision = d.decision && d.decision.options?.[d.decision.correct] === en;
    const question = usesDecision ? d.decision.q : 'Estás en ' + (d.place || 'la escena').toLowerCase() + '. ¿Qué dices tú?';
    stage.append(
      h('p', 'gmr-kicker', 'TU TURNO · FRASE ' + (i + 1) + ' DE ' + phrases.length),
      h('p', 'gmr-question', question),
    );
    const fb = h('p', 'gmr-feedback'); fb.setAttribute('role', 'status'); fb.hidden = true;
    stage.append(fb);
    const others = phrases.filter((_, j) => j !== i).map(p => p[0]);
    const options = shuffled([en, ...shuffled(others).slice(0, 2)]);
    let solved = false;
    const list = h('div', 'gmr-options');
    let optIdx = 0;
    for (const opt of options) {
      const b = h('button', 'gmr-option', opt);
      b.type = 'button';
      if (!reduced()) b.style.animationDelay = (optIdx++ * 60) + 'ms'; // entran en cascada, 60 ms entre una y otra
      else optIdx++;
      b.addEventListener('click', async () => {
        if (solved || b.disabled) return;
        if (opt === en) {
          solved = true;
          b.classList.add('is-right');
          list.querySelectorAll('button').forEach(x => { x.disabled = true; });
          sfx('kelo.sfx.correct');
          root.classList.add('is-flash');
          later(() => root.classList.remove('is-flash'), 650);
          fb.hidden = false; fb.className = 'gmr-feedback is-ok';
          fb.textContent = '¡Eso es! Así se dice.';
          paintSegs(i + 1);
          const go = bigButton(i + 1 >= phrases.length ? 'Ver mi día ganado →' : 'Continuar →', () => {
            root.classList.remove('is-choosing');
            if (i + 1 >= phrases.length) cierre(); else presenta(i + 1);
          });
          dock.append(go);
          playPhrase(en, null);
        } else {
          b.classList.add('is-wrong'); b.disabled = true;
          sfx('kelo.sfx.wrong');
          fb.hidden = false; fb.className = 'gmr-feedback is-bad';
          fb.textContent = (usesDecision ? d.decision.why + ' ' : '') + 'Eso no va aquí. Escucha la buena:';
          await playPhrase(en, null);
          if (!disposed && !solved) fb.textContent = 'Otra vez: ¿qué dices tú?';
        }
      });
      list.append(b);
    }
    stage.append(list);
  }

  /* ——— Momento 4 · CIERRE (con el guardado de progreso de siempre) ——— */
  function saveCompletion() {
    const plan = readPlan(storage);
    const first = !plan.days[d.n]?.done;
    plan.days[d.n] = { ...(plan.days[d.n] || {}), done: true };
    if (first) {
      plan.xp = (plan.xp || 0) + (d.xp || 40);
      for (const c of srsCardsFor(d.n)) if (!plan.cards.some(x => x.day === c.day && x.due === c.due)) plan.cards.push(c);
    }
    writePlan(storage, plan);
    recordRouteActivity(storage);
    try { storage.removeItem(RESUME_KEY); } catch {}
    if (first) { try { globalThis.window?.KeloArbolBus?.desbloquear(d.words || [], 'Curso', 'Día ' + d.n + ' completado'); } catch {} }
    return { first, xp: plan.xp || 0 };
  }

  function cierre() {
    clearStage();
    stage.classList.add('is-scroll'); // las 5 frases pueden rodar DENTRO del stage; el botón del dock no se mueve
    root.classList.remove('is-choosing');
    setScene(sceneImg(d.n));
    paintSegs(phrases.length);
    const { first, xp } = saveCompletion();
    sfx(first ? 'kelo.sfx.finish' : 'kelo.sfx.correct');
    stage.append(
      h('p', 'gmr-kicker', 'DÍA ' + d.n + ' DE 30 · ' + (d.title || '').toUpperCase()),
      h('p', 'gmr-badge', '✓ Día completado'),
      h('p', 'gmr-done-sub', first ? 'Hoy hablaste inglés. +' + (d.xp || 40) + ' XP · llevas ' + xp + ' XP.' : 'Ya lo habías ganado: repasar también suma.'),
      h('p', 'gmr-done-label', 'TUS 5 FRASES DE HOY · TOCA UNA Y ÓYELA'),
    );
    const list = h('div', 'gmr-earned');
    phrases.forEach(([en, es], rowIdx) => {
      const b = h('button', 'gmr-earned-row');
      b.type = 'button';
      if (!reduced()) b.style.animationDelay = (rowIdx * 70) + 'ms'; // las frases ganadas entran en cascada
      b.append(h('span', 'gmr-earned-en', en), h('span', 'gmr-earned-es', es));
      b.addEventListener('click', () => playPhrase(en, null));
      list.append(b);
    });
    stage.append(list);
    if (onNext && d.n < 30 && DAYS[d.n]) {
      dock.append(bigButton('Seguir · Día ' + (d.n + 1) + ': ' + DAYS[d.n].title, () => { dispose(); onNext(d.n + 1); }, 'is-gold'));
    }
    dock.append(bigButton('Volver a la ruta', () => { dispose(); onDone?.(); }, onNext && d.n < 30 ? 'is-ghost' : ''));
  }

  presenta(0);
  return dispose;
}
