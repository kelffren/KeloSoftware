// KELO Time Rush · MODO BERSERKER — UI del gran juego único (2026-12-11)
// ============================================================================
// Una pelea de 90 s por asaltos contra la IA (rotación del fundador
// 09:44 ET): ♾️ Parejas con habilidades (25 s) → ❓ Preguntando (20 s) →
// 👂 Escuchando (15 s) → 🧱 Combo Constructor (20 s) → 🩸 final ×2 (10 s).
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
} from './berserker-engine.mjs?v=combat17';
import { abilityWindowProgress, strategyView, strategyRng, berserkerCost }
  from './strategy-engine.mjs?v=combat17';
import { buildSpeakIndex, resolveSpeakText } from './combat.mjs?v=combat17';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;',
}[c]));
const ABILITIES = {
  breaker: { icon: '🛡', name: 'Escudo', cls: 'shield' },
  heal: { icon: '❤️', name: 'Curar', cls: 'heal' },
  heavy: { icon: '💥', name: 'Crítico', cls: 'crit' },
  berserker: { icon: '🩸', name: 'Berserker', cls: 'berserker' },
};

export function mountBerserker(root, { corpus, isSoundEnabled, onExit, timeScale = 1, fusion = false, onState = null } = {}) {
  const index = buildSpeakIndex(corpus);
  const words = (corpus.words ?? []).filter((w) => w.en && w.es && w.audio
    && w.en.trim().toLowerCase() !== w.es.trim().toLowerCase()
    && w.en.length <= 12 && w.es.length <= 15 && !/[()/]/.test(w.es) && !/[()/]/.test(w.en));
  const builds = (corpus.curated?.builds ?? []).filter((b) => b.en && b.es
    && b.en.split(/\s+/).length >= 3 && b.en.split(/\s+/).length <= 7);
  let seed = Math.floor(Math.random() * 2 ** 31);
  let rng = strategyRng(seed);
  let match = createBerserkerMatch({ seed, timeScale });
  let destroyed = false;
  let selected = null;          // tarjeta elegida (parejas)
  let pairBoard = [];
  let missions = []; let bank = [];   // combo
  let current = null; let choiceCount = 0; // preguntando/escuchando
  let pendingAbility = null; // escucha: la ventana abre al terminar el audio
  let objectiveSince = performance.now();
  let explain = '🥊 Toca el inglés con símbolo para elegir habilidad; sin símbolo, golpe básico';
  let banner = '';
  let ghostHp = match.battle.rival.hp;
  let audioCtx = null; let chargeTone = null;
  let abilityWin = null; // {type,lastSec,mission?,pair?}
  let wrongOptions = new Set();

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
  function assignMissionAbility(mission) {
    const taken = new Set(missions.filter(Boolean).map((m) => m.ability));
    mission.ability = readyAbilities(match).find((t) => !taken.has(t)) ?? null;
    mission.started = false;
  }
  function mkMission(kind) {
    const pool = builds.filter((b) => kind === 'short'
      ? b.en.split(/\s+/).length <= 4 : b.en.split(/\s+/).length >= 5);
    const b = pick(pool.length ? pool : builds);
    return { prompt: b.es, words: b.en.split(/\s+/), built: [], kind,
      ability: null, started: false };
  }
  function startCombo() {
    missions = [mkMission('short'), mkMission('long')];
    missions.forEach(assignMissionAbility);
    rebuildBank();
    objectiveSince = performance.now();
  }
  function rebuildBank() {
    const needed = missions.filter(Boolean)
      .flatMap((m) => m.words.slice(m.built.length));
    const distractors = shuffle(builds.flatMap((b) => b.en.split(/\s+/)))
      .filter((w) => !needed.includes(w)).slice(0, Math.max(0, 12 - needed.length));
    bank = shuffle([...needed, ...distractors])
      .map((text, i) => ({ uid: `w${i}-${text}`, text, used: false }));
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
  function startRoundBoard() {
    abilityWin = null; clearAbilityWindow(match.battle); selected = null;
    const id = round().id;
    pendingAbility = null;
    if (id === 'pairs' || id === 'berserker') startPairs();
    else if (id === 'combo') startCombo();
    else if (id === 'listening') startListening();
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
    const tier = dmg >= 90 ? 3 : dmg >= 55 ? 2 : dmg >= 30 ? 1 : 0;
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
    setTimeout(() => { ghostHp = match.battle.rival.hp; paintHud(); }, 550);
  }
  function hit(opts) {
    const ev = berserkerHit(match, { ...opts, now: Date.now() });
    if (!ev) return null;
    feelImpact(ev);
    if (ev.interrupted) stopChargeTone();
    explain = ev.type === 'breaker'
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
    explain = ev?.chargeHastened
      ? '✖ Fallaste y su golpe viene más rápido…' : '✖ Fallo. Sigue, rápido.';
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
      } else if (round().id === 'combo') {
        const m = missions.find((x) => x && !x.ability && !x.started);
        if (m) m.ability = t;
      }
    }
    if (readyNow.length) {
      banner = readyNow.map((t) => `${ABILITIES[t].icon} ¡${ABILITIES[t].name} listo!`).join(' · ');
    }
  }

  // --- HUD limpio ---------------------------------------------------------------
  function cdRow(cooldowns, label) {
    return `<span class="bk-cdlabel">${label}</span>` + ABILITY_ORDER.map((t) => {
      const ab = ABILITIES[t]; const left = cooldowns[t] ?? 0;
      return `<span class="bk-cd${left === 0 ? ' bk-cd-ready' : ''}" title="${ab.name}">`
        + `${ab.icon}<small>${left === 0 ? 'lista' : '●'.repeat(left)}</small></span>`;
    }).join('');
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
    const rivalCd = root.querySelector('[data-bk-rival-cooldowns]');
    if (rivalCd) rivalCd.innerHTML = cdRow(v.rivalCooldowns, 'Rival');
    const cd = root.querySelector('[data-bk-cooldowns]');
    if (cd) cd.innerHTML = cdRow(match.cooldowns, 'Tú');
    set('[data-bk-explain]', explain);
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
        ? '🩸 ASALTO FINAL · AMBOS ×2'
        : active ? `🩸 ¡MODO BERSERKER! Pegas ×2 · recibes ×2 — ${Math.ceil(b.playerLeftMs / 1000)}…`
        : cdLeft > 0 ? `🩸 MODO BERSERKER · vuelve en ${Math.ceil(cdLeft / 1000)} s`
        : '🩸 MODO BERSERKER · pegas ×2, recibes ×2 (6 s)';
      const fill = bkBtn.querySelector('[data-bk-berserk-fill]');
      if (fill) {
        const pct = active ? b.playerLeftMs / 6000 * 100
          : cdLeft > 0 ? (1 - cdLeft / 26000) * 100 : 100;
        fill.style.width = `${Math.max(0, Math.min(100, pct))}%`;
      }
    }
    const game = root.querySelector('.bk-game');
    if (game) {
      game.classList.toggle('bk-burning',
        (round().id === 'berserker' || v.berserk.playerActive) && !match.finished);
      game.classList.toggle('bk-rival-burning', v.berserk.rivalActive && !match.finished);
      game.classList.toggle('bk-invulnerable', !!v.invulnerable && !match.finished);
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
      finished: match.finished, winner: match.winner, explain });
  }

  // --- Tableros ------------------------------------------------------------------
  function pairsHtml() {
    return `<div class="bk-grid bk-pairs">${pairBoard.map((c) => {
      const ab = c.lang === 'en' ? ABILITIES[c.type] ?? null : null;
      return `<button type="button" class="bk-card${ab ? ` bk-ability-${ab.cls}` : ''}${selected?.uid === c.uid ? ' bk-selected' : ''}"
        data-uid="${esc(c.uid)}" data-pair="${esc(c.pair)}"${ab ? ` data-type="${c.type}"` : ''} data-lang="${c.lang}"
        aria-label="${esc(c.text)}${ab ? ` · habilidad ${ab.name}` : ''}">
        ${ab ? `<span class="bk-mark" aria-hidden="true">${ab.icon}</span>` : ''}${esc(c.text)}
      </button>`;
    }).join('')}</div>`;
  }
  function comboHtml() {
    const missionsHtml = missions.map((m, i) => {
      if (!m) return '';
      const ab = m.ability ? ABILITIES[m.ability] : null;
      const slots = m.words.map((w, j) =>
        `<span class="bk-slot${j < m.built.length ? ' bk-slot-done' : ''}">${j < m.built.length ? esc(w) : '___'}</span>`).join(' ');
      return `<button type="button" class="bk-mission${ab ? ` bk-ability-${ab.cls}` : ''}" data-mission="${i}"
        aria-label="Frase: ${esc(m.prompt)}${ab ? ` · habilidad ${ab.name}` : ''}">
        ${ab ? `<span class="bk-mark" aria-hidden="true">${ab.icon}</span>` : ''}
        <b>${esc(m.prompt)}</b><span class="bk-slots">${slots}</span>
        <small>${m.kind === 'short' ? '⚡ rápida' : '💥 remate'}</small>
      </button>`;
    }).join('');
    return `<p class="bk-goal">🧱 Arma la frase en orden</p>
      <div class="bk-missions">${missionsHtml}</div>
      <div class="bk-grid bk-bank">${bank.filter((w) => !w.used).map((w) =>
        `<button type="button" class="bk-card bk-tile" data-word="${esc(w.uid)}">${esc(w.text)}</button>`).join('')}</div>`;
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
  function boardHtml() {
    const id = round().id;
    if (id === 'combo') return comboHtml();
    if (id === 'listening') return listeningHtml();
    if (id === 'question') return questionHtml();
    return pairsHtml();
  }
  function resultHtml() {
    const won = match.winner === 'player';
    const v = strategyView(match.battle, Date.now());
    return `<div class="bk-result">
      <p class="bk-result-face">${won ? '🏆' : '💥'}</p>
      <h3>${won ? '¡KO! Ganaste el Modo Berserker' : 'Te tumbaron. La revancha te espera'}</h3>
      <p>Tú ${Math.ceil(match.battle.player.hp)} HP · Rival ${Math.ceil(match.battle.rival.hp)} HP
        · ${match.finishReason === 'ko' ? 'por K.O.' : match.finishReason === 'sudden-death' ? 'en muerte súbita' : 'por tiempo'}</p>
      <p class="bk-round-dmg">${BERSERKER_ROUNDS.map((r, i) =>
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
      <div class="bk-cooldowns" data-bk-rival-cooldowns aria-label="Habilidades del rival"></div>
      <p class="bk-banner" data-bk-banner role="status"></p>
      <div class="bk-window" data-bk-window hidden aria-label="Tiempo para activar la habilidad">
        <span aria-hidden="true">⏱</span><div class="bk-windowbar"><i data-bk-windowbar></i></div>
      </div>
      <div class="bk-board" data-bk-board>${match.finished ? resultHtml() : boardHtml()}</div>
      ${match.finished ? '' : `<button type="button" class="bk-berserk-btn" data-bk-berserk-btn
        aria-label="Modo Berserker: 6 segundos pegando el doble y recibiendo el doble">
        <i data-bk-berserk-fill></i><span data-bk-berserk-label>🩸 MODO BERSERKER</span>
      </button>`}
      <div class="bk-cooldowns" data-bk-cooldowns aria-label="Tus habilidades"></div>
      <p class="bk-explain" data-bk-explain role="status"></p>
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
  function bindCombo() {
    root.querySelectorAll('[data-mission]').forEach((el) => {
      el.addEventListener('pointerdown', () => {
        const m = missions[Number(el.dataset.mission)];
        if (m) speak(m.words.join(' '), 'en');
      });
    });
    root.querySelectorAll('[data-word]').forEach((el) => {
      const tile = bank.find((w) => w.uid === el.dataset.word);
      el.addEventListener('pointerdown', () => tile && speak(tile.text, 'en'));
      el.addEventListener('click', () => {
        if (match.finished || !tile || tile.used) return;
        const candidates = missions
          .map((m, i) => ({ m, i }))
          .filter(({ m }) => m && m.words[m.built.length] === tile.text);
        if (!candidates.length) {
          explain = `✖ «${tile.text}» no va ahí todavía. Escucha la frase y sigue el orden.`;
          miss(); paintHud(); return;
        }
        // Si hay ventana abierta, la palabra va a esa misión; si no, a la
        // primera que la necesita (cambio libre de objetivo).
        const chosen = candidates.find(({ i }) => abilityWin?.mission === i)
          ?? candidates[0];
        const { m, i } = chosen;
        tile.used = true; m.built.push(tile.text);
        // Empezar una frase con símbolo abre la ventana de 3 s.
        if (m.ability && !m.started && m.built.length === 1 && !abilityWin) {
          m.started = true;
          openWindow(m.ability, { mission: i });
        }
        if (m.built.length === m.words.length) {
          const type = abilityWin?.mission === i ? abilityWin.type : 'normal';
          const winLeft = match.battle.abilityWindow
            ? match.battle.abilityWindow.endsAt - Date.now() : null;
          if (abilityWin?.mission === i) closeWindow();
          const usedType = m.ability;
          missions[i] = mkMission(m.kind);
          assignMissionAbility(missions[i]);
          rebuildBank();
          combinationDone(usedType && type !== 'normal' ? usedType
            : usedType && m.started ? usedType : null);
          hit({ base: m.kind === 'long' ? 64 : 48, type,
            responseMs: performance.now() - objectiveSince,
            finisher: true, synergyKey: 'oraciones',
            expectedMs: m.kind === 'long' ? 5200 : 3400 });
          if (type !== 'normal' && winLeft !== null && winLeft >= 0 && winLeft < 500) {
            explain = `⏱ ¡Por un pelo! ${explain}`;
          }
        } else {
          hit({ base: 17, type: 'fast',
            responseMs: performance.now() - objectiveSince, expectedMs: 1500 });
        }
        render();
      });
    });
  }
  function bindChoice() {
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
  function bind() {
    bindPairs(); bindCombo(); bindChoice();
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
      match = createBerserkerMatch({ seed, timeScale });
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
      if (abilityWin.mission !== undefined && missions[abilityWin.mission]) {
        missions[abilityWin.mission].ability = null;
      }
      if (current?.ability === lost) current.ability = null;
      if (pendingAbility === lost) pendingAbility = null;
      abilityWin = null; banner = '';
      loseAbility(lost, true);
      render();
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
      if (ev.kind === 'rival-heal') explain = `❤️ El rival se curó +${ev.healed}.`;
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
      berserk: { ...match.battle.berserk } }),
  };
}
