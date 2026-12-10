// KELO · PvP «Pelea viva» — director de batalla de Kelffren y la sombra rival.
// ============================================================================
// Qué es: la capa de PRESENTACIÓN que convierte el PvP de Time Rush (Duelo
// Relámpago y Carrera) en una pelea viva con dos personajes 3D: TÚ eres
// Kelffren (clips reales del catálogo del PR #200, en site/assets/) y el
// RIVAL es el mismo modelo presentado como «sombra rival» (filtro CSS
// oscuro/rojizo + insignia roja + su nombre real): se lee como otro
// luchador sin generar ni un solo asset nuevo (presupuesto de media: 0).
//
// Dos piezas, separadas a propósito:
//  1) DIRECTOR PURO (createBattleDirector): traduce los hechos de la
//     batalla que el cliente YA recibe (tus respuestas y las del rival por
//     poll, rachas, HP/diferencia, poderes usados, eventos del mazo, reloj,
//     jefe compartido, resultado) en un GUION { me, rival, fx: [...] }:
//     qué pose pone cada personaje y qué coreografía se ejecuta (ataque,
//     impacto, número de daño con los puntos reales, escudo, aura, niebla…).
//     No toca el DOM: se prueba en Node sin navegador.
//  2) ESCENARIO DOM (mountBattleStage): monta los dos luchadores sin caja
//     (máscara de alfa, como el #200) y ejecuta el guion con CSS/Web
//     Animations (transform/opacity, GPU). Pausa fuera de pantalla y con la
//     pestaña oculta; con movimiento reducido (o el modo calma del PvP)
//     solo quedan las poses, sin sacudidas ni zooms.
//
// Ética (regla del proyecto): los golpes son de dibujos animados (estrellas,
// números, rebotes). La sombra anima y celebra, pero JAMÁS se burla del
// jugador: cuando el jugador falla, la sombra asiente/orgullosa contenida;
// cuando el jugador gana, la sombra cae con dignidad (triste/cansada).
// La pose de derrota que el perdedor ELIGE en resultados (PR #199:
// dramática/divertida) manda sobre la pose por defecto de su personaje.
//
// Límites honestos: el cliente solo reacciona a lo que el estado del
// servidor expone. Del rival se conoce su marcador/aciertos/respuestas,
// su último poder (lastPower) y su daño al jefe; NO se conoce su combo
// exacto ni el detalle pregunta a pregunta, así que la racha de la sombra
// se estima contando sus aciertos seguidos entre polls (aproximación
// declarada, solo cosmética). Sin cambios de reglas, servidor, puntuación
// ni balance: si este módulo falla, el PvP sigue igual que antes.
//
// Cómo se usa (60 segundos):
//   import { createBattleDirector, mountBattleStage, warmBattle } from './pvp-kelffren.mjs';
//   const director = createBattleDirector();
//   const stage = mountBattleStage(el, { rivalName: 'María', kind: 'battle' });
//   stage.play(director.start());                        // VS: ambos en fuego
//   stage.play(director.myCorrect({ combo: 3, points: 125 })); // atacas tú
//   stage.play(director.rivalCorrect({ points: 100 }));  // ataca la sombra
//   stage.play(director.finish({ winner: 'me' }));       // campeón / triste
//   stage.destroy();
//
// Prueba: node --test tests/pvp-kelffren.test.mjs

import { KF_STATES, KF_LINES, kfAsset, kelffrenWarm, KF_BASE } from './kelffren.mjs';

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
  sombraAcierto: ['celebra', 'orgulloso', 'fuego'],
  miFallo: ['triste', 'determinado', 'anima'],
  sombraFallo: ['triste', 'preocupado'],
  sombraContenida: ['asentir', 'orgulloso'],    // la sombra cuando TÚ fallas: jamás risa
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
  let rivalHitStreak = 0;        // aciertos seguidos de la sombra (estimados por poll)
  let bossActive = false;
  let lowTimeDone = false;
  let swingBand = 'even';        // banda de diferencia ya escenificada
  let raceLeader = null;         // quién manda en la Carrera (por preguntas)
  let finished = false;

  const S = (me, rival, fx = []) => ({ me, rival, fx });

  return {
    get bossActive() { return bossActive; },

    /** Lobby: tú saludas; la sombra espera en guardia tranquila. */
    lobby() { return S(mePick.pick('entrada'), 'idle'); },

    /** Arranque / pantalla VS: los dos en fuego, frente a frente. */
    start() { return S('fuego', 'fuego', [{ type: 'zoom' }]); },

    /** Aciertas TÚ: atacas; la sombra recibe (preocupada/triste, sin humillación). */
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

    /** Acierta la SOMBRA: ataca ella; tú recibes (preocupado/determinado). */
    rivalCorrect({ points = 0, final = false } = {}) {
      rivalHitStreak++;
      const tier = attackTier(rivalHitStreak, false);
      const rival = rivalHitStreak >= 3 ? 'fuego' : rvPick.pick('sombraAcierto');
      const me = mePick.pick('golpeado');
      const target = bossActive ? 'boss' : 'me';
      const fx = [{ type: 'attack', by: 'rival', tier, crit: false, target }];
      if (target === 'me' && points > 0) fx.push({ type: 'damage', target: 'me', points, gold: false });
      if (final) fx.push({ type: 'slowmo', who: 'rival' });
      return S(me, rival, fx);
    },

    /** Fallas TÚ: tu golpe se va al aire y la sombra lo esquiva, contenida. */
    myWrong({ shieldSaved = false } = {}) {
      rivalHitStreak = 0;
      if (shieldSaved) // el ESCUDO absorbió el fallo: te recompones, no caes
        return S('determinado', rvPick.pick('sombraContenida'), [{ type: 'recover', who: 'me' }]);
      let me;
      if (!firstMyFail) { firstMyFail = true; me = 'triste'; mePick.mark(me); }
      else me = mePick.pick('miFallo');
      return S(me, rvPick.pick('sombraContenida'),
        [{ type: 'whiff', by: 'me' }, { type: 'dodge', who: 'rival' }], );
    },

    /** Falla la SOMBRA: su golpe se va al aire; tú la esquivas sin burlarte. */
    rivalWrong() {
      rivalHitStreak = 0;
      return S(mePick.pick('sombraContenida'), rvPick.pick('sombraFallo'),
        [{ type: 'whiff', by: 'rival' }, { type: 'dodge', who: 'me' }]);
    },

    /** Usas un poder: tu gesto + su efecto; la sombra se sorprende. */
    myPower(power) {
      const meta = POWER_REACTION[power];
      if (!meta) return S(null, null);
      return S(meta.state, 'sorprendido', [{ type: meta.fx, who: 'me' }]);
    },

    /** La sombra usa un poder (lastPower del estado): su gesto; tú, sorprendido. */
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

/** Precarga SOLO el pool de batalla (tras entrar en la sala, nunca antes). */
export function warmBattle(base = KF_BASE) {
  kelffrenWarm(['fuego', 'celebra', 'triste', 'campeon', 'baile', 'anima',
    'determinado', 'preocupado', 'sorprendido', 'escucha', 'concentrado',
    'guino', 'apura', 'orgulloso', 'risa', 'cansado', 'asentir', 'pulgar', 'senala'], base);
}

// ===========================================================================
// ESCENARIO DOM — dos luchadores sin caja + coreografía CSS/Web Animations.
// ===========================================================================

const HOLD_MS = 750;   // una pose se saborea al menos esto antes de cambiar
const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Monta el ring en `el`. kind: 'lobby' | 'vs' | 'battle' | 'results' (tamaño).
 * Con race:true el ring es una pista: los luchadores avanzan por progreso.
 * Devuelve { play, setArmed, raceProgress, destroy }.
 */
export function mountBattleStage(el, { base = KF_BASE, still = false, kind = 'battle', race = false, rivalName = 'Rival', myName = 'Tú' } = {}) {
  if (!el) return null;
  const calm = still || reduced();
  el.innerHTML = `
    <div class="pvp-ring kind-${kind}${race ? ' race' : ''}" data-ring>
      <div class="pvp-fighter me" data-fighter="me">
        <div class="pvp-fighter-media kf-free" data-media></div>
        <span class="pvp-fighter-name">${myName}</span>
        <span class="pvp-fighter-bubble" data-bubble hidden></span>
        <span class="pvp-shieldfx" data-shield hidden aria-hidden="true"></span>
      </div>
      <div class="pvp-bossfx" data-boss hidden aria-hidden="true"><span class="pvp-bossicon">👹</span><span class="pvp-bosslabel">JEFE</span></div>
      <div class="pvp-fighter rival" data-fighter="rival">
        <div class="pvp-fighter-media kf-free kf-shadow" data-media></div>
        <span class="pvp-fighter-name">${rivalName} <em class="pvp-shadowtag">SOMBRA</em></span>
        <span class="pvp-fighter-bubble" data-bubble hidden></span>
        <span class="pvp-shieldfx" data-shield hidden aria-hidden="true"></span>
      </div>
      <div class="pvp-fx-layer" data-fx aria-hidden="true"></div>
      <div class="pvp-fogfx" data-fog hidden aria-hidden="true"></div>
    </div>`;
  const ring = el.querySelector('[data-ring]');
  const fxLayer = el.querySelector('[data-fx]');
  const fighters = {};
  let io = null; // IntersectionObserver compartido del ring (se crea tras montar)
  let destroyed = false, lastActionAt = Date.now(), tauntIdx = 0, fastUntil = 0;

  function renderMedia(f, state) {
    const a = kfAsset(state, base);
    const box = f.el.querySelector('[data-media]');
    box.replaceChildren();
    f.video = null;
    if (a.kind === 'video' && !calm) {
      const v = document.createElement('video');
      v.className = 'kf-media'; v.src = a.src; v.poster = a.poster;
      v.muted = true; v.loop = true; v.autoplay = true; v.playsInline = true;
      v.setAttribute('playsinline', ''); v.preload = 'auto'; v.setAttribute('aria-hidden', 'true');
      box.append(v); f.video = v;
      const p = v.play && v.play(); if (p && p.catch) p.catch(() => {});
      if (io) io.observe(v);
    } else {
      const img = document.createElement('img');
      img.className = 'kf-media kf-still'; img.src = a.poster; img.alt = ''; img.decoding = 'async';
      box.append(img);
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
    if (!f || !KF_STATES[state] || f.state === state) return;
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
    renderMedia(f, state);
    showBubble(f, state);
    if (state === 'triste') { // tristeza breve: enseguida se recompone
      clearTimeout(f.tristeT);
      f.tristeT = setTimeout(() => { if (f.state === 'triste') setState(who, who === 'me' ? 'determinado' : 'preocupado', { force: true }); }, 1600);
    }
  }

  for (const who of ['me', 'rival']) {
    const fEl = el.querySelector(`[data-fighter="${who}"]`);
    fighters[who] = { el: fEl, state: '', video: null, holdUntil: 0, pending: null, lineIdx: 0 };
    setState(who, 'idle', { force: true });
  }

  // --- Utilidades de coreografía (solo transform/opacity) -------------------
  const anim = (target, frames, opts) => {
    if (calm || !target?.animate) return null;
    const fast = Date.now() < fastUntil ? 0.6 : 1; // Ronda Relámpago: todo más corto
    return target.animate(frames, { ...(opts || {}), duration: (opts?.duration || 300) * fast, easing: opts?.easing || 'ease-out' });
  };
  const center = (target) => {
    const r = target.getBoundingClientRect(), rr = ring.getBoundingClientRect();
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
    const atEl = target === 'boss' ? ring.querySelector('[data-boss]') : fighters[target]?.el;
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
    const tgtEl = fx.target === 'boss' ? ring.querySelector('[data-boss]') : fighters[fx.target]?.el;
    if (!atk || !tgtEl) return;
    const dir = fx.target === 'boss' ? 0 : (fx.by === 'me' ? 1 : -1); // al jefe: hacia arriba/centro
    const dist = fx.target === 'boss' ? 10 : 30 + fx.tier * 12;
    const up = fx.target === 'boss' ? -16 : 0;
    const a = anim(atk.el, [
      { transform: 'translate(0,0) scale(1)' },
      { transform: `translate(${dir * dist}px,${up}px) scale(${1 + fx.tier * 0.045})`, offset: 0.42 },
      { transform: 'translate(0,0) scale(1)' },
    ], { duration: 300 + fx.tier * 70, easing: 'cubic-bezier(.22,1,.36,1)' });
    if (fx.tier >= 2) { // golpe doble: segundo destello encadenado
      setTimeout(() => burst(tgtEl, { gold: fx.crit, n: 5 }), 190);
    }
    setTimeout(() => {
      if (destroyed) return;
      burst(tgtEl, { gold: fx.crit, n: fx.crit ? 9 : 6 });
      if (fx.target !== 'boss') { // knockback + sacudida corta del que recibe
        anim(tgtEl, [
          { transform: 'translate(0,0)' },
          { transform: `translate(${dir * 13}px,0) rotate(${dir * 1.6}deg)`, offset: 0.3 },
          { transform: `translate(${dir * -4}px,0)`, offset: 0.6 },
          { transform: 'translate(0,0)' },
        ], { duration: 340 });
      } else { // el jefe tiembla con cada golpe
        anim(tgtEl, [{ transform: 'scale(1)' }, { transform: 'scale(1.07) rotate(-2deg)', offset: 0.35 }, { transform: 'scale(1)' }], { duration: 300 });
      }
      if (fx.crit) { // golpe crítico: freeze-frame brevísimo de ambos clips
        for (const f of Object.values(fighters)) if (f.video) { f.video.pause(); setTimeout(() => { if (!destroyed && f.video) { const p = f.video.play(); if (p?.catch) p.catch(() => {}); } }, 150); }
      }
    }, 130);
    if (a && fx.tier === 3) { // SUPERNOVA: anillo de onda sobre el ring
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
    whiff: (fx) => { const f = fighters[fx.by]; if (f) anim(f.el, [
      { transform: 'translate(0,0) rotate(0)' },
      { transform: `translate(${fx.by === 'me' ? 14 : -14}px,4px) rotate(${fx.by === 'me' ? 3 : -3}deg)`, offset: 0.4 },
      { transform: 'translate(0,0) rotate(0)' }], { duration: 330 }); },
    dodge: (fx) => { const f = fighters[fx.who]; if (f) anim(f.el, [
      { transform: 'translate(0,0)' },
      { transform: `translate(${fx.who === 'me' ? -13 : 13}px,0)`, offset: 0.35 },
      { transform: 'translate(0,0)' }], { duration: 300 }); },
    shield: (fx) => { const f = fighters[fx.who]; const s = f?.el.querySelector('[data-shield]'); if (s) { s.hidden = false; anim(s, [{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 280 }); } },
    aura: (fx) => { fighters[fx.who]?.el.classList.add('aura'); },
    recover: (fx) => { const f = fighters[fx.who]; if (f) { burst(f.el, { n: 5 }); anim(f.el, [{ filter: 'brightness(1)' }, { filter: 'brightness(1.7)', offset: 0.4 }, { filter: 'brightness(1)' }], { duration: 420 }); } },
    gesture: () => {},
    lens: () => { const s = document.createElement('i'); s.className = 'pvp-lensfx'; s.textContent = '🔍'; fxLayer.append(s);
      const a = s.animate([{ transform: 'translate(6%,0) rotate(-14deg)', opacity: 0 }, { transform: 'translate(120%,-6px) rotate(10deg)', opacity: 1, offset: 0.3 }, { transform: 'translate(230%,0) rotate(-8deg)', opacity: 0 }], { duration: 1250, easing: 'ease-in-out' });
      if (a) a.onfinish = () => s.remove(); else s.remove(); },
    waves: (fx) => { const f = fighters[fx.who]; if (!f) return; const { x, y } = center(f.el);
      for (let i = 0; i < 3; i++) { const s = document.createElement('i'); s.className = 'pvp-wave-ring small'; s.style.left = x + 'px'; s.style.top = y + 'px'; fxLayer.append(s);
        const a = s.animate([{ transform: 'translate(-50%,-50%) scale(.15)', opacity: 0.8 }, { transform: 'translate(-50%,-50%) scale(1.5)', opacity: 0 }], { duration: 800, delay: i * 140, easing: 'ease-out' });
        if (a) a.onfinish = () => s.remove(); else s.remove(); } },
    gold: () => { ring.classList.add('golden'); setTimeout(() => ring.classList.remove('golden'), 2600);
      if (!calm) for (let i = 0; i < 10; i++) { const s = document.createElement('i'); s.className = 'pvp-gold-drop'; s.textContent = '✦';
        s.style.left = (8 + Math.random() * 84) + '%'; fxLayer.append(s);
        const a = s.animate([{ transform: 'translateY(-8px)', opacity: 0 }, { transform: 'translateY(10px)', opacity: 1, offset: 0.2 }, { transform: 'translateY(120px)', opacity: 0 }], { duration: 1100 + Math.random() * 500, delay: Math.random() * 350, easing: 'ease-in' });
        if (a) a.onfinish = () => s.remove(); else s.remove(); } },
    fog: () => { const f = ring.querySelector('[data-fog]'); if (f) { f.hidden = false; f.classList.add('on'); setTimeout(() => { f.classList.remove('on'); f.hidden = true; }, 4200); } },
    mirror: () => { ring.classList.add('mirrored'); setTimeout(() => ring.classList.remove('mirrored'), 2400); },
    fast: () => { fastUntil = Date.now() + 6000; },
    bossIn: () => { const b = ring.querySelector('[data-boss]'); if (b) { b.hidden = false; anim(b, [{ transform: 'translate(-50%,-16px) scale(.6)', opacity: 0 }, { transform: 'translate(-50%,0) scale(1)', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.22,1,.36,1)' }); } },
    zoom: () => anim(ring, [{ transform: 'scale(1)' }, { transform: 'scale(1.045)', offset: 0.45 }, { transform: 'scale(1)' }], { duration: 520 }),
    shake: () => anim(ring, [{ transform: 'translate(0,0)' }, { transform: 'translate(-5px,1px)', offset: 0.25 }, { transform: 'translate(5px,-1px)', offset: 0.5 }, { transform: 'translate(-3px,0)', offset: 0.75 }, { transform: 'translate(0,0)' }], { duration: 300 }),
    closeCombat: () => ring.classList.add('close'),
    overtake: (fx) => { const f = fighters[fx.by]; if (f) burst(f.el, { n: 4 }); },
    slowmo: (fx) => { const f = fighters[fx.who]; if (f?.video) { f.video.playbackRate = 0.5; setTimeout(() => { if (!destroyed && f.video) f.video.playbackRate = 1; }, 1500); } },
  };

  // Pausa total fuera de pantalla (mismo patrón que kelffren.mjs).
  if (typeof IntersectionObserver !== 'undefined') {
    io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        const v = e.target;
        if (e.isIntersecting && !document.hidden) { const p = v.play && v.play(); if (p?.catch) p.catch(() => {}); }
        else if (v.pause) v.pause();
      }
    }, { threshold: 0.12 });
  }
  const onVis = () => { for (const f of Object.values(fighters)) { if (!f.video) continue; if (document.hidden) f.video.pause(); else { const p = f.video.play(); if (p?.catch) p.catch(() => {}); } } };
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVis);

  // Ambiente sin tiempos muertos: si nadie responde en ~6 s, reto amistoso.
  const ambient = setInterval(() => {
    if (destroyed || kind !== 'battle' || document.hidden) return;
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
    /** Carrera: coloca a cada luchador según su progreso real (0..1). */
    raceProgress(myPct, rivalPct) {
      if (!race || destroyed) return;
      lastActionAt = Date.now();
      const place = (f, pct) => { f.el.style.left = (3 + Math.max(0, Math.min(1, pct)) * 64) + '%'; };
      place(fighters.me, myPct);
      place(fighters.rival, rivalPct);
    },
    destroy() {
      destroyed = true;
      clearInterval(ambient);
      if (io) io.disconnect();
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVis);
      for (const f of Object.values(fighters)) { clearTimeout(f.holdT); clearTimeout(f.tristeT); clearTimeout(f.bubbleT); }
    },
  };
}
