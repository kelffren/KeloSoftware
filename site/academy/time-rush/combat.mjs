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
//   · AUDIO TÁCTIL (orden del fundador 2026-12-11): TODO elemento tocado
//     reproduce al instante su sonido EN INGLÉS — tarjeta EN su pronunciación,
//     tarjeta ES el inglés de su pareja, ficha/misión Combo su palabra/frase,
//     opción Translation el inglés de esa opción — acierte, falle, deseleccione
//     o cambie de misión. Clip real de kelo-audio si existe; si no o si el clip
//     falla, TTS en-US en el mismo gesto. Sin fallos silenciosos.
// ============================================================================
import { mountNavigationWheel } from '../navigation-wheel.mjs';
import {
  createCombatBattle, applyCombatAction, combatViewFor, combatBotAction,
  forceMechanic, LAB_MECHANICS,
} from './combat-engine.mjs?v=combat9';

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
  SentenceComboCombat: '🧱 Construye (1 frase)',
  AudioMatchCombat: '🎧 Escucha',
  PowerClashCombat: '⚡ CHOQUE',
};

let actionCounter = 0;
const newActionId = () => `a${Date.now().toString(36)}-${++actionCounter}-${Math.random().toString(36).slice(2, 8)}`;

// ---------------------------------------------------------------------------
// Índice de pronunciación ES→EN + clip, desde el contenido público que ya
// sirve Pages (combat-content.json). La vista del servidor NO lleva el
// equivalente inglés de cada tarjeta (filtraría parejas/respuestas en el
// DOM); el cliente lo resuelve localmente solo para SONAR al tocar.
// Cobertura verificada: 721 palabras + frases + oraciones + builds curados
// resuelven el 100% de los elementos de las 3 mecánicas, Choque y Lab.
// ---------------------------------------------------------------------------
const normSpeak = (t) => String(t ?? '').trim().toLowerCase();
export function buildSpeakIndex(content) {
  const esToEn = new Map(); const enToClip = new Map(); const knownEn = new Set();
  const add = (en, es, clip) => {
    if (!en) return;
    knownEn.add(normSpeak(en));
    if (es && !esToEn.has(normSpeak(es))) esToEn.set(normSpeak(es), en);
    if (clip && !enToClip.has(normSpeak(en))) enToClip.set(normSpeak(en), clip);
  };
  for (const w of content?.words ?? []) { add(w.en, w.es, w.audio); add(w.phrase, w.phraseEs, w.audioPhrase); }
  for (const w of content?.lessonWords ?? []) add(w.en, w.es);
  for (const snt of content?.sentences ?? []) add(snt.en, snt.es);
  for (const b of content?.curated?.builds ?? []) add(b.en, b.es);
  for (const v of content?.curated?.verbs ?? []) {
    knownEn.add(normSpeak(v.base)); knownEn.add(normSpeak(v.past));
    if (v.es && !esToEn.has(normSpeak(v.es))) esToEn.set(normSpeak(v.es), v.base);
  }
  return { esToEn, enToClip, knownEn };
}
/** Texto inglés que debe sonar para un elemento tocado (o null si no se sabe). */
export function resolveSpeakText(index, text, lang) {
  if (!text) return null;
  if (lang === 'en') return text;
  if (lang === 'es') return index?.esToEn.get(normSpeak(text)) ?? null;
  // Sin idioma declarado (Lab): si es un español conocido y no un inglés
  // conocido, suena su equivalente; en caso contrario el texto ya es inglés.
  if (index?.esToEn.has(normSpeak(text)) && !index.knownEn.has(normSpeak(text))) {
    return index.esToEn.get(normSpeak(text));
  }
  return text;
}
let speakIndex = null;
let speakIndexPromise = null;
function ensureSpeakIndex(content) {
  if (content) { speakIndex = buildSpeakIndex(content); return Promise.resolve(speakIndex); }
  if (speakIndex) return Promise.resolve(speakIndex);
  if (!speakIndexPromise && typeof fetch === 'function' && typeof window !== 'undefined') {
    speakIndexPromise = fetch(new URL('./combat-content.json?v=combat9', import.meta.url))
      .then((r) => r.json())
      .then((data) => { speakIndex = buildSpeakIndex(data); return speakIndex; })
      .catch(() => { speakIndexPromise = null; return null; });
  }
  return speakIndexPromise ?? Promise.resolve(null);
}
// Desbloqueo de audio iOS: cualquier gesto en la página cuenta (empezar,
// listo, primer toque). Sin gesto previo no hay autoplay de prompt.
let audioUnlocked = false;
if (typeof document !== 'undefined') {
  document.addEventListener('pointerdown', () => { audioUnlocked = true; }, { capture: true, passive: true });
  ensureSpeakIndex(); // precarga del índice desde que carga la página
}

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
export function createCombatBoard(root, {
  onAction, onEvent, onCorrectText, resolveAudio, content, isSoundEnabled, onSpeak,
} = {}) {
  ensureSpeakIndex(content);
  let signature = '';
  let selectedUid = null;
  let comboActive = 0;      // misión elegida (toque local, sin red)
  let comboMissionKey = '';
  let currentView = null;
  let lastAudioUid = null; // autoplay solo al cambiar de tarjeta
  // Motor de audio táctil único: último toque manda, sin quedarse mudo.
  let speakGen = 0;
  let currentClip = null;
  const clipCache = new Map(); // url -> Audio precargado
  let voices = [];
  const refreshVoices = () => {
    try { const v = window.speechSynthesis?.getVoices() ?? []; if (v.length) voices = v; } catch { /* sin voces */ }
  };
  refreshVoices();
  try { window.speechSynthesis?.addEventListener?.('voiceschanged', refreshVoices); } catch { /* idem */ }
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

  function audioNote(show) {
    const el = root.querySelector('[data-cb-audio-note]');
    if (el) el.hidden = !show;
  }
  function stopCurrent() {
    try { currentClip?.pause(); } catch { /* ya parado */ }
    currentClip = null;
    try { window.speechSynthesis?.cancel(); } catch { /* sin TTS */ }
  }
  function ttsEnglish(text, gen) {
    if (!text) { if (gen === speakGen) audioNote(true); return; }
    const synth = window.speechSynthesis;
    if (!synth || typeof SpeechSynthesisUtterance === 'undefined') { audioNote(true); return; }
    refreshVoices();
    const say = () => {
      if (gen !== speakGen) return; // un toque más nuevo ya manda
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-US';
      u.rate = 0.95;
      const en = voices.filter((v) => /^en[-_]/i.test(v.lang));
      u.voice = en.find((v) => /premium|enhanced|natural|samantha/i.test(v.name)) || en[0] || null;
      if (!u.voice && voices.length) { audioNote(true); return; }
      u.onerror = () => { if (gen === speakGen) audioNote(true); };
      onSpeak?.({ text, source: 'tts' });
      synth.speak(u);
    };
    // speak() en el mismo tick que cancel() pierde la frase en iOS (PR #187):
    // si había voz sonando, se espera un instante; el toque sigue mandando.
    if (synth.speaking || synth.pending) setTimeout(say, 60);
    else say();
  }
  /**
   * Reproduce el sonido inglés de un elemento tocado. spec: {text, clipPath,
   * token}. Clip real primero; cualquier fallo del clip (red, slug ausente,
   * interrupción) cae a TTS en-US en el mismo gesto si sigue siendo el
   * último toque. Nunca bloquea la entrada ni el daño.
   */
  function speakSpec(spec) {
    if (!spec || (isSoundEnabled && !isSoundEnabled())) return;
    const gen = ++speakGen;
    stopCurrent();
    audioNote(false);
    const url = spec.token
      ? (resolveAudio ? resolveAudio(spec.token)
        : new URL(`../../kelo-audio/${spec.token}`, import.meta.url).href)
      : spec.clipPath
        ? new URL(`../../kelo-audio/${spec.clipPath}`, import.meta.url).href
        : null;
    if (!url) { ttsEnglish(spec.text, gen); return; }
    let clip = clipCache.get(url);
    if (!clip) {
      clip = new Audio(url);
      clip.preload = 'auto';
      clipCache.set(url, clip);
      if (clipCache.size > 48) clipCache.delete(clipCache.keys().next().value);
    }
    currentClip = clip;
    try { clip.currentTime = 0; } catch { /* aún sin metadatos */ }
    onSpeak?.({ text: spec.text ?? null, source: 'clip', url });
    const played = clip.play();
    if (played?.catch) {
      played.catch(() => {
        // AbortError por toque más nuevo: ese toque ya suena. Fallo real del
        // clip siendo el último toque: TTS inmediato, jamás silencio.
        if (gen === speakGen) ttsEnglish(spec.text, gen);
      });
    }
  }
  /** Spec de sonido para un texto de elemento, según idioma declarado. */
  function specForText(text, lang) {
    const en = resolveSpeakText(speakIndex, text, lang);
    if (!en) return null;
    return { text: en, clipPath: speakIndex?.enToClip.get(normSpeak(en)) ?? null };
  }
  /** Precarga los clips del tablero visible: al tocar ya están en el equipo. */
  function preloadBoard(view) {
    const b = view?.board;
    if (!b || !speakIndex) return;
    const specs = [];
    for (const c of b.cards ?? []) specs.push(specForText(c.text, c.lang));
    for (const o of b.card?.options ?? []) specs.push(specForText(o.text, 'es'));
    if (b.card?.en) specs.push(specForText(b.card.en, 'en'));
    for (const spec of specs) {
      if (!spec?.clipPath) continue;
      const url = new URL(`../../kelo-audio/${spec.clipPath}`, import.meta.url).href;
      if (!clipCache.has(url)) {
        const clip = new Audio(url);
        clip.preload = 'auto';
        clip.load?.();
        clipCache.set(url, clip);
      }
    }
    while (clipCache.size > 48) clipCache.delete(clipCache.keys().next().value);
  }
  /** Qué debe sonar al tocar este elemento del tablero actual. */
  function specForElement(el) {
    const b = currentView?.board;
    if (!b || !el) return null;
    const missionEl = el.closest?.('[data-mission]');
    if (missionEl && root.contains(missionEl)) {
      const m = b.missions?.[Number(missionEl.dataset.mission)];
      // La misión suena en inglés completo: su oración objetivo (índice
      // local) o, si faltara, lo ya construido.
      return specForText(m?.prompt, 'es')
        ?? (m?.built?.length ? { text: m.built.join(' '), clipPath: null } : null);
    }
    const hit = el.closest?.('[data-listen],[data-speak-role],[data-side],[data-valid],[data-uid]');
    if (!hit || !root.contains(hit)) return null;
    if (hit.hasAttribute('data-listen') || hit.dataset.speakRole === 'prompt') {
      if (b.kind === 'translation') {
        return { text: b.card.en, token: b.card.audio ?? null,
          clipPath: b.card.audio ? null : speakIndex?.enToClip.get(normSpeak(b.card.en)) ?? null };
      }
      return b.card?.audio ? { text: null, token: b.card.audio } : null;
    }
    if (hit.dataset.speakRole === 'built') {
      const built = b.built ?? [];
      return built.length ? { text: built.join(' '), clipPath: null } : null;
    }
    if (hit.hasAttribute('data-side') || hit.hasAttribute('data-valid')) {
      // Elegir lado/veredicto también suena: la palabra en juego, en inglés.
      if (b.card?.a) return specForText(`${resolveSpeakText(speakIndex, b.card.a) ?? b.card.a}`, 'en');
      return specForText(b.card?.text);
    }
    const uidValue = hit.dataset.uid;
    const card = (b.cards ?? []).find((c) => c.uid === uidValue)
      ?? (b.words ?? []).find((c) => c.uid === uidValue);
    if (card) {
      if (card.text === '') return { text: 'remove the word', clipPath: null };
      return specForText(card.text, card.lang ?? (b.kind === 'correction' ? 'en' : undefined));
    }
    const option = (b.card?.options ?? []).find((o) => o.uid === uidValue);
    if (option) return specForText(option.text, 'es');
    if (b.card?.uid === uidValue) {
      if (b.card.a) return specForText(resolveSpeakText(speakIndex, b.card.a) ?? b.card.a, 'en');
      return specForText(b.card.text);
    }
    return null;
  }
  let lastPointerSoundAt = 0;
  function tapSound(event) {
    const spec = specForElement(event.target);
    if (!spec) return;
    lastPointerSoundAt = Date.now();
    if (speakIndex || spec.token || spec.text) { speakSpec(spec); return; }
    // Índice aún cargando (primeros instantes): suena en cuanto llega,
    // dentro de la ventana de activación del gesto.
    ensureSpeakIndex().then(() => speakSpec(specForElement(event.target) ?? spec));
  }
  // El sonido nace en pointerdown (instante del toque, antes de la red y de
  // la animación); click con detail 0 = teclado, también suena, sin duplicar.
  const onTapClick = (event) => {
    if (event.detail === 0 && Date.now() - lastPointerSoundAt > 500) tapSound(event);
  };
  root.addEventListener('pointerdown', tapSound, { capture: true, passive: true });
  root.addEventListener('click', onTapClick, { capture: true });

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
        // El sonido del toque ya sonó al instante (audio táctil): ninguna
        // lectura tardía lo tapa. Solo el error de Translation Strike lee
        // la palabra correcta, con retardo y si no hubo un toque más nuevo.
        if (!result.correct && !result.invalid && result.correctText
          && result.mechanic === 'TranslationStrikeCombat') {
          const genAtError = speakGen;
          setTimeout(() => {
            if (speakGen === genAtError) onCorrectText?.(result.correctText);
          }, 750);
        }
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
    <p class="cb-explain" data-cb-explain role="status" ${Date.now() < explainUntil ? '' : 'hidden'}>${esc(Date.now() < explainUntil ? explainText : '')}</p>
    <p class="cb-audio-note" data-cb-audio-note role="status" hidden>🔇 Este equipo no dio voz en inglés para ese toque. Toca 🔊 o revisa el volumen.</p>`;
  }

  function render(view, force = false) {
    if (!view?.board) { root.innerHTML = ''; signature = ''; return; }
    const sig = boardSignature(view);
    // Solo cabecera (combo/progreso) si el tablero no cambió: la selección
    // del jugador y las posiciones quedan intactas entre polls.
    if (!force && sig === signature) {
      currentView = view;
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
      body = `${b.kind === 'chain' ? `<div class="cb-built" data-speak-role="built" aria-label="Cadena construida">${b.built.map((w) => `<span>${esc(w)}</span>`).join('<i>→</i>')}<i>→</i><span class="cb-slot">?</span></div>` : ''}
      <div class="cb-grid" role="group" aria-label="${esc(b.prompt)}">
        ${b.cards.map((c) => `<button type="button" class="cb-card cb-neutral${c.eliminated ? ' cb-dead' : ''}"
            data-uid="${esc(c.uid)}" ${c.eliminated ? 'aria-disabled="true"' : ''}>${esc(c.text)}</button>`).join('')}
      </div>`;
    } else if (b.kind === 'correction') {
      body = `<div class="cb-sentence" role="group" aria-label="${esc(b.prompt)}">
          ${b.words.map((w) => `<button type="button"
            class="cb-word${w.marked ? ' cb-marked' : ''}${w.eliminated ? ' cb-dead' : ''}" data-uid="${esc(w.uid)}"
            ${b.stage === 'fix' || w.eliminated ? 'aria-disabled="true"' : ''}>${esc(w.text)}</button>`).join('')}
        </div>
        ${b.stage === 'fix' ? `<div class="cb-options" role="group" aria-label="Elige la corrección">
          ${b.cards.map((c) => `<button type="button" class="cb-card cb-neutral${c.eliminated ? ' cb-dead' : ''}" data-uid="${esc(c.uid)}" ${c.eliminated ? 'aria-disabled="true"' : ''}>${esc(c.text === '' ? '✂ quitar la palabra' : c.text)}</button>`).join('')}
        </div>` : ''}`;
    } else if (b.kind === 'build') {
      body = `<div class="cb-built" data-speak-role="built" aria-label="Oración construida">${b.built.length
          ? b.built.map((w) => `<span>${esc(w)}</span>`).join(' ')
          : '<span class="cb-slot">toca la primera palabra…</span>'}</div>
      <div class="cb-grid" role="group" aria-label="${esc(b.prompt)}">
        ${b.cards.map((c) => `<button type="button" class="cb-card cb-neutral${c.used || c.eliminated ? ' cb-dead' : ''}"
            data-uid="${esc(c.uid)}" ${c.used || c.eliminated ? 'aria-disabled="true"' : ''}>${esc(c.text)}</button>`).join('')}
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
            data-uid="${esc(c.uid)}" ${c.alive === false ? 'aria-disabled="true"' : ''}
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
            data-uid="${esc(c.uid)}" ${c.used || c.eliminated ? 'aria-disabled="true"' : ''}>${esc(c.text)}</button>`).join('')}
      </div>`;
    } else if (b.kind === 'translation') {
      body = `<div class="cb-translation">
          <button type="button" class="cb-trans-word" data-speak-role="prompt" aria-label="Escuchar ${esc(b.card.en)}">${esc(b.card.en)}</button>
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
    currentView = view;
    bind(view);
    preloadBoard(view);
    // Prompt nuevo suena solo si ya hubo gesto de desbloqueo en la página.
    if ((b.kind === 'audio' || b.kind === 'translation')
      && b.card.uid !== lastAudioUid) {
      lastAudioUid = b.card.uid;
      if (audioUnlocked) {
        speakSpec(b.kind === 'translation'
          ? { text: b.card.en, token: b.card.audio ?? null,
              clipPath: b.card.audio ? null : speakIndex?.enToClip.get(normSpeak(b.card.en)) ?? null }
          : { text: null, token: b.card.audio });
      }
    }
  }

  function bind(view) {
    const b = view.board;
    if (b.kind === 'match' || b.kind === 'clash') {
      root.querySelectorAll('.cb-card').forEach((el) => {
        el.addEventListener('click', () => {
          if (el.getAttribute('aria-disabled') === 'true') return;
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
      root.querySelectorAll('.cb-grid [data-uid]:not([aria-disabled="true"])').forEach((el) => {
        el.addEventListener('click', () => {
          el.classList.add('cb-pending');
          send({ card: el.dataset.uid, mission: comboActive });
        });
      });
    } else if (b.kind === 'translation') {
      root.querySelectorAll('.cb-grid [data-uid]').forEach((el) => {
        el.addEventListener('click', () => {
          el.classList.add('cb-pending');
          send({ card: el.dataset.uid, question: b.card.uid });
        });
      });
    } else if (['odd', 'chain', 'correction', 'build', 'audio'].includes(b.kind)) {
      root.querySelectorAll('[data-uid]:not([aria-disabled="true"])').forEach((el) => {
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
    destroy() {
      destroyed = true; clearTimeout(explainTimer); speakGen++; stopCurrent();
      // Sin retirar los oyentes, cada reinicio del Lab duplicaría el sonido.
      root.removeEventListener('pointerdown', tapSound, { capture: true });
      root.removeEventListener('click', onTapClick, { capture: true });
      root.innerHTML = '';
    },
  };
}

// ---------------------------------------------------------------------------
// Combat Lab completo: ?combat-lab=1 — selector descubrible con TODAS las
// mecánicas jugables una a una (orden del fundador 2026-12-11: «faltan más
// mecánicas para el combatlab, te di 3»: las 3 oficiales son la base PvP,
// el Lab además expone Choque + legacy fase 1/2). Selector con scroll;
// la mecánica en juego no. Cada toque suena en inglés (regla PR #249).
// ---------------------------------------------------------------------------
export const LAB_CATALOG = Object.freeze([
  { group: '🥊 Combate completo', items: [
    { id: '', name: '🥊 Combate completo', trains: 'rotación oficial', speak: 'Full combat',
      desc: 'Las 3 base + Choque, igual que el PvP real.' },
  ] },
  { group: '⭐ Base oficial', items: [
    { id: 'ContinuousMatchCombat', name: '♾️ Infinite Pairs', trains: 'asociar', speak: 'Infinite Pairs',
      desc: 'Parejas EN↔ES sin parar: cada acierto renueva 2 tarjetas.' },
    { id: 'ComboConstructorCombat', name: '🧱 Combo Constructor', trains: 'construir', speak: 'Combo Constructor',
      desc: 'Dos frases a la vez con banco compartido; completa y remata.' },
    { id: 'TranslationStrikeCombat', name: '⚡ Translation Strike', trains: 'traducir', speak: 'Translation Strike',
      desc: 'Palabra en inglés grande: toca su significado y encadena golpes.' },
  ] },
  { group: '⚡ Evento especial', items: [
    { id: 'PowerClashCombat', name: '⚡ Choque de Poderes', trains: 'asociar bajo presión', speak: 'Power Clash',
      desc: 'Empuja el frente a golpes de parejas antes que el rival.' },
  ] },
  { group: '🔥 Prototipo estrategia', items: [
    { id: 'strategy', name: '🔥 Estrategia e impacto', trains: 'decidir en vivo', speak: 'Strategy and impact',
      desc: 'Guardia, energía, objetivos ⚡💥🛡❤️🔥 y rival que carga: cada decisión pesa.' },
  ] },
  { group: '🧪 Experimentos — pruébalos y dime cuáles te emocionan', items: [
    { id: 'exp-frase-remate', name: '🎯 Frase Remate', trains: 'frases · #1', speak: 'Finisher phrase', desc: 'Corta segura o larga guardable: tú decides cuándo rematar.' },
    { id: 'exp-carga-descarga', name: '🔋 Carga o Descarga', trains: 'estrategia · #2', speak: 'Charge or discharge', desc: 'Aguantar la carga a 100 duplica el remate… si no te la roban.' },
    { id: 'exp-remontada', name: '🔥 Remontada Cargada', trains: 'riesgo · #3', speak: 'Charged comeback', desc: 'Perdiendo aparecen objetivos ×3: remontar exige lo difícil.' },
    { id: 'exp-rompeguardia', name: '🛡 Rompeguardia', trains: 'estrategia · #4', speak: 'Guard breaker', desc: 'Parejas con tipos y guardia rival: rompe y aprieta en la ventana.' },
    { id: 'exp-lee-rival', name: '👀 Lee al Rival', trains: 'estrategia · #5', speak: 'Read your rival', desc: 'Cargando, en guardia o expuesto: cambia tu objetivo según su estado.' },
    { id: 'exp-voz-rival', name: '🗣 La Voz del Rival', trains: 'audio · #6', speak: 'Voice of the rival', desc: 'El rival habla en inglés; responde la réplica que sigue la conversa.' },
    { id: 'exp-cliente', name: '🛍 El Cliente Difícil', trains: 'frases · #7', speak: 'The difficult customer', desc: 'Vende en inglés antes de que el cliente pierda la paciencia.' },
    { id: 'exp-pregunta', name: '💬 Pregunta y Respuesta', trains: 'frases · #8', speak: 'Question and answer', desc: 'Diálogo de 8 turnos: la respuesta en contexto avanza la historia.' },
    { id: 'exp-swipe', name: '📱 Swipe & Strike', trains: 'scroll infinito · #9', speak: 'Swipe and strike', desc: 'Feed infinito: desliza si la traducción es real, descarta la trampa.' },
    { id: 'exp-crush', name: '🍬 Time Crush Parejas', trains: 'match · #10', speak: 'Time Crush pairs', desc: 'Match-3 EN/ES: alinea parejas, explota y busca la cascada grande.' },
  ] },
  { group: '🧪 Laboratorio · mecánicas extra', items: [
    { id: 'TargetEliminationCombat', name: '🎯 Objetivos', trains: 'reconocer', speak: 'Targets',
      desc: 'Destruye solo las tarjetas de la categoría pedida.' },
    { id: 'SwipeClassificationCombat', name: '👆 Clasifica', trains: 'clasificar', speak: 'Classify',
      desc: 'Desliza o toca: idioma, tipo, tiempo verbal o categoría.' },
    { id: 'PairValidationCombat', name: '❓ ¿Coinciden?', trains: 'verificar', speak: 'Do they match?',
      desc: 'Decide si la pareja significa lo mismo o es trampa.' },
    { id: 'OddOneOutCombat', name: '🕵️ Intruso', trains: 'discriminar', speak: 'Odd one out',
      desc: 'Toca la que no pertenece al grupo: golpe crítico.' },
    { id: 'LanguageChainCombat', name: '🁢 Dominó', trains: 'relacionar', speak: 'Domino chain',
      desc: 'Sigue la cadena: cada eslabón pide el siguiente.' },
    { id: 'SentenceCorrectionCombat', name: '🩹 Corrige', trains: 'corregir', speak: 'Fix the sentence',
      desc: 'Encuentra la palabra con el error y elige la corrección.' },
    { id: 'SentenceComboCombat', name: '🧱 Construye (1 frase)', trains: 'construir · variante', speak: 'Build one sentence',
      desc: 'Variante de una sola oración del Combo Constructor.' },
    { id: 'AudioMatchCombat', name: '🎧 Escucha', trains: 'escuchar', speak: 'Listen and match',
      desc: 'Oye la palabra o frase real y toca su significado.' },
  ] },
]);
const LAB_BY_ID = new Map(LAB_CATALOG.flatMap((g) => g.items.map((i) => [i.id, i])));

export function mountCombatLab(root, { corpus, onEvent, initialMechanic = null } = {}) {
  root.innerHTML = `<div class="cb-lab">
    <h2>🧪 Combat Lab <small>todas las mecánicas, una a una · toca y suena en inglés</small></h2>
    <div class="cb-lab-toggles">
      <label><input type="checkbox" data-lab-sound checked> 🔊 Sonido</label>
      <label><input type="checkbox" data-lab-bot checked> Rival ataca</label>
    </div>
    <section data-lab-selector aria-label="Elige una mecánica">
      <p class="cb-dock-hint">🌀 Gira el dock: la mecánica del centro es la que juegas, sola.</p>
      <div class="cb-dock-tabs" role="tablist" aria-label="Grupos de mecánicas">
        <button type="button" data-dock-tab="completo">🥊 Completo</button>
        <button type="button" data-dock-tab="base">⭐ Base oficial</button>
        <button type="button" data-dock-tab="experimentos">🧪 Experimentos</button>
        <button type="button" data-dock-tab="clasicas">🧱 Clásicas</button>
      </div>
      <nav class="bottom-nav cb-lab-dock" data-lab-dock aria-label="Dock giratorio de mecánicas"></nav>
      <article class="cb-dock-detail" data-dock-detail></article>
      <button type="button" class="cb-dock-play" data-lab-play="">▶ Jugar esta mecánica</button>
    </section>
    <section data-lab-playview hidden aria-label="Mecánica en juego">
      <div class="cb-lab-playbar">
        <button type="button" data-lab-back>← Mecánicas</button>
        <b data-lab-title></b>
        <button type="button" data-lab-restart>↻ Reiniciar</button>
      </div>
      <div class="cb-lab-hp">
        <label>Tú <b data-lab-myhp></b></label><div class="cb-hpbar"><i data-lab-mybar></i></div>
        <label>Rival <b data-lab-rivalhp></b></label><div class="cb-hpbar rival"><i data-lab-rivalbar></i></div>
      </div>
      <div data-lab-board></div>
      <p class="cb-lab-status" data-lab-status role="status"></p>
      <details class="cb-lab-details">
        <summary>⚙️ Controles y eventos</summary>
        <div class="cb-lab-controls">
          <label>Daño pareja <input type="number" data-lab-damage value="30" min="5" max="300" step="5"></label>
          <label>Tarjetas <input type="number" data-lab-cards value="12" min="8" max="12" step="2"></label>
          <label>Vida <input type="number" data-lab-hp value="1000" min="100" max="5000" step="100"></label>
          <button type="button" data-lab-apply>Aplicar y reiniciar</button>
        </div>
        <ol class="cb-lab-events" data-lab-events aria-label="Eventos de combate"></ol>
      </details>
    </section>
  </div>`;

  const $ = (sel) => root.querySelector(sel);
  let battle = null;
  let board = null;
  let botTimer = null;
  let chosen = null; // id del catálogo en juego ('' = combate completo)
  let seed = Math.floor(Math.random() * 2 ** 31);

  // Tocar una tarjeta del selector también suena en inglés (y desbloquea
  // el audio iOS para la mecánica que entra).
  function speakName(text) {
    if (!$('[data-lab-sound]').checked) return;
    try {
      const synth = window.speechSynthesis;
      if (!synth || typeof SpeechSynthesisUtterance === 'undefined') return;
      synth.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-US'; u.rate = 0.95;
      const en = (synth.getVoices() ?? []).filter((v) => /^en[-_]/i.test(v.lang));
      u.voice = en.find((v) => /premium|enhanced|natural|samantha/i.test(v.name)) || en[0] || null;
      synth.speak(u);
    } catch { /* el tablero tiene su propio aviso si no hay voz */ }
  }

  function paint() {
    if (!battle || !board) return;
    const view = combatViewFor(battle, 'host');
    $('[data-lab-myhp]').textContent = `${view.you.hp}/${view.you.maxHp}`;
    $('[data-lab-rivalhp]').textContent = `${view.rival.hp}/${view.rival.maxHp}`;
    $('[data-lab-mybar]').style.width = `${(view.you.hp / view.you.maxHp) * 100}%`;
    $('[data-lab-rivalbar]').style.width = `${(view.rival.hp / view.rival.maxHp) * 100}%`;
    $('[data-lab-status]').textContent = battle.finished
      ? (battle.winner === 'host' ? '🏆 ¡KO! Ganaste. Reinicia o vuelve a Mecánicas.'
        : battle.winner === 'guest' ? '💥 KO: el rival te tumbó. Reinicia y revancha.' : 'Empate.')
      : `${MECHANIC_LABELS[view.mechanic] ?? view.mechanic} · combo ×${view.you.combo} · daño hecho ${view.you.damageDealt}`;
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

  let strategyHandle = null;
  function restart() {
    if (chosen === null) return;
    clearTimeout(botTimer);
    if (chosen.startsWith('exp-')) {
      board?.destroy(); board = null; battle = null;
      strategyHandle?.destroy();
      root.querySelector('.cb-lab')?.classList.add('cb-lab-strategy');
      $('[data-lab-events]').innerHTML = '';
      const expId = chosen;
      import('./experiments.mjs?v=combat9').then(({ mountExperiment }) => {
        if (chosen !== expId) return;
        strategyHandle = mountExperiment($('[data-lab-board]'), expId, {
          corpus,
          isSoundEnabled: () => $('[data-lab-sound]').checked,
          onEvent,
        });
        $('[data-lab-status]').textContent = '🧪 Experimento: juégalo y dime si te emociona.';
      });
      return;
    }
    if (chosen === 'strategy') {
      board?.destroy(); board = null; battle = null;
      strategyHandle?.destroy();
      root.querySelector('.cb-lab')?.classList.add('cb-lab-strategy');
      $('[data-lab-events]').innerHTML = '';
      import('./strategy.mjs?v=combat9').then(({ mountStrategyLab }) => {
        if (chosen !== 'strategy') return;
        strategyHandle = mountStrategyLab($('[data-lab-board]'), {
          corpus,
          isSoundEnabled: () => $('[data-lab-sound]').checked,
          onEvent,
        });
        $('[data-lab-status]').textContent = '🔥 Prototipo: rompe la guardia, guarda la energía, interrumpe la carga.';
      });
      return;
    }
    strategyHandle?.destroy(); strategyHandle = null;
    root.querySelector('.cb-lab')?.classList.remove('cb-lab-strategy');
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
    if (chosen) {
      forceMechanic(battle, 'host', chosen);
      forceMechanic(battle, 'guest', chosen);
    }
    $('[data-lab-events]').innerHTML = '';
    board?.destroy();
    board = createCombatBoard($('[data-lab-board]'), {
      content: corpus,
      isSoundEnabled: () => $('[data-lab-sound]').checked,
      resolveAudio: (token) => {
        const rel = battle.players.host._audioTokens.get(token)
          ?? battle.players.guest._audioTokens.get(token);
        return rel ? new URL(`../../kelo-audio/${rel}`, import.meta.url).href : null;
      },
      onAction: async (action) => {
        const result = applyCombatAction(battle, 'host', action);
        logEvents(result.events);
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
    if (chosen === null || chosen === 'strategy' || chosen.startsWith('exp-') || !$('[data-lab-bot]').checked || !battle || battle.finished) return;
    botTimer = setTimeout(() => {
      if (chosen === null || battle.finished) return;
      const action = combatBotAction(battle, 'guest', Math.random() < 0.65);
      if (action) {
        const result = applyCombatAction(battle, 'guest', action);
        logEvents(result.events);
        paint();
      }
      scheduleBot();
    }, 1400 + Math.random() * 1400);
  }

  function play(id) {
    if (!LAB_BY_ID.has(id)) return;
    chosen = id;
    $('[data-lab-title]').textContent = LAB_BY_ID.get(id).name;
    $('[data-lab-selector]').hidden = true;
    $('[data-lab-playview]').hidden = false;
    root.querySelector('.cb-lab')?.classList.add('cb-lab-playing');
    root.scrollIntoView?.({ block: 'start' });
    restart();
  }

  function back() {
    chosen = null;
    clearTimeout(botTimer);
    strategyHandle?.destroy(); strategyHandle = null;
    board?.destroy(); board = null; battle = null;
    $('[data-lab-playview]').hidden = true;
    $('[data-lab-selector]').hidden = false;
    root.querySelector('.cb-lab')?.classList.remove('cb-lab-playing');
    root.scrollIntoView?.({ block: 'start' });
  }

  // Dock giratorio: reutiliza la rueda de la academia (centro recto,
  // laterales girados, inercia e imán). Cada mecánica se juega sola y al
  // salir se vuelve al dock en la misma posición (la rueda no se desmonta).
  const DOCK_GROUPS = {
    completo: [0, 3], base: [1, 2], experimentos: [4], clasicas: [5],
  };
  let dockCenter = '';
  function dockDetail(id) {
    const item = LAB_BY_ID.get(id);
    if (!item) return;
    dockCenter = id;
    $('[data-dock-detail]').innerHTML = `<b>${esc(item.name)}</b>
      <span class="cb-lab-trains">Entrena: ${esc(item.trains)}</span>
      <span>${esc(item.desc)}</span>`;
    $('[data-lab-play]').dataset.labPlay = id;
  }
  function mountDock(groupKey, initialId = null) {
    root.querySelectorAll('[data-dock-tab]').forEach((el) =>
      el.classList.toggle('is-on', el.dataset.dockTab === groupKey));
    const items = DOCK_GROUPS[groupKey].flatMap((gi) => LAB_CATALOG[gi].items)
      .map((i) => {
        const [icon, ...rest] = i.name.split(' ');
        return { id: i.id === '' ? 'full' : i.id, label: rest.join(' ') || i.name, icon };
      });
    const start = items.find((i) => (i.id === 'full' ? '' : i.id) === initialId) ?? items[0];
    dockDetail(start.id === 'full' ? '' : start.id);
    mountNavigationWheel($('[data-lab-dock]'), {
      items,
      initialId: start.id,
      renderIcon: (item) => document.createTextNode(item.icon),
      onSelect: (wheelId) => {
        const id = wheelId === 'full' ? '' : wheelId;
        dockDetail(id);
        speakName(LAB_BY_ID.get(id)?.speak ?? 'Play');
      },
      onReselect: (wheelId) => {
        const id = wheelId === 'full' ? '' : wheelId;
        speakName(LAB_BY_ID.get(id)?.speak ?? 'Play');
      },
    });
  }
  root.querySelectorAll('[data-dock-tab]').forEach((el) => {
    el.addEventListener('click', () => {
      speakName(el.textContent.replace(/[^a-zA-Z ]/g, '').trim() || 'Play');
      mountDock(el.dataset.dockTab, dockCenter);
    });
  });
  mountDock('experimentos', 'exp-frase-remate');
  $('[data-lab-play]').addEventListener('click', (el) => {
    const id = el.currentTarget.dataset.labPlay;
    speakName(LAB_BY_ID.get(id)?.speak ?? 'Play');
    play(id);
  });
  $('[data-lab-back]').addEventListener('click', back);
  $('[data-lab-restart]').addEventListener('click', restart);
  $('[data-lab-apply]').addEventListener('click', restart);
  $('[data-lab-bot]').addEventListener('change', scheduleBot);

  // Enlace directo: ?combat-lab=1&mechanic=AudioMatchCombat (o full).
  if (initialMechanic !== null && initialMechanic !== undefined) {
    play(initialMechanic === 'full' ? '' : initialMechanic);
  }
  return { restart, play, back,
    destroy: () => { clearTimeout(botTimer); strategyHandle?.destroy(); board?.destroy(); } };
}
