// «Inglés para Ganar Más» — REPRODUCTOR DE UN DÍA DE LA RUTA 30 (DOM).
// Qué hace: convierte un día de ganar-mas-days.mjs en una experiencia jugable de principio a fin, sin tramos muertos:
//   1 HOOK (la escena de hoy + panel «ya deberías saber») → 2 ESCUCHA (frases con audio, normal y lento) →
//   3 DECIDE (decisión de la escena contra el reloj, presión adaptativa) → 4 HABLA (repetición en voz alta
//   OBLIGATORIA: grabación 100% local en el dispositivo, puntaje aproximado 0–100 afinado v2 — umbral 50 y,
//   a los 2 fallos CON VOZ detectada en la misma frase, pase con ayuda: la frase queda en repaso SRS
//   prioritario. La voz se mide EN VIVO durante la grabación (iOS Safari no da transcripción ni decodifica
//   siempre el blob: la v1 caía a «silencio» por defecto y no dejaba pasar a nadie) →
//   5 EXAMEN (recuperación sin apuntes) → 6 RESULTADO (XP con conteo animado, celebración sobria y tarjetas SRS).
// Modo 'review': repaso SRS de un día ya hecho (escuchar su frase clave + repetirla en voz alta) que marca la
// tarjeta como repasada. Entradas: (box, {day, storage, mode, onExit, onDone}). Salida: función dispose() que
// limpia temporizadores, reconocimiento de voz y micrófono. La voz NUNCA se sube: la grabación vive en un
// ObjectURL local y las métricas se calculan con WebAudio en el propio equipo.
// Audio de las frases: primero el clip generado de la casa (playSpeech); si la frase no tiene clip, voz del
// dispositivo (speechSynthesis) eligiendo una voz en-US — el patrón robusto de Word Rush, nunca silencio mudo.
// Prueba: tests/ganar-mas-premium-browser.py (recorrido 390×844) y tests/ganar-mas-30.test.mjs (modelo puro).
import { el, button as btn, icon, celebrate, countUp } from './ui.mjs';
import { playSpeech, unlockAudio } from '../shared/kelo-visual/src/speech.js';
import { sfx } from './sfx.mjs';
import { DAYS, VOICE_PASS, VOICE_ATTEMPTS_TO_PASS, shouldKnow, voiceScore, voiceAttemptOutcome, adaptiveSeconds, nextPace, srsCardsFor, readPlan, writePlan, dueCards, personalizeDay, examQuestions } from './ganar-mas-days.mjs?v=voz-2';

/** Baraja índices (Fisher-Yates): la respuesta correcta nunca vive en una posición predecible. */
function shuffledIdx(len) {
  const a = [...Array(len).keys()];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

const reduced = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Voz del dispositivo como respaldo (cuando la frase no tiene clip generado): elige voz en-US y nunca falla en silencio. */
function ttsSpeak(text, rate = 1) {
  return new Promise(resolve => {
    try {
      const ss = globalThis.speechSynthesis;
      if (!ss) return resolve(false);
      ss.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-US'; u.rate = rate;
      const pick = () => { const v = ss.getVoices().find(v => /^en[-_]US/i.test(v.lang)) || ss.getVoices().find(v => /^en/i.test(v.lang)); if (v) u.voice = v; };
      pick();
      if (!u.voice && ss.getVoices().length === 0) ss.addEventListener('voiceschanged', pick, { once: true });
      const done = ok => resolve(ok);
      u.onend = () => done(true); u.onerror = () => done(false);
      setTimeout(() => done(true), 9000);
      ss.speak(u);
    } catch { resolve(false); }
  });
}
/** Habla una frase: clip de la casa si existe; si no, TTS del dispositivo. Devuelve true si sonó algo. */
export async function speakPhrase(text, rate = 1) {
  unlockAudio(globalThis.window);
  const clipped = await playSpeech(text, 'en-US', { rate }).catch(() => false);
  if (clipped) return true;
  return ttsSpeak(text, rate);
}

export function mountDayPlayer(box, { day, storage, mode = 'day', onExit, onDone }) {
  const rawD = typeof day === 'number' ? DAYS[day - 1] : day;
  const plan = readPlan(storage);
  const d = personalizeDay(rawD, plan.profile);
  const isReview = mode === 'review';
  const timers = new Set();
  const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.add(t); return t; };
  let stream = null, recorder = null, recog = null, disposed = false;
  const stopMedia = () => {
    try { recog?.stop(); } catch {} recog = null;
    try { if (recorder && recorder.state !== 'inactive') recorder.stop(); } catch {} recorder = null;
    stream?.getTracks?.().forEach(t => t.stop()); stream = null;
  };
  const dispose = () => { disposed = true; timers.forEach(clearTimeout); timers.forEach(clearInterval); stopMedia(); try { speechSynthesis?.cancel(); } catch {} };
  const every = (fn, ms) => { const t = setInterval(fn, ms); timers.add(t); return t; };

  const root = el('div', undefined, 'gm30-player');
  root.setAttribute('role', 'region');
  root.setAttribute('aria-label', (isReview ? 'Repaso del día ' : 'Día ') + d.n + ': ' + d.title);
  box.append(root);

  /* Cabecera: volver, día X de 30, reloj de sesión y XP. Siempre visible = presión amable y constante. */
  const head = el('header', undefined, 'gm30-head');
  const backB = btn(undefined, () => { dispose(); onExit?.(); }, 'gm30-back');
  backB.append(icon('previous', 16), el('span', 'Ruta'));
  const dayChip = el('span', 'Día ' + d.n + ' de 30', 'gm30-chip');
  const clock = el('span', '00:00', 'gm30-clock'); clock.setAttribute('aria-label', 'Tiempo de la sesión');
  const xpChip = el('span', (plan.xp || 0) + ' XP', 'gm30-chip gm30-xp');
  head.append(backB, dayChip, clock, xpChip);
  const stepsBar = el('div', undefined, 'gm30-steps'); stepsBar.setAttribute('aria-hidden', 'true');
  root.append(head, stepsBar);
  const body = el('div', undefined, 'gm30-body'); root.append(body);
  const t0 = Date.now();
  every(() => { const s = Math.floor((Date.now() - t0) / 1000); clock.textContent = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }, 500);

  /* Mecánica distinta cada 4 días (auditor de diversión: romper la plantilla): n%4==2 «Ordena la frase»,
   * n%4==0 «Escucha y elige». Los hitos además juegan un examen de 5 preguntas (examQuestions). */
  const variant = !isReview && d.n % 4 === 2 ? 'order' : !isReview && d.n % 4 === 0 ? 'ear' : null;
  const STEP_NAMES = isReview ? ['Repaso', 'Habla', 'Listo']
    : ['Escena', 'Escucha', ...(variant ? [variant === 'order' ? 'Ordena' : 'Oído'] : []), 'Decide', 'Habla', 'Examen', 'Listo'];
  const IX = { decide: variant ? 3 : 2, voice: variant ? 4 : 3, exam: variant ? 5 : 4 };
  function paintSteps(active) {
    stepsBar.replaceChildren(...STEP_NAMES.map((name, i) => {
      const s = el('span', name, 'gm30-step' + (i < active ? ' done' : i === active ? ' now' : ''));
      return s;
    }));
  }
  function shell(stepIdx, kicker, title) {
    body.replaceChildren();
    paintSteps(stepIdx);
    const card = el('section', undefined, 'gm30-card gm30-in');
    card.append(el('p', kicker, 'gm30-kicker'), el('h2', title, 'gm30-title'));
    body.append(card);
    return card;
  }
  const cta = (label, fn, cls = 'gm30-cta') => { const b = btn(undefined, fn, cls); b.append(el('span', label), icon('next', 18)); return b; };

  /* ——— Paso 1 · HOOK ——— */
  function stepHook() {
    const card = shell(0, (isReview ? 'Repaso SRS · ' : 'La escena de hoy · ') + d.place, isReview ? 'Toca repasar: ' + d.title : d.title);
    card.append(el('p', d.hook, 'gm30-hook'));
    const st = el('div', undefined, 'gm30-structure');
    st.append(el('span', 'Estructura madre de hoy', 'gm30-mini'), el('strong', d.structure.name), el('p', d.structure.pattern, 'gm30-pattern'));
    card.append(st);
    if (!isReview && d.n > 1) {
      const know = shouldKnow(d.n);
      const panel = el('div', undefined, 'gm30-know');
      panel.append(el('strong', 'Ya deberías saber…'),
        el('p', 'Llegas al día ' + d.n + ' con ' + know.phrases + ' frases y ' + know.conversations.length + ' conversaciones que ya son tuyas. Si alguna cojea, hoy la repasas hablando.', 'gm30-know-sub'));
      const ul = el('ul', undefined, 'gm30-know-list');
      for (const t of know.conversations.slice(-3)) ul.append(el('li', '✓ ' + t));
      panel.append(ul);
      if (know.milestone) panel.append(el('p', 'Tu último hito: ' + know.milestone, 'gm30-know-mile'));
      card.append(panel);
    }
    const due = dueCards(plan, d.n);
    if (!isReview && due.length) card.append(el('p', 'Antes de seguir: tienes ' + due.length + ' repaso(s) pendiente(s). Tu memoria manda: hazlos desde la ruta cuando termines hoy.', 'gm30-note'));
    card.append(cta(isReview ? 'A repasar' : 'Entrar en la escena', () => isReview ? stepVoice() : stepListen()));
  }

  /* ——— Paso 2 · ESCUCHA ——— */
  function stepListen() {
    const card = shell(1, 'Escucha y repite en tu cabeza', 'Las frases de hoy');
    card.append(el('p', 'Toca cada frase: primero normal, luego lento. Son las palabras más usadas del inglés hablado, dentro de frases de tu vida real.', 'gm30-sub'));
    const list = el('div', undefined, 'gm30-phrases');
    const heard = new Set();
    const goLabel = variant === 'order' ? 'Ya las escuché: a ordenar la frase' : variant === 'ear' ? 'Ya las escuché: a entrenar el oído' : 'Ya las escuché: a decidir';
    const go = cta(goLabel + ' (0/' + d.phrases.length + ')', () => variant ? stepVariant() : stepDecide());
    const goSpan = go.querySelector('span');
    go.disabled = true; go.classList.add('is-off');
    for (const [en, es] of d.phrases) {
      const row = el('div', undefined, 'gm30-phrase');
      const texts = el('div', undefined, 'gm30-phrase-text');
      texts.append(el('strong', en), el('span', es, 'gm30-es'));
      const b1 = btn(undefined, async () => { heard.add(en); goSpan.textContent = goLabel + ' (' + heard.size + '/' + d.phrases.length + ')'; if (heard.size >= d.phrases.length) { go.disabled = false; go.classList.remove('is-off'); } row.classList.add('heard'); await speakPhrase(en, 1); }, 'gm30-listen');
      b1.append(icon('volume-2', 18), el('span', 'Oír'));
      const b2 = btn('Lento', async () => { await speakPhrase(en, 0.62); }, 'gm30-slow');
      row.append(texts, b1, b2);
      list.append(row);
    }
    card.append(list, go);
  }

  /* ——— Paso 2.5 · MECÁNICA DISTINTA (cada 4 días, para romper la plantilla) ——— */
  function stepVariant() { variant === 'order' ? stepOrder() : stepEar(); }
  function stepOrder() {
    const card = shell(2, 'Ordena la frase · toca las palabras en orden', 'Arma la frase de hoy');
    const target = d.phrases[0][0].replace(/[.!?…]/g, '').split(/\s+/).filter(Boolean);
    card.append(el('p', '«' + d.phrases[0][1] + '» — toca las palabras en el orden correcto. Así se graba la estructura, no la traducción.', 'gm30-sub'));
    const built = el('div', undefined, 'gm30-built'); built.setAttribute('aria-live', 'polite');
    const chips = el('div', undefined, 'gm30-chips');
    const fb = el('div', undefined, 'gm30-feedback'); fb.setAttribute('role', 'status'); fb.hidden = true;
    let order = shuffledIdx(target.length);
    if (target.length > 2 && order.every((v, i) => v === i)) order = [...order.slice(1), order[0]];
    const picked = [];
    const paint = () => {
      built.textContent = picked.length ? picked.map(i => target[i]).join(' ') : '…';
      chips.replaceChildren();
      for (const i of order) {
        if (picked.includes(i)) continue;
        const c = btn(target[i], () => { picked.push(i); paint(); check(); }, 'gm30-chip-word');
        chips.append(c);
      }
    };
    const check = () => {
      if (picked.length < target.length) return;
      const ok = picked.every((v, i) => v === i);
      fb.hidden = false; fb.className = 'gm30-feedback ' + (ok ? 'ok' : 'retry');
      fb.textContent = ok ? '¡Frase armada! Así se dice: «' + d.phrases[0][0] + '»' : 'Casi: el orden era «' + target.join(' ') + '». Tócala otra vez, palabra a palabra.';
      sfx(ok ? 'kelo.sfx.correct' : 'kelo.sfx.wrong');
      if (ok) { speakPhrase(d.phrases[0][0], 1); later(() => stepDecide(), 1600); }
      else later(() => { picked.length = 0; fb.hidden = true; paint(); }, 2200);
    };
    const reset = btn('Empezar de nuevo', () => { picked.length = 0; fb.hidden = true; paint(); }, 'gm30-slow');
    card.append(built, chips, reset, fb);
    paint();
  }
  function stepEar() {
    const card = shell(2, 'Oído · escucha y elige qué se dijo', '¿Qué frase acabas de oír?');
    const target = d.phrases[2];
    card.append(el('p', 'Sin leer: escucha y elige la frase exacta. El oído se entrena como el músculo.', 'gm30-sub'));
    const playRow = el('div', undefined, 'gm30-model-btns');
    const pb1 = btn(undefined, () => speakPhrase(target[0], 1), 'gm30-listen'); pb1.append(icon('volume-2', 18), el('span', 'Escuchar'));
    const pb2 = btn('Lento', () => speakPhrase(target[0], 0.62), 'gm30-slow');
    playRow.append(pb1, pb2);
    const opts = el('div', undefined, 'gm30-options');
    const fb = el('div', undefined, 'gm30-feedback'); fb.setAttribute('role', 'status'); fb.hidden = true;
    let doneEar = false;
    for (const i of shuffledIdx(3)) {
      const src = d.phrases[[1, 2, 3][i]];
      const b = btn(src[0], () => {
        if (doneEar) return;
        const ok = src === target;
        fb.hidden = false; fb.className = 'gm30-feedback ' + (ok ? 'ok' : 'retry');
        if (ok) { doneEar = true; fb.textContent = '¡Ese oído! Era: «' + target[0] + '» — ' + target[1]; sfx('kelo.sfx.correct'); later(() => stepDecide(), 1500); }
        else { fb.textContent = 'Esa no era. Escucha otra vez y fíjate en la primera palabra.'; sfx('kelo.sfx.wrong'); b.disabled = true; b.classList.add('wrong'); }
      }, 'gm30-option');
      opts.append(b);
    }
    card.append(playRow, opts, fb);
    speakPhrase(target[0], 1);
  }

  /* ——— Paso 3 · DECIDE (contra el reloj, presión adaptativa; opciones barajadas) ——— */
  function stepDecide() {
    const card = shell(IX.decide, 'Decide rápido · la escena sigue', d.decision.q);
    const total = adaptiveSeconds(15, plan.pace);
    let left = total, answered = false;
    const barWrap = el('div', undefined, 'gm30-timer'); const barFill = el('span'); barWrap.append(barFill);
    const timeLabel = el('span', total + ' s', 'gm30-time');
    card.append(barWrap, timeLabel);
    const opts = el('div', undefined, 'gm30-options');
    const fb = el('div', undefined, 'gm30-feedback'); fb.setAttribute('role', 'status'); fb.hidden = true;
    const byIndex = [];
    const finish = (idx, timedOut) => {
      if (answered) return; answered = true;
      timers.forEach(clearInterval);
      const ok = idx === d.decision.correct;
      const fast = ok && left >= total / 2;
      plan.pace = nextPace(plan.pace, fast); writePlan(storage, plan);
      fb.hidden = false;
      fb.className = 'gm30-feedback ' + (ok ? 'ok' : 'retry');
      fb.textContent = (timedOut ? '¡Tiempo! ' : ok ? '¡Eso es! ' : 'Casi. ') + d.decision.why + (ok ? '' : ' La respuesta era: «' + d.decision.options[d.decision.correct] + '»');
      sfx(ok ? 'kelo.sfx.correct' : 'kelo.sfx.wrong');
      byIndex.forEach((b, i) => { b.disabled = true; if (i === d.decision.correct) b.classList.add('right'); else if (i === idx) b.classList.add('wrong'); });
      later(() => stepVoice(), ok ? 1400 : 3400);
    };
    for (const i of shuffledIdx(d.decision.options.length)) {
      const b = btn(d.decision.options[i], () => finish(i, false), 'gm30-option');
      byIndex[i] = b;
      opts.append(b);
    }
    card.append(opts, fb);
    const iv = every(() => {
      left = Math.max(0, left - 0.25);
      barFill.style.width = (left / total * 100) + '%';
      timeLabel.textContent = Math.ceil(left) + ' s';
      if (left <= 0) finish(-1, true);
    }, 250);
    timers.add(iv);
  }

  /* ——— Paso 4 · HABLA (voz alta obligatoria, 100% local) ——— */
  function stepVoice() {
    const card = shell(isReview ? 1 : IX.voice, 'Tu voz · obligatorio para avanzar', 'Repítelo en voz alta');
    const target = d.voice;
    card.append(el('p', 'Escucha el modelo y grábate repitiéndolo. Sin este paso, el día no se completa: hablar es el método, no el examen final.', 'gm30-sub'));
    const model = el('div', undefined, 'gm30-model');
    model.append(el('strong', target, 'gm30-target'));
    const mBtns = el('div', undefined, 'gm30-model-btns');
    const mb1 = btn(undefined, () => speakPhrase(target, 1), 'gm30-listen'); mb1.append(icon('volume-2', 18), el('span', 'Modelo'));
    const mb2 = btn('Modelo lento', () => speakPhrase(target, 0.62), 'gm30-slow');
    mBtns.append(mb1, mb2); model.append(mBtns);
    card.append(model);
    const privacy = el('p', undefined, 'gm30-privacy');
    privacy.append(icon('locked', 14), el('span', ' Tu voz no sale de tu teléfono: la grabación y el puntaje se procesan aquí, en tu equipo, y no se sube nada a ningún servidor.'));
    card.append(privacy);
    const recBtn = btn(undefined, null, 'gm30-rec');
    recBtn.append(icon('mic', 22), el('span', 'Grabar mi voz'));
    const status = el('p', 'Cuando estés listo, toca grabar y di la frase completa. Regla justa: con ' + VOICE_PASS + ' pasas; y si lo intentas ' + VOICE_ATTEMPTS_TO_PASS + ' veces hablando sin llegar, pasas igual y la frase queda en tu repaso para pulirla.', 'gm30-rec-status');
    status.setAttribute('role', 'status');
    const result = el('div', undefined, 'gm30-voice-result'); result.hidden = true;
    const go = cta(isReview ? 'Terminar el repaso' : 'Al examen, sin apuntes', () => isReview ? completeDay(true) : stepExam());
    go.disabled = true; go.classList.add('is-off');
    let recording = false, chunks = [], startedAt = 0, transcript = null;
    /* Medición EN VIVO de la voz (v2): un AnalyserNode escucha el micrófono MIENTRAS graba y guarda el RMS
     * cada 100 ms. Es la única medición fiable en iPhone: Safari no expone reconocimiento de voz a la web y
     * decodeAudioData suele fallar con el blob que graba su MediaRecorder — la v1, al fallar, puntuaba con
     * rms=0/silencio=1 por defecto y una frase bien dicha recibía 6/100. Nada de esto sale del dispositivo. */
    let liveSamples = null, liveCtx = null;
    function startLiveMeter(stream) {
      liveSamples = null;
      try {
        const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
        liveCtx = new AC();
        liveCtx.resume?.();
        const src = liveCtx.createMediaStreamSource(stream);
        const an = liveCtx.createAnalyser(); an.fftSize = 512;
        src.connect(an);
        const buf = new Float32Array(an.fftSize);
        const samples = [];
        every(() => {
          if (!recording) return;
          an.getFloatTimeDomainData(buf);
          let sum = 0; for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
          samples.push(Math.sqrt(sum / buf.length));
        }, 100);
        liveSamples = samples;
      } catch { liveSamples = null; /* sin medidor en vivo: se intenta decodificar, y si no, metrics:'none' */ }
    }
    function liveMetrics() {
      if (!liveSamples || !liveSamples.length) return null;
      let sumSq = 0, quiet = 0;
      for (const s of liveSamples) { sumSq += s * s; if (s < 0.012) quiet++; }
      return { rms: Math.sqrt(sumSq / liveSamples.length), silence: quiet / liveSamples.length, metrics: 'live' };
    }
    async function analyze(blob, seconds) {
      const live = liveMetrics();
      if (live) return voiceScore({ transcript, target, seconds, ...live, blobBytes: blob.size });
      let rms = 0, silence = 1, measured = false;
      try {
        const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
        const ctx = new AC();
        const buf = await ctx.decodeAudioData(await blob.arrayBuffer());
        const data = buf.getChannelData(0);
        let sum = 0, quiet = 0;
        const step = Math.max(1, Math.floor(data.length / 4000));
        let counted = 0;
        for (let i = 0; i < data.length; i += step) { const v = Math.abs(data[i]); sum += v * v; if (v < 0.012) quiet++; counted++; }
        rms = Math.sqrt(sum / Math.max(1, counted)); silence = quiet / Math.max(1, counted);
        measured = counted > 0;
        ctx.close?.();
      } catch { measured = false; }
      /* Si no se pudo medir NADA, no se finge silencio: voiceScore aplica el beneficio de la duda acotado. */
      if (!measured) return voiceScore({ transcript, target, seconds, metrics: 'none', blobBytes: blob.size });
      return voiceScore({ transcript, target, seconds, rms, silence, metrics: 'decode', blobBytes: blob.size });
    }
    function showScore(res, url) {
      result.hidden = false; result.replaceChildren();
      const pct = res.score;
      /* Intentos por frase, persistidos en el plan: solo cuentan los intentos CON VOZ detectada (hablar bajito
       * o con acento cuenta; el silencio y el ruido puro, no — no se puede «pasar» sin decir nada). */
      const prev = plan.days[d.n] || {};
      const attempts = (prev.voiceTries || 0) + (res.validVoice ? 1 : 0);
      const outcome = voiceAttemptOutcome({ score: pct, validVoice: res.validVoice, attempts });
      const passed = outcome !== 'retry';
      const ring = el('div', undefined, 'gm30-score' + (passed ? ' pass' : ' fail'));
      ring.append(el('strong', String(pct)), el('span', '/ 100'));
      result.append(ring);
      let noteText;
      if (outcome === 'pass') noteText = '¡Se te entiende! Puntaje aproximado ' + (res.mode === 'words' ? 'por las palabras que tu equipo reconoció' : 'por tu audio: duración, claridad y ritmo') + '.';
      else if (outcome === 'assisted') noteText = 'Pasas por constancia: lo intentaste ' + attempts + ' veces hablando, y eso también es aprender. Esta frase queda en tu repaso, con prioridad, para pulirla. Sigue.';
      else noteText = 'Te falta un poco: necesitas ' + VOICE_PASS + '. ' + (res.mode === 'words' && res.missing.length ? 'Repite estas palabras: ' + res.missing.join(', ') + '. ' : 'Escucha el modelo lento y dilo completo, con voz clara. ') + (res.validVoice ? 'Si lo intentas una vez más hablando, pasas igual y la frase queda en tu repaso.' : 'Ojo: no detecté tu voz (silencio o ruido no cuentan como intento).');
      result.append(el('p', noteText, 'gm30-score-note'));
      if (url) { const a = el('audio'); a.controls = true; a.src = url; a.className = 'gm30-audio'; result.append(el('p', 'Escúchate (solo existe en tu equipo):', 'gm30-mini'), a); }
      const dayRec = { ...prev, voiceTries: attempts };
      if (res.validVoice) dayRec.voiceLast = pct;
      if (outcome === 'pass') dayRec.voice = Math.max(prev.voice || 0, pct);
      if (outcome === 'assisted') {
        dayRec.voice = Math.max(prev.voice || 0, pct);
        dayRec.voiceAssisted = true;
        /* La frase pasa CON AYUDA: su tarjeta SRS entra ya, con prioridad y vencimiento cercano (+1 día). */
        const due = Math.min(30, d.n + 1);
        const existing = plan.cards.find(c => c.day === d.n && c.due === due && !c.done);
        if (existing) existing.priority = true;
        else plan.cards.push({ day: d.n, due, done: false, priority: true });
      }
      plan.days[d.n] = dayRec;
      writePlan(storage, plan);
      if (passed) {
        go.disabled = false; go.classList.remove('is-off');
        sfx('kelo.sfx.correct');
      } else sfx('kelo.sfx.wrong');
    }
    recBtn.onclick = async () => {
      if (recording) { try { recorder?.stop(); } catch {} try { recog?.stop(); } catch {} return; }
      transcript = null; chunks = [];
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch { status.classList.add('error'); status.textContent = 'Error: no pude usar tu micrófono. Revisa el permiso del navegador y vuelve a tocar «Grabar mi voz»: sin tu voz, este paso no se puede completar.'; return; }
      try {
        recorder = new MediaRecorder(stream);
        recorder.ondataavailable = e => { if (e.data?.size) chunks.push(e.data); };
        recorder.onstop = async () => {
          recording = false;
          try { liveCtx?.close?.(); } catch {} liveCtx = null;
          recBtn.classList.remove('recording');
          recBtn.querySelector('span').textContent = 'Grabar otra vez';
          stream?.getTracks?.().forEach(t => t.stop()); stream = null;
          const seconds = (Date.now() - startedAt) / 1000;
          const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
          const url = URL.createObjectURL(blob);
          status.textContent = 'Procesando tu voz en tu equipo…';
          const res = await analyze(blob, seconds);
          if (!disposed) { status.textContent = 'Listo. Tu puntaje:'; showScore(res, url); }
        };
        recorder.start();
      } catch { recorder = null; }
      const SR = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
      if (SR) {
        try {
          recog = new SR(); recog.lang = 'en-US'; recog.interimResults = false; recog.maxAlternatives = 1;
          recog.onresult = e => { transcript = e.results?.[0]?.[0]?.transcript || transcript; };
          recog.onerror = () => {};
          recog.start();
        } catch { recog = null; }
      }
      recording = true; startedAt = Date.now();
      startLiveMeter(stream);
      status.classList.remove('error');
      recBtn.classList.add('recording');
      recBtn.querySelector('span').textContent = 'Grabando… toca para parar';
      status.textContent = 'Te escucho: di la frase completa, en voz alta.';
      later(() => { if (recording) { try { recorder?.stop(); } catch {} try { recog?.stop(); } catch {} } }, 15000);
    };
    card.append(recBtn, status, result, go);
  }

  /* ——— Paso 5 · EXAMEN (recuperación sin apuntes: 3 preguntas, 5 en los hitos; opciones barajadas) ——— */
  function stepExam() {
    const QS = examQuestions(d, (n) => personalizeDay(DAYS[n - 1], plan.profile));
    let qi = 0;
    const ask = () => {
      const q = QS[qi];
      const card = shell(IX.exam, 'Examen · sin apuntes · pregunta ' + (qi + 1) + ' de ' + QS.length, q.q);
      card.append(el('p', 'De memoria. Así se queda: lo que recuerdas sin mirar es lo que de verdad sabes.', 'gm30-sub'));
      const opts = el('div', undefined, 'gm30-options');
      const fb = el('div', undefined, 'gm30-feedback'); fb.setAttribute('role', 'status'); fb.hidden = true;
      let answered = false;
      const byIndex = [];
      for (const i of shuffledIdx(q.options.length)) {
        const b = btn(q.options[i], () => {
          if (answered) return; answered = true;
          const ok = i === q.correct;
          fb.hidden = false; fb.className = 'gm30-feedback ' + (ok ? 'ok' : 'retry');
          fb.textContent = (ok ? 'Correcto. ' : 'Todavía no. ') + q.why;
          sfx(ok ? 'kelo.sfx.correct' : 'kelo.sfx.wrong');
          byIndex.forEach((x, j) => { x.disabled = true; if (j === q.correct) x.classList.add('right'); else if (j === i) x.classList.add('wrong'); });
          if (ok) { qi++; later(() => qi >= QS.length ? completeDay(false) : ask(), 1300); }
          else {
            const rescue = cta('Repasar la frase y reintentar', () => stepVoice());
            fb.append(el('p', 'Sin castigos raros: vuelves a la frase, la dices en voz alta y el examen se abre otra vez. Así funciona la memoria.', 'gm30-rescue-note'), rescue);
          }
        }, 'gm30-option');
        byIndex[i] = b;
        opts.append(b);
      }
      card.append(opts, fb);
    };
    ask();
  }

  /* ——— Paso 6 · RESULTADO ——— */
  function completeDay(reviewOnly) {
    disposeTimersOnly();
    const first = !plan.days[d.n]?.done;
    plan.days[d.n] = { ...(plan.days[d.n] || {}), done: true, voice: plan.days[d.n]?.voice || VOICE_PASS };
    if (isReview) {
      for (const c of plan.cards) if (c.day === d.n && !c.done && c.due <= (currentPlanDay())) c.done = true;
    }
    if (first && !isReview) {
      plan.xp = (plan.xp || 0) + d.xp;
      for (const cardSrs of srsCardsFor(d.n)) if (!plan.cards.some(c => c.day === cardSrs.day && c.due === cardSrs.due)) plan.cards.push(cardSrs);
    }
    writePlan(storage, plan);
    const card = shell(STEP_NAMES.length - 1, isReview ? 'Repaso hecho' : 'Día ' + d.n + ' completado', isReview ? 'Memoria refrescada.' : 'Hoy hablaste inglés.');
    if (!reduced()) celebrate(card, { pieces: 36 });
    const xpNode = el('p', undefined, 'gm30-xp-big');
    const num = el('strong', '0'); xpNode.append(num, el('span', first && !isReview ? ' XP nuevos · total ' + plan.xp + ' XP' : ' XP · tu voz y tu memoria, al día'));
    countUp(num, first && !isReview ? d.xp : plan.xp || 0);
    card.append(xpNode);
    const next = DAYS[d.n]; // el siguiente día (índice n = día n+1)
    card.append(el('p', isReview ? 'Esta frase vuelve a su ciclo de repaso. Lo que se repite en voz alta, se queda.' :
      d.n >= 30 ? 'Ruta de 30 días completada. Ya conversas en los temas de tu vida — y sigues aprendiendo: el repaso SRS y las lecciones de profundización te mantienen subiendo.' :
      'Mañana: «' + next.title + '». ' + next.hook + ' Y tus repasos de hoy vuelven en 1, 3, 7 y 14 días, justo antes de que los olvides.', 'gm30-sub'));
    if (MILESTONE_TXT[d.n]) { const mile = el('p', undefined, 'gm30-milestone'); mile.append(icon('cap', 16), el('span', ' Hito: ' + MILESTONE_TXT[d.n])); card.append(mile); }
    const back = cta('Volver a la ruta', () => { dispose(); onDone?.(); });
    card.append(back);
  }
  const MILESTONE_TXT = { 7: 'Conversación de supervivencia completa.', 14: 'Hablar con tu jefe sin miedo.', 21: 'Contar tu historia completa.', 30: 'Conversación real de 10 minutos sin ayuda.' };
  function currentPlanDay() { for (let n = 1; n <= 30; n++) if (!plan.days[n]?.done) return n; return 30; }
  function disposeTimersOnly() { timers.forEach(clearTimeout); timers.forEach(clearInterval); }

  stepHook();
  return dispose;
}
