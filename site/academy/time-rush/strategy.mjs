// KELO Time Rush · BATALLA NATURAL (Combat Lab, rediseño 2026-12-11)
// ============================================================================
// Fusión ordenada por el fundador: Rompeguardia + Lee al Rival + Remontada
// Cargada + Estrategia e impacto eran el mismo tablero con distinto título.
// Ahora es UNA pelea que se entiende mirando, sin leer números: si el rival
// se cubre se le ve el escudo y se agrieta al golpearlo; si carga un golpe
// grande se ve venir y lo interrumpes acertando; si falla queda expuesto;
// si vas perdiendo ardes y tus golpes pesan más. Velocidad primero: ninguna
// tarjeta lleva números. HABILIDAD POR PRIMERA PALABRA (idea del fundador
// 2026-12-11 07:31, ajuste 07:45): el símbolo va SOLO en la tarjeta en
// inglés — la traducción neutra, sin pista de pareja. Empezar por el inglés
// elige la habilidad («¡Escudo elegido! Completa la pareja») y completar
// con la traducción la activa; empezar por la traducción = golpe normal
// sin habilidad. Solo 4: 🛡 Escudo, ❤️ Curar, 💥 Crítico, 🩸 Berserker
// (sacrificas vida por el golpe más fuerte). COOLDOWN POR HABILIDAD
// (diseño final del fundador 07:51): al empezar están las 4 en el tablero
// y el resto son parejas BÁSICAS (golpe básico siempre disponible). Al
// usar una habilidad desaparece y vuelve tras N combinaciones completadas
// (🩸 Berserker 3 · 💥 Crítico 3 · 🛡 Escudo 3 · ❤️ Curar 2), anunciada
// («🩸 ¡Berserker listo!»). Fallarla o empezarla por la traducción cuenta
// como usada. Fila de símbolos encendidos/apagados con puntitos: el
// estado se ve de un vistazo, sin leer números. CARGA RIVAL SIEMPRE
// VISIBLE (fundador 08:03: «me gusta; también debemos saber que el rival
// está cargando»): medidor junto a su vida que se llena amarillo→rojo
// con pulso que acelera y tono que sube de pitch; estados del rival
// (cargando/cubierto/expuesto) y su fila de cooldowns legibles igual.
// VENTANA DE ACTIVACIÓN (fundador 08:19: «si empiezo una habilidad solo
// tengo 3 segundos para activarla; si no la activo es miss y se activa el
// cooldown»): primer toque en el inglés con símbolo abre 3 s exactos con
// barra que se vacía a rojo y ticks; timeout = miss + cooldown. Las
// básicas no tienen temporizador. SIN guía que revele la respuesta.
// Solo Lab: la rotación PvP oficial no cambia.
// ============================================================================
import {
  createStrategyBattle, applyStrategyHit, applyStrategyMiss, tickStrategy,
  strategyView, strategyRng, berserkerCost,
  startAbilityWindow, abilityWindowProgress, clearAbilityWindow,
  expireAbilityWindow,
} from './strategy-engine.mjs?v=combat14';
import { buildSpeakIndex, resolveSpeakText } from './combat.mjs?v=combat14';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;',
}[c]));
// Tablero de 6 parejas: las habilidades listas (cooldown 0) + básicas hasta
// completar. El marco + icono va SOLO en la tarjeta en inglés de cada
// pareja con habilidad; todo lo demás neutro, sin pista de pareja.
const ABILITIES = {
  breaker: { icon: '🛡', name: 'Escudo', cls: 'shield' },
  heal: { icon: '❤️', name: 'Curar', cls: 'heal' },
  heavy: { icon: '💥', name: 'Crítico', cls: 'crit' },
  berserker: { icon: '🩸', name: 'Berserker', cls: 'berserker' },
};
const ABILITY_ROTATION = ['breaker', 'heal', 'heavy', 'berserker'];
// Cooldown en combinaciones completadas (fundador: Berserker 3, Curar 2;
// Escudo 3 por su fuerza (invulnerable) y Crítico 3).
const COOLDOWNS = { breaker: 3, heal: 2, heavy: 3, berserker: 3 };

export function mountStrategyLab(root, { corpus, isSoundEnabled, onEvent } = {}) {
  const index = buildSpeakIndex(corpus);
  const words = (corpus.words ?? []).filter((w) => w.en && w.es && w.audio
    && w.en.trim().toLowerCase() !== w.es.trim().toLowerCase()
    && w.en.length <= 12 && w.es.length <= 15 && !/[()/]/.test(w.es) && !/[()/]/.test(w.en));
  const builds = (corpus.curated?.builds ?? []).filter((b) => b.en && b.es);
  let seed = Math.floor(Math.random() * 2 ** 31);
  let rng = strategyRng(seed);
  let battle = createStrategyBattle({ seed });
  let phase = 'pairs'; // pairs → combo → translation → pairs…
  let phaseHits = 0;
  let selected = null;
  let pairBoard = [];
  let missions = [];
  let bank = [];
  let current = null;
  let objectiveSince = performance.now();
  let transCount = 0;
  let destroyed = false;
  let ghostHp = battle.rival.hp;
  let lastExplain = '';
  let abilityBanner = '';
  let berserkFlashUntil = 0;
  // Cooldowns por habilidad, en combinaciones que faltan (0 = lista).
  let cooldowns = { breaker: 0, heal: 0, heavy: 0, berserker: 0 };
  let audioCtx = null;
  let chargeTone = null; // {osc, gain} mientras el rival carga
  // ⏱ Ventana de activación abierta: {type, uid, pair, lastSec} o null.
  let abilityWin = null;

  const pick = (list) => list[Math.floor(rng() * list.length)];
  const shuffle = (list) => {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const soundOn = () => !isSoundEnabled || isSoundEnabled();

  // --- Sonido: voz inglesa del toque + tono de impacto que sube con combo ---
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
  function impactTone(damage, combo) {
    if (!soundOn()) return;
    try {
      audioCtx ??= new (window.AudioContext || window.webkitAudioContext)();
      const t = audioCtx.currentTime;
      const osc = audioCtx.createOscillator(); const gain = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(150 + combo * 22 + damage, t);
      osc.frequency.exponentialRampToValueAtTime(60, t + 0.14);
      gain.gain.setValueAtTime(Math.min(0.5, 0.12 + damage / 160), t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(t); osc.stop(t + 0.17);
    } catch { /* tono opcional */ }
  }

  // --- Carga rival: tono que sube de pitch mientras carga ------------------
  // WebAudio sin archivos, suave (sin estridencia), respeta el mute.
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
    if (!charging || !soundOn() || battle.finished) { stopChargeTone(); return; }
    try {
      audioCtx ??= new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      if (!chargeTone) {
        const osc = audioCtx.createOscillator(); const gain = audioCtx.createGain();
        osc.type = 'sawtooth';
        gain.gain.setValueAtTime(0.0001, audioCtx.currentTime);
        // Filtro paso-bajo: el aviso se oye sin chirriar.
        const filter = audioCtx.createBiquadFilter();
        filter.type = 'lowpass'; filter.frequency.value = 900;
        osc.connect(filter).connect(gain).connect(audioCtx.destination);
        osc.start();
        chargeTone = { osc, gain };
      }
      const t = audioCtx.currentTime;
      chargeTone.osc.frequency.setTargetAtTime(170 + progress * 560, t, 0.05);
      chargeTone.gain.gain.setTargetAtTime(0.035 + progress * 0.05, t, 0.05);
    } catch { /* tono opcional: el medidor sigue */ }
  }
  // Golpe seco al soltar la carga; bloqueo = clang metálico inconfundible.
  function releaseTone(blocked) {
    stopChargeTone();
    if (!soundOn()) return;
    try {
      audioCtx ??= new (window.AudioContext || window.webkitAudioContext)();
      const t = audioCtx.currentTime;
      const osc = audioCtx.createOscillator(); const gain = audioCtx.createGain();
      osc.type = blocked ? 'square' : 'triangle';
      osc.frequency.setValueAtTime(blocked ? 920 : 190, t);
      osc.frequency.exponentialRampToValueAtTime(blocked ? 620 : 52, t + (blocked ? 0.22 : 0.28));
      gain.gain.setValueAtTime(blocked ? 0.16 : 0.42, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + (blocked ? 0.26 : 0.32));
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(t); osc.stop(t + 0.34);
    } catch { /* tono opcional */ }
  }

  // ⏱ Tick suave cada segundo de la ventana; más agudo al final.
  function windowTick(secLeft) {
    if (!soundOn()) return;
    try {
      audioCtx ??= new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      const t = audioCtx.currentTime;
      const osc = audioCtx.createOscillator(); const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(secLeft <= 1 ? 1180 : secLeft === 2 ? 940 : 760, t);
      gain.gain.setValueAtTime(secLeft <= 1 ? 0.14 : 0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(t); osc.stop(t + 0.1);
    } catch { /* tick opcional: la barra sigue */ }
  }

  // --- Tableros por fase -----------------------------------------------------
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
    const ready = ABILITY_ROTATION.filter((t) => cooldowns[t] === 0);
    const types = shuffle([...ready,
      ...Array.from({ length: 6 - ready.length }, () => 'basic')]);
    for (const type of types) pairBoard.push(...newPair(type, used));
    pairBoard = shuffle(pairBoard);
    selected = null; abilityWin = null; clearAbilityWindow(battle);
    objectiveSince = performance.now();
  }
  function startCombo() {
    const short = builds.filter((b) => b.en.split(/\s+/).length <= 4);
    const long = builds.filter((b) => b.en.split(/\s+/).length >= 5);
    const mk = (b, kind) => ({
      prompt: b.es, words: b.en.split(/\s+/), built: [], kind,
      type: kind === 'long' ? 'heavy' : 'fast',
    });
    missions = [mk(pick(short.length ? short : builds), 'short'),
      mk(pick(long.length ? long : builds), 'long')];
    rebuildBank();
    objectiveSince = performance.now();
  }
  function rebuildBank() {
    const needed = missions.flatMap((m) => m.words.slice(m.built.length));
    const distractors = shuffle(builds.flatMap((b) => b.en.split(/\s+/)))
      .filter((w) => !needed.includes(w)).slice(0, Math.max(0, 12 - needed.length));
    bank = shuffle([...needed, ...distractors])
      .map((text, i) => ({ uid: `w${i}-${text}`, text, used: false }));
  }
  function startTranslation() {
    transCount++;
    const heavy = transCount % 4 === 0;
    const pool = heavy ? words.filter((w) => w.en.length >= 7) : words;
    const w = pick(pool.length ? pool : words);
    const options = shuffle([w, ...shuffle(words.filter((x) => x.es !== w.es)).slice(0, 5)]);
    current = { word: w, heavy, options };
    objectiveSince = performance.now();
  }
  function nextPhase() {
    phaseHits = 0;
    if (phase === 'pairs') { phase = 'combo'; startCombo(); }
    else if (phase === 'combo') { phase = 'translation'; startTranslation(); }
    else { phase = 'pairs'; startPairs(); }
  }

  // --- Impacto: hitstop/sacudida/número por tier, sin bloquear entrada -----
  function feelImpact(event) {
    const dmg = event.damage;
    const tier = dmg >= 70 ? 3 : dmg >= 42 ? 2 : dmg >= 24 ? 1 : 0;
    const rivalEl = root.querySelector('[data-st-rival]');
    const num = root.querySelector('[data-st-damage]');
    const hitstop = 30 + tier * 20; // 30–90 ms
    root.classList.add('st-hitstop');
    setTimeout(() => root.classList.remove('st-hitstop'), hitstop);
    if (rivalEl) {
      rivalEl.classList.remove('st-shake1', 'st-shake2', 'st-shake3');
      void rivalEl.offsetWidth;
      rivalEl.classList.add(`st-shake${Math.max(1, tier)}`);
      rivalEl.querySelector('[data-st-face]').textContent =
        tier >= 3 ? '😵' : tier === 2 ? '😖' : '😤';
      setTimeout(() => {
        const face = rivalEl.querySelector('[data-st-face]');
        if (face) face.textContent = battle.rivalState === 'charging' ? '🔥' : '🥊';
      }, 650);
    }
    if (num) {
      num.textContent = `−${dmg}${event.tacticalLabel ? ` ${event.tacticalLabel}` : ''}`;
      num.className = `st-damage st-tier${tier}`;
      void num.offsetWidth; num.classList.add('st-pop');
    }
    impactTone(dmg, event.combo);
    // Barra fantasma: drena detrás del daño real.
    setTimeout(() => { ghostHp = battle.rival.hp; paintHud(); }, 550);
  }

  function hit(opts) {
    const event = applyStrategyHit(battle, { ...opts, now: Date.now() });
    if (!event) return null;
    onEvent?.({ type: 'COMBAT_HIT', mechanic: 'StrategyLab', damage: event.damage, combo: event.combo });
    feelImpact(event);
    if (event.interrupted) stopChargeTone();
    lastExplain = event.type === 'breaker' && event.shieldAlready
        ? '🛡 Ya eras invulnerable: no se acumula, burbuja renovada'
        : event.type === 'breaker' && event.guardBroken
          ? '🛡 ¡INVULNERABLE y le rompiste su guardia!'
          : event.type === 'breaker'
            ? '🛡 ¡INVULNERABLE! El próximo golpe rival no te toca'
          : event.interrupted ? '💥 ¡Le paraste la carga! Queda expuesto'
            : event.chargeChipped ? '👊 Le frenaste la carga: un golpe más y se la paras'
            : event.type === 'heal' ? `❤️ +${event.healed} de vida`
            : event.type === 'berserker'
            ? `🩸 ¡BERSERKER! −${event.selfDamage} de tu vida, golpe brutal −${event.damage}`
              : event.type === 'heavy' ? '💥 ¡CRÍTICO!'
                : event.guardBroken ? '🛡 ¡Le rompiste el escudo! ¡Ahora pega todo!'
                  : event.energySpent ? '🔋 ¡Remate con toda la carga!'
                    : '💥 ¡Golpe!';
    abilityBanner = '';
    if (event.selfDamage > 0) berserkFlashUntil = Date.now() + 700;
    const explain = root.querySelector('[data-st-explain]');
    if (explain) explain.textContent = lastExplain;
    objectiveSince = performance.now();
    paintHud();
    return event;
  }
  function miss(lostType = null, { timeout = false, alreadyApplied = false } = {}) {
    const event = alreadyApplied ? null
      : applyStrategyMiss(battle, { now: Date.now() });
    abilityBanner = '';
    lastExplain = timeout && lostType
      ? `⏱ ¡Se te escapó el ${ABILITIES[lostType]?.icon ?? ''} ${ABILITIES[lostType]?.name ?? ''}! Miss y a cooldown… ¡y el rival aprovecha!`
      : lostType
        ? `✖ Se te escapó el ${ABILITIES[lostType]?.icon ?? ''} ${ABILITIES[lostType]?.name ?? ''}… ¡y el rival aprovecha!`
        : event?.chargeHastened ? '✖ Fallaste y su golpe viene más rápido…' : '✖ Fallo. Sigue, rápido.';
    const explain = root.querySelector('[data-st-explain]');
    if (explain) explain.textContent = lastExplain;
    root.classList.remove('st-shake1'); void root.offsetWidth;
    root.classList.add('st-shake1');
    paintHud();
  }

  // --- HUD: guardia/energía/estado rival SIEMPRE visibles -------------------
  function paintHud() {
    const v = strategyView(battle, Date.now());
    const set = (sel, txt) => { const el = root.querySelector(sel); if (el) el.textContent = txt; };
    const width = (sel, pct) => {
      const el = root.querySelector(sel);
      if (el) el.style.width = `${Math.max(0, Math.min(100, pct))}%`;
    };
    set('[data-st-myhp]', `${Math.ceil(v.player.hp)}/${v.player.maxHp}`);
    set('[data-st-rivalhp]', `${Math.ceil(v.rival.hp)}/${v.rival.maxHp}`);
    width('[data-st-mybar]', (v.player.hp / v.player.maxHp) * 100);
    width('[data-st-rivalbar]', (v.rival.hp / v.rival.maxHp) * 100);
    width('[data-st-ghostbar]', (ghostHp / v.rival.maxHp) * 100);
    width('[data-st-guardbar]', (v.rival.guard / v.rival.maxGuard) * 100);
    width('[data-st-energybar]', v.player.energy);
    set('[data-st-guardtxt]','');
    width('[data-st-myshieldbar]', v.invulnerable ? 100 : 0);
    set('[data-st-myshieldtxt]', v.invulnerable
      ? '🛡 INVULNERABLE al próximo golpe' : '');
    // ⏱ Ventana: cuenta 3…2…1 en el anuncio + barra que se vacía a rojo.
    // Convive con el medidor de carga rival (arriba, junto a su vida):
    // doble tensión legible a la vez, sin taparse.
    const win = battle.abilityWindow;
    const winLeftMs = win ? Math.max(0, win.endsAt - Date.now()) : 0;
    set('[data-st-ability]', win && abilityBanner
      ? `${abilityBanner} — ${Math.ceil(winLeftMs / 1000)}…` : abilityBanner);
    const winBox = root.querySelector('[data-st-window]');
    if (winBox) {
      winBox.hidden = !win;
      const p = win ? abilityWindowProgress(win, Date.now()) : 0;
      const fill = winBox.querySelector('[data-st-windowbar]');
      if (fill) {
        fill.style.width = `${Math.round((1 - p) * 100)}%`;
        fill.style.background = `hsl(${Math.round(130 - p * 130)} 85% 42%)`;
      }
      winBox.classList.toggle('is-urgent', !!win && winLeftMs <= 1000);
      const cardFill = root.querySelector('[data-st-card-windowbar]');
      if (cardFill) {
        cardFill.style.width = `${Math.round((1 - p) * 100)}%`;
        cardFill.style.background = `hsl(${Math.round(130 - p * 130)} 85% 42%)`;
      }
    }
    set('[data-st-energytxt]', v.player.energy >= 100
      ? '🔋 ¡Carga llena! Tu próximo remate pega el doble'
      : '');
    set('[data-st-combo]', v.player.combo >= 2
      ? `🔥 Racha ×${v.player.combo}` : '');
    // Medidor de carga rival: SIEMPRE en pantalla junto a su vida.
    const chargeBox = root.querySelector('[data-st-charge]');
    if (chargeBox) {
      const charging = v.rivalState === 'charging' && !battle.finished;
      const p = charging ? v.chargeProgress : 0;
      chargeBox.classList.toggle('is-charging', charging);
      chargeBox.classList.toggle('is-exposed', v.rivalState === 'exposed' && !battle.finished);
      chargeBox.classList.toggle('is-covered', v.rival.guard > 0 && !charging && !battle.finished);
      const fill = chargeBox.querySelector('[data-st-chargebar]');
      if (fill) {
        fill.style.width = `${Math.round(p * 100)}%`;
        // Amarillo → naranja → rojo según se llena.
        fill.style.background = `hsl(${Math.round(48 - p * 48)} 95% ${Math.round(52 - p * 8)}%)`;
        fill.style.animationDuration = `${(0.9 - p * 0.62).toFixed(2)}s`;
      }
      set('[data-st-charge-icon]', charging
        ? (v.chargeKind === 'berserker' ? '🩸' : '💥')
        : v.rivalState === 'exposed' ? '😵' : v.rival.guard > 0 ? '🛡' : '👊');
      set('[data-st-charge-state]', battle.finished ? ''
        : charging ? '¡CARGANDO!'
          : v.rivalState === 'exposed' ? 'EXPUESTO'
            : v.rival.guard > 0 ? 'CUBIERTO' : '');
      updateChargeTone(p, charging);
    }
    const rivalCd = root.querySelector('[data-st-rival-cooldowns]');
    if (rivalCd) {
      rivalCd.innerHTML = '<small>Rival</small>' + ABILITY_ROTATION.map((t) => {
        const ab = ABILITIES[t]; const left = v.rivalCooldowns?.[t] ?? 0;
        return `<span class="st-cd${left === 0 ? ' st-cd-ready' : ''}" title="Rival: ${ab.name}">`
          + `${ab.icon}<small>${left === 0 ? 'lista' : '●'.repeat(left)}</small></span>`;
      }).join('');
    }
    const cdRow = root.querySelector('[data-st-cooldowns]');
    if (cdRow) {
      cdRow.innerHTML = ABILITY_ROTATION.map((t) => {
        const ab = ABILITIES[t]; const left = cooldowns[t];
        return `<span class="st-cd${left === 0 ? ' st-cd-ready' : ''}" title="${ab.name}">`
          + `${ab.icon}<small>${left === 0 ? 'lista' : '●'.repeat(left)}</small></span>`;
      }).join('');
    }
    const stateTxt = battle.finished
      ? (v.winner === 'player' ? '🏆 ¡KO! Ganaste la pelea.' : '💥 KO: te tumbó. Revancha con ↻.')
      : v.rivalState === 'charging'
        ? '🔥 ¡CARGANDO! Mira el medidor: cúbrete con 🛡 o interrúmpelo (💥/🩸 de una, básicos ×2)'
        : v.rival.guard > 0
          ? '🛡 Se cubre: 🛡 te hace invulnerable y se lo agrieta, 🩸 lo atraviesa pagando vida'
          : v.rivalState === 'exposed'
            ? '😵 ¡Está abierto! 💥 Crítico ahora'
            : v.comeback
              ? '🔥 Vas perdiendo y ardes: tus golpes pesan más. ¡Remonta!'
              : v.player.hp < 350
                ? '❤️ Vas tocado: busca una pareja ❤️ y cúrate'
                : '🥊 Toca el inglés con símbolo para elegir habilidad; sin símbolo, golpe básico';
    set('[data-st-state]', stateTxt);
    const rivalBox = root.querySelector('[data-st-rival]');
    if (rivalBox) {
      rivalBox.classList.toggle('st-shielded', v.rival.guard > 0 && !battle.finished);
      rivalBox.classList.toggle('st-cracked', v.rival.guard > 0 && v.rival.guard <= v.rival.maxGuard / 2);
      rivalBox.classList.toggle('st-charging', v.rivalState === 'charging');
      rivalBox.classList.toggle('st-exposed', v.rivalState === 'exposed');
    }
    root.querySelector('.st-lab')?.classList.toggle('st-comeback', !!v.comeback && !battle.finished);
    root.querySelector('.st-lab')?.classList.toggle('st-invulnerable', !!v.invulnerable && !battle.finished);
    root.querySelector('[data-st-energybar]')?.parentElement
      ?.classList.toggle('st-energy-full', v.player.energy >= 100);
    const dec = root.querySelector('[data-st-decisive]');
    if (dec) {
      dec.hidden = !battle.finished || !v.decisive.length;
      dec.innerHTML = v.decisive.length
        ? `<b>🎬 Los golpes que decidieron la pelea</b><ol>${v.decisive.map((d) =>
          `<li>Golpe de −${d.damage}</li>`).join('')}</ol>
          <small>Revancha con ↻.</small>` : '';
    }
  }

  function boardHtml() {
    if (phase === 'pairs') {
      return `<div class="st-grid">${pairBoard.map((c) => {
        // Solo el inglés lleva símbolo/marco de habilidad; la traducción
        // va neutra (sin pista de pareja).
        const ab = c.lang === 'en' ? ABILITIES[c.type] ?? null : null;
        return `
        <button type="button" class="st-card${ab ? ` st-ability-${ab.cls}` : ''}${selected?.uid === c.uid ? ' st-selected' : ''}"
          data-uid="${esc(c.uid)}" data-pair="${esc(c.pair)}"${ab ? ` data-type="${c.type}"` : ''} data-lang="${c.lang}"
          aria-label="${esc(c.text)}${ab ? ` · habilidad ${ab.name}` : ''}">
          ${ab ? `<span class="st-ability-mark" aria-hidden="true">${ab.icon}</span>` : ''}${esc(c.text)}
          ${abilityWin?.uid === c.uid ? '<span class="st-card-window"><i data-st-card-windowbar></i></span>' : ''}
        </button>`;
      }).join('')}</div>`;
    }
    if (phase === 'combo') {
      return `<p class="st-goal">🧱 Arma la frase: la corta es rápida, la larga remata</p>
      <div class="st-missions">${bank.filter((w) => !w.used).map((w) => `
        <button type="button" class="st-card" data-word="${esc(w.uid)}">${esc(w.text)}</button>`).join('')}</div>`;
    }
    return `<p class="st-goal">⚡ ¿Qué significa? Toca la respuesta y golpea${current.heavy ? ' · 💥 esta es de las difíciles' : ''}</p>
    <div class="st-trans">
      <button type="button" class="st-trans-word" data-trans-word>🔊 ${esc(current.word.en)}</button>
      ${current.word.phonetic ? `<div class="st-phonetic">${esc(current.word.phonetic)}</div>` : ''}
      ${current.heavy ? '<button type="button" class="st-pass" data-pass>↷ Paso, otra más fácil</button>' : ''}
    </div>
    <div class="st-grid">${current.options.map((o) => `
      <button type="button" class="st-card" data-option="${esc(o.es)}">${esc(o.es)}</button>`).join('')}</div>`;
  }

  function render() {
    root.innerHTML = `<div class="st-lab${Date.now() < berserkFlashUntil ? ' st-berserk-flash' : ''}">
      <div class="st-rival" data-st-rival>
        <span class="st-face" data-st-face>🥊</span>
        <div class="st-bars">
          <label>Rival <b data-st-rivalhp></b></label>
          <div class="st-hpbar rival"><i data-st-ghostbar class="st-ghost"></i><i data-st-rivalbar></i></div>
          <div class="st-guardbar"><i data-st-guardbar></i></div>
          <div class="st-charge" data-st-charge aria-label="Carga del rival">
            <span class="st-charge-icon" data-st-charge-icon aria-hidden="true">👊</span>
            <div class="st-chargebar"><i data-st-chargebar></i></div>
            <b class="st-charge-state" data-st-charge-state></b>
          </div>
          <div class="st-cooldowns st-rival-cooldowns" data-st-rival-cooldowns aria-label="Habilidades del rival y su espera"></div>
        </div>
        <b class="st-damage" data-st-damage aria-hidden="true"></b>
      </div>
      <p class="st-state" data-st-state role="status"></p>
      <p class="st-ability-banner" data-st-ability role="status"></p>
      <div class="st-window" data-st-window hidden aria-label="Tiempo para activar la habilidad">
        <span aria-hidden="true">⏱</span>
        <div class="st-windowbar"><i data-st-windowbar></i></div>
      </div>
      <div class="st-cooldowns" data-st-cooldowns aria-label="Habilidades y su espera"></div>
      <div data-st-board>${boardHtml()}</div>
      <div class="st-bars">
        <label>Tú <b data-st-myhp></b> <span data-st-combo></span></label>
        <div class="st-hpbar"><i data-st-mybar></i></div>
        <div class="st-myshieldbar"><i data-st-myshieldbar></i></div>
        <small data-st-myshieldtxt></small>
        <div class="st-energybar"><i data-st-energybar></i></div>
        <small data-st-energytxt></small>
      </div>
      <p class="st-explain" data-st-explain role="status">${esc(lastExplain)}</p>
      <div class="st-decisive" data-st-decisive hidden></div>
    </div>`;
    bind();
    paintHud();
  }

  function advance() {
    phaseHits++;
    const goal = phase === 'pairs' ? 6 : phase === 'combo' ? 2 : 8;
    if (phaseHits >= goal && !battle.finished) nextPhase();
    render();
  }

  function bind() {
    root.querySelectorAll('[data-uid]').forEach((el) => {
      el.addEventListener('pointerdown', () => {
        const card = pairBoard.find((c) => c.uid === el.dataset.uid);
        if (card) speak(card.text, card.lang);
      });
      el.addEventListener('click', () => {
        if (battle.finished) return;
        const card = pairBoard.find((c) => c.uid === el.dataset.uid);
        if (!card) return;
        if (!selected) {
          selected = card;
          if (card.lang === 'en' && ABILITIES[card.type]) {
            const ab = ABILITIES[card.type];
            // ⏱ Arranca la ventana: 3 s exactos para completar la pareja.
            startAbilityWindow(battle, { type: card.type, now: Date.now() });
            abilityWin = { type: card.type, uid: card.uid, pair: card.pair, lastSec: 3 };
            windowTick(3);
            abilityBanner = card.type === 'berserker'
              ? `🩸 ¡Berserker! −${berserkerCost(battle.player.hp, battle.player.maxHp)} de tu vida por el golpe más fuerte. Completa la pareja`
              : `${ab.icon} ¡${ab.name}! Completa la pareja`;
          } else if (card.lang === 'es') {
            abilityBanner = '👊 Golpe básico: la habilidad se elige desde el inglés';
          } else {
            abilityBanner = '';
          }
          render(); return;
        }
        if (selected.uid === card.uid) {
          // Con la ventana abierta no hay escapatoria: o completas en 3 s
          // o es miss. Sin ventana (básica), deseleccionar es libre.
          if (abilityWin) return;
          selected = null; abilityBanner = ''; render(); return;
        }
        const first = selected; selected = null;
        const winLeftMs = battle.abilityWindow
          ? battle.abilityWindow.endsAt - Date.now() : null;
        abilityWin = null; clearAbilityWindow(battle);
        if (first.pair !== card.pair) {
          const lost = first.lang === 'en' && ABILITIES[first.type] ? first.type : null;
          if (lost) {
            // Fallarla cuenta como usada: se apaga y entra su cooldown.
            pairBoard = pairBoard.map((c) => (c.pair === first.pair
              ? { ...c, type: 'basic' } : c));
            cooldowns[lost] = COOLDOWNS[lost];
          }
          miss(lost); render(); return;
        }
        const responseMs = performance.now() - objectiveSince;
        const used = new Set(pairBoard.filter((c) => c.pair !== card.pair)
          .map((c) => c.text));
        // COOLDOWNS: cada combinación completada descuenta 1 a las que
        // esperan; al llegar a 0 reaparecen sobre una pareja básica.
        const pairType = ABILITIES[card.type] ? card.type : null;
        const readyNow = [];
        for (const t of ABILITY_ROTATION) {
          if (cooldowns[t] > 0 && --cooldowns[t] === 0) readyNow.push(t);
        }
        const fresh = newPair('basic', used);
        pairBoard = pairBoard.map((c) => (c.uid === first.uid ? fresh[0]
          : c.uid === card.uid ? fresh[1] : c)).filter(Boolean);
        for (const t of readyNow) {
          const enBasic = pairBoard.find((c) => c.lang === 'en' && c.type === 'basic');
          if (enBasic) {
            pairBoard = pairBoard.map((c) => (c.pair === enBasic.pair
              ? { ...c, type: t } : c));
          }
        }
        // Usarla (o empezarla por la traducción) entra su cooldown; no se
        // descuenta en su propia combinación: vuelve tras N combinaciones.
        if (pairType) cooldowns[pairType] = COOLDOWNS[pairType];
        // La habilidad solo se activa si empezaste por el inglés;
        // básica o empezando por la traducción = golpe básico.
        hit({ base: 30,
          type: first.lang === 'en' && ABILITIES[first.type] ? first.type : 'normal',
          responseMs, synergyKey: card.zone });
        // Completar en el último instante se celebra (sin bonus de daño).
        if (winLeftMs !== null && winLeftMs >= 0 && winLeftMs < 500) {
          lastExplain = `⏱ ¡Por un pelo! ${lastExplain}`;
          const explain = root.querySelector('[data-st-explain]');
          if (explain) explain.textContent = lastExplain;
        }
        if (readyNow.length) {
          abilityBanner = readyNow.map((t) =>
            `${ABILITIES[t].icon} ¡${ABILITIES[t].name} listo!`).join(' · ');
        }
        advance();
      });
    });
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
        if (battle.finished || !tile || tile.used) return;
        const mi = missions.findIndex((m) => m.words[m.built.length] === tile.text);
        if (mi < 0) { miss(); return; }
        const m = missions[mi];
        tile.used = true; m.built.push(tile.text);
        const completes = m.built.length === m.words.length;
        const responseMs = performance.now() - objectiveSince;
        if (completes) {
          hit({ base: 64, type: m.type, responseMs, finisher: true, synergyKey: 'oraciones',
            expectedMs: m.kind === 'long' ? 5200 : 3400 });
          missions[mi] = null;
          const short = builds.filter((b) => b.en.split(/\s+/).length <= 4);
          const long = builds.filter((b) => b.en.split(/\s+/).length >= 5);
          const b = pick(m.kind === 'long' ? (long.length ? long : builds)
            : (short.length ? short : builds));
          missions[mi] = { prompt: b.es, words: b.en.split(/\s+/), built: [],
            kind: m.kind, type: m.type };
          rebuildBank();
          advance();
        } else {
          hit({ base: 17, type: 'fast', responseMs, expectedMs: 1500 });
          render();
        }
      });
    });
    root.querySelector('[data-trans-word]')?.addEventListener('pointerdown',
      () => speak(current.word.en, 'en'));
    root.querySelector('[data-pass]')?.addEventListener('click', () => {
      // Pasar la pesada: no fallas, pero el ritmo se enfría.
      battle.player.lastHitAt = Date.now() - 4000;
      lastExplain = '↷ Pasaste. Otra más fácil.';
      startTranslation(); render();
    });
    root.querySelectorAll('[data-option]').forEach((el) => {
      el.addEventListener('pointerdown', () => speak(el.dataset.option, 'es'));
      el.addEventListener('click', () => {
        if (battle.finished) return;
        if (el.dataset.option !== current.word.es) { miss(); return; }
        const responseMs = performance.now() - objectiveSince;
        hit({ base: current.heavy ? 48 : 24, type: current.heavy ? 'heavy' : 'fast',
          responseMs, expectedMs: current.heavy ? 3000 : 1600,
          synergyKey: current.word.zone });
        startTranslation();
        advance();
      });
    });
  }

  startPairs();
  render();
  const timer = setInterval(() => {
    if (destroyed) return;
    // ⏱ Ventana de activación: ticks cada segundo y MISS al expirar
    // (la habilidad entra en cooldown y el rival aprovecha, igual que
    // al fallar). El tablero sigue vivo sin bloquear.
    if (abilityWin && battle.abilityWindow) {
      const secLeft = Math.ceil((battle.abilityWindow.endsAt - Date.now()) / 1000);
      if (secLeft >= 1 && secLeft < abilityWin.lastSec) {
        abilityWin.lastSec = secLeft; windowTick(secLeft);
      }
    }
    const timeoutEv = expireAbilityWindow(battle, Date.now());
    if (timeoutEv && abilityWin) {
      const lost = abilityWin.type;
      pairBoard = pairBoard.map((c) => (c.pair === abilityWin.pair
        ? { ...c, type: 'basic' } : c));
      cooldowns[lost] = COOLDOWNS[lost];
      selected = null; abilityWin = null;
      miss(lost, { timeout: true, alreadyApplied: true });
      render();
    }
    const events = tickStrategy(battle, Date.now());
    for (const ev of events) {
      if (ev.kind === 'rival-heal') {
        lastExplain = `❤️ El rival se curó +${ev.healed}. Su ❤️ quedó en espera.`;
        const explain = root.querySelector('[data-st-explain]');
        if (explain) explain.textContent = lastExplain;
      }
      if (ev.kind === 'rival-hit' || ev.kind === 'rival-charge-hit') {
        if (ev.kind === 'rival-charge-hit' || ev.blocked) releaseTone(ev.blocked);
        lastExplain = ev.blocked
          ? `🛡 ¡BLOQUEADO! Su golpe de ${ev.absorbed} se estrelló en tu burbuja`
          : ev.kind === 'rival-charge-hit'
              ? `💥 ¡El remate rival entró! −${ev.damage} vida. Interrúmpelo o cúbrete con 🛡.`
              : `🥊 El rival te pegó −${ev.damage}.`;
        const explain = root.querySelector('[data-st-explain]');
        if (explain) explain.textContent = lastExplain;
        root.classList.remove('st-shake2'); void root.offsetWidth;
        root.classList.add('st-shake2');
        if (ev.kind !== 'rival-charge-hit' && !ev.blocked) impactTone(ev.damage, 0);
      }
    }
    paintHud();
  }, 140);

  return {
    destroy() {
      destroyed = true; clearInterval(timer); stopChargeTone();
      abilityWin = null; clearAbilityWindow(battle); root.innerHTML = '';
    },
  };
}
