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
  const segNodes = phrases.map(() => { const s = h('span', 'gmr-seg'); segs.append(s); return s; });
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

  /** Suena la frase con la voz del curso y enciende sus palabras una a una.
   *  Devuelve una promesa que se resuelve al terminar de sonar (o al fallar la voz). */
  async function playPhrase(en, wordNodes) {
    stopCourseVoice();
    const dur = await phraseDuration(en);
    if (disposed) return false;
    let lit = false;
    const ok = await courseVoice(en, {
      owner: 'revolucion',
      onPlaying: (playing) => {
        if (!playing || lit || disposed || !wordNodes?.length) return;
        lit = true;
        const step = (dur * 1000) / wordNodes.length;
        wordNodes.forEach((w, i) => later(() => w.classList.add('is-lit'), Math.round(i * step * 0.92)));
        later(() => wordNodes.forEach(w => w.classList.add('is-lit')), Math.round(dur * 1000));
      },
    });
    wordNodes?.forEach(w => w.classList.add('is-lit'));
    return ok;
  }

  /** Bloque de frase grande: EN palabra por palabra + ES debajo. Devuelve los nodos de palabra. */
  function phraseBlock(en, es, { hidden = false } = {}) {
    const wrap = h('div', 'gmr-phrase');
    const enNode = h('p', 'gmr-en');
    const words = en.split(/\s+/).filter(Boolean).map(w => {
      const s = h('span', 'gmr-word', w);
      enNode.append(s, document.createTextNode(' '));
      return s;
    });
    const esNode = h('p', 'gmr-es', es);
    if (hidden) { enNode.classList.add('is-wait'); esNode.classList.add('is-wait'); }
    wrap.append(enNode, esNode);
    wrap._words = words;
    wrap._reveal = () => { enNode.classList.remove('is-wait'); esNode.classList.remove('is-wait'); };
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
    const [en, es] = phrases[i];
    clearStage();
    setScene(KELFFREN_IMG, { portrait: true });
    paintSegs(i, i);
    stage.append(
      h('p', 'gmr-kicker', 'DÍA ' + d.n + ' · ' + (d.place || '').toUpperCase() + ' · FRASE ' + (i + 1) + ' DE ' + phrases.length),
      h('p', 'gmr-hook', i === 0 ? d.hook : 'Seguimos: la frase ' + (i + 1) + ' de hoy. Escúchala y hazla tuya.'),
      h('p', 'gmr-teacher', i === 0 ? 'Kelffren te la presenta:' : 'Kelffren sigue contigo:'),
    );
    const block = phraseBlock(en, es, { hidden: true });
    stage.append(block);
    let heard = false;
    const btn = bigButton('Escuchar ▶', async () => {
      if (heard) { situacion(i); return; }
      btn.disabled = true; btn.textContent = 'Escuchando…';
      block._reveal();
      await playPhrase(en, block._words);
      if (disposed) return;
      heard = true;
      btn.disabled = false; btn.textContent = 'A la situación →';
    });
    dock.append(btn);
  }

  /* ——— Momento 2 · SITUACIÓN ——— */
  function situacion(i) {
    const [en, es] = phrases[i];
    clearStage();
    setScene(sceneImg(d.n), { kenBurns: true });
    paintSegs(i, i);
    stage.append(
      h('p', 'gmr-kicker', (d.place || '').toUpperCase() + ' · LA SITUACIÓN'),
      h('p', 'gmr-hook', i === 0 ? 'Ya estás ahí. La frase suena dentro de la escena:' : 'La escena sigue. Tu frase, otra vez:'),
    );
    const block = phraseBlock(en, es);
    stage.append(block);
    const btn = bigButton('Te toca a ti', () => elige(i));
    dock.append(btn);
    playPhrase(en, block._words); // suena al entrar: el alumno ya dio su primer toque (política iOS)
  }

  /* ——— Momento 3 · ELIGE ——— */
  function elige(i) {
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
    for (const opt of options) {
      const b = h('button', 'gmr-option', opt);
      b.type = 'button';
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
      h('p', 'gmr-done-title', 'Día completado'),
      h('p', 'gmr-done-sub', first ? 'Hoy hablaste inglés. +' + (d.xp || 40) + ' XP · llevas ' + xp + ' XP.' : 'Ya lo habías ganado: repasar también suma.'),
      h('p', 'gmr-done-label', 'TUS 5 FRASES DE HOY · TOCA UNA Y ÓYELA'),
    );
    const list = h('div', 'gmr-earned');
    phrases.forEach(([en, es]) => {
      const b = h('button', 'gmr-earned-row');
      b.type = 'button';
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
