// KELO · PvP «Pelea viva» — director de batalla con luchadores recortados.
// ============================================================================
// Qué es: la capa de PRESENTACIÓN que convierte el PvP de Time Rush (Duelo
// Relámpago y Carrera) en una pelea de verdad sobre un ring claro estilo
// Apple: TÚ eres Kelffren (figura recortada sin fondo, poses en
// site/assets/fighters/) y el RIVAL es «EL RETADOR», un luchador DISTINTO
// (sudadera roja, gorra negra al revés, guantes dorados) con sus propias
// poses mirando a la izquierda. Nada de vídeos rectangulares con la calle
// pegada, nada de gemelos oscurecidos con filtros.
//
// CAUSA RAÍZ del desastre anterior (verificado en vivo el 2026-12-10): el
// escenario usaba la clase .pvp-ring, que YA era el anillo SVG de cuenta
// atrás del lobby (pvp.css: «width:56px; height:56px; transform:
// rotate(-90deg)»). La regla del ring no reseteaba ni el tamaño ni el
// transform, así que TODO el escenario heredaba 56×56 px y un giro de −90°:
// luchadores tumbados de costado, nombres en vertical, en una esquina.
// Solución: el escenario se llama .pvp-arena (nombre único) y el anillo SVG
// conserva .pvp-ring. Que no se vuelvan a mezclar.
//
// Dos piezas, separadas a propósito:
//  1) DIRECTOR PURO (createBattleDirector): traduce los hechos de la
//     batalla que el cliente YA recibe (tus respuestas y las del rival por
//     poll, rachas, HP/diferencia, poderes usados, eventos del mazo, reloj,
//     jefe compartido, resultado) en un GUION { me, rival, fx: [...] }:
//     qué intención pone cada personaje y qué coreografía se ejecuta.
//     No toca el DOM: se prueba en Node sin navegador.
//  2) ESCENARIO DOM (mountBattleStage): monta el ring claro con los dos
//     luchadores recortados y traduce cada intención del director a una
//     de las 5 poses (idle/hit/hurt/win/lose) con crossfade de 120 ms.
//     La animación es del CUERPO (respiración, lanzada, retroceso): la
//     figura JAMÁS se rota — un luchador no es una foto de cartón.
//     Con movimiento reducido (o el modo calma del PvP) solo quedan las
//     poses, sin sacudidas ni zooms.
//
// Ética (regla del proyecto): los golpes son de dibujos animados (estrellas,
// números, rebotes). El rival anima y celebra, pero JAMÁS se burla del
// jugador: cuando el jugador falla, el rival asiente contenido; cuando el
// jugador gana, el rival cae con dignidad (pose lose, sentado). La pose de
// derrota que el perdedor ELIGE en resultados (PR #199: dramática/
// divertida) manda sobre la pose por defecto de su personaje.
//
// Límites honestos: el cliente solo reacciona a lo que el estado del
// servidor expone. Del rival se conoce su marcador/aciertos/respuestas,
// su último poder (lastPower) y su daño al jefe; NO se conoce su combo
// exacto ni el detalle pregunta a pregunta, así que la racha del rival
// se estima contando sus aciertos seguidos entre polls (aproximación
// declarada, solo cosmética). Sin cambios de reglas, servidor, puntuación
// ni balance: si este módulo falla, el PvP sigue igual que antes.
//
// Cómo se usa (60 segundos):
//   import { createBattleDirector, mountBattleStage, warmBattle } from './pvp-kelffren.mjs';
//   const director = createBattleDirector();
//   const stage = mountBattleStage(el, { rivalName: 'María', kind: 'battle' });
//   stage.play(director.start());                        // VS: ambos en guardia
//   stage.play(director.myCorrect({ combo: 3, points: 125 })); // atacas tú
//   stage.play(director.rivalCorrect({ points: 100 }));  // ataca el retador
//   stage.play(director.finish({ winner: 'me' }));       // campeón / con dignidad
//   stage.destroy();
//

import { KF_LINES, KF_BASE } from './kelffren.mjs';

/**
 * Pools de batalla por luchador: la misma rotación «el menos usado» del
 * cerebro individual (#200), pero con una instancia por luchador para que
 * los dos personajes no se copien las poses en espejo.
 */
export const BATTLE_POOLS = {
  arranque: ['fuego'],
  miAcierto: ['celebra', 'fuego', 'pulgar'],
  miCombo: ['fuego', 'risa', 'celebra'],
  golpeado: ['preocupado', 'triste'],          // el que recibe un acierto rival
  retadorAcierto: ['celebra', 'orgulloso', 'fuego'],
  miFallo: ['triste', 'determinado', 'anima'],
  retadorFallo: ['triste', 'preocupado'],
  retadorContenida: ['asentir', 'orgulloso'],    // el Retador cuando TÚ fallas: jamás risa
  jefe: ['concentrado', 'fuego'],
  perdiendo: ['cansado', 'preocupado'],        // HP: vas cayendo por >150
  victoria: ['campeon', 'baile'],
  derrota: ['triste', 'cansado'],
  entrada: ['saludo', 'idle'],
};

/** Poder → pose del que lo usa + efecto visual propio (fx) en el escenario. */
export const POWER_REACTION = {
  escudo: { state: 'determinado', fx: 'shield' },   // burbuja que queda armada
  doble: { state: 'fuego', fx: 'aura' },            // aura dorada hasta responder
  cincuenta: { state: 'concentrado', fx: 'gesture' },
  segunda: { state: 'determinado', fx: 'recover' }, // te recompones con destello
  lupa: { state: 'senala', fx: 'lens' },            // señala + lupa sobre la pregunta
  comodin: { state: 'explica', fx: 'gesture' },
  oir: { state: 'escucha', fx: 'waves' },           // Repetir Audio: ondas sonoras
  gamble: { state: 'fuego', fx: 'aura' },           // Doble o Nada: aura de riesgo
};

/** Evento del mazo → pose de AMBOS + momento de pelea (fx) en el escenario. */
export const EVENT_REACTION = {
  oro: { state: 'sorprendido', fx: 'gold' },        // lluvia dorada; daño en dorado
  niebla: { state: 'escucha', fx: 'fog' },          // niebla CSS sobre el ring
  espejo: { state: 'guino', fx: 'mirror' },         // intercambian lado un instante
  relampago: { state: 'fuego', fx: 'fast' },        // animaciones más cortas
  cadena: { state: 'concentrado', fx: null },
  gigante: { state: 'concentrado', fx: null },
  choque: { state: 'fuego', fx: 'shake' },        // los ataques chocan en el centro
};

/** Retos amistosos de ambiente (sin presión): burbuja rotando si nadie responde. */
export const BATTLE_TAUNTS = [
  '¿Te vas a quedar ahí?', 'Te estoy mirando…', 'Cuando quieras, eh.',
  'Respira… y a por ella.', 'Esto se gana palabra a palabra.',
];

/** Selector «el menos usado» por luchador (anti-repetición, como el #200). */
function createPicker() {
  const used = {};
  let tick = 0;
  return {
    pick(poolName) {
      const pool = BATTLE_POOLS[poolName] || ['idle'];
      let best = pool[0], bestAt = Infinity;
      for (const st of pool) { const at = used[st] || 0; if (at < bestAt) { bestAt = at; best = st; } }
      used[best] = ++tick;
      return best;
    },
    mark(state) { used[state] = ++tick; },
  };
}

/** Nivel del golpe según la racha: 0 normal · 1 combo ×2 · 2 doble (×3–4) · 3 SUPERNOVA (×5+). */
export function attackTier(combo = 0, supernova = false) {
  if (supernova || combo >= 5) return 3;
  if (combo >= 3) return 2;
  if (combo >= 2) return 1;
  return 0;
}

/**
 * Cerebro puro de la batalla. Cada método devuelve un guion
 * { me, rival, fx } (null = ese luchador no cambia de pose) y fx es la
 * lista de efectos de coreografía para el escenario DOM.
 */
export function createBattleDirector() {
  const mePick = createPicker();
  const rvPick = createPicker();
  let firstMyFail = false;       // tu primer fallo de la batalla: triste SIEMPRE
  let rivalHitStreak = 0;        // aciertos seguidos del Retador (estimados por poll)
  let bossActive = false;
  let lowTimeDone = false;
  let swingBand = 'even';        // banda de diferencia ya escenificada
  let raceLeader = null;         // quién manda en la Carrera (por preguntas)
  let finished = false;

  const S = (me, rival, fx = []) => ({ me, rival, fx });

  return {
    get bossActive() { return bossActive; },

    /** Lobby: tú saludas; el Retador espera en guardia tranquila. */
    lobby() { return S(mePick.pick('entrada'), 'idle'); },

    /** Arranque / pantalla VS: los dos en fuego, frente a frente. */
    start() { return S('fuego', 'fuego', [{ type: 'zoom' }]); },

    /** Aciertas TÚ: atacas; el Retador recibe (preocupado/triste, sin humillación). */
    myCorrect({ combo = 0, perfect = false, supernova = false, points = 0, final = false, event = null } = {}) {
      rivalHitStreak = 0;
      const tier = attackTier(combo, supernova);
      const me = combo >= 3 ? mePick.pick('miCombo') : mePick.pick('miAcierto');
      const rival = rvPick.pick('golpeado');
      const target = bossActive ? 'boss' : 'rival';
      const fx = [{ type: 'attack', by: 'me', tier, crit: !!perfect, target }];
      if (target === 'rival' && points > 0) fx.push({ type: 'damage', target: 'rival', points, gold: event === 'oro' });
      if (tier === 3) fx.push({ type: 'shake' });
      if (final) fx.push({ type: 'slowmo', who: 'me' });
      return S(me, rival, fx);
    },

    /** Acierta el RETADOR: ataca él; tú recibes (preocupado/determinado). */
    rivalCorrect({ points = 0, final = false } = {}) {
      rivalHitStreak++;
      const tier = attackTier(rivalHitStreak, false);
      const rival = rivalHitStreak >= 3 ? 'fuego' : rvPick.pick('retadorAcierto');
      const me = mePick.pick('golpeado');
      const target = bossActive ? 'boss' : 'me';
      const fx = [{ type: 'attack', by: 'rival', tier, crit: false, target }];
      if (target === 'me' && points > 0) fx.push({ type: 'damage', target: 'me', points, gold: false });
      if (final) fx.push({ type: 'slowmo', who: 'rival' });
      return S(me, rival, fx);
    },

    /** Fallas TÚ: tu golpe se va al aire y el Retador lo esquiva, contenido. */
    myWrong({ shieldSaved = false } = {}) {
      rivalHitStreak = 0;
      if (shieldSaved) // el ESCUDO absorbió el fallo: te recompones, no caes
        return S('determinado', rvPick.pick('retadorContenida'), [{ type: 'recover', who: 'me' }]);
      let me;
      if (!firstMyFail) { firstMyFail = true; me = 'triste'; mePick.mark(me); }
      else me = mePick.pick('miFallo');
      return S(me, rvPick.pick('retadorContenida'),
        [{ type: 'whiff', by: 'me' }, { type: 'dodge', who: 'rival' }], );
    },

    /** Falla el RETADOR: su golpe se va al aire; tú lo esquivas sin burlarte. */
    rivalWrong() {
      rivalHitStreak = 0;
      return S(mePick.pick('retadorContenida'), rvPick.pick('retadorFallo'),
        [{ type: 'whiff', by: 'rival' }, { type: 'dodge', who: 'me' }]);
    },

    /** Usas un poder: tu gesto + su efecto; el Retador se sorprende. */
    myPower(power) {
      const meta = POWER_REACTION[power];
      if (!meta) return S(null, null);
      return S(meta.state, 'sorprendido', [{ type: meta.fx, who: 'me' }]);
    },

    /** El Retador usa un poder (lastPower del estado): su gesto; tú, sorprendido. */
    rivalPower(power) {
      const meta = POWER_REACTION[power];
      if (!meta) return S(null, null);
      return S('sorprendido', meta.state, [{ type: meta.fx, who: 'rival' }]);
    },

    /** Repetir Audio (botón de escucha): pose de escucha con ondas. */
    hear() { return S('escucha', 'piensa', [{ type: 'waves', who: 'me' }]); },

    /** Evento del mazo al empezar la pregunta: momento de pelea para ambos. */
    questionEvent(type) {
      const meta = EVENT_REACTION[type];
      if (!meta) return S(null, null);
      const fx = meta.fx ? [{ type: meta.fx }] : [];
      if (type === 'oro') fx.push({ type: 'zoom' });
      return S(meta.state, meta.state, fx);
    },

    /** Entra el JEFE FINAL compartido: tercer objetivo en el ring. */
    bossStart() {
      bossActive = true;
      return S(mePick.pick('jefe'), rvPick.pick('jefe'), [{ type: 'bossIn' }, { type: 'zoom' }]);
    },

    /** Golpe al jefe (lo detecta el HUD por el daño de cada uno). */
    bossHit(by, { points = 0 } = {}) {
      const fx = [{ type: 'attack', by, tier: 1, crit: false, target: 'boss' }];
      if (points > 0) fx.push({ type: 'damage', target: 'boss', points, gold: false });
      return S(null, null, fx);
    },

    /** Últimos 10 s (una sola vez): los dos apuran. */
    lowTime() {
      if (lowTimeDone) return S(null, null);
      lowTimeDone = true;
      return S('apura', 'apura');
    },

    /** «CUERPO A CUERPO» (final apretado): concentrados, pegados al centro. */
    closeCombat() {
      return S('concentrado', 'concentrado', [{ type: 'closeCombat' }]);
    },

    /** Muerte súbita: concentración extrema y cámara que se acerca. */
    suddenDeath() {
      return S('concentrado', 'fuego', [{ type: 'zoom' }, { type: 'shake' }]);
    },

    /**
     * Balance de HP por poll: solo escenifica al CAMBIAR de banda para no
     * pisar las reacciones de respuesta. diff = mis puntos − los del rival.
     */
    scoreSwing(diff, { comeback = false } = {}) {
      if (finished) return S(null, null);
      if (comeback) return S('orgulloso', rvPick.pick('golpeado'));
      const band = diff <= -150 ? 'losingBig' : diff < 0 ? 'losing' : diff >= 150 ? 'winningBig' : diff > 0 ? 'winning' : 'even';
      if (band === swingBand) return S(null, null);
      swingBand = band;
      if (band === 'losingBig') return S(mePick.pick('perdiendo'), null);
      if (band === 'winningBig') return S(null, rvPick.pick('perdiendo'));
      return S(null, null);
    },

    /**
     * Carrera: cambio de líder por preguntas respondidas. Adelantas →
     * orgulloso + estela; te adelantan → apuras/preocupado.
     */
    raceLead(leader) {
      if (leader === raceLeader || !leader) return S(null, null);
      raceLeader = leader;
      if (leader === 'me') return S('orgulloso', rvPick.pick('golpeado'), [{ type: 'overtake', by: 'me' }]);
      return S('apura', 'orgulloso', [{ type: 'overtake', by: 'rival' }]);
    },

    /** Veredicto: ganador campeón/baile (con slow-motion), perdedor con dignidad. */
    finish({ winner = 'draw', pose = '' } = {}) {
      finished = true;
      if (winner === 'draw') return S('asentir', 'asentir');
      const winFx = [{ type: 'slowmo', who: winner }, { type: 'zoom' }];
      if (winner === 'me') return S(mePick.pick('victoria'), rvPick.pick('derrota'), winFx);
      // Perdiste tú: tu pose la manda TU elección (PR #199), no el director.
      const me = pose === 'fun' ? 'risa' : pose === 'drama' ? 'triste' : mePick.pick('derrota');
      return S(me, rvPick.pick('victoria'), winFx);
    },

    /** Cambias tu pose de derrota en resultados: se aplica al momento. */
    pose(pose) {
      return S(pose === 'fun' ? 'risa' : 'triste', null);
    },
  };
}

// ===========================================================================
// LUCHADORES RECORTADOS — poses con alfa en site/assets/fighters/.
// Kelffren (kel-*) mira a la DERECHA; el Retador (riv-*) mira a la
// IZQUIERDA. Son dos personajes distintos, generados por separado:
// prohibido espejar o filtrar uno para fingir al otro.
// ===========================================================================

/** Carpeta de las figuras (relativa a time-rush/, como el resto de assets). */
export const FIGHTER_BASE = KF_BASE + 'fighters/';

/** Las 5 poses de cada luchador. */
export const FIGHTER_POSES = ['idle', 'hit', 'hurt', 'win', 'lose'];

/**
 * Intención del director → pose visible. El director habla en estados del
 * catálogo Kelffren (fuego, celebra, triste…); el escenario los traduce:
 * guardia y gestos → idle · ataque y celebración corta → hit · golpe
 * recibido y caída → hurt · victoria → win. (La pose 'lose' la fija el
 * escenario en resultados para el perdedor, ver finishPose.)
 */
export const STATE_POSE = {
  idle: 'idle', saludo: 'idle', escucha: 'idle', piensa: 'idle',
  asentir: 'idle', concentrado: 'idle', determinado: 'idle',
  orgulloso: 'idle', senala: 'idle', explica: 'idle', guino: 'idle',
  apura: 'idle', anima: 'idle',
  fuego: 'hit', celebra: 'hit', pulgar: 'hit',
  preocupado: 'hurt', triste: 'hurt', cansado: 'hurt', sorprendido: 'hurt',
  campeon: 'win', baile: 'win', risa: 'win',
};

/** Ruta de la figura de un luchador ('me' = Kelffren, 'rival' = el Retador). */
export function fighterSrc(who, pose) {
  return `${FIGHTER_BASE}${who === 'me' ? 'kel' : 'riv'}-${pose}.webp`;
}

/** Precarga las 10 figuras (tras entrar en la sala, nunca antes). */
export function warmBattle() {
  if (typeof Image === 'undefined') return;
  for (const who of ['me', 'rival'])
    for (const pose of FIGHTER_POSES) { const i = new Image(); i.src = fighterSrc(who, pose); }
}

// ===========================================================================
// ESCENARIO DOM — UN solo ring claro estilo Apple con los dos luchadores
// recortados. La clase es .pvp-arena (única): .pvp-ring es el anillo SVG
// de cuenta atrás del lobby y NO se toca desde aquí.
// ===========================================================================

const HOLD_MS = 750;   // una pose se saborea al menos esto antes de cambiar
const POKE_MS = 980;   // hit/hurt vuelven solos a guardia tras esto
const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Monta el ring en `el`. kind: 'lobby' | 'vs' | 'battle' | 'results' (tamaño).
 * Con race:true el ring es una pista clara: los luchadores avanzan por progreso.
 * rivalBadge: insignia opcional junto al nombre del rival (en práctica, el
 * emoji del nivel de la IA: 🐢/😤/👑).
 * Devuelve { play, setArmed, setHp, raceProgress, destroy }.
 */
export function mountBattleStage(el, { still = false, kind = 'battle', race = false, rivalName = 'Rival', myName = 'Tú', rivalBadge = '' } = {}) {
  if (!el) return null;
  const calm = still || reduced();
  el.innerHTML = `
    <div class="pvp-arena kind-${kind}${race ? ' race' : ''}${calm ? ' calm' : ''}" data-arena>
      <div class="pvp-arena-floor" aria-hidden="true"></div>
      <div class="pvp-bossfx" data-boss hidden aria-hidden="true"><span class="pvp-bossicon">👹</span><span class="pvp-bosslabel">JEFE</span></div>
      <div class="pvp-fighter me" data-fighter="me">
        <span class="pvp-fighter-bubble" data-bubble hidden></span>
        <div class="pvp-fighter-body" data-body>
          <img class="pvp-fighter-img on" data-img-front alt="" draggable="false">
          <img class="pvp-fighter-img" data-img-back alt="" draggable="false">
          <span class="pvp-shieldfx" data-shield hidden aria-hidden="true"></span>
        </div>
        <div class="pvp-fighter-plate">
          <span class="pvp-fighter-hp"><i data-hp style="width:50%"></i></span>
          <span class="pvp-fighter-name">${myName}</span>
          <span class="pvp-clash-dots" data-clash-dots hidden aria-hidden="true"></span>
        </div>
      </div>
      <div class="pvp-fighter rival" data-fighter="rival">
        <span class="pvp-fighter-bubble" data-bubble hidden></span>
        <div class="pvp-fighter-body" data-body>
          <img class="pvp-fighter-img on" data-img-front alt="" draggable="false">
          <img class="pvp-fighter-img" data-img-back alt="" draggable="false">
          <span class="pvp-shieldfx" data-shield hidden aria-hidden="true"></span>
        </div>
        <div class="pvp-fighter-plate">
          <span class="pvp-fighter-hp"><i data-hp style="width:50%"></i></span>
          <span class="pvp-fighter-name">${rivalBadge ? `<em class="pvp-rivalbadge">${rivalBadge}</em> ` : ''}${rivalName}</span>
          <span class="pvp-clash-dots" data-clash-dots hidden aria-hidden="true"></span>
        </div>
      </div>
      <div class="pvp-fx-layer" data-fx aria-hidden="true"></div>
      <div class="pvp-fogfx" data-fog hidden aria-hidden="true"></div>
    </div>`;
  const arena = el.querySelector('[data-arena]');
  const fxLayer = el.querySelector('[data-fx]');
  const fighters = {};
  let destroyed = false, lastActionAt = Date.now(), tauntIdx = 0, fastUntil = 0;

  // --- Poses con crossfade (dos <img> por luchador, sin parpadeo) ----------
  function setPose(f, pose) {
    if (!FIGHTER_POSES.includes(pose) || f.pose === pose) return;
    f.pose = pose;
    f.el.dataset.pose = pose;
    const front = f.front, back = f.back;
    back.src = fighterSrc(f.who, pose);
    const swap = () => {
      if (destroyed) return;
      back.classList.add('on'); front.classList.remove('on');
      f.front = back; f.back = front;
    };
    if (back.complete && back.naturalWidth) swap();
    else { back.onload = swap; back.onerror = swap; }
    // Golpe dado o recibido: se saborea y se vuelve a guardia (menos en
    // resultados, donde la pose final ES el retrato de la partida).
    clearTimeout(f.returnT);
    if (kind !== 'results' && (pose === 'hit' || pose === 'hurt')) {
      f.returnT = setTimeout(() => {
        if (destroyed || f.pose !== pose) return;
        f.state = 'idle';
        setPose(f, 'idle');
      }, POKE_MS);
    }
  }

  function showBubble(f, state, forceText) {
    const b = f.el.querySelector('[data-bubble]');
    if (!b) return;
    const lines = KF_LINES[state] || [];
    const text = forceText || (lines.length ? lines[f.lineIdx++ % lines.length] : '');
    if (!text) { b.hidden = true; return; }
    b.textContent = text; b.hidden = false;
    clearTimeout(f.bubbleT);
    f.bubbleT = setTimeout(() => { b.hidden = true; }, 1900);
  }

  function setState(who, state, { force = false } = {}) {
    const f = fighters[who];
    if (!f || !STATE_POSE[state] || f.state === state) return;
    const now = Date.now();
    if (!force && now < f.holdUntil) { // respeta el saboreo mínimo de la pose anterior
      f.pending = state;
      clearTimeout(f.holdT);
      f.holdT = setTimeout(() => { const p = f.pending; f.pending = null; if (p) setState(who, p, { force: true }); }, f.holdUntil - now);
      return;
    }
    f.state = state;
    f.holdUntil = now + HOLD_MS;
    f.el.dataset.state = state;
    setPose(f, STATE_POSE[state]);
    showBubble(f, state);
    if (state === 'triste') { // tristeza breve: enseguida se recompone
      clearTimeout(f.tristeT);
      f.tristeT = setTimeout(() => { if (f.state === 'triste') setState(who, who === 'me' ? 'determinado' : 'preocupado', { force: true }); }, 1600);
    }
  }

  for (const who of ['me', 'rival']) {
    const fEl = el.querySelector(`[data-fighter="${who}"]`);
    const front = fEl.querySelector('[data-img-front]');
    front.src = fighterSrc(who, 'idle');
    fighters[who] = {
      who, el: fEl, body: fEl.querySelector('[data-body]'),
      front, back: fEl.querySelector('[data-img-back]'),
      state: '', pose: '', holdUntil: 0, pending: null, lineIdx: 0,
    };
    setState(who, 'idle', { force: true });
  }

  // --- Coreografía: SOLO traslaciones y opacidad. La figura nunca rota. ----
  const anim = (target, frames, opts) => {
    if (calm || !target?.animate) return null;
    const fast = Date.now() < fastUntil ? 0.6 : 1; // Ronda Relámpago: todo más corto
    return target.animate(frames, { ...(opts || {}), duration: (opts?.duration || 300) * fast, easing: opts?.easing || 'ease-out' });
  };
  const center = (target) => {
    const r = target.getBoundingClientRect(), rr = arena.getBoundingClientRect();
    return { x: r.left - rr.left + r.width / 2, y: r.top - rr.top + r.height * 0.38 };
  };
  function burst(atEl, { gold = false, n = 6 } = {}) {
    if (calm || !atEl) return;
    const { x, y } = center(atEl);
    for (let i = 0; i < n; i++) {
      const s = document.createElement('i');
      s.className = 'pvp-star' + (gold ? ' gold' : '');
      s.textContent = '✦';
      s.style.left = x + 'px'; s.style.top = y + 'px';
      fxLayer.append(s);
      const ang = (i / n) * Math.PI * 2 + Math.random() * 0.5;
      const d = 26 + Math.random() * 30;
      const a = s.animate([
        { transform: 'translate(-50%,-50%) scale(.6)', opacity: 1 },
        { transform: `translate(${Math.cos(ang) * d - 6}px,${Math.sin(ang) * d - 6}px) scale(1.15)`, opacity: 0 },
      ], { duration: 480, easing: 'ease-out' });
      if (a) a.onfinish = () => s.remove(); else s.remove();
    }
  }
  function damageNumber(target, points, gold) {
    const atEl = target === 'boss' ? arena.querySelector('[data-boss]') : fighters[target]?.el;
    if (!atEl || !points) return;
    const { x, y } = center(atEl);
    const s = document.createElement('b');
    s.className = 'pvp-dmgnum' + (gold ? ' gold' : '');
    s.textContent = '−' + points;
    s.style.left = x + 'px'; s.style.top = (y - 18) + 'px';
    fxLayer.append(s);
    const a = s.animate([
      { transform: 'translate(-50%,0) scale(.8)', opacity: 0 },
      { transform: 'translate(-50%,-14px) scale(1.12)', opacity: 1, offset: 0.25 },
      { transform: 'translate(-50%,-52px) scale(1)', opacity: 0 },
    ], { duration: 950, easing: 'ease-out' });
    if (a) a.onfinish = () => s.remove(); else setTimeout(() => s.remove(), 950);
  }
  function attackFx(fx) {
    const atk = fighters[fx.by];
    if (!atk) return;
    const bossEl = arena.querySelector('[data-boss]');
    const tgt = fx.target === 'boss' ? null : fighters[fx.target];
    const dir = fx.target === 'boss' ? 0 : (fx.by === 'me' ? 1 : -1); // al jefe: hacia el centro
    // Lanzada PROPORCIONAL al hueco real: se mide la distancia entre la
    // figura del atacante y la del objetivo y se avanza hasta que el puño
    // toque (penetre unos px) el cuerpo/guante rival. Con la lanzada fija
    // de 26 px el golpe se quedaba en el aire: dos poses sueltas, sin
    // impacto. Simétrico en ambos sentidos (se mide por rects, no por
    // constantes). Al jefe (centrado, detrás) basta el avance corto fijo.
    let dist = fx.target === 'boss' ? 12 : 26 + fx.tier * 8;
    if (tgt) {
      const aR = atk.front.getBoundingClientRect(), tR = tgt.front.getBoundingClientRect();
      if (aR.width && tR.width) {
        const gap = fx.by === 'me' ? tR.left - aR.right : aR.left - tR.right;
        dist = Math.max(18, Math.min(178, gap - 4)) + fx.tier * 3;
      }
    }
    const dur = 300 + fx.tier * 60;
    const up = fx.target === 'boss' ? -10 : 0;
    setPose(atk, 'hit'); // el puño sale con la lanzada
    // Estela de color tras el atacante (azul tú / roja rival, como la
    // referencia): el efecto dice quién pega sin leer nada.
    atk.el.classList.add('ag-attacking');
    setTimeout(() => atk.el.classList.remove('ag-attacking'), dur + 80);
    anim(atk.el, [
      { transform: 'translate(0,0)' },
      { transform: `translate(${dir * dist}px,${up}px)`, offset: 0.42 },
      { transform: 'translate(0,0)' },
    ], { duration: dur, easing: 'cubic-bezier(.22,1,.36,1)' });
    // El impacto (pose hurt + estrellas) coincide con el PICO de la
    // lanzada (offset 0.42), no con un temporizador fijo desalineado.
    setTimeout(() => {
      if (destroyed) return;
      if (tgt) { // destello dorado en el punto de impacto (referencia)
        const flash = document.createElement('i');
        flash.className = 'ag-impact-flash';
        const aR2 = atk.front.getBoundingClientRect(), tR2 = tgt.front.getBoundingClientRect();
        const arR = arena.getBoundingClientRect();
        flash.style.left = ((fx.by === 'me' ? tR2.left : tR2.right) - arR.left) + 'px';
        flash.style.top = (Math.min(aR2.top, tR2.top) - arR.top + 46) + 'px';
        fxLayer.append(flash);
        const fa = flash.animate([
          { transform: 'translate(-50%,-50%) scale(.3) rotate(0deg)', opacity: 1 },
          { transform: 'translate(-50%,-50%) scale(1.5) rotate(24deg)', opacity: 0 },
        ], { duration: 420, easing: 'ease-out' });
        if (fa) fa.onfinish = () => flash.remove(); else flash.remove();
        tgt.el.classList.add('ag-hurt');
        setTimeout(() => tgt.el.classList.remove('ag-hurt'), 520);
        // impacto: pose hurt; el cuerpo AGUANTA el contacto un
        // instante y DESPUÉS retrocede + sacudida HORIZONTAL (sin rotar)
        setPose(tgt, 'hurt');
        anim(tgt.el, [
          { transform: 'translate(0,0)', offset: 0 },
          { transform: 'translate(0,0)', offset: 0.22 },
          { transform: `translate(${dir * 12}px,0)`, offset: 0.48 },
          { transform: `translate(${dir * -3}px,0)`, offset: 0.68 },
          { transform: `translate(${dir * 3}px,0)`, offset: 0.85 },
          { transform: 'translate(0,0)', offset: 1 },
        ], { duration: 460 });
        burst(tgt.el, { gold: fx.crit, n: fx.crit ? 9 : 6 });
        if (fx.crit) // crítico: destello breve sobre el que recibe
          anim(tgt.body, [{ filter: 'brightness(1)' }, { filter: 'brightness(1.55)', offset: 0.35 }, { filter: 'brightness(1)' }], { duration: 320 });
      } else if (bossEl && !bossEl.hidden) { // el jefe se sacude en horizontal
        anim(bossEl, [
          { transform: 'translate(-50%,0)' },
          { transform: 'translate(calc(-50% - 4px),0)', offset: 0.3 },
          { transform: 'translate(calc(-50% + 4px),0)', offset: 0.6 },
          { transform: 'translate(-50%,0)' },
        ], { duration: 320 });
        burst(bossEl, { gold: fx.crit, n: 6 });
      }
    }, Math.round(dur * 0.42));
    if (fx.tier >= 3) { // SUPERNOVA: anillo de onda sobre el ring
      const w = document.createElement('i');
      w.className = 'pvp-wave-ring';
      const { x, y } = center(atk.el);
      w.style.left = x + 'px'; w.style.top = y + 'px';
      fxLayer.append(w);
      const wa = w.animate([
        { transform: 'translate(-50%,-50%) scale(.2)', opacity: 0.9 },
        { transform: 'translate(-50%,-50%) scale(2.6)', opacity: 0 },
      ], { duration: 620, easing: 'ease-out' });
      if (wa) wa.onfinish = () => w.remove(); else w.remove();
    }
  }

  const fxHandlers = {
    attack: attackFx,
    damage: (fx) => damageNumber(fx.target, fx.points, fx.gold),
    whiff: (fx) => { const f = fighters[fx.by]; if (!f) return; setPose(f, 'hit');
      anim(f.el, [
        { transform: 'translate(0,0)' },
        { transform: `translate(${fx.by === 'me' ? 14 : -14}px,2px)`, offset: 0.4 },
        { transform: 'translate(0,0)' }], { duration: 330 }); },
    dodge: (fx) => { const f = fighters[fx.who]; if (f) anim(f.el, [
      { transform: 'translate(0,0)' },
      { transform: `translate(${fx.who === 'me' ? -13 : 13}px,0)`, offset: 0.35 },
      { transform: 'translate(0,0)' }], { duration: 300 }); },
    shield: (fx) => { const f = fighters[fx.who]; const s = f?.el.querySelector('[data-shield]'); if (s) { s.hidden = false; anim(s, [{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 280 }); } },
    aura: (fx) => { fighters[fx.who]?.el.classList.add('aura'); },
    recover: (fx) => { const f = fighters[fx.who]; if (f) { burst(f.el, { n: 5 }); anim(f.body, [{ filter: 'brightness(1)' }, { filter: 'brightness(1.5)', offset: 0.4 }, { filter: 'brightness(1)' }], { duration: 420 }); } },
    gesture: () => {},
    lens: () => { const s = document.createElement('i'); s.className = 'pvp-lensfx'; s.textContent = '🔍'; fxLayer.append(s);
      const a = s.animate([{ transform: 'translate(6%,0)', opacity: 0 }, { transform: 'translate(120%,-6px)', opacity: 1, offset: 0.3 }, { transform: 'translate(230%,0)', opacity: 0 }], { duration: 1250, easing: 'ease-in-out' });
      if (a) a.onfinish = () => s.remove(); else s.remove(); },
    waves: (fx) => { const f = fighters[fx.who]; if (!f) return; const { x, y } = center(f.el);
      for (let i = 0; i < 3; i++) { const s = document.createElement('i'); s.className = 'pvp-wave-ring small'; s.style.left = x + 'px'; s.style.top = y + 'px'; fxLayer.append(s);
        const a = s.animate([{ transform: 'translate(-50%,-50%) scale(.15)', opacity: 0.8 }, { transform: 'translate(-50%,-50%) scale(1.5)', opacity: 0 }], { duration: 800, delay: i * 140, easing: 'ease-out' });
        if (a) a.onfinish = () => s.remove(); else s.remove(); } },
    gold: () => { arena.classList.add('golden'); setTimeout(() => arena.classList.remove('golden'), 2600);
      if (!calm) for (let i = 0; i < 10; i++) { const s = document.createElement('i'); s.className = 'pvp-gold-drop'; s.textContent = '✦';
        s.style.left = (8 + Math.random() * 84) + '%'; fxLayer.append(s);
        const a = s.animate([{ transform: 'translateY(-8px)', opacity: 0 }, { transform: 'translateY(10px)', opacity: 1, offset: 0.2 }, { transform: 'translateY(120px)', opacity: 0 }], { duration: 1100 + Math.random() * 500, delay: Math.random() * 350, easing: 'ease-in' });
        if (a) a.onfinish = () => s.remove(); else s.remove(); } },
    fog: () => { const f = arena.querySelector('[data-fog]'); if (f) { f.hidden = false; f.classList.add('on'); setTimeout(() => { f.classList.remove('on'); f.hidden = true; }, 4200); } },
    mirror: () => { arena.classList.add('mirrored'); setTimeout(() => arena.classList.remove('mirrored'), 2400); },
    fast: () => { fastUntil = Date.now() + 6000; },
    bossIn: () => { const b = arena.querySelector('[data-boss]'); if (b) { b.hidden = false; anim(b, [{ transform: 'translate(-50%,-14px) scale(.7)', opacity: 0 }, { transform: 'translate(-50%,0) scale(1)', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.22,1,.36,1)' }); } },
    zoom: () => anim(arena, [{ transform: 'scale(1)' }, { transform: 'scale(1.03)', offset: 0.45 }, { transform: 'scale(1)' }], { duration: 520 }),
    shake: () => anim(arena, [{ transform: 'translate(0,0)' }, { transform: 'translate(-4px,0)', offset: 0.25 }, { transform: 'translate(4px,0)', offset: 0.5 }, { transform: 'translate(-2px,0)', offset: 0.75 }, { transform: 'translate(0,0)' }], { duration: 300 }),
    closeCombat: () => arena.classList.add('close'),
    overtake: (fx) => { const f = fighters[fx.by]; if (f) burst(f.el, { n: 4 }); },
    slowmo: (fx) => { const f = fighters[fx.who]; if (f) anim(f.el, [{ transform: 'scale(1)' }, { transform: 'scale(1.05)', offset: 0.4 }, { transform: 'scale(1)' }], { duration: 900, easing: 'ease-in-out' }); },
  };

  // Pausa de la respiración fuera de pantalla (ahorro de batería).
  let io = null;
  if (typeof IntersectionObserver !== 'undefined') {
    io = new IntersectionObserver((entries) => {
      for (const e of entries) arena.classList.toggle('offscreen', !e.isIntersecting);
    }, { threshold: 0.05 });
    io.observe(arena);
  }

  // Ambiente sin tiempos muertos: si nadie responde en ~6 s, reto amistoso.
  const ambient = setInterval(() => {
    if (destroyed || kind !== 'battle' || (typeof document !== 'undefined' && document.hidden)) return;
    if (Date.now() - lastActionAt < 6000) return;
    lastActionAt = Date.now();
    const who = tauntIdx % 2 === 0 ? 'me' : 'rival';
    showBubble(fighters[who], '', BATTLE_TAUNTS[tauntIdx % BATTLE_TAUNTS.length]);
    tauntIdx++;
  }, 3000);

  return {
    /** Ejecuta un guion del director: poses + coreografía. */
    play(script) {
      if (!script || destroyed) return;
      lastActionAt = Date.now();
      // El aura de ×2/Doble o Nada dura hasta la siguiente respuesta.
      if ((script.fx || []).some((f) => f.type === 'attack' || f.type === 'whiff'))
        for (const f of Object.values(fighters)) f.el.classList.remove('aura');
      if (script.me) setState('me', script.me);
      if (script.rival) setState('rival', script.rival);
      for (const fx of script.fx || []) { const h = fxHandlers[fx.type]; if (h) h(fx); }
    },
    /** Refleja poderes armados persistentes (escudo visible, aura de ×2). */
    setArmed({ shield = false, double = false } = {}) {
      const f = fighters.me;
      const s = f.el.querySelector('[data-shield]');
      if (s) s.hidden = !shield;
      f.el.classList.toggle('aura', !!double);
    },
    /** HP de las placas del ring (fracciones 0..1 de cada luchador). */
    setHp(myFrac, rivalFrac) {
      const put = (f, frac) => {
        const bar = f.el.querySelector('[data-hp]');
        if (bar) bar.style.width = `${Math.round(Math.max(0, Math.min(1, frac)) * 100)}%`;
      };
      put(fighters.me, myFrac);
      put(fighters.rival, rivalFrac);
    },
    /**
     * Retrato final en resultados: ganador en pose win con salto suave;
     * perdedor en pose lose, sentado con dignidad (jamás tumbado ni girado).
     * En empate, ambos en guardia serena.
     */
    finishPose(winner = 'draw') {
      if (destroyed) return;
      const settle = (f, pose) => {
        clearTimeout(f.returnT); clearTimeout(f.holdT); f.pending = null;
        f.state = pose === 'win' ? 'campeon' : pose === 'lose' ? 'cansado' : 'idle';
        setPose(f, pose);
      };
      if (winner === 'draw') { settle(fighters.me, 'idle'); settle(fighters.rival, 'idle'); return; }
      const w = winner === 'me' ? fighters.me : fighters.rival;
      const l = winner === 'me' ? fighters.rival : fighters.me;
      settle(w, 'win'); settle(l, 'lose');
      w.el.classList.add('champion');
      l.el.classList.add('defeated');
      if (!calm) anim(w.el, [
        { transform: 'translateY(0)' },
        { transform: 'translateY(-12px)', offset: 0.35 },
        { transform: 'translateY(0)', offset: 0.6 },
        { transform: 'translateY(-6px)', offset: 0.8 },
        { transform: 'translateY(0)' },
      ], { duration: 900, easing: 'ease-out' });
    },
    /**
     * EMPUJE CONTINUO (fundador, 2026-12-10): la batalla se empuja hacia
     * un lado según quién va ganando. `frac` 0..1 es el frente (0.5 =
     * centro): si dominas, tu luchador AVANZA por la arena y el rival
     * retrocede hacia su esquina; si pierdes, al revés. Sistema de
     * distancia: cerca del empate se acercan (cuerpo a cuerpo), con
     * dominio claro se separan. Se aplica con la propiedad CSS
     * `translate` (compone con el transform de la coreografía sin
     * pisarla) y transición con rebote suave = física de resorte.
     * En Carrera no aplica: allí el empuje ya es la pista.
     */
    setFront(frac, { clash = false } = {}) {
      if (destroyed || race || kind !== 'battle') return;
      const f = Math.max(0.08, Math.min(0.92, frac));
      const shift = (f - 0.5) * 2 * (clash ? 30 : 22); // avance del que manda
      const approach = (1 - Math.abs(f - 0.5) * 2) * 9; // cerca en el empate
      const cap = (v) => Math.max(-38, Math.min(38, Math.round(v)));
      arena.style.setProperty('--push-me', cap(shift + approach) + 'px');
      arena.style.setProperty('--push-rival', cap(shift - approach) + 'px');
      arena.dataset.front = f > 0.56 ? 'me' : f < 0.44 ? 'rival' : 'even';
    },
    /**
     * Puntos de la secuencia del CHOQUE en las placas (●●○): aciertos de
     * cada luchador dentro del evento. Fuera del choque, ocultos.
     */
    setClashDots(myHits, rivalHits, { active = false, need = 3 } = {}) {
      const put = (f, hits) => {
        const el = f.el.querySelector('[data-clash-dots]');
        if (!el) return;
        el.hidden = !active;
        el.textContent = '●'.repeat(Math.min(need, hits)) + '○'.repeat(Math.max(0, need - hits));
      };
      put(fighters.me, myHits);
      put(fighters.rival, rivalHits);
    },
    /** Carrera: coloca a cada luchador según su progreso real (0..1). */
    raceProgress(myPct, rivalPct) {
      if (!race || destroyed) return;
      lastActionAt = Date.now();
      const place = (f, pct) => { f.el.style.left = (2 + Math.max(0, Math.min(1, pct)) * 62) + '%'; };
      place(fighters.me, myPct);
      place(fighters.rival, rivalPct);
    },
    destroy() {
      destroyed = true;
      clearInterval(ambient);
      if (io) io.disconnect();
      for (const f of Object.values(fighters)) {
        clearTimeout(f.holdT); clearTimeout(f.tristeT); clearTimeout(f.bubbleT); clearTimeout(f.returnT);
      }
    },
  };
}
