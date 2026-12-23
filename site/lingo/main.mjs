// KeloLingo · main.mjs
// Arranque y control de KeloLingo COMPLETO (ruta destino: site/lingo/main.mjs).
// Sustituye al main.mjs anterior (que montaba la UI vieja de 2 tipos de reto):
// carga el estado v3 (con migración desde kelo-lingo-v2/v1), enruta entre
// pantallas, corre las sesiones de lección/repaso y delega todos los eventos.
// Regla KELO de lectura activa: al acertar, la respuesta correcta se lee en voz
// alta (archivo de la KELO Audio Library o TTS robusto) en ese mismo momento.

import * as City from './city.mjs?v=city-1';
import { COURSE, ALL_EXERCISES, ALL_EXAM_EXERCISES, UNIT_EXAMS, LEVEL_GATES, ALL_GATE_EXERCISES, gateScore, MEMORY_ROUNDS, checkAnswer, spokenAnswer, scoreSpeech, scoreSpeakLong, explanationText } from './content.mjs?v=denso34-launch';
import * as E from './engine.mjs?v=city-1';
import * as R from './render.mjs?v=arena1-launch';
import { reactionFor, companionHTML, enhanceCompanions } from './companion.mjs';
import { speak, unlockAudio, stopVoice } from './audio.mjs?v=voice-1-launch34';
import { icon } from './icons.mjs';
import { createSounds } from './sounds.mjs?v=pack-12';
import { confettiBurst, floatText, chestOpen, installPressSounds, starSounds, xpTicks } from './fx.mjs?v=pack-12';
import { placementQuestions, placementResult } from './onboarding.mjs';
import { track as trackEvent } from './offer.mjs';
import { maybeChest, earnLessonGold } from './rpg-chest.mjs?v=arena1'; // Cofre RPG (fase 1): aditivo, nunca bloquea la lección
import * as P from './pressure.mjs?v=presion-3'; // Presión + contador promedio (2026-12-17)

const root = document.getElementById('app');
// Dentro de Academy (iframe ?embed=1) la barra de Lingo pasa arriba para no apilar dos docks inferiores.
try { if (new URLSearchParams(location.search).get('embed') === '1') document.documentElement.classList.add('kl-embedded'); } catch {}
const storage = (() => { try { const s = localStorage; s.getItem('x'); return s; } catch { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; } })();

let state = E.loadState(storage);
const refreshStudyGems=()=>{ state.gems=E.loadState(storage).gems; };
window.addEventListener('kelo-study-gems',refreshStudyGems);
window.addEventListener('storage',event=>{if(event.key===E.STORAGE_KEY)refreshStudyGems()});
let persistent = E.saveState(storage, state);
const save = () => { persistent = E.saveState(storage, state) && persistent; };
const sounds = createSounds(window, { muted: () => state.muted === true });
if (!state.muted) sounds.preload();
installPressSounds(root, sounds);

// Descartar celebraciones pendientes al cambiar de pantalla o silenciar.
let scene = 0, effects = 0;
function later(fn, ms) {
  const id = scene, enabled = effects;
  if (!state.muted) setTimeout(() => {
    if (scene === id && effects === enabled && !document.hidden) fn();
  }, ms);
}
let pendingUnlock = false; // tras completar una lección, el nodo nuevo se "desbloquea" con animación y sonido
const exerciseById = new Map(ALL_EXERCISES.map(e => [e.id, e]));
for (const round of MEMORY_ROUNDS) exerciseById.set(round.id, round);
for (const ex of ALL_EXAM_EXERCISES) exerciseById.set(ex.id, ex);
for (const ex of ALL_GATE_EXERCISES) exerciseById.set(ex.id, ex);
const lessonById = new Map(COURSE.units.flatMap(u => u.lessons.map(l => [l.id, { lesson: l, unit: u }])));

const embedded = document.documentElement.classList.contains('kl-embedded');
const offerSeen = new Set();
const PQ = placementQuestions(COURSE);
let ob = null; // estado de la bienvenida: { step, goalMin, q, answers, placed, skipUnits }
let view = 'home';
let session = null; // { queue, index, lessonId|null, practice, review, xp, errors[], attempts, correctFirst, combo }

/* ——— Oleada 2 (Misión Maestra): modo tranquilo + dificultad que recupera ———
 * El shell de Academy guarda el ritmo del alumno en 'kelo-academy-modo'
 * (mismo origen). En «tranquilo»: sin pérdida de corazones y sin corte de
 * sesión por corazones — el XP, la maestría y el SRS registran EXACTAMENTE
 * igual (no es un modo fácil: es el mismo contenido sin presión). Se integra
 * con la política actual de corazones (pressure.mjs/engine): basta pasar
 * heartLoss=false a recordAnswer, cuyo resto de efectos no cambia. */
const modoTranquilo = () => { try { return localStorage.getItem('kelo-academy-modo') === 'tranquilo'; } catch { return false; } };

function show(html) {
  scene++;
  root.innerHTML = html; root.scrollTop = 0;
  const main = root.querySelector('.kl-main'); if (main) main.scrollTop = 0;
  enhanceCompanions(root);
  // Oferta de pago: dentro de Academy (iframe) se abre en la ventana superior; se mide una vez por ubicación.
  root.querySelectorAll('a[data-offer]').forEach(a => {
    if (embedded) a.target = '_top';
    if (!offerSeen.has(a.dataset.offer)) { offerSeen.add(a.dataset.offer); trackEvent('lingo_offer_view', { placement: a.dataset.offer }); }
  });
  // Transición de pantalla v4: reaplica la clase de entrada (fade/slide CSS).
  root.classList.remove('kl-enter'); void root.offsetWidth; root.classList.add('kl-enter');
}

/** Count-up v4: anima un número 0 → destino (700 ms, ease-out).
 *  Con reduced-motion o sin requestAnimationFrame deja el valor final. */
export function countUp(el, target, { prefix = '', suffix = '', duration = 700 } = {}) {
  if (!el) return;
  const render = v => { el.textContent = `${prefix}${Math.round(v)}${suffix}`; };
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (reduce || typeof requestAnimationFrame !== 'function') { render(target); return; }
  const t0 = performance.now();
  const step = now => {
    const p = Math.min(1, (now - t0) / duration);
    render(target * (1 - Math.pow(1 - p, 3)));
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/** Dispara el count-up de todos los contadores de la pantalla actual
 *  (resultado de lección: XP, precisión y gemas llevan data-count-up). */
function animateCounts(scope = root) {
  scope.querySelectorAll('[data-count-up]').forEach(el =>
    countUp(el, Number(el.dataset.countUp) || 0, { prefix: el.dataset.prefix || '', suffix: el.dataset.suffix || '' }));
}

function go(name) {
  stopPressure();
  stopVoice(window);
  session = null; view = name;
  E.regenHearts(state); E.settleLeague(state); E.refreshDay(state); E.collectRewards(state); save();
  const now = new Date();
  if (name === 'city') show(R.cityHTML(state));
  else if (name === 'home') show(R.homeHTML(state, COURSE, now, { persistent }));
  else if (name === 'path') show(R.pathHTML(state, COURSE, now));
  else if (name === 'review') show(R.reviewHTML(state, COURSE, now));
  else if (name === 'leagues') {
    if (!document.getElementById('kl-liga-css')) {
      const link = document.createElement('link');
      link.id = 'kl-liga-css';
      link.rel = 'stylesheet';
      link.href = new URL('./liga.css?v=1', import.meta.url).href;
      document.head.append(link);
    }
    show(R.leaguesHTML(state, now));
  }
  else if (name === 'missions') show(R.missionsHTML(state, now));
  else if (name === 'shop') show(R.shopHTML(state, now));
  else if (name === 'graduation') { show(R.graduationHTML(state, COURSE, now)); sounds.levelUp(); confettiBurst(window, { count: 72 }); }
  try { history.replaceState(null, '', '#' + name); } catch {}
  if (name === 'path') requestAnimationFrame(() => {
    root.querySelector('.kl-node.is-current')?.scrollIntoView({ block: 'center' });
    const cur = root.querySelector('.kl-node.is-current');
    if (pendingUnlock && cur) { pendingUnlock = false; cur.classList.add('is-unlocking'); sounds.unlock(); }
  });
}

// ---------------------------------------------------------------------------
// Bienvenida (primera visita): meta diaria + prueba de nivel opcional. Se puede saltar y no vuelve a salir.
// ---------------------------------------------------------------------------
function startOnboarding() {
  session = null; view = 'onboarding';
  ob = { step: 'welcome', goalMin: 10, q: 0, answers: [], placed: false, skipUnits: 0 };
  trackEvent('lingo_onboarding_start', { embedded });
  show(R.onboardingHTML(ob, PQ));
  try { history.replaceState(null, '', '#welcome'); } catch {}
}
/* Sella el perfil en cuanto se llega a «¡Todo listo!» (oleada 1, B-04): si el
   alumno cierra ahí (la pantalla parece final), su meta y su nivel ya quedaron
   guardados y la bienvenida no se repite al volver. Antes solo se guardaba en
   el CTA final «Ir a mi primera lección». */
function sellarOnboarding() {
  if (!ob || ob.sellado || ob.edit) return;
  ob.sellado = true;
  state.goalCount = E.GOAL_OPTIONS.find(g => g.min === ob.goalMin).count;
  const skipUnits = ob.placed ? ob.skipUnits : 0;
  E.completeOnboarding(state, { goalMin: ob.goalMin, skipUnits, course: COURSE });
  save();
}
function finishOnboarding(skipped = false) {
  if (!ob) return;
  state.goalCount = E.GOAL_OPTIONS.find(g => g.min === ob.goalMin).count;
  if (ob.edit) { ob = null; save(); go('home'); return; }
  const skipUnits = ob.placed && !skipped ? ob.skipUnits : 0;
  const profile = ob.sellado && !skipped ? state.profile : E.completeOnboarding(state, { goalMin: ob.goalMin, skipUnits, course: COURSE });
  save();
  trackEvent('lingo_onboarding_done', { goal_min: profile.goalMin, placed_units: profile.placedUnits, skipped, placement: ob.placed && !skipped });
  const quick = ob.quick, obPlaced = ob.placed;
  ob = null;
  if (quick || (obPlaced && !skipped)) {
    view = 'home';
    startLesson(E.lessonStates(COURSE, state).find(l => l.isCurrent).lesson.id);
  }
  else go(skipUnits > 0 ? 'path' : 'home');
}
function exportProgress() {
  const blob = new Blob([E.exportProgress(state)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = `kelolingo-progreso-${E.dayKey(new Date())}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  E.markBackup(state); save();
  trackEvent('lingo_progress_export', {});
  const msg = root.querySelector('[data-role="io-msg"]'); if (msg) msg.textContent = 'Listo: se descargó tu archivo de progreso.';
}
async function importProgress(file) {
  const msg = () => root.querySelector('[data-role="io-msg"]');
  const say = t => { const m = msg(); if (m) m.textContent = t; };
  if (!file) return;
  let text = '';
  try { text = await file.text(); } catch { sounds.locked(); say('No se pudo leer el archivo.'); return; }
  const res = E.parseImport(text);
  if (!res.ok) { sounds.locked(); say(res.error === 'size' ? 'El archivo es demasiado grande.' : res.error === 'json' ? 'Ese archivo no es un JSON válido.' : 'Ese archivo no es un progreso de KeloLingo.'); return; }
  try { storage.setItem('kelolingo-v3-backup', JSON.stringify(state)); } catch {}
  state = res.state; save(); sounds.unlock();
  trackEvent('lingo_progress_import', { xp: state.xp });
  go('home');
  say(`Progreso importado: ${state.xp} XP y ${Object.keys(state.lessonsDone).length} lecciones.`);
}

function startLesson(lessonId) {
  // Una recarga desde el mapa debe ofrecer el mismo punto de retorno que Inicio.
  try { history.replaceState(null, '', '#home'); } catch {}
  const found = lessonById.get(lessonId); if (!found) return;
  const { lesson, unit } = found;
  const practice = !!state.lessonsDone[lessonId];
  // Primera pasada sin corazones (cero absoluto): se puede empezar aunque no queden.
  session = {
    queue: lesson.exercises.map(e => e.id), index: 0, lessonId, unitId: unit.id,
    practice, firstPass: !practice, review: false, xp: 0, gems: 0, errors: [], attempts: 0, correctFirst: 0, combo: 0,
    startedAt: null, elapsedBase: 0, bonusSecs: 0, target: P.targetSeconds(lesson, state.lessonTimes?.[lessonId]),
    ui: {}, ...E.resumeLesson(state, lesson),
  };
  // Retomada: el contador arranca con lo ya avanzado estimado, no desde cero.
  session.elapsedBase = session.target.secs * Math.min(1, session.index / Math.max(1, session.queue.length));
  if (session.index === session.queue.length) { finishSession(); return; }
  paintExercise();

}

/** Rondas cortas. La partida persiste junto al premio, incluso antes de pulsar Continuar. */
function startMemory() {
  const { offset, count } = E.memoryBlock(state, MEMORY_ROUNDS.length);
  const queue = MEMORY_ROUNDS.slice(offset, offset + count).map(e => e.id);
  const saved = state.memoryRun;
  const resume = saved?.offset === offset && Number.isInteger(saved.index) && saved.index >= 0 &&
    saved.index <= count && Array.isArray(saved.missed) && saved.missed.every(id => queue.includes(id));
  const index = resume ? saved.index : 0;
  const errors = resume ? saved.missed.map(id => exerciseById.get(id)) : [];
  session = {
    queue, index, offset, lessonId: null, practice: true, memory: true, review: false,
    xp: (index - errors.length) * E.XP_REPEAT, gems: 0, errors, attempts: index,
    correctFirst: index - errors.length, combo: resume ? Number(saved.combo) || 0 : 0,
    missionGems: resume ? Number(saved.missionGems) || 0 : 0, ui: {},
  };
  if (index === count) { finishSession(); return; }
  paintExercise();
}
function startExam(unitId) {
  const exam = UNIT_EXAMS.find(x => x.unitId === unitId); if (!exam) return;
  session = { queue: exam.exercises.map(e => e.id), index: 0, lessonId: null, unitId, practice: true, review: false, exam: true, xp: 0, gems: 0, errors: [], attempts: 0, correctFirst: 0, combo: 0, ui: {} };
  paintExercise();
}
function startGate(level) {
  const gate = LEVEL_GATES.find(g => g.level === level); if (!gate) return;
  session = { queue: gate.parts.flatMap(p => p.exercises.map(e => e.id)), index: 0, lessonId: null, unitId: null, practice: true, review: false, gate: level, gateResults: {}, xp: 0, gems: 0, errors: [], attempts: 0, correctFirst: 0, combo: 0, ui: {} };
  paintExercise();
}
function startReview() {
  const ids = E.dueReviews(state).map(id => exerciseById.has(id) ? id : null).filter(Boolean).slice(0, 10);
  if (!ids.length) { go('review'); return; }
  session = { queue: ids, index: 0, lessonId: null, unitId: null, practice: true, review: true, xp: 0, gems: 0, errors: [], attempts: 0, correctFirst: 0, combo: 0, ui: {} };
  paintExercise();

}

function currentExercise() { return exerciseById.get(session.queue[session.index]); }

function answerReady() {
  const ex = currentExercise(); if (!ex) return false;
  const ui = session.ui;
  if (ex.type === 'SELECT' || ex.type === 'ASSIST' || ex.type === 'LISTEN_SELECT' || ex.type === 'FILL' || ex.type === 'TRUE_FALSE' || ex.type === 'READ_LONG') return ui.selected != null;
  if (ex.type === 'WRITE_LONG') return (ui.typed || '').split(/\s+/).filter(Boolean).length >= (ex.writeCheck?.minWords || 140);
  if (ex.type === 'LISTEN_WRITE' || ex.type === 'TRANSLATE_WRITE' || ex.type === 'OPEN_CLOZE' || ex.type === 'WORD_FORM' || ex.type === 'TRANSFORM') return !!(ui.typed || '').trim();
  if (ex.type === 'ORDER') return (ui.order || []).length === ex.tokens.length;
  if (ex.type === 'MATCH') return Object.keys(ui.matched || {}).length === ex.pairs.length;
  if (ex.type === 'SPEAK' || ex.type === 'SPEAK_LONG') return ui.spoke === true;
  return false;
}
// --- Presión 2026-12-17: cuenta atrás adaptativa + contador promedio ---
let pressureRaf = 0;
function stopPressure() { cancelAnimationFrame(pressureRaf); pressureRaf = 0; if (session) session.pressure = null; }
const pressureEligible = () => !!(session?.lessonId && !session.exam && !session.gate);
function paintAvg() {
  if (!pressureEligible()) return;
  const fill = root.querySelector('[data-role="avg-fill"]'); if (!fill) return;
  const target = session.target.secs;
  const elapsed = (session.elapsedBase || 0) + (session.startedAt ? (performance.now() - session.startedAt) / 1000 : 0);
  const frac = elapsed / target;
  fill.className = frac > 1 ? 'is-over' : frac > 0.85 ? 'is-warn' : '';
  fill.style.width = Math.min(100, frac * 100) + '%';
  root.querySelector('[data-role="avg-you"]').textContent = P.fmtClock(elapsed);
  const note = root.querySelector('[data-role="avg-note"]');
  if (note) note.innerHTML = frac > 1
    ? `🔴 +${P.fmtClock(elapsed - target)} · cofre 🪙${P.CHEST_GEMS / 2}`
    : frac > 0.85 ? `🟠 quedan ${P.fmtClock(target - elapsed)} · 🪙${P.CHEST_GEMS}`
    : `🟢 quedan ${P.fmtClock(target - elapsed)} · 🪙${P.CHEST_GEMS}`;
}
function startPressure(secs) {
  stopPressure();
  const totalMs = secs * 1000;
  session.pressure = { totalMs, remainMs: totalMs, last: performance.now(), lastTouch: performance.now(), lastTick: -1 };
  const loop = now => {
    const pr = session?.pressure; if (!pr || session.ui.reveal) return;
    const dt = now - pr.last; pr.last = now;
    if (!document.hidden) pr.remainMs -= dt * P.idleSpeed(now - pr.lastTouch, pr.totalMs);
    const frac = Math.max(0, pr.remainMs / pr.totalMs), sec = Math.ceil(pr.remainMs / 1000);
    const cls = P.pressureClass(frac);
    const ring = root.querySelector('[data-role="ring"]'), fill = root.querySelector('[data-role="tfill"]');
    if (ring && fill) {
      ring.className = 'kl-ring ' + cls;
      ring.style.background = `conic-gradient(currentColor ${frac * 360}deg,#f3e5c3 0)`;
      fill.className = cls; fill.style.width = (frac * 100) + '%';
      root.querySelector('[data-role="tnum"]').textContent = sec;
      root.querySelector('.kl-lesson')?.classList.toggle('is-danger', cls === 'is-danger');
      const pace = root.querySelector('[data-role="pace"]'), hint = root.querySelector('[data-role="thint"]');
      if (cls === 'is-danger' && pace) { pace.innerHTML = '🔴 ¡Se acaba! <small>· toca ya</small>'; if (hint) hint.textContent = ''; }
      else if (P.idleSpeed(now - pr.lastTouch, pr.totalMs) > 1.25 && pace) pace.innerHTML = '⏳ Se aprieta… <small>· no te quedes sin tocar</small>';
      if (cls === 'is-danger' && sec !== pr.lastTick) { pr.lastTick = sec; sounds.tap(); } // tick Madera
    }
    paintAvg();
    if (pr.remainMs <= 0) { doCheck(true); return; }
    pressureRaf = requestAnimationFrame(loop);
  };
  pressureRaf = requestAnimationFrame(loop);
}

function paintExercise(feedback = null) {
  const ex = currentExercise();
  if (!feedback && ex) try{window.KeloArbolBus?.registrarVista(ex.say||ex.answer||(ex.pairs?ex.pairs.map(q=>q.en).join(' '):''),'KeloLingo')}catch(e){} // 🌳 verla la descubre
  const total = new Set(session.queue).size;
  const percent = Math.min(100, 100 * (session.index + Number(!!feedback)) / total);
  const label = session.index >= total ? `Rescate ${session.index - total + 1}/${session.queue.length - total}`
    : `${ex?.partName ? ex.partName + ' · ' : ''}${session.index + 1} de ${total}`;
  const head = R.lessonHeadHTML(state, percent, label);
  const companion = companionHTML(reactionFor(session.index === 0 ? 'lessonStart' : 'thinking', ex.id), { size: 'sm' });
  const lesson = session.lessonId ? lessonById.get(session.lessonId).lesson : null;
  const tip = !feedback && session.index === 0 && lesson?.tip ? `<details class="kl-tip"><summary>Pista de la escena</summary>${R.levelBadgeHTML(lesson.level)}<p>${R.esc(lesson.explica || lesson.tip)}</p><button type="button" class="kl-btn kl-btn-ghost kl-explica-btn" data-action="listen-explica" data-lesson="${lesson.id}">Escuchar la explicación</button></details>` : '';
  /* Dificultad que recupera confianza (oleada 2): con el apoyo activo (2 fallos
   * seguidos), el ejercicio de opciones llega con UNA opción incorrecta ya
   * descartada (ui.apoyoIdx, lo pinta render.mjs). */
  if (!feedback && session.apoyo && ex?.options && session.ui.apoyoIdx === undefined) {
    const idx = ex.options.findIndex(o => !o.correct);
    if (idx >= 0) session.ui.apoyoIdx = idx;
  }
  const apoyo = !feedback && session.apoyo
    ? (ex?.options
      ? '<p class="kl-tip">🌙 Con apoyo: una opción viene descartada y el audio está listo. Sin prisa.</p>'
      : '<p class="kl-tip">🌙 Con apoyo: escucha con calma, sin prisa.</p>')
    : '';
  const ready = answerReady();
  if (textMode && isListening(ex)) session.ui.usedText = true;
  // Enseñar sin presión primero: el primer ejercicio lleva la oración usable
  // HOY y no tiene reloj; la presión entra al practicar lo enseñado.
  const teach = pressureEligible() && session.index === 0 && !feedback;
  const secs = pressureEligible() && !teach && !feedback
    ? P.decisionSeconds(ex, session.index, new Set(session.queue).size, { combo: session.combo, bonus: session.bonusSecs || 0 }) : 0;
  if (pressureEligible() && !teach && !session.startedAt) session.startedAt = performance.now();
  const pressureBlock = pressureEligible()
    ? R.averageHTML(session.target.secs) + (teach ? R.teachHTML(lesson) : feedback ? '' : R.pressureHTML(secs, { heartAtStake: P.heartAtStake(session) }))
    : '';
  const checkBtn = feedback ? '' : `<div class="kl-lesson-foot"><button class="kl-btn kl-btn-primary kl-check${ready ? '' : ' is-wait'}" data-action="check">${ready ? 'Comprobar' : ex.type === 'SPEAK' || ex.type === 'SPEAK_LONG' ? 'Dilo en voz alta' : ex.type.includes('WRITE') ? 'Escribe la respuesta' : ex.type === 'ORDER' ? 'Ordena las palabras' : ex.type === 'MATCH' ? 'Forma las parejas' : 'Elige una respuesta'}</button></div>`;
  show(`${R.auroraHTML()}<section class="kl-lesson${feedback ? (feedback.ok ? ' is-ok' : ' is-bad') : ''}">${head}${pressureBlock}${R.comboMeterHTML(session.combo)}<div class="kl-lesson-body">${session.memory || textMode ? '' : companion}${teach ? '' : tip}${apoyo}<div class="kl-challenge">${R.exerciseHTML(ex, { ...session.ui, textMode: textMode || session.ui.usedText })}</div></div>${feedback ? R.feedbackHTML(feedback, ex) : checkBtn}</section>`);
  paintAvg();
  if (secs) { session.bonusSecs = 0; startPressure(secs); } else stopPressure();
  if (feedback) root.querySelector('[data-action="next"]')?.focus({ preventScroll: true });
  else if ((isListening(ex) || (session.apoyo && ex.say)) && !textMode && !session.ui.prompted) { session.ui.prompted = true; speakPrompt(); }

}

/** Si la voz falla, conserva la respuesta y permite seguir sin perder vidas. */
let textMode = false;
const isListening = ex => ex?.type === 'LISTEN_SELECT' || ex?.type === 'LISTEN_WRITE';
function speakPrompt(rate = 0.95, btn) {
  const ex = currentExercise();
  if (!ex?.say) return;
  const ui = session.ui;

  function failed() {
    if (session?.ui !== ui) return;
    if (ui.reveal || textMode || !isListening(ex)) return showVoiceWarning();
    textMode = true;
    if (isListening(ex)) paintExercise();
  }
  speak(window, ex.say, { lang: 'en-US', rate, controlsAfter: btn?.closest('.kl-audio-controls') || btn, onUnavailable: failed })
    .then(ok => {
      if (ok && textMode && session?.ui === ui && !ui.reveal && isListening(ex)) {
        textMode = false;
        ui.prompted = true;
        // Conservar el reproductor y la respuesta escrita hasta el próximo reto.
      }
    }).catch(failed);
}
function playExplanation(btn) {
  const lessonId = btn.dataset.lesson;
  const entry = lessonById.get(lessonId); if (!entry) return;
  const compact = btn.closest('.kl-teach-head');
  if (compact) btn.setAttribute('aria-busy', 'true');
  else btn.textContent = 'Cargando audio…';
  speak(window, explanationText(entry.lesson), {
    lang: 'es-ES', file: `./assets/voz/${lessonId}.mp3`, controlsAfter: btn, onUnavailable: showVoiceWarning,
  }).then(ok => {
    const label = ok ? 'Volver a escuchar la explicación' : 'Reintentar la explicación';
    if (compact) {
      btn.removeAttribute('aria-busy');
      btn.setAttribute('aria-label', label);
      btn.innerHTML = icon('speaker') + (ok ? ' Repetir' : ' Reintentar');
    } else btn.textContent = label;
  });
}

function showVoiceWarning() {
  if (root.querySelector('.kl-voice-warning')) return;
  const note = document.createElement('p');
  note.className = 'kl-voice-warning'; note.setAttribute('role', 'status');
  note.textContent = 'No se pudo iniciar la voz. Toca de nuevo para escuchar. Si sigue sin sonar, revisa el volumen multimedia o abre la página en Safari.';
  (root.querySelector('.kl-tip[open], .kl-challenge') || root).prepend(note);
}

/** SPEAK: reconocimiento de voz si el navegador lo permite. Si no hay micrófono,
 *  permiso o reconocimiento (iPhone incluido), avisa y deja la vía manual: nunca bloquea ni quita corazón. */
function startSpeaking() {
  const ex = currentExercise(); if (!ex || (ex.type !== 'SPEAK' && ex.type !== 'SPEAK_LONG')) return;
  const active = session.ui;
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { session.ui.transcript = ''; session.ui.micUnavailable = true; sounds.locked();
    const note = root.querySelector('.kl-speak-heard') || root.querySelector('.kl-challenge .kl-muted');
    if (note) note.textContent = 'Este navegador no deja usar el micrófono aquí. Dilo en voz alta y marca «Ya lo dije en voz alta».';
    return; }
  try {
    const rec = new SR(); rec.lang = 'en-US'; rec.interimResults = false; rec.maxAlternatives = 3;
    session.ui.listening = true; paintExercise();
    rec.onresult = ev => {
      if (session?.ui !== active || active.reveal) return;
      const alts = [...(ev.results?.[0] || [])].map(r => r.transcript || '');
      const sc = t => ex.type === 'SPEAK_LONG' ? scoreSpeakLong(ex, t) : scoreSpeech(ex, t);
      const best = alts.sort((a, b) => sc(b) - sc(a))[0] || '';
      session.ui.listening = false; session.ui.transcript = best;
      if (sc(best) >= (ex.type === 'SPEAK_LONG' ? 0.5 : 0.6)) { session.ui.spoke = true; session.ui.spokeViaMic = true; sounds.matchOk(); } else sounds.wrong();
      paintExercise();
    };
    rec.onerror = () => { if (session?.ui !== active || active.reveal) return; session.ui.listening = false; session.ui.transcript = ''; sounds.locked(); paintExercise();
      const note = root.querySelector('.kl-challenge .kl-muted');
      if (note) note.textContent = 'No se pudo usar el micrófono. Dilo en voz alta y marca «Ya lo dije en voz alta»: cuenta igual.'; };
    rec.onend = () => { if (session?.ui === active && !active.reveal && active.listening) { session.ui.listening = false; paintExercise(); } };
    rec.start();
  } catch { session.ui.listening = false; paintExercise(); }
}

function doCheck(timeout = false) {
  if (!session || session.ui.reveal) return;
  const remainFrac = session.pressure ? Math.max(0, session.pressure.remainMs / session.pressure.totalMs) : 1;
  stopPressure();
  const ex = currentExercise(); if (!ex) return;
  const ui = session.ui;
  let given, ready = true;
  if (ex.type === 'SELECT' || ex.type === 'ASSIST' || ex.type === 'LISTEN_SELECT' || ex.type === 'FILL' || ex.type === 'READ_LONG') { given = ui.selected; if (given == null) ready = false; }
  else if (ex.type === 'TRUE_FALSE') { given = ui.selected; if (given == null) ready = false; }
  else if (ex.type === 'LISTEN_WRITE' || ex.type === 'TRANSLATE_WRITE' || ex.type === 'OPEN_CLOZE' || ex.type === 'WORD_FORM' || ex.type === 'TRANSFORM' || ex.type === 'WRITE_LONG') { given = root.querySelector('[data-role="write-input"]')?.value || ''; if (!given.trim()) ready = false; }
  else if (ex.type === 'ORDER') { given = ui.order || []; if (given.length !== ex.tokens.length) ready = false; }
  else if (ex.type === 'MATCH') { given = Object.keys(ui.matched || {}).sort((a, b) => a - b).map(i => ui.matched[i]); if (given.length !== ex.pairs.length) ready = false; }
  else if (ex.type === 'SPEAK' || ex.type === 'SPEAK_LONG') { given = ui.transcript && ui.spokeViaMic ? ui.transcript : true; if (!ui.spoke) ready = false; }
  if (!ready && !timeout) { sounds.locked(); root.querySelector('.kl-challenge')?.classList.add('is-need'); return; }
  if (timeout) given = null; // se acabó el tiempo: cuenta como fallo, suena la correcta y sigue

  stopVoice(window);
  sounds.check();
  const ok = !timeout && checkAnswer(ex, given);
  try{ok?window.KeloArbolBus?.registrarAcierto(ex.say||ex.answer||(ex.pairs?ex.pairs.map(q=>q.en).join(' '):''),'KeloLingo'):window.KeloArbolBus?.registrarFallo(ex.say||ex.answer||'','KeloLingo')}catch(e){} // 🌳
  session.attempts += 1;
  const firstTry = !(session.failedIds ??= new Set()).has(ex.id);
  /* Modo tranquilo (oleada 2): heartLoss=false — el motor registra igual (XP,
   * errores, SRS) pero ningún corazón se pierde ni suena su pérdida. */
  const heartLoss = modoTranquilo() ? false : pressureEligible() ? P.heartAtStake(session) && !((textMode || ui.usedText) && isListening(ex)) : undefined;
  const result = E.recordAnswer(state, { ...ex, lessonId: session.lessonId || ex.lessonId }, ok, { practice: session.practice || ((textMode || ui.usedText) && isListening(ex) && !ok), heartLoss, now: new Date() });
  session.xp += result.xpGained;
  if (ok) {
    session.failStreak = 0;
    session.combo += 1;
    if (firstTry) { session.correctFirst += 1; if (session.gate) session.gateResults[ex.id] = true; }
    sounds.correct(session.combo - 1);
    try { navigator.vibrate?.(10); } catch {}
  } else {
    session.combo = 0; (session.failedIds ??= new Set()).add(ex.id); if (session.gate && firstTry) session.gateResults[ex.id] = false;
    if (result.heartLost) sounds.heartLost(); else sounds.wrong();
    try { navigator.vibrate?.([12, 36, 12]); } catch {}
    if (!session.errors.find(e => e.id === ex.id)) session.errors.push(ex);
    /* Dificultad que recupera confianza (oleada 2, diseño 30 min, reglas 2 y 3):
     * - 2 fallos seguidos → se activa el apoyo para el resto de la sesión.
     * - 3 fallos en el mismo ejercicio → se aparca con cariño: no vuelve más en
     *   esta sesión; el SRS ya lo reprogramó a corto plazo (+1 día). */
    session.failStreak = (session.failStreak || 0) + 1;
    if (session.failStreak >= 2) session.apoyo = true;
    if (session.lessonId) {
      const fallosEste = ((session.failCount ??= {})[ex.id] = (session.failCount[ex.id] || 0) + 1);
      if (fallosEste >= 3) { (session.parked ??= []).push(ex.id); }
      else {
        // El ejercicio fallado vuelve al final de la cola (rescate): sigues sin bloquearte.
        session.queue.push(ex.id);
      }
    }
  }
  session.missionGems = (session.missionGems || 0) + E.collectRewards(state);
  if (session.memory) {
    state.memoryRun = { index: session.index + 1, offset: session.offset, combo: session.combo,
      missed: session.errors.map(e => e.id), missionGems: session.missionGems };
  }
  E.checkpoint(state, session);
  save();
  ui.reveal = true;
  const fast = ok && pressureEligible() && session.index > 0 && remainFrac > 0.5;
  if (fast) session.bonusSecs = 2; // acierto rápido: racha + bonus de tiempo
  const fb = { ok, combo: session.combo, timeout, heartLost: result.heartLost, fast };
  paintExercise(fb);
  if (ok) {
    const said = spokenAnswer(ex);
    // Dejar pasar el ataque de las tres notas. La voz sigue disponible sin efectos.
    if (said) setTimeout(() => {
      if (session?.ui === ui && ui.reveal && !ui.replayed && !chestBusy && !document.hidden)
        speak(window, said, { lang: 'en-US' }).catch(() => {});
    }, state.muted ? 0 : 510);
    if (session.combo % 3 === 0) later(() => sounds.streak(), said ? 1850 : 730);
  }
  if (ok) floatText(window, root.querySelector('.kl-feedback'), '+' + result.xpGained + ' XP');
  // Corazón perdido (v4): el primer corazón vacío se encoge/roto en CSS.
  if (!ok && result.heartLost) root.querySelector('.kl-hearts .kl-heart.is-empty')?.classList.add('is-lost');
  // Rellena la respuesta correcta visible en el pie cuando falló.
  if (!ok && timeout) {
    const said = spokenAnswer(ex);
    if (said) setTimeout(() => { if (session?.ui === ui && ui.reveal) speak(window, said, { lang: 'en-US' }).catch(() => {}); }, state.muted ? 0 : 350);
  }
  if (!ok && result.heartLost) {
    const m = document.createElement('div'); m.className = 'kl-minus-heart'; m.textContent = '−1 ❤️'; document.body.appendChild(m);
    setTimeout(() => m.remove(), 1300);
  }
  if (!ok) {
    const slot = root.querySelector('.kl-correct-answer');
    if (slot) slot.textContent = ex.type === 'MATCH' ? ex.pairs.map(p => `${p.en} = ${p.es}`).join(' · ')
      : ex.type === 'TRUE_FALSE' ? (ex.answer ? 'Verdadero' : 'Falso')
      : ex.type === 'ORDER' ? (ex.answer || ex.tokens.join(' ')) : (ex.options?.find(o => o.correct)?.text || ex.answer || '');
  }
}

// Celebraciones del día (v9): racha diaria que sube y meta diaria cumplida. Se comparan contra lo que había al empezar la sesión.
let daySnap = null;
function snapDay() { daySnap = { lastDay: state.lastDay, xpToday: state.xpDay === E.dayKey() ? E.goalProgress(state).value : 0 }; }
function celebrateDay(s) {
  if (!daySnap) return;
  const goal = E.goalProgress(state).target, after = E.goalProgress(state).value, before = daySnap.xpToday || 0;
  const streakUp = daySnap.lastDay !== state.lastDay && state.streak > 0, goalHit = before < goal && after >= goal;
  let at = 2500;
  if (streakUp) { later(() => sounds.dailyStreak(), at); at += 2400; }
  if (goalHit) later(() => sounds.goalReached(), at);
  daySnap = null;
}
/** Silencia / activa los efectos: guarda state.muted y actualiza todos los botones sin repintar la pantalla. */
function toggleMute() {
  state.muted = state.muted !== true; save();
  root.querySelectorAll('[data-action="toggle-mute"]').forEach(b => {
    b.setAttribute('aria-pressed', String(state.muted)); b.innerHTML = icon(state.muted ? 'speakerOff' : 'speaker');
    b.title = state.muted ? 'Efectos silenciados: toca para activarlos' : 'Silenciar efectos';
  });
  if (state.muted) { effects++; sounds.stop(); } else sounds.tap();
}
let chestBusy = false;
function doNext() {
  if (chestBusy || !session?.ui.reveal) return;
  const active = session;
  scene++;
  stopVoice(window);
  chestBusy = true;
  // Cofre RPG aleatorio entre ejercicios: el servidor decide si aparece.
  maybeChest(() => {
    chestBusy = false;
    if (session !== active) return;
    session.index += 1; session.ui = {};
    if (session.index >= session.queue.length) { finishSession(); return; }
    if (!modoTranquilo() && P.heartAtStake(session) && state.hearts <= 0 && session.index < session.queue.length) { finishSession(true); return; }
    paintExercise();
  }, { sounds });
}

function finishSession(outOfHearts = false) {
  stopPressure();
  const s = session; session = null;
  /* Marca para la sugerencia del shell (oleada 2): una última sesión con 3+
   * errores sugiere — nunca impone — el modo tranquilo la próxima vez. */
  try { if (s.errors.length >= 3) localStorage.setItem('kelo-lingo-ultima-con-fallos', '1'); else localStorage.removeItem('kelo-lingo-ultima-con-fallos'); } catch {}
  if (s.memory) {
    state.memoryOffset = (s.offset + s.queue.length) % MEMORY_ROUNDS.length;
    delete state.memoryRun;
    if (s.correctFirst && state.hearts < E.MAX_HEARTS) {
      state.hearts++; s.restored = true;
    }
  }
  if (outOfHearts && !E.sessionOutcome({ outOfHearts, errors: s.errors.length }).complete) {
    // Sin corazones: la lección NO se completa. Lo ganado por ejercicio ya quedó guardado.
    sounds.noHearts();
    save();
    show(R.auroraHTML() + R.noHeartsHTML(state));
    return;
  }
  let unitJustCompleted = false, gems = s.gems, chest = null;
  if (s.lessonId && !s.review) {
    const { lesson, unit } = lessonById.get(s.lessonId);
    const wasComplete = E.unitComplete(COURSE, unit, state);
    const perfect = s.errors.length === 0;
    const elapsed = (s.elapsedBase || 0) + (s.startedAt ? (performance.now() - s.startedAt) / 1000 : 0);
    chest = P.chestResult(elapsed, s.target.secs);
    const res = E.completeLesson(state, lesson, { perfect, practice: s.practice, chest, elapsedSecs: elapsed, now: new Date() });
    chest = { ...chest, claimed: res.chestClaimed };
    if (!s.practice) delete state.resume;
    gems += res.gemsGained;
    earnLessonGold(s.lessonId); // oro RPG por estudiar (tope diario en servidor)
    try{window.KeloArbolBus?.desbloquear(lesson.words.map(w=>w.en),'KeloLingo','lección completada')}catch(e){} // 🌳 +10 a cada palabra de la lección
    unitJustCompleted = !wasComplete && E.unitComplete(COURSE, unit, state);
    if (!s.practice) pendingUnlock = true;
  }
  const missionGems = (s.missionGems || 0) + E.collectRewards(state);
  gems += missionGems;
  save();
  const next = E.lessonStates(COURSE, state).find(l => l.isCurrent);
  const date = new Date();
  date.setDate(date.getDate() + 1);
  const pending = Object.entries(state.errors).filter(([, error]) => error.due <= E.dayKey(date))
    .map(([id]) => exerciseById.get(id)).find(Boolean);
  const tomorrow = pending ? 'Practica de nuevo «' + (pending.say || pending.question) + '» en Repaso.'
    : next ? next.lesson.scene + ' · ' + next.lesson.title : 'Practica tus frases favoritas en Memoria.';
  view = 'result';
  const total = s.queue.length ? Math.max(1, new Set(s.queue).size) : 1;
  const accuracy = Math.round(100 * s.correctFirst / total);
  show(R.resultHTML(state, {
    lessonId: s.lessonId || (s.gate ? 'gate-' + s.gate : s.exam ? 'exam' : s.memory ? 'memory' : 'review'), practice: s.practice, memory: !!s.memory, exam: !!s.exam, xp: s.xp, gems,
    unitId: lessonById.get(s.lessonId)?.unit?.id,
    accuracy, errors: s.errors, gate: s.gate ? { level: s.gate, ...gateScore(LEVEL_GATES.find(g => g.level === s.gate), s.gateResults || {}) } : null, perfect: s.errors.length === 0, unitJustCompleted, courseComplete: E.courseComplete(COURSE, state),
    memoryEnd: s.offset + s.queue.length, memorySize: s.queue.length, restored: s.restored,
    nextLesson: next?.lesson, tomorrow, chest, nextMission: E.dailyMissions(state).find(m => !m.done), missionGems,
  }, new Date()));
  if (s.parked?.length) {
    const p = document.createElement('p'); p.className = 'kl-tip';
    p.textContent = '🌙 ' + s.parked.length + ' palabra(s) quedaron aparcadas para mañana con calma: ya están en tu repaso. Sin castigo.';
    root.append(p);
  }
  if (unitJustCompleted || s.errors.length === 0) sounds.levelUp(); else sounds.finish();
  celebrateDay(s);
  // El confeti ya cae solo por CSS; aquí solo falta el count-up de números.
  animateCounts();
  confettiBurst(window, { count: s.errors.length === 0 ? 72 : 40 });
  starSounds(root, sounds, later);
  xpTicks(sounds, 4, (fn, ms) => later(fn, 840 + ms));
  if (gems > 0) later(() => sounds.gem(), 1620);
}

// ---------------------------------------------------------------------------
// Delegación de eventos
// ---------------------------------------------------------------------------

/** Conversaciones independientes del mapa. El estado se confirma antes de pintar. */
let chapter = null;
function enterCity(id) {
  if (!City.begin(state, id)) return go('city');
  chapter = id;
  session = null;
  view = 'conversation';
  try { history.replaceState(null, '', '#city-' + id); } catch {}
  save();
  show(R.cityHTML(state, id));
}

function reply(choice) {
  const step = state.trips[chapter]?.step ?? 0;
  const result = City.play(state, chapter, choice);
  if (!result) return;
  save();
  if (result.wrong) { result.miss = choice; sounds.wrong(); }
  else if (result.fork) sounds.select();
  else sounds.correct(step);
  if (result.complete) {
    try { history.replaceState(null, '', '#city'); } catch {}
  }
  show(R.cityHTML(state, chapter, result));
  if (result.complete) {
    later(() => sounds.finish(), 790);
    confettiBurst(window, { count: 48 });
  }
}

root.addEventListener('pointerdown', () => { if (session?.pressure) session.pressure.lastTouch = performance.now(); }, true);
root.addEventListener('click', ev => {
  if (ev.target.closest('[data-action="speak-mic"]')) {
    stopVoice(window);
    try { if (navigator.audioSession) navigator.audioSession.type = 'auto'; } catch {}
  } else unlockAudio(window);
  root.querySelector('.kl-voice-warning')?.remove();
  const hint = ev.target.closest('summary');
  if (hint) { if (hint.parentElement.open) sounds.deselect(); else sounds.pop(); return; }
  const offer = ev.target.closest('a[data-offer]');
  if (offer) { sounds.offer(); trackEvent('lingo_offer_click', { placement: offer.dataset.offer, embedded }); return; }
  const btn = ev.target.closest('[data-action]'); if (!btn || btn.disabled) return;
  const action = btn.dataset.action;
  // Los tokens siguen visibles durante la corrección. Evitar que reabran una respuesta ya abonada.
  if (session?.ui.reveal && !['next', 'toggle-mute', 'exit-lesson', 'listen'].includes(action)) return;
  if (action === 'city-start') { sounds.select(); enterCity(Number(btn.dataset.id)); return; }
  if (action === 'city-answer') { stopVoice(window); reply(Number(btn.dataset.choice)); return; }
  if (action === 'city-audio') {
    sounds.tap();
    const q = City.turn(state, chapter);
    speak(window, q.prompt, { controlsAfter: btn.closest('.city-speaker'), onUnavailable: () => { btn.textContent = 'Voz no disponible'; } }).catch(() => {});
    return;
  }
  if (action === 'calendar') { sounds.tap(); calendarReminder(); return; }
  if (action === 'edit-goal') {
    sounds.modalOpen();
    ob = { edit: true, step: 'goal', goalMin: E.GOAL_OPTIONS.find(g => g.count === state.goalCount)?.min || 10 };
    view = 'onboarding'; show(R.onboardingHTML(ob, PQ)); return;
  }
  if (action.startsWith('ob-') && ob) {
    if (action === 'ob-cancel') { sounds.modalClose(); ob = null; go('home'); return; }
    if (action === 'ob-try') {
      if (btn.dataset.choice !== '1') { sounds.wrong(); ob.retry = true; show(R.onboardingHTML(ob, PQ)); return; }
      // La primera respuesta cuenta como el primer ejercicio real del curso.
      const lesson = COURSE.units[0].lessons[0];
      snapDay();
      const { xpGained } = E.recordAnswer(state, lesson.exercises[0], true);
      E.checkpoint(state, { lessonId: lesson.id, queue: lesson.exercises.map(e => e.id),
        index: 0, xp: xpGained, combo: 1, correctFirst: 1, missionGems: E.collectRewards(state) });
      state.goalCount = 10;
      save(); sounds.correct(0);
      ob.quick = true; ob.step = 'goal';
    }
    else if (action === 'ob-next') { sounds.onboardingDone(); finishOnboarding(); return; }
    else if (action === 'ob-goal') { ob.goalMin = Number(btn.dataset.min); }
    else if (action === 'ob-place-start') { ob.placed = true; ob.step = 'place'; ob.q = 0; ob.answers = []; }
    else if (action === 'ob-place-zero') { ob.placed = false; ob.skipUnits = 0; ob.step = 'result'; sellarOnboarding(); }
    else if (action === 'ob-pick') {
      ob.answers.push(checkAnswer(PQ[ob.q].exercise, Number(btn.dataset.index)));
      ob.q += 1;
      if (ob.q >= PQ.length) { ob.skipUnits = placementResult(ob.answers, PQ).skipUnits; ob.step = 'result'; sellarOnboarding(); }
    }
    else if (action === 'ob-skip') { sounds.clickNav(); finishOnboarding(true); return; }
    else if (action === 'ob-finish') { sounds.onboardingDone(); finishOnboarding(false); return; }
    if (action === 'ob-pick') {
      if (ob.answers.at(-1)) sounds.correct(0); else sounds.wrong();
    } else if (action !== 'ob-try') sounds.select();
    show(R.onboardingHTML(ob, PQ)); return;
  }
  if (action === 'toggle-mute') { toggleMute(); return; }
  if (action === 'export-progress') { sounds.tap(); exportProgress(); return; }
  if (action === 'league-ack') { sounds.gem(); if (state.leagueResult) state.leagueResult.seen = true; save(); btn.closest('.kl-league-result')?.remove(); return; }
  if (action === 'backup-snooze') { sounds.tap(); E.snoozeBackup(state); save(); btn.closest('.kl-backup')?.remove(); return; }
  if (action === 'import-progress') { sounds.tap(); root.querySelector('[data-role="import-file"]')?.click(); return; }
  if (action === 'go') { if (btn.closest('.kl-nav')) sounds.tab(); else sounds.clickNav(); go(btn.dataset.view); }
  else if (action === 'start-lesson') { sounds.select(); snapDay(); startLesson(btn.dataset.lesson); }
  else if (action === 'mission-play') {
    sounds.select();
    const current = E.lessonStates(COURSE, state).find(l => l.isCurrent);
    snapDay(); startLesson(current?.lesson.id || COURSE.units[0].lessons[0].id);
  }
  else if (action === 'start-review') { sounds.select(); snapDay(); startReview(); }
  else if (action === 'start-exam') { sounds.select(); snapDay(); startExam(btn.dataset.unit); }
  else if (action === 'start-gate') { sounds.select(); snapDay(); startGate(btn.dataset.level); }
  else if (action === 'start-memory') { sounds.select(); snapDay(); startMemory(); }
  else if (action === 'exit-lesson') {

    const back = session?.review ? 'review' : 'home';
    session = null; sounds.clickNav(); go(back);
  }
  else if (action === 'listen') { session.ui.replayed = session.ui.reveal; sounds.tap(); speakPrompt(btn.dataset.slow ? 0.65 : 0.95, btn); }
  else if (action === 'text-mode') { sounds.select(); textMode = true; paintExercise(); }
  else if (action === 'listen-explica') { sounds.tap(); playExplanation(btn); }
  else if (action === 'speak-self') { sounds.select(); session.ui.spoke = true; session.ui.spokeViaMic = false; paintExercise(); }
  else if (action === 'speak-mic') { sounds.tap(); startSpeaking(); }
  else if (action === 'check') doCheck();
  else if (action === 'next') { sounds.tap(); doNext(); }
  else if (action === 'pick') { sounds.select(); session.ui.selected = Number(btn.dataset.index); session.ui.reveal = false; paintExercise(); }
  else if (action === 'pick-tf') { sounds.select(); session.ui.selected = btn.dataset.value === 'true'; paintExercise(); }
  else if (action === 'pick-token') { sounds.tokenPlace(); (session.ui.order ??= []).push(Number(btn.dataset.token)); paintExercise(); }
  else if (action === 'unpick-token') { sounds.tokenRemove(); session.ui.order = (session.ui.order || []).filter(i => i !== Number(btn.dataset.token)); paintExercise(); }
  else if (action === 'match-left') { const i = Number(btn.dataset.index); if (session.ui.matchSel === i) { sounds.deselect(); session.ui.matchSel = null; } else { sounds.select(); session.ui.matchSel = i; } paintExercise(); }
  else if (action === 'match-right') {
    if (session.ui.matchSel == null) { sounds.locked(); return; }
    const ex = currentExercise(); const left = session.ui.matchSel;
    if (ex.pairs[left].es === btn.dataset.value) { (session.ui.matched ??= {})[left] = btn.dataset.value; sounds.matchOk(); }
    else { sounds.wrong(); }
    session.ui.matchSel = null; paintExercise();
  }
  else if (action === 'claim-mission') { const r = E.claimMission(state, btn.dataset.mission); if (r.ok) sounds.gem(); save(); go('missions'); }
  else if (action === 'claim-chest') { const r = E.claimChest(state, btn.dataset.unit); save(); if (r.ok) chestOpen(window, { gems: E.GEMS_PER_CHEST, sounds, onOpen: () => sounds.chest(), onDone: () => go('path') }); else go('path'); }
  else if (action === 'refill') { const r = E.refillHearts(state); if (r.ok) sounds.coin(); save(); go(view === 'shop' ? 'shop' : 'path'); }
});

root.addEventListener('change', ev => {
  if (ev.target.matches?.('[data-role="import-file"]')) importProgress(ev.target.files?.[0]);
});

root.addEventListener('input', ev => {
  if (session?.pressure) session.pressure.lastTouch = performance.now();
  if (!session || !ev.target.matches?.('[data-role="write-input"]')) return;
  session.ui.typed = ev.target.value;
  const counter = root.querySelector('[data-role="word-count"]');
  if (counter) counter.textContent = ev.target.value.split(/\s+/).filter(Boolean).length +
    ' de ' + currentExercise().writeCheck.minWords + ' palabras mínimas';
  const btn = root.querySelector('[data-action="check"]');
  if (!btn) return;
  const ready = !!ev.target.value.trim();
  btn.classList.toggle('is-wait', !ready);
  btn.textContent = ready ? 'Comprobar' : 'Escribe la respuesta';
});

root.addEventListener('keydown', ev => {
  if (!session) return;
  if (/^[1-4]$/.test(ev.key) && !ev.target.closest?.('input')) {
    const picks = [...root.querySelectorAll('[data-action="pick"], [data-action="pick-tf"]')];
    const hit = picks[Number(ev.key) - 1];
    if (hit) { ev.preventDefault(); hit.click(); return; }
  }
  if (ev.key === 'Enter' && !ev.target.closest?.('input,textarea,button')) { ev.preventDefault(); root.querySelector('.kl-feedback [data-action="next"]') ? doNext() : doCheck(); }
});

/** Calendario local opcional. No pide permisos ni transmite datos del alumno. */
function calendarReminder() {
  const input = root.querySelector('[data-role="reminder"]');
  if (!input.reportValidity()) return;
  const date = new Date();
  date.setDate(date.getDate() + 1);
  const start = E.dayKey(date).replaceAll('-', '') + 'T' + input.value.replace(':', '') + '00';
  const link = location.origin + location.pathname + '#reto';
  const stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//KELO//Lingo//ES', 'BEGIN:VEVENT',
    'UID:lingo-' + start + '@keloacademy.com', 'DTSTAMP:' + stamp, 'DTSTART:' + start,
    'DURATION:PT5M', 'SUMMARY:Tu reto de inglés en KeloLingo', 'URL:' + link, 'DESCRIPTION:' + link,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Practica inglés', 'TRIGGER:PT0S', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR', ''];
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/calendar' }));
  a.download = 'KeloLingo.ics'; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}

/** El cambio de fecha no debe desmontar una lección ni el resultado. */
function refreshVisibleDay() {
  if (document.hidden) return;
  E.refreshDay(state); E.regenHearts(state); save();
  if (!session && !['onboarding', 'result', 'conversation'].includes(view)) go(view);
}
document.addEventListener('visibilitychange', refreshVisibleDay);
setInterval(() => { if (state.xpDay !== E.dayKey()) refreshVisibleDay(); }, 30000);

const initial = String(location.hash || '').slice(1);
try {
  if (E.needsOnboarding(state)) startOnboarding();
  else if (/^city-[0-6]$/.test(initial)) enterCity(Number(initial.at(-1)));
  else if (initial === 'reto') {
    snapDay();
    const next = E.lessonStates(COURSE, state).find(l => l.isCurrent);
    if (E.dueReviews(state).length) startReview();
    else if (next) startLesson(next.lesson.id);
    else startMemory();
  }
  else go(['home', 'path', 'review', 'leagues', 'missions', 'shop', 'city'].includes(initial) ? initial : 'home');
  window.__kloBooted = true;
} catch (err) { window.__kloShowError?.(err); }
export { state };
