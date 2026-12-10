// KELO Time Rush · PvP — el rival programado (modo «Práctica contra IA»)
// ============================================================================
// GUÍA RÁPIDA PARA QUIEN LLEGA NUEVO
// ----------------------------------------------------------------------------
// Pedido expreso del fundador: «no IA de pago, una que programemos».
// Esto NO es un modelo de lenguaje ni llama a ninguna API externa: es un
// rival virtual con comportamiento PROGRAMADO — perfiles de precisión y
// velocidad escritos a mano, con variación aleatoria inyectable. Cuesta
// $0, funciona sin internet hacia terceros y se puede probar entero con
// un reloj falso y una semilla fija.
//
// Dos piezas:
//   1. El CEREBRO (funciones puras): BOT_PROFILES, effectiveAccuracy,
//      decideAnswer, pickWrongOption, findCorrectIndex. Sin temporizadores
//      ni estado: misma entrada + misma semilla = misma decisión.
//   2. El CONDUCTOR (attachBotDriver): un bucle que, como haría un humano
//      con su teléfono, mira el estado de SU sala (stateFor), espera su
//      «tiempo de pensar» y responde llamando a la MISMA función del motor
//      que usa un humano (engine.answer). Sin atajos: el bot gana poderes,
//      eventos, jefe y muerte súbita con las reglas de todos.
//
// Ajustes «humanos» DECLARADOS (nada de trampas ocultas; se cuentan en la
// pantalla de práctica y en docs-bot-section.md):
//   · Las preguntas de ESCUCHA le cuestan más a todo el mundo: ×0,9.
//   · Las frases largas también: ×0,95.
//   · Fatiga: en el último tercio de la partida baja 0,03 de precisión.
//   · Rubber-band SUAVE: si va perdiendo por más de 300, aprieta +0,05;
//     si va ganando por más de 300, afloja −0,05. La partida se mantiene
//     interesante sin que el bot «haga trampas»: sigue fallando y
//     acertando según su nivel.
// ============================================================================

import { mulberry32, REACTION_EMOJIS } from './engine.mjs';

export { mulberry32 };

/**
 * Perfiles del rival programado. Los números SON el personaje:
 * precisión base (probabilidad de «saber» la respuesta), rango de tiempo
 * de respuesta en ms, probabilidad de usar un poder al tenerlo y de
 * reaccionar a los momentos grandes, y su grito de guerra.
 */
export const BOT_PROFILES = Object.freeze({
  tito: Object.freeze({
    id: 'tito',
    name: 'Tito el Tranquilo',
    emoji: '🐢',
    cry: 'Sin prisa, pero sin pausa',
    accuracy: 0.55,
    delayMin: 2500, delayMax: 4200,
    powerUseProb: 0.3,
    reactionProb: 0.15,
    blurb: 'Acierta ~55% y piensa 2,5–4 s. Para calentar y aprender el juego.',
  }),
  vecina: Object.freeze({
    id: 'vecina',
    name: 'La Vecina Competitiva',
    emoji: '😤',
    cry: '¡A mí no me gana cualquiera!',
    accuracy: 0.70,
    delayMin: 1500, delayMax: 3000,
    powerUseProb: 0.7,
    reactionProb: 0.35,
    blurb: 'Acierta ~70%, ritmo humano (1,5–3 s) y usa sus poderes. El examen justo.',
  }),
  leyenda: Object.freeze({
    id: 'leyenda',
    name: 'KELO-BOT Leyenda',
    emoji: '👑',
    cry: 'Modo leyenda: activado',
    accuracy: 0.85,
    delayMin: 900, delayMax: 1800,
    powerUseProb: 0.9,
    reactionProb: 0.5,
    blurb: 'Acierta ~85% y responde en 0,9–1,8 s. Para cuando te creas mucho.',
  }),
});

/** Ids válidos de nivel, en orden de dificultad. */
export const BOT_LEVELS = Object.freeze(Object.keys(BOT_PROFILES));

/** Perfil por id, o null si el nivel no existe (http.mjs lo valida → 400). */
export function botProfile(level) {
  return BOT_PROFILES[level] ?? null;
}

// Penalización por tipo de pregunta (declarada arriba y en la doc).
export const LISTEN_ACCURACY_FACTOR = 0.9;  // escucha: ×0,9 para todos
export const LONG_ACCURACY_FACTOR = 0.95;   // frase larga: ×0,95
export const FATIGUE_PENALTY = 0.03;        // último tercio: −0,03
export const RUBBER_BAND = 0.05;            // aprieta/afloja: ±0,05
export const RUBBER_BAND_GAP = 300;         // …cuando la diferencia pasa de 300

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

/** ¿La pregunta es «de escucha»? (modo 2 del mazo, como en session.mjs). */
export const isListenItem = (item) => !!item && (item.listen === true || item.mode === 2);

/** ¿Frase larga? Oraciones del corpus o prompts largos: cuestan un poco más. */
export const isLongItem = (item) => !!item
  && (item.kind === 'sentence' || String(item.prompt ?? item.en ?? '').length > 40);

/**
 * Precisión EFECTIVA del bot para ESTA pregunta y ESTE momento de partida.
 * Pura y exportada para poder probarla número a número.
 * @param {object} profile  Un perfil de BOT_PROFILES.
 * @param {object} item     {mode, listen, kind, prompt|en} de la pregunta.
 * @param {object} [ctx]    {progress: 0..1 del mazo, myScore, rivalScore}.
 */
export function effectiveAccuracy(profile, item, ctx = {}) {
  let acc = profile.accuracy;
  if (isListenItem(item)) acc *= LISTEN_ACCURACY_FACTOR;
  if (isLongItem(item)) acc *= LONG_ACCURACY_FACTOR;
  if ((ctx.progress ?? 0) >= 2 / 3) acc -= FATIGUE_PENALTY;
  const gap = (ctx.myScore ?? 0) - (ctx.rivalScore ?? 0);
  if (gap < -RUBBER_BAND_GAP) acc += RUBBER_BAND;      // va perdiendo: aprieta
  else if (gap > RUBBER_BAND_GAP) acc -= RUBBER_BAND;  // va ganando: afloja
  return clamp(acc, 0.05, 0.97);
}

/**
 * La decisión del bot ante una pregunta: ¿la «sabe» y cuánto tarda?
 * `rng` inyectable [0,1): con semilla fija, la partida es reproducible.
 * @returns {{correct:boolean, delayMs:number, accuracy:number}}
 */
export function decideAnswer(profile, item, ctx = {}, rng = Math.random) {
  const accuracy = effectiveAccuracy(profile, item, ctx);
  const correct = rng() < accuracy;
  const delayMs = Math.round(profile.delayMin + rng() * (profile.delayMax - profile.delayMin));
  return { correct, delayMs, accuracy };
}

/**
 * Cuando el bot NO sabe la respuesta, elige una incorrecta «plausible»:
 * baraja las falsas con el rng y se queda la primera (sin patrones fijos
 * tipo «siempre la siguiente»). `question` necesita options+correctIndex.
 */
export function pickWrongOption(question, rng = Math.random) {
  const wrong = (question?.options ?? []).map((_, i) => i).filter((i) => i !== question.correctIndex);
  if (!wrong.length) return question?.correctIndex ?? 0;
  for (let i = wrong.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [wrong[i], wrong[j]] = [wrong[j], wrong[i]];
  }
  return wrong[0];
}

/**
 * Localiza la opción correcta de una pregunta pública usando el corpus
 * (el estado del motor nunca revela correctIndex: el bot, como un humano,
 * «sabe» o no sabe; esto solo traduce su decisión a un índice).
 * Mismo truco que usan las suites: prompt+modo → texto esperado.
 * @returns {{index:number, item:object|null}} index −1 si no se encuentra.
 */
export function findCorrectIndex(question, corpus) {
  if (!question) return { index: -1, item: null };
  const item = (corpus ?? []).find((i) => i && (i.en === question.prompt || i.es === question.prompt)) ?? null;
  if (!item) return { index: -1, item: null };
  const expected = question.mode === 1 ? item.en : item.es;
  return { index: question.options.indexOf(expected), item };
}

/** Qué índice debe pulsar el bot: su decisión de saber, con el giro ESPEJO. */
export function chooseOption(question, correctIndex, knows, rng = Math.random) {
  const withCorrect = { ...question, correctIndex };
  // En ESPEJO «acertar» es EVITAR la correcta: quien sabe, elige una falsa.
  if (question?.mirror) return knows ? pickWrongOption(withCorrect, rng) : correctIndex;
  return knows ? correctIndex : pickWrongOption(withCorrect, rng);
}

// ---------------------------------------------------------------------------
// El conductor: hace jugar al bot dentro de su sala, como un humano más
// ---------------------------------------------------------------------------

const TERMINAL = ['finished', 'abandoned', 'expired', 'cancelled'];
const defaultSchedule = (fn, ms) => { const id = setTimeout(fn, ms); id.unref?.(); return id; };

/**
 * Conecta el cerebro a una sala de práctica ya creada y lo hace jugar.
 * @param {object} engine   El motor PvP (createPvpEngine).
 * @param {string} roomId   Sala de práctica (createPracticeRoom).
 * @param {string} botToken Token del jugador bot (solo vive en el servidor).
 * @param {object} opts
 * @param {object} [opts.profile]  Perfil (si no, se usa opts.level).
 * @param {string} [opts.level]    Id de nivel ('tito'|'vecina'|'leyenda').
 * @param {Array}  opts.corpus     Corpus para localizar respuestas.
 * @param {Function} [opts.rng]    Aleatorio inyectable (tests con semilla).
 * @param {Function} [opts.schedule] (fn, ms) => handle. Inyectable: los
 *        tests lo conectan a su reloj falso y nadie espera de verdad.
 * @param {Function} [opts.now]    Reloj en ms (el mismo del motor en tests).
 * @returns {{stop: Function, profile: object}}
 */
export function attachBotDriver(engine, roomId, botToken, {
  profile, level, corpus, rng = Math.random, schedule = defaultSchedule, now = () => Date.now(),
} = {}) {
  const prof = profile ?? botProfile(level) ?? BOT_PROFILES.vecina;
  let stopped = false;
  let lastAnswerOk = null;   // para decidir la SEGUNDA OPORTUNIDAD
  let seenBoss = false;      // reacciones: cada momento grande, una vez
  let seenSuddenDeath = false;
  let seenStreak5 = false;

  /** Reacción ocasional a los momentos grandes (el motor pone el cooldown). */
  function maybeReact(view) {
    const moments = [];
    if (view.boss && !seenBoss) { seenBoss = true; moments.push('boss'); }
    if (view.state === 'suddendeath' && !seenSuddenDeath) { seenSuddenDeath = true; moments.push('sd'); }
    if ((view.you?.combo ?? 0) >= 5 && !seenStreak5) { seenStreak5 = true; moments.push('streak'); }
    if (!moments.length || rng() >= prof.reactionProb) return;
    const emoji = REACTION_EMOJIS[Math.floor(rng() * REACTION_EMOJIS.length)];
    try { engine.react(roomId, botToken, emoji); } catch { /* cooldown o estado: no pasa nada */ }
  }

  /**
   * Usar un poder antes de responder, si el perfil decide hacerlo.
   * Orden sensato: la SEGUNDA OPORTUNIDAD justo tras fallar; el COMODÍN
   * en escucha; luego los de pregunta (50/50, LUPA) y los que se arman
   * (×2, ESCUDO). Un poder mal pedido lo rechaza el motor y no se gasta.
   */
  function maybeUsePower(view) {
    const powers = view.you?.powers ?? [];
    if (!powers.length || rng() >= prof.powerUseProb) return;
    const q = view.question;
    let power = null;
    if (lastAnswerOk === false && powers.includes('segunda')) power = 'segunda';
    else if (q?.listen && powers.includes('comodin')) power = 'comodin';
    else if (powers.includes('cincuenta')) power = 'cincuenta';
    else if (powers.includes('lupa')) power = 'lupa';
    else if (powers.includes('doble')) power = 'doble';
    else if (powers.includes('escudo')) power = 'escudo';
    if (!power) return;
    try { engine.usePower(roomId, botToken, power); } catch { /* no aplicaba: a responder */ }
  }

  /** Un paso del bucle: mirar la sala y programar el siguiente movimiento. */
  function step() {
    if (stopped) return;
    let view;
    try { view = engine.stateFor(roomId, botToken); }
    catch { stopped = true; return; } // la sala ya no existe: el conductor se retira
    // Terminada NO es el fin del conductor: si el humano vota revancha,
    // el bot debe seguir vivo para la siguiente partida. Solo se retira
    // si la sala se cancela/caduca/abandona de verdad.
    if (TERMINAL.includes(view.state) && view.state !== 'finished') { stopped = true; return; }
    if (view.state === 'finished') { schedule(step, 1500); return; }
    if (view.state === 'waiting' || view.state === 'ready') {
      schedule(step, 400); // el bot espera a que el humano pulse «Listo»
      return;
    }
    if (view.state === 'countdown') {
      schedule(step, Math.max(50, (view.startsAt ?? now()) - now() + 30));
      return;
    }
    // playing | suddendeath
    maybeReact(view);
    // COMBATE: el bot golpea con el mismo motor autoritativo; su
    // precisión de perfil decide si «sabe» cada acción y piensa a
    // ritmo humano (en combate cada acierto es un golpe, no una
    // pregunta larga). Sin poderes ni eventos clásicos aquí.
    if (view.mode === 'combat' && view.combat) {
      const decision = decideAnswer(prof, {}, {
        myScore: view.you.score, rivalScore: view.rival?.score ?? 0,
      }, rng);
      schedule(() => {
        if (stopped) return;
        try {
          const res = engine.combatBotAction(roomId, botToken, decision.correct, rng);
          if (res) lastAnswerOk = res.ok;
        } catch (e) {
          if (e?.code === 'no_jugando' || e?.code === 'sala_no_encontrada') { stopped = true; return; }
        }
        step();
      }, Math.max(700, Math.round(decision.delayMs * 0.8)));
      return;
    }
    const q = view.question;
    if (!q) { schedule(step, 500); return; } // mazo agotado: a esperar el cierre
    const { index: correctIndex, item } = findCorrectIndex(q, corpus);
    const decision = decideAnswer(prof, {
      mode: q.mode, listen: q.listen, kind: item?.kind, prompt: q.prompt,
    }, {
      progress: q.total ? q.qIndex / q.total : 0,
      myScore: view.you.score, rivalScore: view.rival?.score ?? 0,
    }, rng);
    schedule(() => {
      if (stopped) return;
      // Revalidar: la partida pudo terminar o la pregunta cambiar mientras
      // el bot «pensaba» (en muerte súbita, un fallo rival no: cada uno va
      // a la suya; pero el reloj sí puede haber cerrado la sala).
      let fresh;
      try { fresh = engine.stateFor(roomId, botToken); }
      catch { stopped = true; return; }
      if (!['playing', 'suddendeath'].includes(fresh.state) || fresh.question?.qIndex !== q.qIndex) {
        step();
        return;
      }
      maybeUsePower(fresh);
      // Un poder puede cambiar la pregunta (SEGUNDA OPORTUNIDAD vuelve a
      // la fallada): si cambió, se decide de nuevo en el siguiente paso.
      let current;
      try { current = engine.stateFor(roomId, botToken); }
      catch { stopped = true; return; }
      if (current.question?.qIndex !== q.qIndex) { step(); return; }
      const liveCorrect = findCorrectIndex(current.question, corpus).index;
      const chosen = liveCorrect < 0
        ? Math.floor(rng() * (current.question.options.length || 1))
        : chooseOption(current.question, liveCorrect, decision.correct, rng);
      try {
        const res = engine.answer(roomId, botToken, q.qIndex, chosen);
        lastAnswerOk = res.ok;
        if (res.state === 'suddendeath' && !res.ok) {
          // Falló el desempate: bloqueado 3 s; reintenta al desbloquearse.
          schedule(step, (res.suddenDeath?.lockedMs ?? 3000) + 60);
          return;
        }
      } catch (e) {
        if (e?.code === 'bloqueado_muerte_subita') { schedule(step, 3100); return; }
        if (e?.code === 'no_jugando' || e?.code === 'sala_no_encontrada') { stopped = true; return; }
        // Otro rechazo (pregunta movida, etc.): el siguiente paso re-sincroniza.
      }
      step();
    }, decision.delayMs);
  }

  step();
  return {
    profile: prof,
    stop() { stopped = true; },
  };
}
