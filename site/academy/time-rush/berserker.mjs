// KELO Time Rush · MODO BERSERKER — UI del gran juego único (2026-12-11)
// ============================================================================
// Una pelea de 90 s por asaltos contra la IA (rotación del fundador
// 09:44 + 10:58 ET): ♾️ Parejas (20 s) → ❓ Preguntando (15 s) →
// 👂 Escuchando (15 s) → ✍️ Escríbelo (15 s: 4 palabras, habilidad libre
// aunque esté en cooldown, suena el inglés y lo escribes a mano) →
// ⚔️ Elige tu golpe (15 s, sustituye a Combo) → 🩸 final ×2 (10 s).
// Vida, habilidades y cooldowns se arrastran.
// Pantalla limpia: dos luchadores, una vida por jugador, medidor de carga
// rival, cooldowns de ambos, reloj del asalto y tablero. Sin Jefe Final,
// sin Comodín, sin Doble o Nada, sin marcadores duplicados.
// Todo toque suena en inglés (clip kelo-audio o TTS en el mismo gesto).
// PvP oficial intacto: esto es práctica contra IA hasta la confirmación
// de la hermana (protocolo de emoción) y el servidor autoritativo.
// ============================================================================
import {
  BERSERKER_ROUNDS, ABILITY_ORDER, createBerserkerMatch, currentRound,
  roundLeftMs, readyAbilities, completeCombination, useAbility,
  berserkerHit, berserkerMiss, tickBerserker, activateBerserkerMode,
  startAbilityWindow, expireAbilityWindow, clearAbilityWindow,
  WRITE_TIME_MS, checkWriting, recordWriting, STRIKE_CARDS, STRIKE_TIME_MS,
  LOGIC, setStance, ahoraActive,
} from './berserker-engine.mjs?v=combat21';
import { abilityWindowProgress, strategyView, strategyRng, berserkerCost }
  from './strategy-engine.mjs?v=combat21';
import { buildSpeakIndex, resolveSpeakText } from './combat.mjs?v=combat21';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;',
}[c]));
const ABILITIES = {
  breaker: { icon: '🛡', name: 'Escudo', cls: 'shield', god: 'ATENEA', img: './arena/atenea.jpg', sym: './arena/sym-breaker.jpg', cdMax: 3 },
  heal: { icon: '❤️', name: 'Curar', cls: 'heal', god: 'AFRODITA', img: './arena/afrodita.jpg', sym: './arena/sym-heal.jpg', cdMax: 2 },
  heavy: { icon: '💥', name: 'Crítico', cls: 'crit', god: 'ZEUS', img: './arena/zeus.jpg', sym: './arena/sym-heavy.jpg', cdMax: 3 },
  berserker: { icon: '🩸', name: 'Berserker', cls: 'berserker', god: 'ARES', img: './arena/ares.jpg', sym: './arena/sym-berserker.jpg', cdMax: 3 },
};

export function mountBerserker(root, { corpus, isSoundEnabled, onExit, timeScale = 1, fusion = false, onState = null, startRound = null, mode = 'rounds' } = {}) {
  const index = buildSpeakIndex(corpus);
  const words = (corpus.words ?? []).filter((w) => w.en && w.es && w.audio
    && w.en.trim().toLowerCase() !== w.es.trim().toLowerCase()
    && w.en.length <= 12 && w.es.length <= 15 && !/[()/]/.test(w.es) && !/[()/]/.test(w.en));
  const builds = (corpus.curated?.builds ?? []).filter((b) => b.en && b.es
    && b.en.split(/\s+/).length >= 3 && b.en.split(/\s+/).length <= 7);
  // ✍️ Palabras escribibles: una sola palabra inglesa de letras (3–9),
  // sin apóstrofos ni guiones. Si el español tiene varias traducciones
  // válidas (casa = house/home) TODAS aciertan: sin trampa de grafía.
  const writeWords = (corpus.words ?? []).filter((w) => w.en && w.es && w.audio
    && /^[a-z]{3,9}$/.test(w.en) && w.es.length <= 14
    && !/[()/]/.test(w.es) && w.en !== w.es.toLowerCase());
  const writeVariants = new Map();
  for (const w of writeWords) {
    const key = w.es.toLowerCase();
    if (!writeVariants.has(key)) writeVariants.set(key, []);
    writeVariants.get(key).push(w.en);
  }
  let seed = Math.floor(Math.random() * 2 ** 31);
  let rng = strategyRng(seed);
  let match = createBerserkerMatch({ seed, timeScale, startRound, mode });
  let destroyed = false;
  let selected = null;          // tarjeta elegida (parejas)
  let pairBoard = [];
  let strike = null; // ⚔️ {phase, cards, chosen, built, bank, endsAt, teach}
  let current = null; let choiceCount = 0; // preguntando/escuchando
  let pendingAbility = null; // escucha: la ventana abre al terminar el audio
  let writing = null; // ✍️ {phase, options, word, ability, typed, endsAt, teach}
  let objectiveSince = performance.now();
  let explain = '🥊 Toca el inglés con símbolo para elegir habilidad; sin símbolo, golpe básico';
  let banner = '';
  let ghostHp = match.battle.rival.hp;
  let audioCtx = null; let chargeTone = null;
  let abilityWin = null; // {type,lastSec,mission?,pair?}
  let wrongOptions = new Set();
  let impactSeq = 0; let lastImpact = null;

  const pick = (list) => list[Math.floor(rng() * list.length)];
  const shuffle = (list) => {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const soundOn = () => !isSoundEnabled || isSoundEnabled();
  const round = () => currentRound(match);

  // --- Sonido: voz inglesa del toque + tonos de impacto/carga/ventana -----
  function speak(text, lang) {
    if (!soundOn() || !text) return;
    const en = resolveSpeakText(index, text, lang) ?? text;
    const clip = index.enToClip.get(en.trim().toLowerCase());
    if (clip) {
      const audio = new Audio(new URL(`../../kelo-audio/${clip}`, import.meta.url).href);
      audio.play().catch(() => tts(en));
    } else tts(en);
  }
  function tts(text) {
    try {
      const synth = window.speechSynthesis;
      if (!synth) return;
      synth.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-US'; u.rate = 0.95;
      const en = (synth.getVoices() ?? []).filter((v) => /^en[-_]/i.test(v.lang));
      u.voice = en.find((v) => /premium|enhanced|natural|samantha/i.test(v.name)) || en[0] || null;
      synth.speak(u);
    } catch { /* sin voz: el impacto visual sigue */ }
  }
  function tone(freq, dur = 0.14, type = 'triangle', vol = 0.2, slideTo = null) {
    if (!soundOn()) return;
    try {
      audioCtx ??= new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      const t = audioCtx.currentTime;
      const osc = audioCtx.createOscillator(); const gain = audioCtx.createGain();
      osc.type = type; osc.frequency.setValueAtTime(freq, t);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.02);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(t); osc.stop(t + dur + 0.03);
    } catch { /* tono opcional */ }
  }
  // Impactos REALES (CC0, kelo-assets): jab seco / impacto grave / látigo.
  const sfxCache = {};
  function playSfx(name, vol = 0.7) {
    if (!soundOn()) return;
    try {
      sfxCache[name] ??= new Audio(new URL(`./sfx/${name}.mp3`, import.meta.url));
      const a = sfxCache[name].cloneNode();
      a.volume = vol; a.play().catch(() => {});
    } catch { /* el tono de respaldo sigue sonando */ }
  }
  function stopChargeTone() {
    if (!chargeTone) return;
    try {
      const t = audioCtx.currentTime;
      chargeTone.gain.gain.cancelScheduledValues(t);
      chargeTone.gain.gain.setValueAtTime(chargeTone.gain.gain.value, t);
      chargeTone.gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      chargeTone.osc.stop(t + 0.1);
    } catch { /* ya parado */ }
    chargeTone = null;
  }
  function updateChargeTone(progress, charging) {
    if (!charging || !soundOn() || match.finished) { stopChargeTone(); return; }
    try {
      audioCtx ??= new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      if (!chargeTone) {
        const osc = audioCtx.createOscillator(); const gain = audioCtx.createGain();
        osc.type = 'sawtooth';
        gain.gain.setValueAtTime(0.0001, audioCtx.currentTime);
        const filter = audioCtx.createBiquadFilter();
        filter.type = 'lowpass'; filter.frequency.value = 900;
        osc.connect(filter).connect(gain).connect(audioCtx.destination);
        osc.start(); chargeTone = { osc, gain };
      }
      const t = audioCtx.currentTime;
      chargeTone.osc.frequency.setTargetAtTime(170 + progress * 560, t, 0.05);
      chargeTone.gain.gain.setTargetAtTime(0.035 + progress * 0.05, t, 0.05);
    } catch { /* el medidor sigue */ }
  }

  // --- Tableros por asalto ---------------------------------------------------
  function newPair(type, used) {
    for (let i = 0; i < 60; i++) {
      const w = pick(words);
      if (used.has(w.en) || used.has(w.es)) continue;
      used.add(w.en); used.add(w.es);
      const id = `p${Math.floor(rng() * 1e9)}`;
      return [
        { uid: `${id}a`, pair: id, type, text: w.en, lang: 'en', zone: w.zone },
        { uid: `${id}b`, pair: id, type, text: w.es, lang: 'es', zone: w.zone },
      ];
    }
    return [];
  }
  function startPairs() {
    const used = new Set(); pairBoard = [];
    const ready = readyAbilities(match);
    const types = shuffle([...ready,
      ...Array.from({ length: 6 - ready.length }, () => 'basic')]);
    for (const type of types) pairBoard.push(...newPair(type, used));
    pairBoard = shuffle(pairBoard);
    selected = null; abilityWin = null; clearAbilityWindow(match.battle);
    objectiveSince = performance.now();
  }
  // ⚔️ Elige tu golpe (fundador 11:06 ET, sustituye a Combo): 4
  // tarjetas de habilidad con frase y efecto; la dificultad de la
  // frase es el precio. Patrón que se aprende jugando: el adjetivo va
  // ANTES del sustantivo (the red car, no the car red).
  const STRIKE_PHRASES = {
    'fácil': [
      ['La casa grande', 'the big house'], ['El carro rojo', 'the red car'],
      ['El perro pequeño', 'the small dog'], ['Una manzana verde', 'a green apple'],
      ['El libro viejo', 'the old book'], ['El teléfono nuevo', 'the new phone'],
      ['El tren rápido', 'the fast train'], ['El café caliente', 'the hot coffee'],
      ['La puerta azul', 'the blue door'], ['Mi casa grande', 'my big house'],
      ['El gato negro', 'the black cat'], ['Una casa bonita', 'a beautiful house'],
    ],
    media: [
      ['La casa grande y roja', 'the big red house'],
      ['Mi carro nuevo y negro', 'my new black car'],
      ['El tren muy rápido', 'the very fast train'],
      ['Una manzana pequeña y verde', 'a small green apple'],
      ['El perro feliz y pequeño', 'the happy little dog'],
      ['Mi teléfono nuevo y caro', 'my new expensive phone'],
      ['La puerta vieja y azul', 'the old blue door'],
      ['El café muy caliente', 'the very hot coffee'],
    ],
  };
  function startStrike() {
    const used = new Set();
    const cards = STRIKE_CARDS.map((card) => {
      const pool = STRIKE_PHRASES[card.difficulty]
        .filter(([es]) => !used.has(es));
      const [es, en] = pick(pool.length ? pool : STRIKE_PHRASES[card.difficulty]);
      used.add(es);
      return { ...card, es, en, words: en.split(' ') };
    });
    strike = { phase: 'pick', cards, chosen: null, built: [], bank: [],
      endsAt: 0, teach: null };
    objectiveSince = performance.now();
    explain = '⚔️ Elige tu golpe: frase fácil, efecto menor; frase media, efecto mayor';
  }
  // ❓ Preguntando: el asalto clásico del duelo (español → inglés).
  // Cada 4ª lleva símbolo en la pregunta; acertar en 3 s activa la
  // habilidad, dejarla pasar es miss + cooldown.
  function startQuestion() {
    choiceCount++;
    const ability = choiceCount % 4 === 0 ? (readyAbilities(match)[0] ?? null) : null;
    const w = pick(words);
    const options = shuffle([w, ...shuffle(words.filter((x) => x.en !== w.en)).slice(0, 3)]);
    current = { kind: 'question', word: w, ability, options };
    wrongOptions = new Set();
    objectiveSince = performance.now();
    if (ability) openWindow(ability, {});
  }
  // 👂 Escuchando: suena la frase en inglés (clip o TTS) y eliges lo que
  // oíste entre 4 frases. Botón para repetir. Cada 3ª lleva símbolo; la
  // ventana de 3 s abre cuando el audio termina de sonar (estimado por
  // palabras), para que escuchar no sea perder la habilidad.
  function startListening() {
    choiceCount++;
    const ability = choiceCount % 3 === 0 ? (readyAbilities(match)[0] ?? null) : null;
    const b = pick(builds);
    const options = shuffle([b, ...shuffle(builds.filter((x) => x.en !== b.en)).slice(0, 3)]);
    current = { kind: 'listening', phrase: b, ability, options };
    wrongOptions = new Set();
    objectiveSince = performance.now();
    speak(b.en, 'en');
    if (ability) {
      const waitMs = Math.min(1500, 500 + b.en.split(/\s+/).length * 280);
      pendingAbility = ability;
      banner = `👂 Escucha… el ${ABILITIES[ability].icon} se activa al terminar`;
      setTimeout(() => {
        if (destroyed || match.finished || pendingAbility !== ability
            || round().id !== 'listening' || current?.ability !== ability) return;
        pendingAbility = null;
        openWindow(ability, {});
        paintHud();
      }, waitMs);
    }
  }
  // ✍️ Escríbelo (idea del fundador 10:58 ET): 4 palabras en español,
  // eliges una (suena su inglés), eliges la habilidad que quieras —
  // TODAS libres aunque estén en cooldown — y escribes el inglés a mano
  // con teclado propio compacto (el nativo taparía media pelea).
  function startWriting() {
    const options = [];
    const seenEs = new Set();
    for (let i = 0; i < 200 && options.length < 4; i++) {
      const w = pick(writeWords);
      const key = w.es.toLowerCase();
      if (seenEs.has(key)) continue;
      seenEs.add(key); options.push(w);
    }
    writing = { phase: 'pick', options, word: null, ability: null,
      typed: '', endsAt: 0, teach: null };
    objectiveSince = performance.now();
    explain = '✍️ Elige una palabra: suena en inglés y la escribes tú. ¡Habilidad libre, aunque esté en cooldown!';
  }
  function startRoundBoard() {
    abilityWin = null; clearAbilityWindow(match.battle); selected = null;
    const id = round().id;
    pendingAbility = null;
    if (id !== 'writing') writing = null;
    if (id !== 'strike') strike = null;
    if (id === 'pairs' || id === 'berserker') startPairs();
    else if (id === 'strike') startStrike();
    else if (id === 'listening') startListening();
    else if (id === 'writing') startWriting();
    else startQuestion();
  }

  // --- Ventana de activación (3 s) -------------------------------------------
  function openWindow(type, extra) {
    startAbilityWindow(match.battle, { type, now: Date.now() });
    abilityWin = { type, lastSec: 3, ...extra };
    tone(760, 0.09, 'sine', 0.09);
    const ab = ABILITIES[type];
    banner = type === 'berserker'
      ? `🩸 ¡Berserker! −${berserkerCost(match.battle.player.hp, match.battle.player.maxHp)} de tu vida por el golpe más fuerte`
      : `${ab.icon} ¡${ab.name}! Actívala ya`;
  }
  function closeWindow() {
    abilityWin = null; clearAbilityWindow(match.battle); banner = '';
  }
  function loseAbility(type, timeout) {
    useAbility(match, type);
    const ab = ABILITIES[type];
    explain = timeout
      ? `⏱ ¡Se te escapó el ${ab.icon} ${ab.name}! Miss y a cooldown… ¡y el rival aprovecha!`
      : `✖ Se te escapó el ${ab.icon} ${ab.name}… ¡y el rival aprovecha!`;
  }

  // --- Golpes y fallos ---------------------------------------------------------
  function feelImpact(event) {
    const dmg = event.damage;
    const tier = dmg >= 70 ? 3 : dmg >= 40 ? 2 : dmg >= 18 ? 1 : 0;
    const rivalEl = root.querySelector('[data-bk-rival]');
    const num = root.querySelector('[data-bk-damage]');
    if (rivalEl) {
      rivalEl.classList.remove('bk-shake1', 'bk-shake2', 'bk-shake3');
      void rivalEl.offsetWidth;
      rivalEl.classList.add(`bk-shake${Math.max(1, tier)}`);
      const face = rivalEl.querySelector('[data-bk-rivalface]');
      if (face) {
        face.textContent = tier >= 3 ? '😵' : tier === 2 ? '😖' : '😤';
        setTimeout(() => { if (face.isConnected) face.textContent = '😤'; }, 650);
      }
    }
    if (num) {
      num.textContent = `−${dmg}`;
      num.className = `bk-damage bk-tier${tier}`;
      void num.offsetWidth; num.classList.add('bk-pop');
    }
    tone(150 + event.combo * 22 + dmg, 0.14, 'triangle',
      Math.min(0.5, 0.12 + dmg / 200), 60);
    // Puñetazo que se SIENTE: sonido real por tier, vibración, hitstop
    // (zoom punch del tablero) y ráfaga de partículas en el impacto.
    playSfx(tier >= 2 ? 'impacto' : 'jab', tier >= 2 ? 0.85 : 0.6);
    if (event.ahora) playSfx('latigo', 0.7);
    try { navigator.vibrate?.(tier >= 3 ? [30, 30, 50] : tier >= 2 ? 35 : 15); } catch {}
    const board = root.querySelector('[data-bk-board]');
    if (board) {
      board.classList.remove('bk-punch1', 'bk-punch2', 'bk-punch3');
      void board.offsetWidth;
      board.classList.add(`bk-punch${Math.max(1, tier)}`);
      const burst = document.createElement('div');
      burst.className = `bk-burst bk-tier${tier}`;
      burst.setAttribute('aria-hidden', 'true');
      burst.innerHTML = '<i></i>'.repeat(6 + tier * 3);
      board.appendChild(burst);
      setTimeout(() => burst.remove(), 520);
    }
    impactSeq++;
    lastImpact = { seq: impactSeq, damage: dmg, tier,
      ahora: !!event.ahora, type: event.type };
    setTimeout(() => { ghostHp = match.battle.rival.hp; paintHud(); }, 550);
  }

  // --- Efectos que EXPLICAN (fundador 15:03): cada luz viaja de donde
  // nació a donde actúa. Nada decorativo sin significado. ---
  let dischargeUntil = 0; let dischargeFrom = 0; let dischargeDur = 0;
  function fxFly(fromEl, toEl, cls, label = '') {
    const game = root.querySelector('.bk-game');
    if (!game || !fromEl || !toEl) return;
    const g = game.getBoundingClientRect();
    const a = fromEl.getBoundingClientRect(); const b = toEl.getBoundingClientRect();
    const el = document.createElement('span');
    el.className = `ag-fx ${cls}`; el.textContent = label; el.setAttribute('aria-hidden', 'true');
    el.style.left = `${a.left + a.width / 2 - g.left}px`;
    el.style.top = `${a.top + a.height / 2 - g.top}px`;
    game.appendChild(el);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2);
    const dy = b.top + b.height / 2 - (a.top + a.height / 2);
    el.animate([
      { transform: 'translate(-50%,-50%) scale(.7)', opacity: 1 },
      { transform: `translate(calc(-50% + ${dx * .55}px), calc(-50% + ${dy * .55 - 34}px)) scale(1.15)`, opacity: 1, offset: .55 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.55)`, opacity: .9 },
    ], { duration: 520, easing: 'cubic-bezier(.3,.7,.4,1)' }).onfinish = () => el.remove();
    setTimeout(() => el.remove(), 700);
  }
  function fxStage(cls, label = '') {
    const stage = document.querySelector('[data-stage]');
    if (!stage) return;
    const el = document.createElement('span');
    el.className = `ag-fx-stage ${cls}`; el.textContent = label; el.setAttribute('aria-hidden', 'true');
    stage.appendChild(el); setTimeout(() => el.remove(), 950);
  }
  function fxHit(ev) {
    const board = root.querySelector('[data-bk-board]');
    const chargeBtn = root.querySelector('[data-bk-stance="charge"]');
    const rivalHp = document.querySelector('[data-fusion-rivalhp]');
    const myHp = document.querySelector('[data-fusion-myhp]');
    if (ev.impulsoGained) fxFly(board, chargeBtn, 'ag-fx-orb', '⚡');
    if (ev.impulsoSpent) {
      // La carga se suelta DESPACIO: el anillo se vacía mientras la
      // lanza viaja al rival; duración según carga gastada.
      dischargeDur = 600 + ev.impulsoSpent * 60;
      dischargeFrom = ev.impulsoSpent / LOGIC.impulsoMax * 100;
      dischargeUntil = Date.now() + dischargeDur;
      fxFly(chargeBtn, rivalHp, 'ag-fx-spear', '➤');
    }
    if (ev.type === 'heavy') fxStage('ag-fx-bolt', '⚡'); // Zeus: rayo del cielo
    if (ev.type === 'breaker') fxStage('ag-fx-shield', '🛡'); // Atenea delante
    if (ev.healed > 0) { fxFly(board, myHp, 'ag-fx-heart', '❤️'); fxFly(board, myHp, 'ag-fx-healnum', `+${ev.healed}`); }
    if (ev.type === 'berserker') fxStage('ag-fx-ares', '🩸');
  }
  function hit(opts) {
    const ev = berserkerHit(match, { ...opts, now: Date.now() });
    if (!ev) return null;
    feelImpact(ev); fxHit(ev);
    if (ev.interrupted) stopChargeTone();
    explain = ev.ahora
      ? `⚡ ¡CONTRAATAQUE! −${ev.damage} y +${ev.impulsoGained} Impulso`
      : ev.impulsoSpent >= LOGIC.impulsoMax
        ? `🔥 ¡REMATE! Cobraste todo tu Impulso: −${ev.damage}`
        : ev.counter === 'heavy-pierces-guard'
          ? `💥 ¡Atravesaste su guardia! −${ev.damage}… pero quedas expuesto`
          : ev.counter === 'heal-gives-tempo'
            ? `❤️ +${ev.healed} de vida… pero su golpe viene antes`
            : ev.stance === 'charge' && ev.impulsoGained
              ? `⚡ Cargando: jab flojo −${ev.damage}, Impulso ${ev.impulso}/${LOGIC.impulsoMax}`
              : ev.impulsoSpent
                ? `👊 Cobraste ${ev.impulsoSpent} Impulso: −${ev.damage}`
                : ev.type === 'breaker'
      ? '🛡 ¡INVULNERABLE! El próximo golpe rival no te toca'
      : ev.interrupted ? '💥 ¡Le paraste la carga! Queda expuesto'
      : ev.chargeChipped ? '👊 Le frenaste la carga: un golpe más y se la paras'
      : ev.type === 'heal' ? `❤️ +${ev.healed} de vida`
      : ev.type === 'berserker'
        ? `🩸 ¡BERSERKER! −${ev.selfDamage} de tu vida, golpe brutal −${ev.damage}`
      : ev.type === 'heavy' ? '💥 ¡CRÍTICO!'
      : ev.guardBroken ? '🛡 ¡Le rompiste el escudo! ¡Ahora pega todo!'
      : '💥 ¡Golpe!';
    objectiveSince = performance.now();
    return ev;
  }
  function miss() {
    const ev = berserkerMiss(match, { now: Date.now() });
    explain = ev?.impulsoLost
      ? `✖ Fallaste y perdiste ${ev.impulsoLost} Impulso acumulado…`
      : ev?.chargeHastened
        ? '✖ Fallaste y su golpe viene más rápido…' : '✖ Fallo. Sigue, rápido.';
    if (ev?.impulsoLost) { // la barra se agrieta y se apaga de una vez
      const cb = root.querySelector('[data-bk-stance="charge"]');
      if (cb) { cb.style.transition = 'none'; cb.style.setProperty('--carga', '0');
        cb.classList.add('ag-break'); setTimeout(() => cb.classList.remove('ag-break'), 650); }
    }
    try { navigator.vibrate?.([20, 40, 20]); } catch {}
    root.querySelector('.bk-game')?.classList.add('bk-shake1');
    setTimeout(() => root.querySelector('.bk-game')?.classList.remove('bk-shake1'), 300);
  }
  // Combinación completada: cooldowns bajan y lo que vuelve se anuncia y
  // se coloca en el tablero del asalto actual.
  function combinationDone(usedType) {
    const readyNow = completeCombination(match);
    if (usedType) useAbility(match, usedType);
    for (const t of readyNow) {
      if (round().id === 'pairs' || round().id === 'berserker') {
        const enBasic = pairBoard.find((c) => c.lang === 'en' && c.type === 'basic');
        if (enBasic) {
          pairBoard = pairBoard.map((c) => (c.pair === enBasic.pair
            ? { ...c, type: t } : c));
        }
      }
    }
    if (readyNow.length) {
      banner = readyNow.map((t) => `${ABILITIES[t].icon} ¡${ABILITIES[t].name} listo!`).join(' · ');
    }
  }

  // --- HUD limpio ---------------------------------------------------------------
  const cdPrevReady = { mine: new Set(ABILITY_ORDER), rival: new Set(ABILITY_ORDER) };
  // Tarjetas de dioses (referencia del fundador): gema AZUL arriba-izquierda
  // = tu estado, gema ROJA arriba-derecha = estado rival. Gema llena y
  // brillante = lista; apagada/parcial rellenándose por aciertos = cooldown.
  function gemHtml(side, left, cdMax, justReady) {
    const ready = left === 0;
    const pct = ready ? 100 : Math.round((1 - left / cdMax) * 100);
    return `<i class="ag-gem ${side}${ready ? ' is-ready' : ' is-cooldown'}${justReady ? ' just-ready' : ''}"`
      + ` style="--gem:${pct}%" aria-hidden="true"></i>`;
  }
  function godCards(mineCd, rivalCd) {
    const cards = ABILITY_ORDER.map((t) => {
      const ab = ABILITIES[t];
      const myLeft = mineCd[t] ?? 0; const rivLeft = rivalCd[t] ?? 0;
      const myReady = myLeft === 0; const rivReady = rivLeft === 0;
      const myJust = myReady && !cdPrevReady.mine.has(t);
      const rivJust = rivReady && !cdPrevReady.rival.has(t);
      if (myReady) cdPrevReady.mine.add(t); else cdPrevReady.mine.delete(t);
      if (rivReady) cdPrevReady.rival.add(t); else cdPrevReady.rival.delete(t);
      return `<span class="bk-cd${myReady ? ' bk-cd-ready' : ' is-cooldown'}" data-cd="${t}"`
        + ` title="${ab.god} · ${ab.name}: tú ${myReady ? 'lista' : `en cooldown (${myLeft})`}, rival ${rivReady ? 'lista' : `en cooldown (${rivLeft})`}">`
        + gemHtml('mine', myLeft, ab.cdMax, myJust) + gemHtml('rival', rivLeft, ab.cdMax, rivJust)
        + `<img src="${ab.img}" alt="" aria-hidden="true"><span class="ag-god">${ab.god}</span></span>`;
    }).join('');
    return `<span class="ag-legend"><b class="ag-legend-mine">AZUL TÚ</b> · <b class="ag-legend-rival">ROJO RIVAL</b></span>`
      + `<span class="ag-gods">${cards}</span>`;
  }
  function paintHud() {
    const v = strategyView(match.battle, Date.now());
    const set = (sel, txt) => { const el = root.querySelector(sel); if (el) el.textContent = txt; };
    const width = (sel, pct) => {
      const el = root.querySelector(sel);
      if (el) el.style.width = `${Math.max(0, Math.min(100, pct))}%`;
    };
    set('[data-bk-myhp]', `${Math.ceil(v.player.hp)}/${v.player.maxHp}`);
    set('[data-bk-rivalhp]', `${Math.ceil(v.rival.hp)}/${v.rival.maxHp}`);
    width('[data-bk-mybar]', v.player.hp / v.player.maxHp * 100);
    width('[data-bk-rivalbar]', v.rival.hp / v.rival.maxHp * 100);
    width('[data-bk-ghostbar]', ghostHp / v.rival.maxHp * 100);
    width('[data-bk-guardbar]', v.rival.guard / v.rival.maxGuard * 100);
    width('[data-bk-myshieldbar]', v.invulnerable ? 100 : 0);
    set('[data-bk-myshieldtxt]', v.invulnerable ? '🛡 INVULNERABLE' : '');
    set('[data-bk-combo]', v.player.combo >= 2 ? `🔥 ×${v.player.combo}` : '');
    // Reloj del asalto + banner espectacular breve (sin pantalla muerta).
    const left = match.suddenDeath
      ? Math.max(0, match.suddenEndsAt - Date.now()) : roundLeftMs(match);
    set('[data-bk-clock]', match.finished ? '0'
      : String(Math.ceil(left / 1000 / (match.timeScale > 1 ? 1 : 1))));
    set('[data-bk-roundname]', match.suddenDeath
      ? '⚡ MUERTE SÚBITA' : `${round().icon} ${round().name}`);
    const bannerEl = root.querySelector('[data-bk-roundbanner]');
    if (bannerEl) {
      const show = Date.now() < match.bannerUntil && !match.finished;
      bannerEl.hidden = !show;
      if (show) bannerEl.textContent = match.suddenDeath
        ? '⚡ MUERTE SÚBITA · primera respuesta gana' : round().banner;
    }
    // Ventana de activación: cuenta 3…2…1 + barra a rojo.
    const win = match.battle.abilityWindow;
    const winLeft = win ? Math.max(0, win.endsAt - Date.now()) : 0;
    set('[data-bk-banner]', win && banner
      ? `${banner} — ${Math.ceil(winLeft / 1000)}…` : banner);
    const winBox = root.querySelector('[data-bk-window]');
    if (winBox) {
      winBox.hidden = !win;
      const p = win ? abilityWindowProgress(win, Date.now()) : 0;
      const fill = winBox.querySelector('[data-bk-windowbar]');
      if (fill) {
        fill.style.width = `${Math.round((1 - p) * 100)}%`;
        fill.style.background = `hsl(${Math.round(130 - p * 130)} 85% 42%)`;
      }
      winBox.classList.toggle('is-urgent', !!win && winLeft <= 1000);
    }
    // Medidor de carga rival: siempre visible junto a su vida.
    const chargeBox = root.querySelector('[data-bk-charge]');
    if (chargeBox) {
      const charging = v.rivalState === 'charging' && !match.finished;
      const p = charging ? v.chargeProgress : 0;
      chargeBox.classList.toggle('is-charging', charging);
      chargeBox.classList.toggle('is-exposed', v.rivalState === 'exposed' && !match.finished);
      chargeBox.classList.toggle('is-covered', v.rival.guard > 0 && !charging && !match.finished);
      const fill = chargeBox.querySelector('[data-bk-chargebar]');
      if (fill) {
        fill.style.width = `${Math.round(p * 100)}%`;
        fill.style.background = `hsl(${Math.round(48 - p * 48)} 95% ${Math.round(52 - p * 8)}%)`;
        fill.style.animationDuration = `${(0.9 - p * 0.62).toFixed(2)}s`;
      }
      set('[data-bk-charge-icon]', charging
        ? (v.chargeKind === 'berserker' ? '🩸' : '💥')
        : v.rivalState === 'exposed' ? '😵' : v.rival.guard > 0 ? '🛡' : '👊');
      set('[data-bk-charge-state]', match.finished ? ''
        : charging ? '¡CARGANDO!'
          : v.rivalState === 'exposed' ? 'EXPUESTO'
            : v.rival.guard > 0 ? 'CUBIERTO' : '');
      updateChargeTone(p, charging);
    }
    const cd = root.querySelector('[data-bk-cooldowns]');
    if (cd) cd.innerHTML = godCards(match.cooldowns, v.rivalCooldowns);
    set('[data-bk-explain]', explain.replace(/^[^A-Za-zÁÉÍÓÚÜÑ¡¿]+/u, ''));
    // 🩸 Botón MODO BERSERKER: activo con cuenta atrás, cooldown con
    // relleno, desactivado en el asalto final (ambos ya ×2 forzado).
    const bkBtn = root.querySelector('[data-bk-berserk-btn]');
    if (bkBtn) {
      const b = v.berserk; const final = round().id === 'berserker';
      const active = b.playerActive; const cdLeft = b.playerCooldownLeftMs;
      bkBtn.disabled = match.finished || final || active || cdLeft > 0;
      bkBtn.classList.toggle('is-active', active);
      bkBtn.classList.toggle('is-cooldown', !active && cdLeft > 0 && !final);
      const label = bkBtn.querySelector('[data-bk-berserk-label]');
      if (label) label.textContent = final
        ? 'ASALTO FINAL · AMBOS ×2'
        : active ? `¡MODO BERSERKER! Pegas ×2 · recibes ×2 — ${Math.ceil(b.playerLeftMs / 1000)}…`
        : cdLeft > 0 ? `MODO BERSERKER · vuelve en ${Math.ceil(cdLeft / 1000)} s`
        : 'MODO BERSERKER · pegas ×2, recibes ×2 (6 s)';
      const fill = bkBtn.querySelector('[data-bk-berserk-fill]');
      if (fill) {
        const pct = active ? b.playerLeftMs / 6000 * 100
          : cdLeft > 0 ? (1 - cdLeft / 26000) * 100 : 100;
        fill.style.width = `${Math.max(0, Math.min(100, pct))}%`;
      }
    }
    // ⚡ Impulso + postura + ventana ¡AHORA! (combate lógico).
    const pips = root.querySelector('[data-bk-pips]');
    if (pips) pips.innerHTML = Array.from({ length: LOGIC.impulsoMax },
      (_, i) => `<i class="${i < match.impulso ? 'on' : ''}"></i>`).join('');
    const fw = root.querySelector('[data-bk-fuerza-warn]');
    if (fw) fw.hidden = match.impulso === 0;
    const chargeBtn = root.querySelector('[data-bk-stance="charge"]');
    if (chargeBtn && Date.now() < dischargeUntil) {
      // El tablero se re-pinta tras el golpe: la descarga se reanuda en
      // el botón nuevo desde donde iba, hasta vaciarse despacio.
      if (chargeBtn.dataset.dischargingUntil !== String(dischargeUntil)) {
        chargeBtn.dataset.dischargingUntil = String(dischargeUntil);
        const remaining = dischargeUntil - Date.now();
        chargeBtn.classList.add('is-discharging');
        chargeBtn.style.transition = 'none';
        chargeBtn.style.setProperty('--carga',
          String(dischargeFrom * remaining / dischargeDur));
        void chargeBtn.offsetWidth;
        chargeBtn.style.transition = `--carga ${remaining}ms linear`;
        chargeBtn.style.setProperty('--carga', '0');
        setTimeout(() => chargeBtn.classList.remove('is-discharging'), remaining + 60);
      }
    } else if (chargeBtn) {
      chargeBtn.style.transition = '--carga .45s ease-out';
      chargeBtn.style.setProperty('--carga', String(match.impulso / LOGIC.impulsoMax * 100));
      chargeBtn.classList.toggle('is-full', match.impulso >= LOGIC.impulsoMax);
      chargeBtn.classList.toggle('is-armed', match.stance === 'cash' && match.impulso > 0);
    }
    root.querySelectorAll('[data-bk-stance]').forEach((b) => {
      const on = b.dataset.bkStance === match.stance;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', String(on));
    });
    const ahoraEl = root.querySelector('[data-bk-ahora]');
    if (ahoraEl) ahoraEl.hidden = !ahoraActive(match) || match.finished;
    const game = root.querySelector('.bk-game');
    if (game) game.classList.toggle('bk-ahora-on',
      ahoraActive(match) && !match.finished);
    if (game) {
      game.classList.toggle('bk-burning',
        (round().id === 'berserker' || v.berserk.playerActive) && !match.finished);
      game.classList.toggle('bk-rival-burning', v.berserk.rivalActive && !match.finished);
      game.classList.toggle('bk-invulnerable', !!v.invulnerable && !match.finished);
    }
    // ✍️ Barra de tiempo de escritura (10 s por palabra).
    if (writing?.phase === 'write') {
      const leftMs = Math.max(0, writing.endsAt - Date.now());
      const fill = root.querySelector('[data-bk-writebar]');
      if (fill) {
        const p = leftMs / WRITE_TIME_MS;
        fill.style.width = `${Math.round(p * 100)}%`;
        fill.style.background = `hsl(${Math.round(p * 130)} 85% 42%)`;
      }
      set('[data-bk-writesec]', `${Math.ceil(leftMs / 1000)} s`);
    }
    // ⚔️ Barra de tiempo para construir la frase (9 s).
    if (strike?.phase === 'build') {
      const leftMs = Math.max(0, strike.endsAt - Date.now());
      const fill = root.querySelector('[data-bk-strikebar]');
      if (fill) {
        const p = leftMs / STRIKE_TIME_MS;
        fill.style.width = `${Math.round(p * 100)}%`;
        fill.style.background = `hsl(${Math.round(p * 130)} 85% 42%)`;
      }
      set('[data-bk-strikesec]', `${Math.ceil(leftMs / 1000)} s`);
    }
    // Fusión con el duelo: el shell (ring/nombres/vida/reloj) se pinta
    // fuera con este estado; aquí vive el tablero por asaltos.
    onState?.({ playerHp: Math.ceil(v.player.hp), rivalHp: Math.ceil(v.rival.hp),
      maxHp: v.player.maxHp, round: round().id, roundName: match.suddenDeath
        ? '⚡ MUERTE SÚBITA' : `${round().icon} ${round().name}`,
      clockLeftMs: match.suddenDeath
        ? Math.max(0, match.suddenEndsAt - Date.now()) : roundLeftMs(match),
      chargeProgress: v.chargeProgress, rivalState: v.rivalState,
      chargeKind: v.chargeKind, rivalGuard: v.rival.guard,
      invulnerable: !!v.invulnerable, berserk: v.berserk,
      impulso: match.impulso, stance: match.stance,
      ahora: ahoraActive(match), impact: lastImpact,
      finished: match.finished, winner: match.winner, explain });
  }

  // --- Tableros ------------------------------------------------------------------
  function pairsHtml() {
    return `<div class="bk-grid bk-pairs">${pairBoard.map((c) => {
      const ab = c.lang === 'en' ? ABILITIES[c.type] ?? null : null;
      return `<button type="button" class="bk-card${ab ? ` bk-ability-${ab.cls}` : ''}${selected?.uid === c.uid ? ' bk-selected' : ''}"
        data-uid="${esc(c.uid)}" data-pair="${esc(c.pair)}"${ab ? ` data-type="${c.type}"` : ''} data-lang="${c.lang}"
        aria-label="${esc(c.text)}${ab ? ` · habilidad ${ab.name}` : ''}">
        ${ab ? `<span class="bk-mark" aria-hidden="true"><img src="${ab.sym}" alt=""></span>` : ''}${esc(c.text)}
      </button>`;
    }).join('')}</div>`;
  }
  function strikeHtml() {
    if (!strike || strike.phase === 'pick') {
      const cards = strike?.cards ?? [];
      return `<p class="bk-goal">⚔️ Elige tu golpe y construye la frase</p>
      <div class="bk-strike-cards">${cards.map((c) => {
        const cd = c.ability !== 'fast' ? (match.cooldowns[c.ability] ?? 0) : 0;
        const ab = ABILITIES[c.ability];
        return `<button type="button" class="bk-strike-card${ab ? ` bk-ability-${ab.cls}` : ''}${cd ? ' is-cooldown' : ''}"
          data-strike-card="${c.ability}" ${cd ? 'disabled' : ''}
          aria-label="${esc(c.name)}: ${esc(c.es)}, ${esc(c.effect)}${cd ? ', en cooldown' : ''}">
          <span class="bk-strike-icon" aria-hidden="true">${c.icon}</span>
          <b>${esc(c.name)}</b>
          <span class="bk-strike-phrase">«${esc(c.es)}»</span>
          <small>${esc(c.effect)} · ${c.difficulty}${cd ? ` · ${'●'.repeat(cd)}` : ''}</small>
        </button>`;
      }).join('')}</div>`;
    }
    const c = strike.chosen;
    const slots = c.words.map((w, j) =>
      `<span class="bk-slot${j < strike.built.length ? ' bk-slot-done' : ''}">${j < strike.built.length ? esc(w) : '___'}</span>`).join(' ');
    const teach = strike.phase === 'done' && strike.teach;
    return `<div class="bk-write-head">
        <span class="bk-strike-es">${c.icon} «${esc(c.es)}»</span>
        <span class="bk-write-timer"><i data-bk-strikebar></i></span>
        <b data-bk-strikesec>${Math.ceil(STRIKE_TIME_MS / 1000)} s</b>
      </div>
      <p class="bk-strike-slots${teach ? (strike.teach.ok ? ' is-ok' : ' is-bad') : ''}">${teach && !strike.teach.ok
        ? `✖ Era «${esc(c.en)}»` : slots}</p>
      <div class="bk-grid bk-strike-bank">${strike.bank.filter((w) => !w.used).map((w) =>
        `<button type="button" class="bk-card bk-tile" data-strike-word="${esc(w.uid)}">${esc(w.text)}</button>`).join('')}</div>`;
  }
  function questionHtml() {
    const ab = current.ability ? ABILITIES[current.ability] : null;
    return `<p class="bk-goal">❓ ¿Cómo se dice en inglés? Toca y golpea</p>
    <div class="bk-trans">
      <button type="button" class="bk-trans-word${ab ? ` bk-ability-${ab.cls}` : ''}" data-question-word
        aria-label="${esc(current.word.es)}${ab ? ` · habilidad ${ab.name}` : ''}">
        ${ab ? `<span class="bk-mark" aria-hidden="true">${ab.icon}</span>` : ''}${esc(current.word.es)}
      </button>
    </div>
    <div class="bk-grid bk-options">${current.options.map((o) =>
      `<button type="button" class="bk-card bk-choice${wrongOptions.has(o.en) ? ' bk-wrong' : ''}"
        data-option="${esc(o.en)}" ${wrongOptions.has(o.en) ? 'disabled' : ''}>${esc(o.en)}</button>`).join('')}</div>`;
  }
  function listeningHtml() {
    const ab = current.ability ? ABILITIES[current.ability] : null;
    return `<p class="bk-goal">👂 Escucha la frase y toca lo que oíste</p>
    <div class="bk-trans">
      <button type="button" class="bk-listen-btn${ab ? ` bk-ability-${ab.cls}` : ''}" data-listen-repeat
        aria-label="Escuchar la frase otra vez${ab ? ` · habilidad ${ab.name}` : ''}">
        ${ab ? `<span class="bk-mark" aria-hidden="true">${ab.icon}</span>` : ''}👂 Escuchar otra vez
      </button>
    </div>
    <div class="bk-grid bk-options bk-listen-options">${current.options.map((o) =>
      `<button type="button" class="bk-card bk-choice${wrongOptions.has(o.en) ? ' bk-wrong' : ''}"
        data-option="${esc(o.en)}" ${wrongOptions.has(o.en) ? 'disabled' : ''}>${esc(o.en)}</button>`).join('')}</div>`;
  }
  function writingHtml() {
    if (!writing || writing.phase === 'pick') {
      const opts = writing?.options ?? [];
      return `<p class="bk-goal">✍️ Elige una palabra y escríbela en inglés</p>
      <div class="bk-write-pick">${opts.map((w) =>
        `<button type="button" class="bk-card bk-write-word" data-write-word="${esc(w.es)}"
          aria-label="Escribir: ${esc(w.es)}">${esc(w.es)}</button>`).join('')}</div>
      <p class="bk-write-free">🎁 Aquí la habilidad es LIBRE: elige la que quieras, aunque esté en cooldown</p>`;
    }
    const w = writing.word;
    const teach = writing.phase === 'done' && writing.teach;
    const keys = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
    return `<div class="bk-write-head">
        <span class="bk-write-es">${esc(w.es)}</span>
        <button type="button" class="bk-write-listen" data-write-listen
          aria-label="Escuchar en inglés otra vez">🔊</button>
        <span class="bk-write-timer"><i data-bk-writebar></i></span>
        <b data-bk-writesec>${Math.ceil(WRITE_TIME_MS / 1000)} s</b>
      </div>
      <div class="bk-write-abilities" role="group" aria-label="Elige tu habilidad, libre aunque esté en cooldown">
        ${ABILITY_ORDER.map((t) => {
          const ab = ABILITIES[t];
          const cd = match.cooldowns[t] > 0;
          return `<button type="button" class="bk-write-ability bk-ability-${ab.cls}${writing.ability === t ? ' is-chosen' : ''}"
            data-write-ability="${t}" aria-pressed="${writing.ability === t}"
            aria-label="Habilidad ${ab.name}${cd ? ', en cooldown pero aquí libre' : ''}">
            ${ab.icon}<small>${ab.name}${cd ? ' 🎁' : ''}</small></button>`;
        }).join('')}
      </div>
      <div class="bk-write-typed${teach ? (writing.teach.ok ? ' is-ok' : ' is-bad') : ''}"
        data-bk-typed aria-label="Lo que escribiste">${teach
          ? (writing.teach.ok
            ? `✔ ${esc(w.en)}`
            : `✖ Era «${esc(w.en)}»`)
          : (esc(writing.typed) || '<span class="bk-write-ph">escribe en inglés…</span>')}</div>
      <div class="bk-keyboard" aria-label="Teclado">
        ${keys.map((row) => `<div class="bk-keyrow">${[...row].map((k) =>
          `<button type="button" class="bk-key" data-key="${k}" aria-label="Letra ${k}">${k}</button>`).join('')}</div>`).join('')}
        <div class="bk-keyrow bk-keyrow-actions">
          <button type="button" class="bk-key bk-key-wide" data-key="back" aria-label="Borrar">⌫</button>
          <button type="button" class="bk-key bk-key-hit" data-write-confirm
            ${writing.ability && writing.typed ? '' : 'disabled'}
            aria-label="Confirmar y golpear">🥊 ¡Golpear!</button>
        </div>
      </div>`;
  }
  function boardHtml() {
    const id = round().id;
    if (id === 'strike') return strikeHtml();
    if (id === 'listening') return listeningHtml();
    if (id === 'question') return questionHtml();
    if (id === 'writing') return writingHtml();
    return pairsHtml();
  }
  function resultHtml() {
    const won = match.winner === 'player';
    const v = strategyView(match.battle, Date.now());
    return `<div class="bk-result">
      <p class="bk-result-face">${won ? '🏆' : '💥'}</p>
      <h3>${won ? (mode === 'pairs' ? '¡KO! Ganaste Time Rush' : '¡KO! Ganaste el Modo Berserker') : 'Te tumbaron. La revancha te espera'}</h3>
      <p>Tú ${Math.ceil(match.battle.player.hp)} HP · Rival ${Math.ceil(match.battle.rival.hp)} HP
        · ${match.finishReason === 'ko' ? 'por K.O.' : match.finishReason === 'sudden-death' ? 'en muerte súbita' : 'por tiempo'}</p>
      <p class="bk-round-dmg">${match.rounds.map((r, i) =>
        `${r.icon} −${match.damageByRound[i]}`).join(' · ')}</p>
      ${v.decisive.length ? `<p>🎬 Golpes decisivos: ${v.decisive.map((d) => `−${d.damage}`).join(', ')}</p>` : ''}
      <button type="button" class="bk-btn" data-bk-rematch>↻ Revancha</button>
      <button type="button" class="bk-btn bk-btn-ghost" data-bk-exit>Salir</button>
    </div>`;
  }

  function render() {
    root.innerHTML = `<div class="bk-game${fusion ? ' bk-fusion' : ''}">
      <div class="bk-roundbanner" data-bk-roundbanner hidden></div>
      ${fusion ? '' : `<div class="bk-top">
        <div class="bk-fighter bk-me">
          <span class="bk-face" aria-hidden="true">🥊</span>
          <div class="bk-bars">
            <label>Tú <b data-bk-myhp></b> <span data-bk-combo></span></label>
            <div class="bk-hpbar"><i data-bk-mybar></i></div>
            <div class="bk-shieldbar"><i data-bk-myshieldbar></i></div>
            <small data-bk-myshieldtxt></small>
          </div>
        </div>
        <div class="bk-clockbox">
          <b data-bk-clock>30</b><small data-bk-roundname></small>
        </div>
        <div class="bk-fighter bk-rival" data-bk-rival>
          <div class="bk-bars">
            <label>Rival <b data-bk-rivalhp></b></label>
            <div class="bk-hpbar rival"><i data-bk-ghostbar class="bk-ghost"></i><i data-bk-rivalbar></i></div>
            <div class="bk-guardbar"><i data-bk-guardbar></i></div>
            <div class="bk-charge" data-bk-charge aria-label="Carga del rival">
              <span data-bk-charge-icon aria-hidden="true">👊</span>
              <div class="bk-chargebar"><i data-bk-chargebar></i></div>
              <b data-bk-charge-state></b>
            </div>
          </div>
          <span class="bk-face" data-bk-rivalface aria-hidden="true">😤</span>
          <b class="bk-damage" data-bk-damage aria-hidden="true"></b>
        </div>
      </div>`}
      <p class="bk-banner" data-bk-banner role="status"></p>
      <div class="bk-window" data-bk-window hidden aria-label="Tiempo para activar la habilidad">
        <span aria-hidden="true">⏱</span><div class="bk-windowbar"><i data-bk-windowbar></i></div>
      </div>
      <div class="bk-board" data-bk-board>${match.finished ? resultHtml() : boardHtml()}</div>
      ${match.finished ? '' : `<div class="bk-stance" role="group"
        aria-label="Tu decisión en cada acierto: cobrar el Impulso o cargar">
        <span class="bk-fuerza">TU FUERZA <span class="bk-pips" data-bk-pips aria-label="Fuerza acumulada"></span><span class="bk-fuerza-warn" data-bk-fuerza-warn hidden>Si fallas, pierdes tu fuerza</span></span>
        <button type="button" class="bk-stance-btn" data-bk-stance="cash"
          aria-label="Golpe fuerte: usa tu fuerza guardada"><img class="ag-btn-ico" src="./arena/fist.jpg" alt="" aria-hidden="true"><span class="ag-btn-txt"><b>GOLPE FUERTE</b><small>usa tu fuerza guardada</small></span></button>
        <button type="button" class="bk-stance-btn" data-bk-stance="charge"
          aria-label="Cargar fuerza: golpe débil, ganas +1; si fallas la pierdes"><img class="ag-btn-ico" src="./arena/bolt.jpg" alt="" aria-hidden="true"><span class="ag-btn-txt"><b>CARGAR FUERZA</b><small>golpe débil · ganas +1</small></span></button>
        <b class="bk-ahora" data-bk-ahora hidden>⚡ ¡AHORA! ¡CONTRAATACA!</b>
      </div>
      <button type="button" class="bk-berserk-btn" data-bk-berserk-btn
        aria-label="Modo Berserker: 6 segundos pegando el doble y recibiendo el doble">
        <i data-bk-berserk-fill></i><img class="ag-drop" src="./arena/drop.jpg" alt="" aria-hidden="true"><span data-bk-berserk-label>MODO BERSERKER</span>
      </button>`}
      <div class="bk-cooldowns" data-bk-cooldowns aria-label="Habilidades: gema azul tú, gema roja rival"></div>
      <p class="bk-explain" role="status"><span class="ag-glove" aria-hidden="true">🥊</span><span data-bk-explain></span></p>
    </div>`;
    bind();
    paintHud();
  }

  // --- Interacciones ---------------------------------------------------------------
  function bindPairs() {
    root.querySelectorAll('[data-uid]').forEach((el) => {
      el.addEventListener('pointerdown', () => {
        const card = pairBoard.find((c) => c.uid === el.dataset.uid);
        if (card) speak(card.text, card.lang);
      });
      el.addEventListener('click', () => {
        if (match.finished) return;
        const card = pairBoard.find((c) => c.uid === el.dataset.uid);
        if (!card) return;
        if (!selected) {
          selected = card;
          if (card.lang === 'en' && ABILITIES[card.type]) {
            openWindow(card.type, { pair: card.pair, uid: card.uid });
          } else if (card.lang === 'es') {
            banner = '👊 Golpe básico: la habilidad se elige desde el inglés';
          } else banner = '';
          render(); return;
        }
        if (selected.uid === card.uid) {
          if (abilityWin) return; // sin escapatoria: completas o miss
          selected = null; banner = ''; render(); return;
        }
        const first = selected; selected = null;
        const winLeft = match.battle.abilityWindow
          ? match.battle.abilityWindow.endsAt - Date.now() : null;
        const startedType = abilityWin?.type ?? null;
        closeWindow();
        if (first.pair !== card.pair) {
          const lost = first.lang === 'en' && ABILITIES[first.type] ? first.type : null;
          if (lost) {
            pairBoard = pairBoard.map((c) => (c.pair === first.pair
              ? { ...c, type: 'basic' } : c));
            loseAbility(lost, false);
          }
          explain = `${explain} · ${first.lang === 'en' ? first.text : card.text} no va con eso.`;
          miss(); render(); return;
        }
        const used = new Set(pairBoard.filter((c) => c.pair !== card.pair)
          .map((c) => c.text));
        const pairType = ABILITIES[card.type] ? card.type : null;
        const fresh = newPair('basic', used);
        pairBoard = pairBoard.map((c) => (c.uid === first.uid ? fresh[0]
          : c.uid === card.uid ? fresh[1] : c)).filter(Boolean);
        try{window.KeloArbolBus?.registrarAcierto(first.lang==='en'?first.text:card.text,'Berserker',15)}catch(e){} // 🌳
        combinationDone(pairType);
        hit({ base: 30,
          type: first.lang === 'en' && ABILITIES[first.type] ? first.type : 'normal',
          responseMs: performance.now() - objectiveSince, synergyKey: card.zone });
        if (startedType && winLeft !== null && winLeft >= 0 && winLeft < 500) {
          explain = `⏱ ¡Por un pelo! ${explain}`;
        }
        render();
      });
    });
  }
  function finishStrike(ok, timeout = false) {
    if (!strike || strike.phase !== 'build') return;
    const c = strike.chosen;
    strike.phase = 'done'; strike.teach = { ok };
    match.events.push({ kind: 'strike-attempt', type: 'STRIKE_ATTEMPT',
      ability: c.ability, phrase: c.en, correct: ok, at: Date.now() });
    if (ok) { try{window.KeloArbolBus?.registrarAcierto(c.en,'Berserker',15)}catch(e){} // 🌳
      speak(c.en, 'en');
      combinationDone(c.ability !== 'fast' ? c.ability : null);
      hit({ base: c.base, type: c.ability,
        responseMs: performance.now() - objectiveSince, expectedMs: 5200,
        finisher: true, synergyKey: 'frases' });
      explain = `${c.icon} ¡${c.name}! «${c.en}» · ${explain}`;
    } else {
      speak(c.en, 'en');
      miss();
      explain = timeout
        ? `⏱ Se acabó el tiempo: «${c.es}» es «${c.en}». ¡El rival aprovecha!`
        : `✖ Era «${c.en}». ¡El rival aprovecha!`;
    }
    render();
    setTimeout(() => {
      if (destroyed || match.finished || round().id !== 'strike') return;
      startStrike(); render();
    }, 1500);
  }
  function bindStrike() {
    root.querySelectorAll('[data-strike-card]').forEach((el) => {
      const card = strike?.cards.find((c) => c.ability === el.dataset.strikeCard);
      if (!card) return;
      el.addEventListener('pointerdown', () => speak(card.en, 'en'));
      el.addEventListener('click', () => {
        if (match.finished || !strike || strike.phase !== 'pick') return;
        if (card.ability !== 'fast' && match.cooldowns[card.ability] > 0) return;
        strike.chosen = card; strike.phase = 'build'; strike.built = [];
        const distractors = shuffle(['the', 'a', 'my', 'big', 'red', 'new',
          'house', 'car', 'dog', 'very', 'small', 'old']
          .filter((w) => !card.words.includes(w))).slice(0, 2);
        strike.bank = shuffle([...card.words, ...distractors])
          .map((text, i) => ({ uid: `s${i}-${text}`, text, used: false }));
        strike.endsAt = Date.now() + STRIKE_TIME_MS;
        objectiveSince = performance.now();
        explain = card.ability === 'berserker'
          ? `🔥 Ataque pesado: −${berserkerCost(match.battle.player.hp, match.battle.player.maxHp)} de tu vida si la construyes. ¡El adjetivo va antes!`
          : `${card.icon} ${card.name}: ordena las palabras. ¡El adjetivo va antes del sustantivo!`;
        render();
      });
    });
    root.querySelectorAll('[data-strike-word]').forEach((el) => {
      const tile = strike?.bank.find((w) => w.uid === el.dataset.strikeWord);
      if (!tile) return;
      el.addEventListener('pointerdown', () => speak(tile.text, 'en'));
      el.addEventListener('click', () => {
        if (match.finished || !strike || strike.phase !== 'build' || tile.used) return;
        const expected = strike.chosen.words[strike.built.length];
        if (tile.text !== expected) {
          // Error de orden: sacudida y enseñanza sin bloquear ni
          // pantalla muerta; el reloj sigue y la pelea también.
          explain = `✖ Ahí va otra. Recuerda: el adjetivo va ANTES («the red car», no «the car red»)`;
          tone(220, 0.12, 'square', 0.12);
          el.classList.add('bk-shake1');
          setTimeout(() => el.classList.remove('bk-shake1'), 300);
          paintHud();
          return;
        }
        tile.used = true; strike.built.push(tile.text);
        if (strike.built.length === strike.chosen.words.length) {
          finishStrike(true);
        } else render();
      });
    });
  }
  function bindChoice() { try{window.KeloArbolBus?.registrarVista(current.word?current.word.en:(current.phrase?current.phrase.en:''),'Berserker')}catch(e){} // 🌳 verla la descubre
    // Preguntando: la pregunta en español suena en inglés (regla de audio
    // táctil); Escuchando: el botón repite la frase sin extender ventana.
    root.querySelector('[data-question-word]')?.addEventListener('pointerdown',
      () => speak(current.word.es, 'es'));
    root.querySelector('[data-listen-repeat]')?.addEventListener('click',
      () => speak(current.phrase.en, 'en'));
    root.querySelectorAll('[data-option]').forEach((el) => {
      el.addEventListener('pointerdown', () => speak(el.dataset.option, 'en'));
      el.addEventListener('click', () => {
        if (match.finished) return;
        const listening = current.kind === 'listening';
        const correct = listening ? current.phrase.en : current.word.en;
        if (el.dataset.option !== correct) {
          wrongOptions.add(el.dataset.option);
          explain = listening
            ? `✖ No era eso. Oíste otra frase: escucha otra vez y prueba.`
            : `✖ No: «${current.word.es}» no es «${el.dataset.option}». Prueba otra.`;
          miss(); render(); return;
        }
        try{window.KeloArbolBus?.registrarAcierto(listening?current.phrase.en:current.word.en,'Berserker',15)}catch(e){} // 🌳
        const type = abilityWin && current.ability ? current.ability : 'normal';
        const usedType = current.ability;
        pendingAbility = null;
        if (abilityWin) closeWindow();
        combinationDone(usedType && type !== 'normal' ? usedType : null);
        hit({ base: listening ? 40 : 26, type,
          responseMs: performance.now() - objectiveSince,
          expectedMs: listening ? 3200 : 1700,
          synergyKey: listening ? 'escucha' : current.word.zone });
        if (!match.finished) {
          if (listening) startListening(); else startQuestion();
        }
        render();
      });
    });
  }
  // ✍️ Cierre de una palabra: acierto activa la habilidad elegida (y
  // entra en su cooldown normal); fallo/timeout = miss, el rival
  // aprovecha y se enseña la escritura correcta sin bloquear.
  function finishWriting(correct, timeout = false) {
    if (!writing || writing.phase !== 'write') return;
    const { word, ability, typed } = writing;
    writing.phase = 'done';
    writing.teach = { ok: correct };
    recordWriting(match, { word: word.en, ability, text: typed, correct });
    if (correct) { try{window.KeloArbolBus?.registrarAcierto(word.en,'Berserker',15)}catch(e){} // 🌳
      combinationDone(ability);
      const ev = hit({ base: 56, type: ability,
        responseMs: performance.now() - objectiveSince, expectedMs: 7000,
        synergyKey: word.zone });
      explain = `✍️ ¡«${word.en}» bien escrito! ${explain}`;
      void ev;
    } else {
      speak(word.en, 'en');
      miss();
      explain = timeout
        ? `⏱ Se acabó el tiempo: «${word.es}» se escribe «${word.en}». ¡El rival aprovecha!`
        : `✖ Se escribe «${word.en}». Sin habilidad… ¡y el rival aprovecha!`;
    }
    render();
    setTimeout(() => {
      if (destroyed || match.finished || round().id !== 'writing') return;
      startWriting(); render();
    }, 1700);
  }
  function bindWriting() {
    root.querySelectorAll('[data-write-word]').forEach((el) => {
      const w = writing?.options.find((x) => x.es === el.dataset.writeWord);
      if (!w) return;
      // Al presionarla suena su inglés (regla de audio táctil).
      el.addEventListener('pointerdown', () => speak(w.en, 'en'));
      el.addEventListener('click', () => {
        if (match.finished || !writing || writing.phase !== 'pick') return;
        writing.word = w; writing.phase = 'write'; writing.typed = '';
        writing.ability = null;
        writing.endsAt = Date.now() + WRITE_TIME_MS;
        objectiveSince = performance.now();
        explain = `🔊 «${w.es}» suena así en inglés. Elige tu habilidad 🎁 y escríbelo`;
        render();
      });
    });
    root.querySelector('[data-write-listen]')?.addEventListener('click', () => {
      // Repetir el sonido no penaliza; el reloj sigue corriendo.
      if (writing?.word) speak(writing.word.en, 'en');
    });
    root.querySelectorAll('[data-write-ability]').forEach((el) => {
      el.addEventListener('click', () => {
        if (!writing || writing.phase !== 'write') return;
        writing.ability = el.dataset.writeAbility;
        const ab = ABILITIES[writing.ability];
        speak(ab.name === 'Escudo' ? 'Shield' : ab.name === 'Curar' ? 'Heal'
          : ab.name === 'Crítico' ? 'Critical' : 'Berserker', 'en');
        explain = writing.ability === 'berserker'
          ? `🩸 Berserker libre: −${berserkerCost(match.battle.player.hp, match.battle.player.maxHp)} de tu vida si aciertas la escritura`
          : `${ab.icon} ${ab.name} elegido${match.cooldowns[writing.ability] > 0 ? ' 🎁 (estaba en cooldown: aquí es libre)' : ''}. Ahora escríbelo`;
        root.querySelectorAll('[data-write-ability]').forEach((b) => {
          b.classList.toggle('is-chosen', b === el);
          b.setAttribute('aria-pressed', String(b === el));
        });
        const confirm = root.querySelector('[data-write-confirm]');
        if (confirm) confirm.disabled = !(writing.ability && writing.typed);
        paintHud();
      });
    });
    const paintTyped = () => {
      const box = root.querySelector('[data-bk-typed]');
      if (box) box.innerHTML = writing.typed
        ? esc(writing.typed)
        : '<span class="bk-write-ph">escribe en inglés…</span>';
      const confirm = root.querySelector('[data-write-confirm]');
      if (confirm) confirm.disabled = !(writing.ability && writing.typed);
    };
    root.querySelectorAll('[data-key]').forEach((el) => {
      el.addEventListener('click', () => {
        if (!writing || writing.phase !== 'write') return;
        const k = el.dataset.key;
        if (k === 'back') writing.typed = writing.typed.slice(0, -1);
        else if (writing.typed.length < 14) {
          writing.typed += k;
          tone(500 + writing.typed.length * 30, 0.05, 'sine', 0.05);
        }
        paintTyped();
      });
    });
    root.querySelector('[data-write-confirm]')?.addEventListener('click', () => {
      if (!writing || writing.phase !== 'write' || !writing.ability
          || !writing.typed || match.finished) return;
      const variants = writeVariants.get(writing.word.es.toLowerCase()) ?? [];
      finishWriting(checkWriting(writing.word.en, writing.typed, variants));
    });
  }
  function bind() {
    bindPairs(); bindStrike(); bindChoice(); bindWriting();
    root.querySelectorAll('[data-bk-stance]').forEach((b) =>
      b.addEventListener('click', () => {
        setStance(match, b.dataset.bkStance);
        speak(b.dataset.bkStance === 'charge' ? 'Charge' : 'Strike', 'en');
        explain = b.dataset.bkStance === 'charge'
          ? '⚡ CARGAR FUERZA: golpe débil, +1 de fuerza por acierto. Si fallas, la pierdes'
          : '👊 GOLPE FUERTE: usa tu fuerza guardada en daño';
        paintHud();
      }));
    root.querySelector('[data-bk-berserk-btn]')?.addEventListener('click', () => {
      const ev = activateBerserkerMode(match, Date.now());
      if (!ev) return;
      speak('Berserker mode', 'en');
      tone(140, 0.35, 'sawtooth', 0.3, 720);
      explain = '🩸 ¡MODO BERSERKER! Pegas ×2, recibes ×2 — 6…';
      paintHud();
    });
    root.querySelector('[data-bk-rematch]')?.addEventListener('click', () => {
      seed = Math.floor(Math.random() * 2 ** 31);
      rng = strategyRng(seed);
      match = createBerserkerMatch({ seed, timeScale, mode });
      ghostHp = match.battle.rival.hp; choiceCount = 0; pendingAbility = null;
      explain = '🥊 Revancha: toca el inglés con símbolo para elegir habilidad';
      banner = '';
      startRoundBoard(); render();
    });
    root.querySelector('[data-bk-exit]')?.addEventListener('click', () => onExit?.());
  }

  startRoundBoard();
  render();
  const timer = setInterval(() => {
    if (destroyed) return;
    // ⏱ Ventana: ticks y MISS al expirar (cooldown + rival aprovecha).
    if (abilityWin && match.battle.abilityWindow) {
      const secLeft = Math.ceil((match.battle.abilityWindow.endsAt - Date.now()) / 1000);
      if (secLeft >= 1 && secLeft < abilityWin.lastSec) {
        abilityWin.lastSec = secLeft;
        tone(secLeft <= 1 ? 1180 : 940, 0.09, 'sine', secLeft <= 1 ? 0.14 : 0.09);
      }
    }
    const timeoutEv = expireAbilityWindow(match.battle, Date.now());
    if (timeoutEv && abilityWin) {
      const lost = abilityWin.type;
      if (abilityWin.pair) {
        pairBoard = pairBoard.map((c) => (c.pair === abilityWin.pair
          ? { ...c, type: 'basic' } : c));
        selected = null;
      }
      if (current?.ability === lost) current.ability = null;
      if (pendingAbility === lost) pendingAbility = null;
      abilityWin = null; banner = '';
      loseAbility(lost, true);
      render();
    }
    // ✍️ Timeout de escritura: miss + enseñanza, sin bloquear.
    if (writing?.phase === 'write' && Date.now() >= writing.endsAt
        && !match.finished) {
      finishWriting(false, true);
    }
    // ⚔️ Timeout construyendo: miss + enseñanza, sin bloquear.
    if (strike?.phase === 'build' && Date.now() >= strike.endsAt
        && !match.finished) {
      finishStrike(false, true);
    }
    const events = tickBerserker(match, Date.now());
    let needRender = false;
    for (const ev of events) {
      if (ev.kind === 'round-start') {
        explain = `${round().icon} ${round().name}: la vida y tus habilidades siguen contigo`;
        startRoundBoard(); needRender = true;
        tone(520, 0.18, 'triangle', 0.22, 880);
      }
      if (ev.kind === 'sudden-death') {
        explain = '⚡ Empate: primera respuesta correcta gana';
        startPairs(); needRender = true;
      }
      if (ev.kind === 'ahora') {
        explain = '⚡ ¡AHORA! Está expuesto: acierta YA y contraatacas ×1,4';
        tone(1180, 0.12, 'sine', 0.16, 1560);
      }
      if (ev.kind === 'rival-heal') explain = `❤️ El rival se curó +${ev.healed}.`;
      if (ev.kind === 'rival-write') {
        const ab = ABILITIES[ev.ability];
        explain = !ev.success
          ? `✍️ La Vecina escribió mal y perdió su ${ab.icon} ${ab.name}. ¡Aprovecha!`
          : ev.blocked
            ? `🛡 ¡BLOQUEADO! La Vecina escribió bien su ${ab.icon} y se estrelló en tu burbuja`
            : ev.healed
              ? `✍️ La Vecina escribió bien y se curó +${ev.healed} ❤️`
              : ev.ability === 'breaker'
                ? '✍️ La Vecina escribió bien y se cubrió 🛡'
                : `✍️ La Vecina escribió bien su ${ab.icon} ${ab.name}: −${ev.damage} vida`;
        if (ev.success && ev.damage) {
          root.querySelector('.bk-game')?.classList.add('bk-shake2');
          setTimeout(() => root.querySelector('.bk-game')?.classList.remove('bk-shake2'), 300);
        }
      }
      if (ev.kind === 'berserker-state' && ev.who === 'rival') {
        explain = '🩸 ¡La Vecina entró en MODO BERSERKER! Pega ×2 y recibe ×2: ¡castígala o cúbrete!';
        tone(720, 0.3, 'sawtooth', 0.26, 140);
      }
      if (ev.kind === 'berserker-state-end') {
        explain = ev.who === 'player'
          ? '🩸 Modo Berserker apagado. Cooldown 20 s.'
          : '🩸 La Vecina salió del Modo Berserker.';
      }
      if (ev.kind === 'rival-hit' || ev.kind === 'rival-charge-hit') {
        if (ev.kind === 'rival-charge-hit' || ev.blocked) {
          stopChargeTone();
          tone(ev.blocked ? 920 : 190, ev.blocked ? 0.22 : 0.28,
            ev.blocked ? 'square' : 'triangle', ev.blocked ? 0.16 : 0.42,
            ev.blocked ? 620 : 52);
        }
        explain = ev.blocked
          ? `🛡 ¡BLOQUEADO! Su golpe de ${ev.absorbed} se estrelló en tu burbuja`
          : ev.kind === 'rival-charge-hit'
            ? `💥 ¡El remate rival entró! −${ev.damage} vida.`
            : `🥊 El rival te pegó −${ev.damage}.`;
        root.querySelector('.bk-game')?.classList.add('bk-shake2');
        setTimeout(() => root.querySelector('.bk-game')?.classList.remove('bk-shake2'), 300);
      }
      if (ev.kind === 'rival-strike') {
        const names = { fast: '⚔️ Ataque rápido', berserker: '🔥 Ataque pesado',
          breaker: '🛡 Escudo', heal: '❤️ Curación' };
        explain = !ev.success
          ? `⚔️ La Vecina ordenó mal su ${names[ev.ability]}. ¡Aprovecha!`
          : ev.blocked
            ? `🛡 ¡BLOQUEADO! Su ${names[ev.ability]} se estrelló en tu burbuja`
            : ev.healed
              ? `⚔️ La Vecina construyó su curación: +${ev.healed} ❤️`
              : ev.ability === 'breaker'
                ? '⚔️ La Vecina construyó su escudo 🛡'
                : `⚔️ La Vecina construyó su ${names[ev.ability]}: −${ev.damage} vida`;
        if (ev.success && ev.damage) {
          root.querySelector('.bk-game')?.classList.add('bk-shake2');
          setTimeout(() => root.querySelector('.bk-game')?.classList.remove('bk-shake2'), 300);
        }
      }
      if (ev.kind === 'match-end') { needRender = true; stopChargeTone(); }
    }
    if (needRender) render(); else paintHud();
  }, 140);

  return {
    destroy() {
      destroyed = true; clearInterval(timer); stopChargeTone();
      abilityWin = null; clearAbilityWindow(match.battle); root.innerHTML = '';
    },
    // Para pruebas DOM: estado observable sin tocar internals.
    view: () => ({ round: round().id, finished: match.finished,
      winner: match.winner, cooldowns: { ...match.cooldowns },
      playerHp: Math.ceil(match.battle.player.hp),
      rivalHp: Math.ceil(match.battle.rival.hp),
      berserk: { ...match.battle.berserk }, impulso: match.impulso,
      stance: match.stance, ahora: ahoraActive(match),
      writing: writing ? { phase: writing.phase,
        options: writing.options.map((w) => w.es),
        word: writing.word?.es ?? null, ability: writing.ability,
        typed: writing.typed } : null,
      strike: strike ? { phase: strike.phase,
        cards: strike.cards.map((c) => c.ability),
        chosen: strike.chosen?.ability ?? null,
        built: [...strike.built] } : null }),
  };
}
