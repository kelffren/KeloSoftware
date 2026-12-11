// KELO Time Rush · Combat Interaction Engine — cliente (fase 2)
// ============================================================================
// Pinta el tablero de combate que manda el servidor (o el motor local en el
// Combat Lab) y convierte toques/deslizamientos en ACCIONES. Nunca calcula
// daño: envía la acción y pinta el resultado/eventos que devuelve el motor.
//
// Reglas táctiles (iPhone primero):
//   · Tarjetas grandes para el pulgar, posiciones estables: el tablero solo
//     se repinta cuando cambia de verdad (firma), nunca en cada poll.
//   · Pulsaciones rápidas: las acciones se encolan en orden y la selección
//     siguiente no espera a que termine la animación ni la red.
//   · Sin desplazamiento accidental: touch-action controlado en tarjetas.
//   · Sin botones de ataque/confirmar/continuar: el ejercicio ES el mando.
// ============================================================================
import {
  createCombatBattle, applyCombatAction, combatViewFor, combatBotAction,
  forceMechanic, LAB_MECHANICS,
} from './combat-engine.mjs?v=combat4';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));

export const MECHANIC_LABELS = {
  ContinuousMatchCombat: '♾️ Infinite Pairs',
  ComboConstructorCombat: '🧱 Combo Constructor',
  TranslationStrikeCombat: '⚡ Translation Strike',
  TargetEliminationCombat: '🎯 Objetivos',
  SwipeClassificationCombat: '👆 Clasifica',
  PairValidationCombat: '❓ ¿Coinciden?',
  OddOneOutCombat: '🕵️ Intruso',
  LanguageChainCombat: '🁢 Dominó',
  SentenceCorrectionCombat: '🩹 Corrige',
  SentenceComboCombat: '🧱 Construye (Lab)',
  AudioMatchCombat: '🎧 Escucha',
  PowerClashCombat: '⚡ CHOQUE',
};

let actionCounter = 0;
const newActionId = () => `a${Date.now().toString(36)}-${++actionCounter}-${Math.random().toString(36).slice(2, 8)}`;

/**
 * Tablero de combate reutilizable (PvP real y Combat Lab).
 * @param {HTMLElement} root  Contenedor donde pintar.
 * @param {object} opts
 * @param {Function} opts.onAction  async (action) => resultado del motor
 *        ({correct, damage, combo, events, correctText, view?}). En PvP es
 *        el POST autoritativo; en el Lab, el motor local.
 * @param {Function} [opts.onEvent]  (evento) => void, para personajes/sonido.
 * @param {Function} [opts.onCorrectText]  (texto) => void, lectura activa.
 */
export function createCombatBoard(root, { onAction, onEvent, onCorrectText, resolveAudio } = {}) {
  let signature = '';
  let selectedUid = null;
  let comboActive = 0;      // misión elegida (toque local, sin red)
  let comboMissionKey = '';
  let audioEl = null;      // un solo audio a la vez, siempre
  let lastAudioUid = null; // autoplay solo al cambiar de tarjeta
  let explainTimer = null;
  let explainText = ''; let explainUntil = 0;
  // Firma del tablero sobre el que se está mostrando la explicación: en
  // cuanto entra OTRO tablero (o el jugador toca el nuevo), se limpia para
  // que nunca parezca parte del ejercicio actual.
  let explainBoardSig = '';
  function clearExplain() {
    explainText = ''; explainUntil = 0; explainBoardSig = '';
    clearTimeout(explainTimer);
    const el = root.querySelector('[data-cb-explain]');
    if (el) { el.hidden = true; el.textContent = ''; }
  }

  function playAudio(token) {
    if (!token) return;
    try {
      audioEl?.pause();
      window.speechSynthesis?.cancel(); // nunca dos voces a la vez
      // El token es opaco: PvP lo resuelve contra la API, el Lab localmente.
      const url = resolveAudio ? resolveAudio(token)
        : new URL(`../../kelo-audio/${token}`, import.meta.url).href;
      if (!url) return;
      audioEl = new Audio(url);
      audioEl.play().catch(() => { /* iOS puede exigir toque: queda el botón 🔊 */ });
    } catch { /* sin audio no se bloquea el combate */ }
  }
  let queue = Promise.resolve();
  let destroyed = false;

  root.classList.add('cb-root');
  // Primer toque sobre el tablero nuevo: fuera la explicación anterior.
  root.addEventListener('pointerdown', () => { if (explainText) clearExplain(); }, true);

  function send(action) {
    const full = { actionId: newActionId(), ...action };
    const boardSigAtSend = signature; // tablero sobre el que actuó el jugador
    // Cola en orden: dos parejas seguidas no se pisan en la red, pero el
    // jugador ya puede estar eligiendo la siguiente mientras tanto.
    queue = queue.then(async () => {
      if (destroyed) return;
      try {
        const attempt = async () => {
          try { return await onAction(full); }
          catch (e) {
            if (e?.code === 'accion_rapida') return { reason: 'accion_rapida', retryAfterMs: 400 };
            throw e;
          }
        };
        let result = await attempt();
        // Ritmo máximo del servidor: reintentar la MISMA acción (idempotente).
        for (let i = 0; result?.reason === 'accion_rapida' && i < 3; i++) {
          await new Promise((r) => setTimeout(r, (result.retryAfterMs ?? 400) + 30));
          result = await attempt();
        }
        if (destroyed || !result) return;
        if (result.view) render(result.view, true);
        feedback(result, full, boardSigAtSend);
        for (const ev of result.events ?? []) onEvent?.(ev, result);
        if (result.correct && result.correctText && result.mechanic !== 'AudioMatchCombat') onCorrectText?.(result.correctText);
        // El error también enseña: en Translation Strike se lee la palabra
        // correcta mientras ya se puede tocar la siguiente (sin bloquear).
        if (!result.correct && !result.invalid && result.correctText
          && result.mechanic === 'TranslationStrikeCombat') onCorrectText?.(result.correctText);
      } catch {
        // Red caída: el poll resincroniza el tablero; no se bloquea el juego.
        root.querySelectorAll('.cb-pending').forEach((el) => el.classList.remove('cb-pending'));
      }
    });
    return queue;
  }

  function feedback(result, action, boardSigAtSend) {
    const dmg = root.querySelector('[data-cb-damage]');
    if (dmg && result.damage > 0) {
      dmg.textContent = `−${result.damage}`;
      dmg.classList.remove('cb-pop'); void dmg.offsetWidth; dmg.classList.add('cb-pop');
    }
    const explain = root.querySelector('[data-cb-explain]');
    if (explain && result.explanation) {
      // El tablero nuevo ya entró (render va antes que feedback): la
      // explicación es del golpe que se acaba de dar, no del ejercicio que
      // se ve. Se etiqueta como ronda anterior, expira pronto y se limpia
      // al primer toque o al siguiente cambio de tablero. Un solo sitio la
      // muestra (este banner); ningún otro texto la repite.
      explainText = boardSigAtSend && boardSigAtSend !== signature
        ? `✔ Ronda anterior: ${result.explanation}`
        : result.explanation;
      explainBoardSig = signature;
      explainUntil = Date.now() + 2400;
      explain.textContent = explainText;
      explain.hidden = false;
      clearTimeout(explainTimer);
      explainTimer = setTimeout(clearExplain, 2400);
    }
    if (!result.correct && !result.invalid) {
      root.classList.remove('cb-shake'); void root.offsetWidth; root.classList.add('cb-shake');
      const uids = action.cards ?? [action.card];
      for (const uid of uids) {
        root.querySelector(`[data-uid="${uid}"]`)?.classList.add('cb-wrong');
      }
      setTimeout(() => root.querySelectorAll('.cb-wrong')
        .forEach((el) => el.classList.remove('cb-wrong')), 450);
    }
  }

  function boardSignature(view) {
    const b = view.board;
    if (!b) return 'none';
    const cards = b.cards
      ? b.cards.map((c) => `${c.uid}:${c.alive === false ? 0 : 1}${c.used ? 'u' : ''}`).join(',')
      : b.card?.uid ?? '';
    const extra = [b.stage ?? '', (b.built ?? []).join(' '),
      (b.words ?? []).map((w) => w.uid).join(','),
      (b.missions ?? []).map((m) => `${m.uid}:${m.built.join(' ')}`).join('|'),
      b.card?.options ? b.card.uid : '',
      view.mechanic === 'PowerClashCombat' ? `front${view.clash?.front ?? 0}` : ''].join('|');
    return `${view.mechanic}|${view.blockIndex}|${b.prompt}|${cards}|${extra}`;
  }

  function header(view) {
    const goal = view.blockGoal || 1;
    const pct = Math.min(100, Math.round((view.blockProgress / goal) * 100));
    return `<div class="cb-head">
      <span class="cb-mechanic">${esc(MECHANIC_LABELS[view.mechanic] ?? view.mechanic)}</span>
      <span class="cb-prompt">${esc(view.board?.prompt ?? '')}</span>
      <span class="cb-combo" data-cb-combo>${view.you.combo >= 2 ? `🔥 ×${view.you.combo}` : ''}</span>
      <b class="cb-damage" data-cb-damage aria-hidden="true"></b>
    </div>
    <div class="cb-progress" aria-hidden="true"><i style="width:${pct}%"></i></div>
    ${view.mechanic === 'PowerClashCombat' ? `<div class="cb-clash" aria-label="Frente del choque">
      <span>Tú ${view.clash?.myHits ?? 0}/${view.clash?.need ?? 3}</span>
      <div class="cb-clashbar"><i style="left:${Math.max(4, Math.min(96, 50 + (view.clash?.front ?? 0) * 12))}%"></i></div>
      <span>Rival ${view.clash?.rivalHits ?? 0}/${view.clash?.need ?? 3}</span>
    </div>` : ''}
    <p class="cb-explain" data-cb-explain role="status" ${Date.now() < explainUntil ? '' : 'hidden'}>${esc(Date.now() < explainUntil ? explainText : '')}</p>`;
  }

  function render(view, force = false) {
    if (!view?.board) { root.innerHTML = ''; signature = ''; return; }
    const sig = boardSignature(view);
    // Solo cabecera (combo/progreso) si el tablero no cambió: la selección
    // del jugador y las posiciones quedan intactas entre polls.
    if (!force && sig === signature) {
      const combo = root.querySelector('[data-cb-combo]');
      if (combo) combo.textContent = view.you.combo >= 2 ? `🔥 ×${view.you.combo}` : '';
      return;
    }
    const keepSelection = selectedUid
      && view.board.cards?.some((c) => c.uid === selectedUid);
    if (!keepSelection) selectedUid = null;
    // Tablero distinto al que acompañaba la explicación: se limpia antes de
    // pintar (el feedback del golpe que lo trajo se pone después, etiquetado).
    if (explainText && sig !== explainBoardSig) clearExplain();
    signature = sig;
    const b = view.board;
    let body = '';
    if (b.kind === 'odd' || b.kind === 'chain') {
      body = `${b.kind === 'chain' ? `<div class="cb-built" aria-label="Cadena construida">${b.built.map((w) => `<span>${esc(w)}</span>`).join('<i>→</i>')}<i>→</i><span class="cb-slot">?</span></div>` : ''}
      <div class="cb-grid" role="group" aria-label="${esc(b.prompt)}">
        ${b.cards.map((c) => `<button type="button" class="cb-card cb-neutral${c.eliminated ? ' cb-dead' : ''}"
            data-uid="${esc(c.uid)}" ${c.eliminated ? 'disabled' : ''}>${esc(c.text)}</button>`).join('')}
      </div>`;
    } else if (b.kind === 'correction') {
      body = `<div class="cb-sentence" role="group" aria-label="${esc(b.prompt)}">
          ${b.words.map((w) => `<button type="button"
            class="cb-word${w.marked ? ' cb-marked' : ''}${w.eliminated ? ' cb-dead' : ''}" data-uid="${esc(w.uid)}"
            ${b.stage === 'fix' || w.eliminated ? 'disabled' : ''}>${esc(w.text)}</button>`).join('')}
        </div>
        ${b.stage === 'fix' ? `<div class="cb-options" role="group" aria-label="Elige la corrección">
          ${b.cards.map((c) => `<button type="button" class="cb-card cb-neutral${c.eliminated ? ' cb-dead' : ''}" data-uid="${esc(c.uid)}" ${c.eliminated ? 'disabled' : ''}>${esc(c.text === '' ? '✂ quitar la palabra' : c.text)}</button>`).join('')}
        </div>` : ''}`;
    } else if (b.kind === 'build') {
      body = `<div class="cb-built" aria-label="Oración construida">${b.built.length
          ? b.built.map((w) => `<span>${esc(w)}</span>`).join(' ')
          : '<span class="cb-slot">toca la primera palabra…</span>'}</div>
      <div class="cb-grid" role="group" aria-label="${esc(b.prompt)}">
        ${b.cards.map((c) => `<button type="button" class="cb-card cb-neutral${c.used || c.eliminated ? ' cb-dead' : ''}"
            data-uid="${esc(c.uid)}" ${c.used || c.eliminated ? 'disabled' : ''}>${esc(c.text)}</button>`).join('')}
      </div>`;
    } else if (b.kind === 'audio') {
      body = `<div class="cb-audio">
          <button type="button" class="cb-listen" data-listen aria-label="Escuchar otra vez">🔊 Escuchar</button>
          <span>${b.card.phrase ? 'frase completa' : 'una palabra'}</span>
        </div>
      <div class="cb-grid" role="group" aria-label="${esc(b.prompt)}">
        ${b.card.options.map((c) => `<button type="button" class="cb-card cb-neutral"
            data-uid="${esc(c.uid)}">${esc(c.text)}</button>`).join('')}
      </div>`;
    } else if (b.kind === 'match' || b.kind === 'clash' || b.kind === 'target') {
      body = `<div class="cb-grid" role="group" aria-label="${esc(b.prompt)}">
        ${b.cards.map((c) => `<button type="button"
            class="cb-card ${b.kind === 'match' ? `lang-${esc(c.lang)}` : 'cb-neutral'}${c.alive === false ? ' cb-dead' : ''}${c.uid === selectedUid ? ' cb-selected' : ''}"
            data-uid="${esc(c.uid)}" ${c.alive === false ? 'disabled' : ''}
            aria-pressed="${c.uid === selectedUid}">${esc(c.text)}</button>`).join('')}
      </div>`;
    } else if (b.kind === 'combo') {
      const missionKey = b.missions.map((m) => m.uid).join(',');
      if (missionKey !== comboMissionKey) {
        comboMissionKey = missionKey;
        comboActive = b.active ?? 0;
      }
      body = `<div class="cb-missions" role="group" aria-label="Elige una frase">
        ${b.missions.map((m, i) => `<button type="button"
            class="cb-mission${i === comboActive ? ' cb-mission-active' : ''}"
            data-mission="${i}" aria-pressed="${i === comboActive}">
            <span class="cb-mission-prompt">${esc(m.prompt)}</span>
            <span class="cb-mission-built">${m.built.length
              ? m.built.map((w) => `<b>${esc(w)}</b>`).join(' ')
              : '<i>toca las palabras…</i>'}${' <span class="cb-slot">___</span>'.repeat(Math.max(0, m.slots - m.built.length))}</span>
          </button>`).join('')}
      </div>
      <div class="cb-grid" role="group" aria-label="Banco de palabras">
        ${b.cards.map((c) => `<button type="button" class="cb-card cb-neutral${c.used || c.eliminated ? ' cb-dead' : ''}"
            data-uid="${esc(c.uid)}" ${c.used || c.eliminated ? 'disabled' : ''}>${esc(c.text)}</button>`).join('')}
      </div>`;
    } else if (b.kind === 'translation') {
      body = `<div class="cb-translation">
          <div class="cb-trans-word">${esc(b.card.en)}</div>
          ${b.card.phonetic ? `<div class="cb-trans-phonetic">${esc(b.card.phonetic)}</div>` : ''}
          ${b.card.audio ? '<button type="button" class="cb-listen cb-trans-listen" data-listen aria-label="Escuchar la palabra">🔊</button>' : ''}
        </div>
      <div class="cb-grid cb-trans-grid" role="group" aria-label="${esc(b.prompt)}">
        ${b.card.options.map((c) => `<button type="button" class="cb-card lang-es"
            data-uid="${esc(c.uid)}">${esc(c.text)}</button>`).join('')}
      </div>`;
    } else if (b.kind === 'swipe') {
      body = `<div class="cb-swipe">
        <button type="button" class="cb-side" data-side="left">⬅ ${esc(b.leftLabel)}</button>
        <div class="cb-bigcard" data-uid="${esc(b.card.uid)}" role="button" tabindex="0"
             aria-label="${esc(b.card.text)}. Desliza o toca una categoría.">${esc(b.card.text)}</div>
        <button type="button" class="cb-side" data-side="right">${esc(b.rightLabel)} ➡</button>
      </div>`;
    } else if (b.kind === 'pairval') {
      body = `<div class="cb-pairval">
        <div class="cb-bigcard cb-pair" data-uid="${esc(b.card.uid)}">
          <span>${esc(b.card.a)}</span><i>=</i><span>${esc(b.card.b)}</span>
        </div>
        <div class="cb-yesno">
          <button type="button" class="cb-side cb-no" data-valid="0">✖ No coinciden</button>
          <button type="button" class="cb-side cb-yes" data-valid="1">✔ Sí coinciden</button>
        </div>
      </div>`;
    }
    root.innerHTML = header(view) + body;
    bind(view);
    if (b.kind === 'audio' && b.card.uid !== lastAudioUid) {
      lastAudioUid = b.card.uid;
      playAudio(b.card.audio);
    }
  }

  function bind(view) {
    const b = view.board;
    if (b.kind === 'match' || b.kind === 'clash') {
      root.querySelectorAll('.cb-card').forEach((el) => {
        el.addEventListener('click', () => {
          const uid = el.dataset.uid;
          if (selectedUid === uid) {
            selectedUid = null;
            el.classList.remove('cb-selected');
            el.setAttribute('aria-pressed', 'false');
            return;
          }
          if (!selectedUid) {
            selectedUid = uid;
            el.classList.add('cb-selected');
            el.setAttribute('aria-pressed', 'true');
            return;
          }
          const first = selectedUid;
          selectedUid = null;
          root.querySelector(`[data-uid="${first}"]`)?.classList.remove('cb-selected');
          el.classList.add('cb-pending');
          root.querySelector(`[data-uid="${first}"]`)?.classList.add('cb-pending');
          send({ cards: [first, uid] });
        });
      });
    } else if (b.kind === 'combo') {
      // Tocar una misión la elige al instante (local); tocar la palabra que
      // sigue en la otra también golpea: el servidor cambia de objetivo.
      root.querySelectorAll('[data-mission]').forEach((el) => {
        el.addEventListener('click', () => {
          comboActive = Number(el.dataset.mission);
          root.querySelectorAll('[data-mission]').forEach((m) => {
            const on = Number(m.dataset.mission) === comboActive;
            m.classList.toggle('cb-mission-active', on);
            m.setAttribute('aria-pressed', String(on));
          });
        });
      });
      root.querySelectorAll('.cb-grid [data-uid]:not([disabled])').forEach((el) => {
        el.addEventListener('click', () => {
          el.classList.add('cb-pending');
          send({ card: el.dataset.uid, mission: comboActive });
        });
      });
    } else if (b.kind === 'translation') {
      root.querySelector('[data-listen]')?.addEventListener('click',
        () => playAudio(b.card.audio));
      root.querySelectorAll('.cb-grid [data-uid]').forEach((el) => {
        el.addEventListener('click', () => {
          el.classList.add('cb-pending');
          send({ card: el.dataset.uid, question: b.card.uid });
        });
      });
    } else if (['odd', 'chain', 'correction', 'build', 'audio'].includes(b.kind)) {
      root.querySelector('[data-listen]')?.addEventListener('click', () => playAudio(b.card.audio));
      root.querySelectorAll('[data-uid]:not([disabled])').forEach((el) => {
        el.addEventListener('click', () => {
          el.classList.add('cb-pending');
          send({ card: el.dataset.uid });
        });
      });
    } else if (b.kind === 'target') {
      root.querySelectorAll('.cb-card:not(.cb-dead)').forEach((el) => {
        el.addEventListener('click', () => {
          el.classList.add('cb-pending');
          send({ card: el.dataset.uid });
        });
      });
    } else if (b.kind === 'swipe') {
      const card = root.querySelector('.cb-bigcard');
      root.querySelectorAll('[data-side]').forEach((el) => {
        el.addEventListener('click', () => send({ card: b.card.uid, side: el.dataset.side }));
      });
      drag(card, (dir) => send({ card: b.card.uid, side: dir }));
    } else if (b.kind === 'pairval') {
      root.querySelectorAll('[data-valid]').forEach((el) => {
        el.addEventListener('click', () => send({ card: b.card.uid, saysValid: el.dataset.valid === '1' }));
      });
      drag(root.querySelector('.cb-bigcard'),
        (dir) => send({ card: b.card.uid, saysValid: dir === 'right' }));
    }
  }

  /** Deslizamiento horizontal con Pointer Events (ratón y dedo). */
  function drag(el, onDir) {
    if (!el) return;
    let startX = null;
    el.addEventListener('pointerdown', (e) => { startX = e.clientX; el.setPointerCapture?.(e.pointerId); });
    el.addEventListener('pointermove', (e) => {
      if (startX === null) return;
      const dx = e.clientX - startX;
      el.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`;
    });
    const end = (e) => {
      if (startX === null) return;
      const dx = e.clientX - startX;
      startX = null;
      el.style.transform = '';
      if (Math.abs(dx) >= 56) onDir(dx > 0 ? 'right' : 'left');
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  }

  return {
    render,
    destroy() { destroyed = true; clearTimeout(explainTimer); audioEl?.pause(); root.innerHTML = ''; },
  };
}

// ---------------------------------------------------------------------------
// Combat Lab (desarrollo): ?combat-lab=1 — NO enlazado en la UI principal.
// Motor local idéntico al del servidor, sin vídeos: barras de vida, eventos
// a la vista y controles de daño/tarjetas. Sirve para probar cada mecánica
// y la batalla completa sin depender de Render.
// ---------------------------------------------------------------------------
export function mountCombatLab(root, { corpus, onEvent } = {}) {
  root.innerHTML = `<div class="cb-lab">
    <h2>🧪 Combat Lab <small>desarrollo · no es la experiencia del alumno</small></h2>
    <div class="cb-lab-hp">
      <label>Tú <b data-lab-myhp></b></label><div class="cb-hpbar"><i data-lab-mybar></i></div>
      <label>Rival <b data-lab-rivalhp></b></label><div class="cb-hpbar rival"><i data-lab-rivalbar></i></div>
    </div>
    <div data-lab-board></div>
    <div class="cb-lab-controls">
      <label>Mecánica
        <select data-lab-mechanic>
          <option value="">Batalla completa (director)</option>
          ${[...LAB_MECHANICS, 'PowerClashCombat'].map((m) => `<option value="${m}">${MECHANIC_LABELS[m]}</option>`).join('')}
        </select>
      </label>
      <label>Daño pareja <input type="number" data-lab-damage value="30" min="5" max="300" step="5"></label>
      <label>Tarjetas <input type="number" data-lab-cards value="12" min="8" max="12" step="2"></label>
      <label>Vida <input type="number" data-lab-hp value="1000" min="100" max="5000" step="100"></label>
      <label><input type="checkbox" data-lab-sound checked> Sonido</label>
      <label><input type="checkbox" data-lab-bot checked> Rival ataca</label>
      <button type="button" data-lab-restart>↻ Reiniciar</button>
    </div>
    <p class="cb-lab-status" data-lab-status role="status"></p>
    <ol class="cb-lab-events" data-lab-events aria-label="Eventos de combate"></ol>
  </div>`;

  const $ = (sel) => root.querySelector(sel);
  let battle = null;
  let board = null;
  let botTimer = null;
  let seed = Math.floor(Math.random() * 2 ** 31);

  const beep = (freq) => {
    if (!$('[data-lab-sound]').checked) return;
    try {
      const ctx = mountCombatLab._ctx ?? (mountCombatLab._ctx = new AudioContext());
      const osc = ctx.createOscillator(); const gain = ctx.createGain();
      osc.frequency.value = freq; gain.gain.value = 0.08;
      osc.connect(gain).connect(ctx.destination);
      osc.start(); osc.stop(ctx.currentTime + 0.09);
    } catch { /* sin audio en el Lab no pasa nada */ }
  };

  function paint() {
    const view = combatViewFor(battle, 'host');
    $('[data-lab-myhp]').textContent = `${view.you.hp}/${view.you.maxHp}`;
    $('[data-lab-rivalhp]').textContent = `${view.rival.hp}/${view.rival.maxHp}`;
    $('[data-lab-mybar]').style.width = `${(view.you.hp / view.you.maxHp) * 100}%`;
    $('[data-lab-rivalbar]').style.width = `${(view.rival.hp / view.rival.maxHp) * 100}%`;
    $('[data-lab-status]').textContent = battle.finished
      ? (battle.winner === 'host' ? '🏆 ¡KO! Ganaste la batalla del Lab.'
        : battle.winner === 'guest' ? '💥 KO: el rival te tumbó.' : 'Empate.')
      : `${MECHANIC_LABELS[view.mechanic]} · bloque ${view.blockIndex + 1} · combo ×${view.you.combo}`;
    board.render(view);
  }

  function logEvents(events) {
    const list = $('[data-lab-events]');
    for (const ev of events ?? []) {
      const li = document.createElement('li');
      li.textContent = `${ev.type} · ${ev.mechanic} · daño ${ev.damage} · combo ${ev.combo}`;
      list.prepend(li);
      onEvent?.(ev);
    }
    while (list.children.length > 30) list.lastChild.remove();
  }

  function restart() {
    clearTimeout(botTimer);
    seed = Math.floor(Math.random() * 2 ** 31);
    const cards = Math.max(8, Math.min(12, Number($('[data-lab-cards]').value) || 12));
    battle = createCombatBattle(corpus, {
      seed,
      config: {
        baseDamage: Number($('[data-lab-damage]').value) || 30,
        maxHp: Number($('[data-lab-hp]').value) || 1000,
        matchCards: cards % 2 ? cards - 1 : cards,
        targetCards: cards,
      },
    });
    const forced = $('[data-lab-mechanic]').value;
    if (forced) {
      forceMechanic(battle, 'host', forced);
      forceMechanic(battle, 'guest', forced);
    }
    $('[data-lab-events]').innerHTML = '';
    board?.destroy();
    board = createCombatBoard($('[data-lab-board]'), {
      resolveAudio: (token) => {
        const rel = battle.players.host._audioTokens.get(token)
          ?? battle.players.guest._audioTokens.get(token);
        return rel ? new URL(`../../kelo-audio/${rel}`, import.meta.url).href : null;
      },
      onAction: async (action) => {
        const result = applyCombatAction(battle, 'host', action);
        logEvents(result.events);
        beep(result.correct ? 880 : 196);
        paint();
        scheduleBot();
        return { ...result, view: combatViewFor(battle, 'host') };
      },
    });
    board.render(combatViewFor(battle, 'host'), true);
    paint();
    scheduleBot();
  }

  function scheduleBot() {
    clearTimeout(botTimer);
    if (!$('[data-lab-bot]').checked || battle.finished) return;
    botTimer = setTimeout(() => {
      if (battle.finished) return;
      const action = combatBotAction(battle, 'guest', Math.random() < 0.65);
      if (action) {
        const result = applyCombatAction(battle, 'guest', action);
        logEvents(result.events);
        paint();
      }
      scheduleBot();
    }, 1400 + Math.random() * 1400);
  }

  $('[data-lab-restart]').addEventListener('click', restart);
  $('[data-lab-mechanic]').addEventListener('change', restart);
  restart();
  scheduleBot();
  return { restart, destroy: () => { clearTimeout(botTimer); board?.destroy(); } };
}
