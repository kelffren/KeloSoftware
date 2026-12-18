// KeloLingo · main.mjs
// Arranque y control de KeloLingo COMPLETO (ruta destino: site/lingo/main.mjs).
// Sustituye al main.mjs anterior (que montaba la UI vieja de 2 tipos de reto):
// carga el estado v3 (con migración desde kelo-lingo-v2/v1), enruta entre
// pantallas, corre las sesiones de lección/repaso y delega todos los eventos.
// Regla KELO de lectura activa: al acertar, la respuesta correcta se lee en voz
// alta (archivo de la KELO Audio Library o TTS robusto) en ese mismo momento.

import { COURSE, ALL_EXERCISES, MEMORY_ROUNDS, checkAnswer, spokenAnswer } from './content.mjs';
import * as E from './engine.mjs';
import * as R from './render.mjs';
import { reactionFor, companionHTML, enhanceCompanions } from './companion.mjs';
import { speak, unlockAudio } from './audio.mjs';
import { createSounds } from './sounds.mjs';
import { confettiBurst, floatText, chestOpen, installPressSounds, starSounds, xpTicks } from './fx.mjs';
import { placementQuestions, placementResult } from './onboarding.mjs';
import { track as trackEvent } from './offer.mjs';
import { maybeChest, earnLessonGold } from './rpg-chest.mjs?v=rpg2'; // Cofre RPG (fase 1): aditivo, nunca bloquea la lección

const root = document.getElementById('app');
// Dentro de Academy (iframe ?embed=1) la barra de Lingo pasa arriba para no apilar dos docks inferiores.
try { if (new URLSearchParams(location.search).get('embed') === '1') document.documentElement.classList.add('kl-embedded'); } catch {}
const storage = (() => { try { const s = localStorage; s.getItem('x'); return s; } catch { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; } })();

let state = E.loadState(storage);
let persistent = E.saveState(storage, state);
const save = () => { persistent = E.saveState(storage, state) && persistent; };
const sounds = createSounds(window, { muted: () => state.muted === true });
installPressSounds(root, sounds);
let pendingUnlock = false; // tras completar una lección, el nodo nuevo se "desbloquea" con animación y sonido
const exerciseById = new Map(ALL_EXERCISES.map(e => [e.id, e]));
for (const round of MEMORY_ROUNDS) exerciseById.set(round.id, round);
const lessonById = new Map(COURSE.units.flatMap(u => u.lessons.map(l => [l.id, { lesson: l, unit: u }])));

const embedded = document.documentElement.classList.contains('kl-embedded');
const offerSeen = new Set();
const PQ = placementQuestions(COURSE);
let ob = null; // estado de la bienvenida: { step, goalMin, q, answers, placed, skipUnits }
let view = 'home';
let session = null; // { queue, index, lessonId|null, practice, review, xp, errors[], attempts, correctFirst, combo }

/* ——— Oleada 2 (Misión Maestra): modo tranquilo + dificultad que recupera ———
 * El shell de Academy guarda el ritmo del alumno en 'kelo-academy-modo'
 * (mismo origen). En «tranquilo»: sin pérdida de corazones y sin portón de
 * corazones — el XP, la maestría y el SRS registran EXACTAMENTE igual (no es
 * un modo fácil: es el mismo contenido sin presión). */
const modoTranquilo = () => { try { return localStorage.getItem('kelo-academy-modo') === 'tranquilo'; } catch { return false; } };

function show(html) {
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
  session = null; view = name;
  E.regenHearts(state); save();
  const now = new Date();
  if (name === 'home') show(R.homeHTML(state, COURSE, now, { persistent }));
  else if (name === 'path') show(R.pathHTML(state, COURSE, now));
  else if (name === 'review') show(R.reviewHTML(state, COURSE, now));
  else if (name === 'leagues') show(R.leaguesHTML(state, now));
  else if (name === 'missions') show(R.missionsHTML(state, now));
  else if (name === 'shop') show(R.shopHTML(state, now));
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
/* Sella el perfil en cuanto se llega a «¡Todo listo!»: si el alumno cierra ahí
   (la pantalla parece final), su meta y su nivel ya quedaron guardados y la
   bienvenida no se repite al volver. Antes solo se guardaba en el CTA final. */
function sellarOnboarding() {
  if (!ob || ob.sellado) return;
  ob.sellado = true;
  const skipUnits = ob.placed ? ob.skipUnits : 0;
  E.completeOnboarding(state, { goalMin: ob.goalMin, skipUnits, course: COURSE });
  save();
}
function finishOnboarding(skipped = false) {
  if (!ob) return;
  const skipUnits = ob.placed && !skipped ? ob.skipUnits : 0;
  const profile = ob.sellado && !skipped
    ? state.profile
    : E.completeOnboarding(state, { goalMin: ob.goalMin, skipUnits, course: COURSE });
  save();
  trackEvent('lingo_onboarding_done', { goal_min: profile.goalMin, placed_units: profile.placedUnits, skipped, placement: ob.placed && !skipped });
  ob = null; go(skipUnits > 0 ? 'path' : 'home');
}
function exportProgress() {
  const blob = new Blob([E.exportProgress(state)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = `kelolingo-progreso-${E.dayKey(new Date())}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  trackEvent('lingo_progress_export', {});
  const msg = root.querySelector('[data-role="io-msg"]'); if (msg) msg.textContent = 'Listo: se descargó tu archivo de progreso.';
}
async function importProgress(file) {
  const msg = () => root.querySelector('[data-role="io-msg"]');
  const say = t => { const m = msg(); if (m) m.textContent = t; };
  if (!file) return;
  let text = '';
  try { text = await file.text(); } catch { say('No se pudo leer el archivo.'); return; }
  const res = E.parseImport(text);
  if (!res.ok) { say(res.error === 'size' ? 'El archivo es demasiado grande.' : res.error === 'json' ? 'Ese archivo no es un JSON válido.' : 'Ese archivo no es un progreso de KeloLingo.'); return; }
  try { storage.setItem('kelolingo-v3-backup', JSON.stringify(state)); } catch {}
  state = res.state; save();
  trackEvent('lingo_progress_import', { xp: state.xp });
  go('home');
  say(`Progreso importado: ${state.xp} XP y ${Object.keys(state.lessonsDone).length} lecciones.`);
}

function startLesson(lessonId) {
  const found = lessonById.get(lessonId); if (!found) return;
  const { lesson, unit } = found;
  const practice = !!state.lessonsDone[lessonId];
  if (!practice && !modoTranquilo() && !E.canStartLesson(state)) { show(R.auroraHTML() + R.noHeartsHTML(state)); return; }
  session = {
    queue: lesson.exercises.map(e => e.id), index: 0, lessonId, unitId: unit.id,
    practice, review: false, xp: 0, gems: 0, errors: [], attempts: 0, correctFirst: 0, combo: 0,
    ui: {},
  };
  paintExercise();
  speakPrompt();
}

function startMemory() {
  if (!modoTranquilo() && !E.canStartLesson(state)) { show(R.auroraHTML() + R.noHeartsHTML(state)); return; }
  let resume = 0;
  try { resume = Number(sessionStorage.getItem('kelo.lingo.memory') || 0) || 0; } catch {}
  if (resume < 0 || resume >= MEMORY_ROUNDS.length) resume = 0;
  session = {
    queue: MEMORY_ROUNDS.map(round => round.id), index: resume, lessonId: null, unitId: null,
    practice: true, review: false, memory: true, xp: 0, gems: 0, errors: [], attempts: 0, correctFirst: 0, combo: 0, ui: {},
  };
  paintExercise();
  speakPrompt();
}
function startReview() {
  const ids = E.dueReviews(state).map(id => exerciseById.has(id) ? id : null).filter(Boolean).slice(0, 10);
  if (!ids.length) { go('review'); return; }
  session = { queue: ids, index: 0, lessonId: null, unitId: null, practice: true, review: true, xp: 0, gems: 0, errors: [], attempts: 0, correctFirst: 0, combo: 0, ui: {} };
  paintExercise();
  speakPrompt();
}

function currentExercise() { return exerciseById.get(session.queue[session.index]); }

function answerReady() {
  const ex = currentExercise(); if (!ex) return false;
  const ui = session.ui;
  if (ex.type === 'SELECT' || ex.type === 'ASSIST' || ex.type === 'LISTEN_SELECT' || ex.type === 'FILL' || ex.type === 'TRUE_FALSE') return ui.selected != null;
  if (ex.type === 'LISTEN_WRITE' || ex.type === 'TRANSLATE_WRITE') return !!(ui.typed || '').trim();
  if (ex.type === 'ORDER') return (ui.order || []).length === ex.tokens.length;
  if (ex.type === 'MATCH') return Object.keys(ui.matched || {}).length === ex.pairs.length;
  return false;
}
function paintExercise(feedback = null) {
  const ex = currentExercise();
  if (!feedback && ex) try{window.KeloArbolBus?.registrarVista(ex.say||ex.answer||(ex.pairs?ex.pairs.map(q=>q.en).join(' '):''),'KeloLingo')}catch(e){} // 🌳 verla la descubre
  const percent = session.queue.length ? (session.index / session.queue.length) * 100 : 0;
  const label = `${session.index + 1} de ${session.queue.length}`;
  const head = R.lessonHeadHTML(state, percent, label);
  const companion = companionHTML(reactionFor(session.index === 0 ? 'lessonStart' : 'thinking', ex.id), { size: 'sm' });
  const lesson = session.lessonId ? lessonById.get(session.lessonId).lesson : null;
  const tip = session.index === 0 && lesson?.tip ? `<p class="kl-tip">${R.esc(lesson.tip)}</p>` : '';
  /* Dificultad que recupera confianza: con el apoyo activo (2 fallos seguidos),
   * el ejercicio de opciones llega con UNA opción incorrecta ya descartada. */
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
  const checkBtn = feedback ? '' : `<div class="kl-lesson-foot"><button class="kl-btn kl-btn-primary kl-check${ready ? '' : ' is-wait'}" data-action="check">${ready ? 'Comprobar' : 'Elige una respuesta'}</button></div>`;
  show(`${R.auroraHTML()}<section class="kl-lesson${feedback ? (feedback.ok ? ' is-ok' : ' is-bad') : ''}">${head}${R.comboMeterHTML(session.combo)}<div class="kl-lesson-body">${companion}${tip}${apoyo}<div class="kl-challenge">${R.exerciseHTML(ex, session.ui)}</div></div>${feedback ? R.feedbackHTML(feedback, ex) : checkBtn}</section>`);
  if (feedback) root.querySelector('[data-action="next"]')?.focus({ preventScroll: true });
  else if (!feedback && (ex.type === 'LISTEN_SELECT' || ex.type === 'LISTEN_WRITE' || (session.apoyo && ex.say))) speakPrompt();
  if (session.memory) { try { sessionStorage.setItem('kelo.lingo.memory', String(session.index)); } catch {} }
}

function speakPrompt() {
  const ex = currentExercise(); if (!ex?.say) return;
  speak(window, ex.say, { lang: 'en-US', onUnavailable: showVoiceWarning }).catch(() => {});
}

let voiceWarned = false;
function showVoiceWarning() {
  if (voiceWarned) return; voiceWarned = true;
  const note = document.createElement('p');
  note.className = 'kl-voice-warning'; note.setAttribute('role', 'status');
  note.textContent = 'Este teléfono no dio voz para el audio. Revisa el volumen o prueba en otro navegador; los ejercicios escritos siguen funcionando.';
  root.prepend(note);
}

function doCheck() {
  const ex = currentExercise(); if (!ex) return;
  const ui = session.ui;
  let given, ready = true;
  if (ex.type === 'SELECT' || ex.type === 'ASSIST' || ex.type === 'LISTEN_SELECT' || ex.type === 'FILL') { given = ui.selected; if (given == null) ready = false; }
  else if (ex.type === 'TRUE_FALSE') { given = ui.selected; if (given == null) ready = false; }
  else if (ex.type === 'LISTEN_WRITE' || ex.type === 'TRANSLATE_WRITE') { given = root.querySelector('[data-role="write-input"]')?.value || ''; if (!given.trim()) ready = false; }
  else if (ex.type === 'ORDER') { given = ui.order || []; if (given.length !== ex.tokens.length) ready = false; }
  else if (ex.type === 'MATCH') { given = Object.keys(ui.matched || {}).sort((a, b) => a - b).map(i => ui.matched[i]); if (given.length !== ex.pairs.length) ready = false; }
  if (!ready) { root.querySelector('.kl-challenge')?.classList.add('is-need'); return; }

  const ok = checkAnswer(ex, given);
  try{window.KeloArbolBus?.(ok?window.KeloArbolBus.registrarAcierto(ex.say||ex.answer||(ex.pairs?ex.pairs.map(q=>q.en).join(' '):''),'KeloLingo'):window.KeloArbolBus.registrarFallo(ex.say||ex.answer||'','KeloLingo'))}catch(e){} // 🌳
  session.attempts += 1;
  const firstTry = !(session.failedIds ??= new Set()).has(ex.id);
  /* Modo tranquilo: el motor registra igual (XP, errores, SRS), pero los
   * corazones se restauran — aprender despacio no cuesta corazones. */
  const tranquilo = modoTranquilo();
  const corazonesAntes = state.hearts, corazonesAtAntes = state.heartsAt;
  const result = E.recordAnswer(state, { ...ex, lessonId: session.lessonId }, ok, { practice: session.practice, now: new Date() });
  if (tranquilo && result.heartLost) { state.hearts = corazonesAntes; state.heartsAt = corazonesAtAntes; result.heartLost = false; }
  session.xp += result.xpGained;
  if (ok) {
    session.failStreak = 0;
    session.combo += 1;
    if (firstTry) session.correctFirst += 1;
    sounds.correct(session.combo - 1); // sube un semitono con cada acierto seguido
    if (session.combo >= 3) setTimeout(() => sounds.streak(), 260);
    try { navigator.vibrate?.(10); } catch {}
    // Lectura activa: la respuesta correcta se escucha en el momento del acierto.
    const said = spokenAnswer(ex);
    if (said) speak(window, said, { lang: 'en-US' }).catch(() => {});
  } else {
    session.combo = 0; (session.failedIds ??= new Set()).add(ex.id);
    if (result.heartLost) sounds.heartLost(); else sounds.wrong();
    try { navigator.vibrate?.([12, 36, 12]); } catch {}
    if (!session.errors.find(e => e.id === ex.id)) session.errors.push(ex);
    /* Dificultad que recupera confianza (diseño 30 min, reglas 2 y 3):
     * - 2 fallos seguidos → se activa el apoyo para el resto de la sesión.
     * - 3 fallos en el mismo ejercicio → se aparca con cariño: no vuelve más
     *   en esta sesión; el SRS ya lo reprogramó a corto plazo (+1 día). */
    session.failStreak = (session.failStreak || 0) + 1;
    if (session.failStreak >= 2) session.apoyo = true;
    const fallosEste = ((session.failCount ??= {})[ex.id] = (session.failCount[ex.id] || 0) + 1);
    if (!session.practice) {
      if (fallosEste >= 3) { (session.parked ??= []).push(ex.id); }
      else {
        // El ejercicio fallado vuelve al final de la cola de esta sesión (mini-repaso inmediato).
        session.queue.push(ex.id);
      }
    }
  }
  save();
  ui.reveal = true;
  const fb = { ok, combo: session.combo };
  paintExercise(fb);
  if (ok) floatText(window, root.querySelector('.kl-feedback'), '+' + result.xpGained + ' XP');
  // Corazón perdido (v4): el primer corazón vacío se encoge/roto en CSS.
  if (!ok && result.heartLost) root.querySelector('.kl-hearts .kl-heart.is-empty')?.classList.add('is-lost');
  // Rellena la respuesta correcta visible en el pie cuando falló.
  if (!ok) {
    const slot = root.querySelector('.kl-correct-answer');
    if (slot) slot.textContent = ex.type === 'MATCH' ? ex.pairs.map(p => `${p.en} = ${p.es}`).join(' · ')
      : ex.type === 'TRUE_FALSE' ? (ex.answer ? 'Verdadero' : 'Falso')
      : (ex.options?.find(o => o.correct)?.text || ex.answer || '');
  }
}

let chestBusy = false;
function doNext() {
  if (chestBusy || !session) return;
  chestBusy = true;
  // Cofre RPG aleatorio entre ejercicios: el servidor decide si aparece.
  maybeChest(() => {
    chestBusy = false;
    if (!session) return;
    session.index += 1; session.ui = {};
    if (session.index >= session.queue.length) { finishSession(); return; }
    if (!session.practice && !modoTranquilo() && state.hearts <= 0 && session.index < session.queue.length) { finishSession(true); return; }
    paintExercise();
  });
}

function finishSession(outOfHearts = false) {
  const s = session; session = null;
  /* Marca para la sugerencia del shell: una última sesión con 3+ errores
   * sugiere (nunca impone) el modo tranquilo la próxima vez. */
  try { if (s.errors.length >= 3) localStorage.setItem('kelo-lingo-ultima-con-fallos', '1'); else localStorage.removeItem('kelo-lingo-ultima-con-fallos'); } catch {}
  if (s.memory) { try { sessionStorage.removeItem('kelo.lingo.memory'); } catch {} }
  if (outOfHearts && !E.sessionOutcome({ outOfHearts, errors: s.errors.length }).complete) {
    // Sin corazones: la lección NO se completa. Lo ganado por ejercicio ya quedó guardado.
    sounds.heartLost();
    save();
    show(R.auroraHTML() + R.noHeartsHTML(state));
    return;
  }
  if (s.errors.length === 0) sounds.levelUp(); else sounds.finish();
  let unitJustCompleted = false, gems = s.gems;
  if (s.lessonId && !s.review) {
    const { lesson, unit } = lessonById.get(s.lessonId);
    const wasComplete = E.unitComplete(COURSE, unit, state);
    const perfect = s.errors.length === 0;
    const res = E.completeLesson(state, lesson, { perfect, practice: s.practice, now: new Date() });
    gems += res.gemsGained;
    earnLessonGold(s.lessonId); // oro RPG por estudiar (tope diario en servidor)
    try{window.KeloArbolBus?.desbloquear(lesson.words.map(w=>w.en),'KeloLingo','lección completada')}catch(e){} // 🌳 +10 a cada palabra de la lección
    unitJustCompleted = !wasComplete && E.unitComplete(COURSE, unit, state);
    if (!s.practice) pendingUnlock = true;
    save();
  }
  if (s.review) { E.dailyMissions(state); save(); }
  const total = s.queue.length ? Math.max(1, new Set(s.queue).size) : 1;
  const accuracy = Math.round(100 * s.correctFirst / total);
  show(R.resultHTML(state, {
    lessonId: s.lessonId || (s.memory ? 'memory' : 'review'), practice: s.practice, memory: !!s.memory, xp: s.xp, gems,
    accuracy, errors: s.errors, perfect: s.errors.length === 0, unitJustCompleted,
  }, new Date()));
  if (unitJustCompleted) sounds.levelUp();
  if (s.parked?.length) {
    const p = document.createElement('p'); p.className = 'kl-tip';
    p.textContent = '🌙 ' + s.parked.length + ' palabra(s) quedaron aparcadas para mañana con calma: ya están en tu repaso. Sin castigo.';
    root.append(p);
  }
  // El confeti ya cae solo por CSS; aquí solo falta el count-up de números.
  animateCounts();
  confettiBurst(window, { count: s.errors.length === 0 ? 72 : 40 });
  starSounds(root, sounds); xpTicks(sounds, 5);
}

// ---------------------------------------------------------------------------
// Delegación de eventos
// ---------------------------------------------------------------------------

root.addEventListener('click', ev => {
  unlockAudio(window);
  const offer = ev.target.closest('a[data-offer]');
  if (offer) { trackEvent('lingo_offer_click', { placement: offer.dataset.offer, embedded }); return; }
  const btn = ev.target.closest('[data-action]'); if (!btn || btn.disabled) return;
  const action = btn.dataset.action;
  if (action.startsWith('ob-') && ob) {
    if (action === 'ob-next') { ob.step = ob.step === 'welcome' ? 'goal' : 'placeAsk'; }
    else if (action === 'ob-goal') { ob.goalMin = Number(btn.dataset.min); }
    else if (action === 'ob-place-start') { ob.placed = true; ob.step = 'place'; ob.q = 0; ob.answers = []; }
    else if (action === 'ob-place-zero') { ob.placed = false; ob.skipUnits = 0; ob.step = 'result'; sellarOnboarding(); }
    else if (action === 'ob-pick') {
      ob.answers.push(checkAnswer(PQ[ob.q].exercise, Number(btn.dataset.index)));
      ob.q += 1;
      if (ob.q >= PQ.length) { ob.skipUnits = placementResult(ob.answers, PQ).skipUnits; ob.step = 'result'; sellarOnboarding(); }
    }
    else if (action === 'ob-skip') { sounds.clickNav(); finishOnboarding(true); return; }
    else if (action === 'ob-finish') { sounds.levelUp(); finishOnboarding(false); return; }
    sounds.select(); show(R.onboardingHTML(ob, PQ)); return;
  }
  if (action === 'export-progress') { exportProgress(); return; }
  if (action === 'import-progress') { root.querySelector('[data-role="import-file"]')?.click(); return; }
  if (action === 'go') { sounds.clickNav(); go(btn.dataset.view); }
  else if (action === 'start-lesson') { sounds.select(); startLesson(btn.dataset.lesson); }
  else if (action === 'start-review') { sounds.select(); startReview(); }
  else if (action === 'start-memory') { sounds.select(); startMemory(); }
  else if (action === 'exit-lesson') {
    if (session && session.index > 0 && btn.dataset.sure !== '1') { btn.dataset.sure = '1'; btn.setAttribute('aria-label', 'Salir de verdad'); btn.textContent = '?'; return; }
    const back = session?.memory ? 'home' : 'path';
    session = null; sounds.clickNav(); go(back);
  }
  else if (action === 'listen') { sounds.tap(); speakPrompt(); }
  else if (action === 'check') doCheck();
  else if (action === 'next') { sounds.tap(); doNext(); }
  else if (action === 'pick') { sounds.select(); session.ui.selected = Number(btn.dataset.index); session.ui.reveal = false; paintExercise(); }
  else if (action === 'pick-tf') { sounds.select(); session.ui.selected = btn.dataset.value === 'true'; paintExercise(); }
  else if (action === 'pick-token') { sounds.tokenPlace(); (session.ui.order ??= []).push(Number(btn.dataset.token)); paintExercise(); }
  else if (action === 'unpick-token') { sounds.tokenRemove(); session.ui.order = (session.ui.order || []).filter(i => i !== Number(btn.dataset.token)); paintExercise(); }
  else if (action === 'match-left') { sounds.select(); session.ui.matchSel = Number(btn.dataset.index); paintExercise(); }
  else if (action === 'match-right') {
    if (session.ui.matchSel == null) return;
    const ex = currentExercise(); const left = session.ui.matchSel;
    if (ex.pairs[left].es === btn.dataset.value) { (session.ui.matched ??= {})[left] = btn.dataset.value; sounds.matchOk(); }
    else { sounds.wrong(); }
    session.ui.matchSel = null; paintExercise();
  }
  else if (action === 'claim-mission') { const r = E.claimMission(state, btn.dataset.mission); if (r.ok) sounds.gem(); save(); go('missions'); }
  else if (action === 'claim-chest') { const r = E.claimChest(state, btn.dataset.unit); save(); if (r.ok) chestOpen(window, { gems: E.GEMS_PER_CHEST, sounds, onOpen: () => sounds.chest(), onDone: () => go('path') }); else go('path'); }
  else if (action === 'refill') { const r = E.refillHearts(state); if (r.ok) sounds.gem(); save(); go(view === 'shop' ? 'shop' : 'path'); }
});

root.addEventListener('change', ev => {
  if (ev.target.matches?.('[data-role="import-file"]')) importProgress(ev.target.files?.[0]);
});

root.addEventListener('input', ev => {
  if (!session || !ev.target.matches?.('[data-role="write-input"]')) return;
  session.ui.typed = ev.target.value;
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
  if (ev.key === 'Enter' && !ev.target.closest?.('input')) { ev.preventDefault(); root.querySelector('.kl-feedback [data-action="next"]') ? doNext() : doCheck(); }
});

// Reloj suave: regenera corazones al volver a la app.
document.addEventListener('visibilitychange', () => { if (!document.hidden && !session && view !== 'onboarding') go(view); });

const initial = String(location.hash || '').slice(1);
try {
  if (E.needsOnboarding(state)) startOnboarding();
  else go(['home', 'path', 'review', 'leagues', 'missions', 'shop'].includes(initial) ? initial : 'home');
  window.__kloBooted = true;
} catch (err) { window.__kloShowError?.(err); }
export { state };
