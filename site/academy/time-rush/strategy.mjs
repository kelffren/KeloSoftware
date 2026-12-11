// KELO Time Rush · BATALLA NATURAL (Combat Lab, rediseño 2026-12-11)
// ============================================================================
// Fusión ordenada por el fundador: Rompeguardia + Lee al Rival + Remontada
// Cargada + Estrategia e impacto eran el mismo tablero con distinto título.
// Ahora es UNA pelea que se entiende mirando, sin leer números: si el rival
// se cubre se le ve el escudo y se agrieta al golpearlo; si carga un golpe
// grande se ve venir y lo interrumpes acertando; si falla queda expuesto;
// si vas perdiendo ardes y tus golpes pesan más. Velocidad primero: ninguna
// tarjeta lleva números. HABILIDAD POR PRIMERA PALABRA (idea del fundador
// 2026-12-11 07:31): cada pareja lleva su habilidad en el marco — 🛡 Escudo
// (te cubres y agrietas el suyo), ❤️ Curar, 💥 Crítico, 🔥 Quema — tocar la
// primera palabra la elige («¡Escudo elegido! Completa la pareja») y la
// segunda la activa. SIN guía que revele la respuesta: «si me lo subrayas
// ya sé la respuesta correcta». El daño se siente al golpear.
// Solo Lab: la rotación PvP oficial no cambia.
// ============================================================================
import {
  createStrategyBattle, applyStrategyHit, applyStrategyMiss, tickStrategy,
  strategyView, strategyRng,
} from './strategy-engine.mjs?v=combat11';
import { buildSpeakIndex, resolveSpeakText } from './combat.mjs?v=combat11';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;',
}[c]));
// 6 parejas = 4 habilidades siempre vivas (elección real) + 2 que rotan
// entre ofensiva y defensiva. Marco de color + icono en esquina, sin números.
const ABILITIES = {
  breaker: { icon: '🛡', name: 'Escudo', cls: 'shield' },
  heal: { icon: '❤️', name: 'Curar', cls: 'heal' },
  heavy: { icon: '💥', name: 'Crítico', cls: 'crit' },
  burn: { icon: '🔥', name: 'Quema', cls: 'burn' },
};
const PAIR_TYPES = ['breaker', 'heal', 'heavy', 'burn', 'heavy', 'heal'];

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
  let audioCtx = null;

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
    for (const type of shuffle(PAIR_TYPES)) pairBoard.push(...newPair(type, used));
    pairBoard = shuffle(pairBoard);
    selected = null; objectiveSince = performance.now();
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
    lastExplain = event.interrupted ? '💥 ¡Le paraste el golpe grande!'
      : event.type === 'breaker' && event.guardBroken ? '🛡 ¡Escudo arriba y le rompiste el suyo!'
        : event.type === 'breaker' ? '🛡 ¡Escudo arriba! Su próximo golpe choca contigo'
          : event.type === 'heal' ? `❤️ +${event.healed} de vida`
            : event.type === 'burn' ? '🔥 ¡Arde! Pierde vida poco a poco'
              : event.type === 'heavy' ? '💥 ¡CRÍTICO!'
                : event.guardBroken ? '🛡 ¡Le rompiste el escudo! ¡Ahora pega todo!'
                  : event.energySpent ? '🔋 ¡Remate con toda la carga!'
                    : '💥 ¡Golpe!';
    abilityBanner = '';
    const explain = root.querySelector('[data-st-explain]');
    if (explain) explain.textContent = lastExplain;
    objectiveSince = performance.now();
    paintHud();
    return event;
  }
  function miss(lostType = null) {
    const event = applyStrategyMiss(battle, { now: Date.now() });
    abilityBanner = '';
    lastExplain = lostType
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
    width('[data-st-myshieldbar]', (v.player.guard / v.player.maxGuard) * 100);
    set('[data-st-myshieldtxt]', v.player.guard > 0 ? `🛡 Tu escudo ${Math.ceil(v.player.guard)}` : '');
    set('[data-st-ability]', abilityBanner);
    set('[data-st-energytxt]', v.player.energy >= 100
      ? '🔋 ¡Carga llena! Tu próximo remate pega el doble'
      : '');
    set('[data-st-combo]', v.player.combo >= 2
      ? `🔥 Racha ×${v.player.combo}` : '');
    const stateTxt = battle.finished
      ? (v.winner === 'player' ? '🏆 ¡KO! Ganaste la pelea.' : '💥 KO: te tumbó. Revancha con ↻.')
      : v.rivalState === 'charging'
        ? '🔥 ¡VIENE UN GOLPE GRANDE! Acierta 2 veces para pararlo'
        : v.rival.guard > 0
          ? '🛡 Se cubre: 💥 Crítico lo castiga, 🛡 Escudo te protege y se lo agrieta'
          : v.rivalState === 'exposed'
            ? '😵 ¡Está abierto! 💥 Crítico ahora'
            : v.comeback
              ? '🔥 Vas perdiendo y ardes: tus golpes pesan más. ¡Remonta!'
              : v.player.hp < 350
                ? '❤️ Vas tocado: busca una pareja ❤️ y cúrate'
                : '🥊 La primera palabra elige tu habilidad 🛡❤️💥🔥';
    set('[data-st-state]', stateTxt);
    const rivalBox = root.querySelector('[data-st-rival]');
    if (rivalBox) {
      rivalBox.classList.toggle('st-shielded', v.rival.guard > 0 && !battle.finished);
      rivalBox.classList.toggle('st-cracked', v.rival.guard > 0 && v.rival.guard <= v.rival.maxGuard / 2);
      rivalBox.classList.toggle('st-charging', v.rivalState === 'charging');
      rivalBox.classList.toggle('st-exposed', v.rivalState === 'exposed');
      rivalBox.classList.toggle('st-burning', !!v.burning);
    }
    root.querySelector('.st-lab')?.classList.toggle('st-comeback', !!v.comeback && !battle.finished);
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
        const ab = ABILITIES[c.type];
        return `
        <button type="button" class="st-card st-ability-${ab.cls}${selected?.uid === c.uid ? ' st-selected' : ''}"
          data-uid="${esc(c.uid)}" data-pair="${esc(c.pair)}" data-type="${c.type}" data-lang="${c.lang}"
          aria-label="${esc(c.text)} · habilidad ${ab.name}">
          <span class="st-ability-mark" aria-hidden="true">${ab.icon}</span>${esc(c.text)}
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
    root.innerHTML = `<div class="st-lab">
      <div class="st-rival" data-st-rival>
        <span class="st-face" data-st-face>🥊</span>
        <div class="st-bars">
          <label>Rival <b data-st-rivalhp></b></label>
          <div class="st-hpbar rival"><i data-st-ghostbar class="st-ghost"></i><i data-st-rivalbar></i></div>
          <div class="st-guardbar"><i data-st-guardbar></i></div>
          <small data-st-guardtxt></small>
        </div>
        <b class="st-damage" data-st-damage aria-hidden="true"></b>
      </div>
      <p class="st-state" data-st-state role="status"></p>
      <p class="st-ability-banner" data-st-ability role="status"></p>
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
          const ab = ABILITIES[card.type];
          abilityBanner = `${ab.icon} ¡${ab.name} elegido! Completa la pareja`;
          render(); return;
        }
        if (selected.uid === card.uid) { selected = null; abilityBanner = ''; render(); return; }
        const first = selected; selected = null;
        if (first.pair !== card.pair) { miss(first.type); render(); return; }
        const responseMs = performance.now() - objectiveSince;
        const used = new Set(pairBoard.filter((c) => c.pair !== card.pair)
          .map((c) => c.text));
        // La pareja nueva trae la habilidad que falta: siempre hay elección
        // defensiva (🛡/❤️) y ofensiva (💥/🔥) vivas en el tablero.
        const alive = pairBoard.filter((c) => c.pair !== card.pair && c.lang === 'en')
          .map((c) => c.type);
        const counts = Object.keys(ABILITIES).map((t) =>
          [t, alive.filter((x) => x === t).length]);
        const minCount = Math.min(...counts.map(([, n]) => n));
        const freshType = pick(counts.filter(([, n]) => n === minCount).map(([t]) => t));
        const fresh = newPair(freshType, used);
        pairBoard = pairBoard.map((c) => (c.uid === first.uid ? fresh[0]
          : c.uid === card.uid ? fresh[1] : c)).filter(Boolean);
        hit({ base: 30, type: card.type, responseMs, synergyKey: card.zone });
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
    const events = tickStrategy(battle, Date.now());
    for (const ev of events) {
      if (ev.kind === 'rival-hit' || ev.kind === 'rival-charge-hit') {
        lastExplain = ev.absorbed && ev.damage === 0
          ? `🛡 ¡Tu escudo paró todo el golpe! (−${ev.absorbed} de escudo)`
          : ev.absorbed
            ? `🛡 Tu escudo absorbió ${ev.absorbed}; entraron −${ev.damage}.`
            : ev.kind === 'rival-charge-hit'
              ? `💥 ¡El remate rival entró! −${ev.damage} vida. Interrúmpelo o cúbrete con 🛡.`
              : `🥊 El rival te pegó −${ev.damage}.`;
        const explain = root.querySelector('[data-st-explain]');
        if (explain) explain.textContent = lastExplain;
        root.classList.remove('st-shake2'); void root.offsetWidth;
        root.classList.add('st-shake2');
        impactTone(ev.damage, 0);
      }
    }
    paintHud();
  }, 140);

  return {
    destroy() { destroyed = true; clearInterval(timer); root.innerHTML = ''; },
  };
}
