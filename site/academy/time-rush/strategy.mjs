// KELO Time Rush · Estrategia e Impacto — UI del prototipo (Combat Lab)
// ============================================================================
// Batalla estratégica contra IA que decide y telegrafía. La decisión vive
// dentro de las respuestas: qué objetivo eliges (⚡💥🛡❤️🔥), cuándo gastas
// la energía y si interrumpes la carga rival. Todo toque suena en inglés;
// el golpe se siente por tiers (hitstop, sacudida, barra fantasma, número,
// tono que sube con el combo) sin bloquear nunca la entrada.
// Solo Lab: la rotación PvP oficial no cambia.
// ============================================================================
import {
  createStrategyBattle, applyStrategyHit, applyStrategyMiss, tickStrategy,
  strategyView, OBJECTIVE_TYPES, strategyRng, potentialDamage,
} from './strategy-engine.mjs?v=combat7';
import { buildSpeakIndex, resolveSpeakText } from './combat.mjs?v=combat7';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;',
}[c]));
const PAIR_TYPES = ['fast', 'fast', 'heavy', 'breaker', 'heal', 'burn'];

export function mountStrategyLab(root, { corpus, isSoundEnabled, onEvent } = {}) {
  const index = buildSpeakIndex(corpus);
  const words = (corpus.words ?? []).filter((w) => w.en && w.es && w.audio);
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
  let lastExplain = 'Elige: ⚡ ritmo · 💥 pesado · 🛡 rompe guardia · ❤️ recupera · 🔥 quema su energía.';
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
    lastExplain = `${event.synergyCount >= 2 ? `✨ Sinergia ${event.synergyKey} ×${event.synergyMult} · ` : ''}💥 ${event.explain}`
        + (event.guardBroken ? ' · ¡guardia rota, ventana ×1,4!' : '')
        + (event.interrupted ? ' · carga interrumpida' : '')
        + (event.healed ? ` · +${event.healed} vida` : '')
        + (event.energySpent ? ' · energía gastada en el remate' : '');
    const explain = root.querySelector('[data-st-explain]');
    if (explain) explain.textContent = lastExplain;
    objectiveSince = performance.now();
    paintHud();
    return event;
  }
  function miss() {
    const event = applyStrategyMiss(battle, { now: Date.now() });
    lastExplain = '✖ Fallo: combo a cero'
      + (event?.chargeHastened ? ' y la carga rival se acelera…' : '.');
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
    set('[data-st-guardtxt]', v.guardBrokenLeftMs > 0
      ? `🛡 GUARDIA ROTA ${(v.guardBrokenLeftMs / 1000).toFixed(1)}s · daño ×1,4`
      : `🛡 Guardia rival ${Math.ceil(v.rival.guard)}/${v.rival.maxGuard} · tu daño se parte a la mitad`);
    set('[data-st-energytxt]', v.player.energy >= 100
      ? '🔋 ENERGÍA LLENA: gástala en 💥 pesado/remate o guárdala para la ventana'
      : `🔋 Energía ${Math.floor(v.player.energy)}/100`);
    set('[data-st-combo]', v.player.combo >= 2
      ? `🔥 Combo ×${v.player.combo} (daño ×${v.comboMult}) — se enfría si tardas` : '');
    const stateTxt = battle.finished
      ? (v.winner === 'player' ? '🏆 ¡KO! Ganaste decidiendo.' : '💥 KO: el rival te tumbó.')
      : v.rivalState === 'charging'
        ? `🔥 ¡RIVAL CARGANDO REMATE! ${(v.chargeLeftMs / 1000).toFixed(1)}s — acierta ya para interrumpir ×1,25${v.adaptLabel ? ` · ${v.adaptLabel}` : ''}`
        : v.rivalState === 'exposed'
          ? `😵 ¡RIVAL EXPUESTO! ${(v.exposedLeftMs / 1000).toFixed(1)}s — contraataque ×1,5`
          : v.rivalState === 'guarding'
            ? (v.adaptLabel || '🛡 Rival en guardia: rompe con 🛡 o espera')
            : '🥊 Rival en vivo: elige tu objetivo';
    set('[data-st-state]', stateTxt);
    root.querySelector('[data-st-energybar]')?.parentElement
      ?.classList.toggle('st-energy-full', v.player.energy >= 100);
    root.querySelectorAll('[data-potential]').forEach((el) => {
      const dmg = potentialDamage(battle, {
        base: Number(el.dataset.base), type: el.dataset.type,
        finisher: el.dataset.finisher === '1',
        synergyKey: el.dataset.zone || null,
      }, Date.now());
      el.textContent = el.dataset.type === 'breaker' ? `🛡 rompe · ${dmg}` : `≈${dmg}`;
    });
    const syn = root.querySelector('[data-st-synergy]');
    if (syn) {
      syn.textContent = v.synergy.count >= 2
        ? `✨ Sinergia ${v.synergy.key} ×${v.synergy.mult} (${v.synergy.count} seguidas)`
        : (v.comeback ? '🔥 Remontada: tu contra y remate valen más' : '');
    }
    const dec = root.querySelector('[data-st-decisive]');
    if (dec) {
      dec.hidden = !battle.finished || !v.decisive.length;
      dec.innerHTML = v.decisive.length
        ? `<b>🎬 Momentos decisivos</b><ol>${v.decisive.map((d) =>
          `<li>${esc(d.tacticalLabel || 'Golpe')} −${d.damage} · vida ${d.atHp[0]} vs ${d.atHp[1]}</li>`).join('')}</ol>
          <small>Revancha: prueba otra estrategia.</small>` : '';
    }
  }

  function boardHtml() {
    if (phase === 'pairs') {
      return `<p class="st-prompt">♾️ Infinite Pairs estratégico · ${phaseHits}/6 parejas — elige tipo de objetivo</p>
      <div class="st-grid">${pairBoard.map((c) => `
        <button type="button" class="st-card st-type-${c.type}${selected?.uid === c.uid ? ' st-selected' : ''}"
          data-uid="${esc(c.uid)}" data-pair="${esc(c.pair)}" data-type="${c.type}" data-lang="${c.lang}">
          <span class="st-badge">${OBJECTIVE_TYPES[c.type].icon}</span>${esc(c.text)}
          <span class="st-potential" data-potential data-base="30" data-type="${c.type}" data-zone="${esc(c.zone ?? '')}"></span>
        </button>`).join('')}</div>`;
    }
    if (phase === 'combo') {
      return `<p class="st-prompt">🧱 Combo: ⚡ corta = rápido · 💥 larga = remate guardable</p>
      <div class="st-missions">${missions.map((m, i) => `
        <button type="button" class="st-mission" data-mission="${i}">
          <span>${m.kind === 'long' ? '💥' : '⚡'} ${esc(m.prompt)}
            <span class="st-potential" data-potential data-base="64" data-type="${m.type}" data-finisher="1"></span></span>
          <b>${esc(m.built.join(' ') || '…')} ${'___ '.repeat(m.words.length - m.built.length)}</b>
        </button>`).join('')}</div>
      <div class="st-grid">${bank.filter((w) => !w.used).map((w) => `
        <button type="button" class="st-card" data-word="${esc(w.uid)}">${esc(w.text)}</button>`).join('')}</div>`;
    }
    return `<p class="st-prompt">⚡ Translation Strike ${current.heavy ? '· 💥 palabra pesada: vale doble, ¿la aceptas?' : ''} · ${phaseHits}/8</p>
    <div class="st-trans">
      <button type="button" class="st-trans-word" data-trans-word>${current.heavy ? '💥 ' : ''}${esc(current.word.en)}
        <span class="st-potential" data-potential data-base="${current.heavy ? 48 : 24}" data-type="${current.heavy ? 'heavy' : 'fast'}" data-zone="${esc(current.word.zone ?? '')}"></span></button>
      ${current.word.phonetic ? `<div class="st-phonetic">${esc(current.word.phonetic)}</div>` : ''}
      ${current.heavy ? '<button type="button" class="st-pass" data-pass>↷ Pasar la pesada</button>' : ''}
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
      <div data-st-board>${boardHtml()}</div>
      <div class="st-bars">
        <label>Tú <b data-st-myhp></b> <span data-st-combo></span></label>
        <div class="st-hpbar"><i data-st-mybar></i></div>
        <div class="st-energybar"><i data-st-energybar></i></div>
        <small data-st-energytxt></small>
      </div>
      <p class="st-synergy" data-st-synergy role="status"></p>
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
        if (!selected) { selected = card; render(); return; }
        if (selected.uid === card.uid) { selected = null; render(); return; }
        const first = selected; selected = null;
        if (first.pair !== card.pair) { miss(); render(); return; }
        const responseMs = performance.now() - objectiveSince;
        const used = new Set(pairBoard.filter((c) => c.pair !== card.pair)
          .map((c) => c.text));
        const fresh = newPair(card.type, used);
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
      lastExplain = '↷ Pasaste la pesada: seguro, pero tu combo se enfría.';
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
        lastExplain = ev.kind === 'rival-charge-hit'
          ? `💥 ¡El remate rival entró! −${ev.damage} vida. Interrúmpelo la próxima.`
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
