// «Inglés para Ganar Más» — REPRODUCTOR DE UN DÍA DE LA RUTA 30 (DOM).
// Qué hace: convierte un día de ganar-mas-days.mjs en una experiencia jugable de principio a fin, sin tramos muertos:
//   ORDEN PEDAGÓGICO (corrección del fundador 2026-12-10: explicar primero, preguntar después):
//   1 GANCHO+POR QUÉ → 2 FRASES completas con audio → 3 DECONSTRUCCIÓN por bloques tocables de las 5
//   frases (significado, sonido, por qué) → 4 ESTRUCTURA MADRE con huecos y ejemplos → 5 COMPRENSIÓN
//   SUAVE sin reloj → 6 HABLA guiada → 7 PRÁCTICA CON ANDAMIO (hueco + ordenar/oído) → 8 DECIDE contra
//   el reloj → 9 EXAMEN sin apuntes. Ninguna pregunta usa palabras no explicadas antes (auditor en
//   ganar-mas-explica.mjs, verificado en tests/ganar-mas-explica.test.mjs).
//   HABLA (repetición en voz alta
//   OBLIGATORIA: grabación 100% local en el dispositivo, puntaje aproximado 0–100 afinado v2 — umbral 50 y,
//   a los 2 fallos CON VOZ detectada en la misma frase, pase con ayuda: la frase queda en repaso SRS
//   prioritario. La voz se mide EN VIVO durante la grabación (iOS Safari no da transcripción ni decodifica
//   siempre el blob: la v1 caía a «silencio» por defecto y no dejaba pasar a nadie) →
//   5 EXAMEN (recuperación sin apuntes) → 6 RESULTADO (XP con conteo animado, celebración sobria y tarjetas SRS).
// Modo 'review': repaso SRS de un día ya hecho (escuchar su frase clave + repetirla en voz alta) que marca la
// tarjeta como repasada. Entradas: (box, {day, storage, mode, onExit, onDone}). Salida: función dispose() que
// limpia temporizadores, reconocimiento de voz y micrófono. La voz NUNCA se sube: la grabación vive en un
// ObjectURL local y las métricas se calculan con WebAudio en el propio equipo.
// Los clips del curso comparten reproductor con Paso 2 y con el narrador.
import { wordTurns, exampleTurns, voiceTurns } from './ganar-mas-turnos.mjs?v=pulso1';
import { courseVoice, stopCourseVoice, prepareMic, warmEffects, setEffects, sfx, wireCourseButtons } from './ganar-mas-audio.mjs?v=habito-1';
import { el, button as btn, icon, celebrate, countUp, questCard } from './ui.mjs';
import { DAYS, VOICE_PASS, VOICE_ATTEMPTS_TO_PASS, shouldKnow, voiceScore, voiceAttemptOutcome, adaptiveSeconds, nextPace, srsCardsFor, readPlan, writePlan, recordRouteActivity, readActivity, routeStreak, dueCards, personalizeDay, examQuestions } from './ganar-mas-days.mjs?v=escena-premium-1';
import { replicas } from './ganar-mas-dialogo.mjs';
import { pistaDia, pistaDecision, pistaExamen } from './ganar-mas-pistas.mjs';
import { DAY_TEACH, explainPhrase } from './ganar-mas-explica.mjs?v=escena-premium-1';
import { EPISODES, THEMES, STEP_SCENE, KELFFREN, SCRIPT, LOCATIONS, shortWho, actOf, characterArt, protagonistArt, setArt, speakerFor } from './ganar-mas-cine.mjs?v=escena-premium-2';
import { createKelffrenScene } from '../assets/kelffren-escena/scene-player.mjs';
import { createNarrator, narratorControls } from './ganar-mas-voz.mjs?v=cine-w1-1';
import { createSceneStage, createTalkingPuppet, WEEK1_SCENES } from './ganar-mas-cine-w1.mjs?v=cine-w1-2';
import { installGanarMasVivo } from './ganar-mas-vivo.mjs?v=vivo-1';
import { hapticFromLegacy } from './kelo-haptics.mjs';
import { celebrateAcademy } from './kelo-celebrate.mjs';
import { mountRevolucion } from './ganar-mas-revolucion.mjs?v=revolucion-4';
import { readOficio, oficioExtraForDay, oficioById } from './ganar-mas-oficios.mjs';
import { getDia, getUnidadDeDia } from './ganar-mas-contenido.mjs?v=contenido-1';
import { storyForDay } from './ganar-mas-historia.mjs';
import { renderWordFeedback, recordPronunciation, speakSlow } from './ganar-mas-pronuncia.mjs';
import { renderReminderControl, scheduleLocalReminder } from './ganar-mas-recordatorio.mjs';
import { sendPushHeartbeat } from './ganar-mas-push.mjs?v=push-2';
import { renderClosingRetention, activeXpBoost, computeStreakStatus } from './ganar-mas-retencion.mjs?v=habito-1';
import { renderRoutineAnchor, readHabit, recordSpokenPhrase } from './ganar-mas-habito.mjs?v=habito-3';
import { renderTodayLearned } from './ganar-mas-significado.mjs?v=significado-1';
import { computeQuestionSeconds, comboMultiplier, mountQuestionTimer, triggerFailImpact, createMissedQueue, renderSaveScoreStep, renderLightningRound } from './ganar-mas-presion.mjs?v=presion-1';
const GML_CAST_ES = Object.freeze({ 1: 'Disculpe, ¿podría ayudarme a encontrar un regalo?', 3: '¿Cuánto cuesta esta caja de regalo, por favor?', 7: '' });

/** Baraja índices (Fisher-Yates): la respuesta correcta nunca vive en una posición predecible. */
function shuffledIdx(len) {
  const a = [...Array(len).keys()];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

const reduced = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/* ——— BANDERA REVOLUCIÓN (fundador 2026-12-27) ———
 * La lección-cine (ganar-mas-revolucion.mjs) SOLO se activa con bandera; sin ella el
 * reproductor es EXACTAMENTE el clásico PRO de siempre (cero cambios en esa ruta).
 * Encender: abrir la academia con ?gm=revolucion (queda guardado en localStorage
 * 'kelo-gm-revolucion'='1' y la navegación interna lo conserva) o poner la clave a
 * mano. Apagar: ?gm=clasico (guarda '0') o borrar la clave. Para convertir la
 * Revolución en la experiencia por defecto basta poner REVOLUCION_DEFAULT = true. */
const REVOLUCION_DEFAULT = false;
const REVOLUCION_KEY = 'kelo-gm-revolucion';
try { // la query se lee UNA vez al cargar el módulo y se persiste para la sesión interna
  const gm = new URLSearchParams(globalThis.location?.search || '').get('gm');
  if (gm === 'revolucion') globalThis.localStorage?.setItem(REVOLUCION_KEY, '1');
  else if (gm === 'clasico') globalThis.localStorage?.setItem(REVOLUCION_KEY, '0');
} catch {}
function revolucionOn(storage) {
  try {
    const v = storage?.getItem?.(REVOLUCION_KEY) ?? globalThis.localStorage?.getItem(REVOLUCION_KEY);
    if (v === '1') return true;
    if (v === '0') return false;
  } catch {}
  return REVOLUCION_DEFAULT;
}

export function speakPhrase(text, rate = 1, automatic = false, speaker) {
  return courseVoice(text, { rate, automatic, speaker });
}

/* Lección de juego: la narración de Kelffren se reparte en burbujas de chat, una por frase, que aparecen una por una. */
const gmlNarratorControls = new WeakMap();

/* Mantiene 🔊/↻ dentro de la última burbuja visible, aunque el narrador vuelva a pintar el texto. */
function gmlPlaceControls(bubble) {
  const controls = gmlNarratorControls.get(bubble);
  if (!controls) return;
  if (controls.isConnected && !bubble.contains(controls)) return;
  const items = [...bubble.children].filter(n => n.classList.contains('gml-chat-bubble'));
  if (!items.length) {
    if (controls.parentElement !== bubble) bubble.append(controls);
    return;
  }
  const visible = items.filter(n => getComputedStyle(n).display !== 'none');
  const last = visible[visible.length - 1] || items[items.length - 1];
  if (controls.parentElement !== last) {
    last.append(controls);
    bubble.dataset.gmlSplit = bubble.textContent;
  }
}

function gmlSplitBubbles(bubble) {
  if (!bubble) return;
  if (bubble.dataset.gmlSplit === bubble.textContent) { gmlPlaceControls(bubble); return; }
  const controls = bubble.querySelector('.gm-narrator-controls') || gmlNarratorControls.get(bubble);
  const clip = bubble.cloneNode(true);
  clip.querySelectorAll('.gm-narrator-controls').forEach(n => n.remove());
  const text = clip.textContent.replace(/\s+/g, ' ').trim();
  bubble.dataset.gmlSplit = bubble.textContent;
  if (!text) { gmlPlaceControls(bubble); return; }
  const parts = (text.match(/[^.!?…]+[.!?…]*/g) || [text]).reduce((acc, t) => {
    if (acc.length && /(^|\s)(Mrs|Mr|Ms|Dr|Sr|Sra)\.$/.test(acc[acc.length - 1].trim())) acc[acc.length - 1] += t;
    else acc.push(t);
    return acc;
  }, []).filter(t => !/^\s*Soy Kelffren: te explico todo antes de preguntarte nada\.?\s*$/.test(t));
  const frag = document.createDocumentFragment();
  parts.map(t => t.trim()).filter(Boolean).forEach((t, i) => {
    const b = document.createElement('span');
    b.className = 'gml-chat-bubble';
    b.style.setProperty('--gml-i', String(i));
    const content = document.createElement('span');
    content.className = 'gml-chat-text';
    content.textContent = t;
    b.append(content);
    frag.append(b);
  });
  bubble.replaceChildren(frag);
  if (gmlNarratorControls.has(bubble)) gmlPlaceControls(bubble);
  else if (controls) bubble.append(controls);
  bubble.dataset.gmlSplit = bubble.textContent;
}

/* Lección de juego: las palabras de la clienta se iluminan mientras suena su voz. */
function gmlHighlightWords(line, done) {
  const words = line ? [...line.querySelectorAll('.gml-w')] : [];
  const clear = () => words.forEach(w => w.classList.remove('is-lit', 'is-said'));
  if (!words.length) return done;
  clear();
  let i = 0, timer = 0, stopped = false;
  const audio = () => [...document.querySelectorAll('audio')].find(a => !a.paused && !a.ended);
  const step = () => {
    if (stopped) return;
    words.forEach((w, k) => { w.classList.toggle('is-said', k < i); w.classList.toggle('is-lit', k === i); });
    i += 1;
    if (i < words.length) {
      const a = audio();
      const left = a && a.duration && isFinite(a.duration) ? Math.max(120, ((a.duration - a.currentTime) * 1000) / (words.length - i + 1)) : 330;
      timer = setTimeout(step, a ? left : 330);
    }
  };
  timer = setTimeout(step, 180);
  Promise.resolve(done).finally(() => { stopped = true; clearTimeout(timer); words.forEach(w => { w.classList.remove('is-lit'); w.classList.add('is-said'); }); setTimeout(clear, 900); });
  return done;
}

export function mountDayPlayer(box, { day, storage, mode = 'day', onExit, onDone, onNext, onReview }) {
  warmEffects();
  const rawD = typeof day === 'number' ? DAYS[day - 1] : day;
  const plan = readPlan(storage);
  const d = personalizeDay(rawD, plan.profile);
  try{(d.words||[]).forEach(w=>window.KeloArbolBus?.registrarVista(w,'Curso'))}catch(e){} // 🌳 abrir el día descubre sus palabras
  const isReview = mode === 'review';
  /* REVOLUCIÓN (fundador 2026-12-27, «dale ejecuta» tras aprobar la muestra): la lección
   * de un día se vive como cine vertical a pantalla completa (profesor → situación →
   * elige → sigue) en ganar-mas-revolucion.mjs — SOLO con la bandera encendida
   * (?gm=revolucion / localStorage kelo-gm-revolucion='1'; ver REVOLUCION_DEFAULT).
   * Sin bandera, y siempre en el repaso SRS (mode 'review'), corre el flujo clásico
   * de pasos sin tocar. La finalización del día en el flujo nuevo escribe el plan
   * con los mismos helpers y la misma clave de siempre: nadie pierde progreso. El
   * dispose devuelto es el del módulo nuevo (para voz, temporizadores y capa VIVO). */
  if (!isReview && revolucionOn(storage)) return mountRevolucion(box, { day: d, storage, onExit, onDone, onNext });
  /* Reanudar donde ibas (ciclo 11): clave separada, nunca toca PLAN_KEY ni el progreso.
   * Salir a mitad y volver ya no reinicia la lección; se limpia al completar el día. */
  const RESUME_KEY = 'kelo-ganar-mas-resume-v1';
  const readResume = () => { try { const v = JSON.parse(storage.getItem(RESUME_KEY) || 'null'); return v && v.day === d.n && Number.isInteger(v.step) && v.step > 0 && v.step < 10 ? v.step : 0; } catch { return 0; } };
  const readResumeQi = () => { try { const v = JSON.parse(storage.getItem(RESUME_KEY) || 'null'); return v && v.day === d.n && Number.isInteger(v.qi) && v.qi > 0 ? v.qi : 0; } catch { return 0; } };
  /* ciclo 24: qi viaja en la reanudación; la pregunta del examen sobrevive a salir/recargar */
  const writeResume = (step, part = 0) => {
    if (isReview || plan.days[d.n]?.done) return;
    try {
      if (step > 0 && step < 10) storage.setItem(RESUME_KEY, JSON.stringify({ day: d.n, step, qi: examQi, part }));
    } catch {}
  };
  function resumeAt(step) {
    let part = 0;
    try {
      const saved = JSON.parse(storage.getItem(RESUME_KEY));
      if (saved?.day === d.n && saved.step === step && Number.isInteger(saved.part) && saved.part > 0) part = saved.part;
    } catch {}
    const resumeFns = [null, stepListen, () => stepDeconstruct(Math.min(part, d.phrases.length - 1)), stepStructure,
      () => stepSoft(Math.min(part, 2)), stepVoice, stepGap, stepDecide, stepExam, stepRoleplay];
    narrator.unlock(); startAmbience(); react('saluda'); buzz(12);
    resumeFns[step]();
  }
  const timers = new Set();
  const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); return t; };
  let stream = null, recorder = null, recog = null, disposed = false, kfScene = null, narrator = null, kfPuppet = null, scenePuppet = null, activeSceneStage = null;
  const stopMedia = () => {
    try { recog?.stop(); } catch {} recog = null;
    try { if (recorder && recorder.state !== 'inactive') recorder.stop(); } catch {} recorder = null;
    stream?.getTracks?.().forEach(t => t.stop()); stream = null;
  };
  let vivoDispose = null;
  let proObserver = null; // PRO v2: observador de la barra de acción fija (se desconecta al salir)
  let onKeyDown = null;
  const dispose = () => { disposed = true; stopCourseVoice(); timers.forEach(clearTimeout); timers.forEach(clearInterval); stopMedia(); stopAmbience(); try { if (onKeyDown) document.removeEventListener('keydown', onKeyDown); } catch {} try { proObserver?.disconnect(); } catch {} try { vivoDispose?.(); } catch {} try { narrator?.destroy(); } catch {} try { kfScene?.destroy(); } catch {} try { kfPuppet?.destroy(); } catch {} try { scenePuppet?.destroy(); } catch {} try { activeSceneStage?.destroy(); } catch {} try { speechSynthesis?.cancel(); } catch {} };
  const every = (fn, ms) => { const t = setInterval(fn, ms); timers.add(t); return t; };

  const root = el('div', undefined, 'gm30-player');
  wireCourseButtons(root);
  vivoDispose = installGanarMasVivo(root); // capa VIVO: tick háptico en cada toque de la lección (iPhone/Android)
  /* Presentación (UI profesional): los botones de audio muestran estado cargando mientras suena la frase. */
  root.addEventListener('click', e => {
    const b = e.target.closest?.('.gm30-listen,.gm30-slow');
    if (!b || b.disabled) return;
    narrator?.cancel();
    b.classList.add('is-loading'); b.setAttribute('aria-busy', 'true');
    later(() => { b.classList.remove('is-loading'); b.removeAttribute('aria-busy'); }, 1100);
  });
  root.setAttribute('role', 'region');
  root.setAttribute('aria-label', (isReview ? 'Repaso del día ' : 'Día ') + d.n + ': ' + d.title);
  box.append(root);

  /* PRO v2 (fundador 2026-12-27): UNA sola cabecera fina dentro de la lección —
   * ← volver · UNA barra de progreso que se llena · ♪ sonido. La fila de pastillas
   * de pasos y la fila de logo desaparecen; «Día · Paso X de Y · reloj · XP» baja a
   * una línea de contexto pequeña y muda bajo la cabecera (gm-pro-caption). */
  const head = el('header', undefined, 'gm30-head gm-pro-head');
  const backB = btn(undefined, () => { dispose(); onExit?.(); }, 'gm30-back');
  backB.append(icon('previous', 16), el('span', 'Ruta'));
  const dayChip = el('span', 'Día ' + d.n + ' de 30', 'gm30-chip');
  const clock = el('span', '00:00', 'gm30-clock'); clock.setAttribute('aria-label', 'Tiempo de la sesión');
  const xpChip = el('span', (plan.xp || 0) + ' XP', 'gm30-chip gm30-xp');
  const soundBtn = btn(undefined, () => toggleSound(), 'gm30-sound');
  soundBtn.append(el('span', '♪'));
  soundBtn.setAttribute('aria-label', 'Ambiente y efectos de la escena');
  /* mejora 4/50 enganche: «solo unos minutos» con barra dorada que se llena en vivo con tu avance */
  const liveBar = el('div', undefined, 'gm-livebar'); liveBar.setAttribute('role', 'progressbar');
  liveBar.setAttribute('aria-label', 'Tu avance en la lección de hoy');
  const liveFill = el('span', undefined, 'gm-livebar-fill');
  const liveLabel = el('span', 'Solo unos minutos y sales hablando', 'gm-livebar-label');
  /* mejora 12/50 enganche: Kelffren avanza sobre la barra de progreso, paso a paso contigo */
  const liveKf = el('img', undefined, 'gm-livebar-kf'); liveKf.src = KELFFREN.saludo; liveKf.alt = ''; liveKf.setAttribute('aria-hidden', 'true');
  liveBar.append(liveFill, liveKf);
  /* mejora 11/50 enganche: combo de aciertos seguidos con multiplicador XP visible en la cabecera */
  const comboChip = el('div', '', 'gm-combo'); comboChip.hidden = true; comboChip.setAttribute('aria-live', 'polite');
  head.append(backB, liveBar, comboChip, soundBtn);
  const streakChip = el('span', '', 'gm30-chip gml-streak');
  try { const sk = routeStreak(storage); streakChip.textContent = '🔥 ' + sk; streakChip.setAttribute('aria-label', 'Racha: ' + sk + (sk === 1 ? ' día' : ' días')); } catch { streakChip.hidden = true; }
  const proCaption = el('div', undefined, 'gm-pro-caption');
  proCaption.append(liveLabel, dayChip, streakChip, clock, xpChip);
  root.append(head, proCaption);
  root.classList.add('gml-game');
  /* mejora 49/50 enganche: vibración corta al acertar y al completar, donde el teléfono lo permita;
   * el pulso dorado se ve igual en teléfonos sin vibración (nada se promete que no exista) */
  const buzzChip = el('div', '✦ Pulso de acierto', 'gm-buzz'); buzzChip.hidden = true;
  buzzChip.setAttribute('aria-hidden', 'true'); root.append(buzzChip);
  function pulseFx(kind) { buzz(kind === 'completa' ? [20, 50, 20] : 18);
    buzzChip.textContent = kind === 'completa' ? '✦✦ Episodio ganado' : '✦ Pulso de acierto';
    buzzChip.hidden = false; buzzChip.classList.remove('gm-buzz-pop'); void buzzChip.offsetWidth;
    buzzChip.classList.add('gm-buzz-pop'); later(() => { buzzChip.hidden = true; }, 950); }
  /* ——— ESCENARIO ENVOLVENTE (orden del fundador: «¿y dónde está lo cinematográfico?») ———
   * Un solo escenario persistente para todo el episodio: la localización del día a pantalla
   * completa dentro del reproductor, barras de cine, Kelffren VIVO en su ventana de mentor
   * (escena fondo-fijo aprobada, idle/saluda/piensa/celebra sin que el fondo cambie), el otro
   * personaje y tú como figuras en el encuadre, subtítulos EN/ES sobre la imagen y cámara que
   * corta según quién habla. La tarjeta de cada paso vive debajo; la película nunca se apaga. */
  const ep0 = EPISODES[d.n], theme0 = THEMES[ep0.theme], loc0 = LOCATIONS[ep0.theme];
  const stage = el('div', undefined, 'gm-stage gm-env--' + ep0.theme);
  stage.dataset.camera = 'open'; stage.dataset.speaker = 'none';
  stage.setAttribute('aria-label', 'Escena del episodio: ' + loc0.label);
  /* Encuadre y banda de mentor SEPARADOS (corrección visual del fundador, captura Ep.1):
   * la burbuja de Kelffren nunca tapa la escena, el slugline ni los subtítulos porque vive
   * en su banda propia bajo el encuadre, con Kelffren integrado a la izquierda como mentor
   * en primer plano — no una caja flotante sobre la película. */
  const frame = el('div', undefined, 'gm-frame');
  const stageBg = el('div', undefined, 'gm-stage-bg'); stageBg.setAttribute('aria-hidden', 'true');
  stageBg.style.background = theme0.glow + ',' + theme0.sky;
  const stageSet = el('div', undefined, 'gm-stage-set'); stageSet.innerHTML = setArt(ep0.theme);
  const stageGrain = el('div', undefined, 'gm-stage-grain');
  stageBg.append(stageSet, stageGrain);
  if(ep0.theme==='tienda'){
    const shop=el('img',undefined,'gm-shop-art');
    shop.alt='';
    shop.onload=()=>stageSet.replaceChildren(shop);
    shop.src='./assets/ganar-mas-espacio/tienda-regalos.webp';
  }
  /* Personajes de verdad: retrato SVG cuidado + nombre COMPLETO (nunca truncado). */
  const charFig = el('figure', undefined, 'gm-fig gm-fig--char');
  const charArt = el('span', undefined, 'gm-fig-art'); charArt.innerHTML = characterArt(ep0.who);
  charFig.append(charArt, el('figcaption', shortWho(ep0.who).toUpperCase(), 'gm-fig-name'));
  const youFig = el('figure', undefined, 'gm-fig gm-fig--you');
  const youArt = el('span', undefined, 'gm-fig-art'); youArt.innerHTML = protagonistArt();
  if(ep0.theme==='tienda' && ep0.who.includes('Johnson')){
    for(const slot of [charArt,youArt]){
      const portrait=el('img');portrait.alt='';
      portrait.onload=()=>{
        slot.classList.add('gm-portrait');
        slot.replaceChildren(portrait);
      };
      portrait.src='./assets/ganar-mas-espacio/reparto-tienda.webp';
    }
  }
  const profLabel = (plan.profile?.name || '').trim();
  youFig.append(youArt, el('figcaption', profLabel ? profLabel.toUpperCase() + ' · TÚ' : 'TÚ · PROTAGONISTA', 'gm-fig-name'));
  /* WOW 14/100 escena viva: tu avatar con tu inicial y tu nombre editable tocando el lápiz */
  const youName = youFig.querySelector('.gm-fig-name');
  const youAvatar = el('span', (profLabel || 'T').slice(0, 1).toUpperCase(), 'gm-you-avatar'); youAvatar.setAttribute('aria-hidden', 'true');
  const youEdit = btn('✎', () => { const input = el('input', undefined, 'gm-you-input'); input.value = profLabel; input.maxLength = 24;
      input.setAttribute('aria-label', 'Tu nombre en la escena'); youName.replaceChildren(input);
      const save = () => { const name = input.value.trim().slice(0, 24); if (!name) return;
        try { const p = readPlan(storage); writePlan(storage, { ...p, profile: { ...(p.profile || {}), name } }); } catch {}
        youName.textContent = name.toUpperCase() + ' · TÚ'; youAvatar.textContent = name.slice(0, 1).toUpperCase(); };
      input.addEventListener('change', save); input.addEventListener('blur', save); input.focus(); }, 'gm-you-edit');
  youEdit.setAttribute('aria-label', 'Editar tu nombre'); youFig.append(youAvatar, youEdit);
  const mentorBand = el('div', undefined, 'gm-mentor-band');
  const kfWrap = el('div', undefined, 'gm-kf'); kfWrap.setAttribute('aria-label', 'Kelffren, tu mentor');
  const mentorText = el('div', undefined, 'gm-mentor-text');
  const mentorName = el('span', 'KELFFREN · TU MENTOR', 'gm-mentor-name');
  const mentorBubble = el('p', '', 'gm-mentor-bubble'); mentorBubble.setAttribute('role', 'status');
  mentorText.append(mentorName, mentorBubble);
  mentorBand.append(kfWrap, mentorText);
  const barTop = el('div', undefined, 'gm-bar gm-bar--top'); const barBot = el('div', undefined, 'gm-bar gm-bar--bot');
  barTop.setAttribute('aria-hidden', 'true'); barBot.setAttribute('aria-hidden', 'true');
  const slugChip = el('span', 'EP. ' + d.n + ' · ' + theme0.slug, 'gm-slug');
  const speakerChip = el('span', '', 'gm-speaker'); speakerChip.hidden = true;
  const freezeChip = el('span', '❚❚ MOMENTO CONGELADO', 'gm-freeze'); freezeChip.hidden = true;
  const recChip = el('span', '● TU TURNO', 'gm-rec-chip'); recChip.hidden = true;
  const stageClock = el('span', '', 'gm-stage-clock'); stageClock.hidden = true;
  const stageSubs = el('div', undefined, 'gm-stage-subs'); stageSubs.hidden = true; stageSubs.setAttribute('aria-live', 'polite');
  const subEn = el('strong'), subEs = el('span'); stageSubs.append(subEn, subEs);
  const muteBtn = btn(undefined, () => toggleSound(), 'gm-mute');
  muteBtn.hidden = true; muteBtn.setAttribute('aria-hidden', 'true');
  muteBtn.setAttribute('aria-label', 'Ambiente y efectos de la escena');
  frame.append(stageBg, charFig, youFig, barTop, barBot, slugChip, speakerChip, freezeChip, recChip, stageClock, stageSubs, muteBtn);
  stage.append(frame, mentorBand);
  /* mejora 46/50 enganche: ambiente sonoro real por escena, bajo la voz — cada lugar suena a su lugar */
  const AMB_TXT = { calle: '♪ Ambiente: tu calle, tráfico lejos', deli: '♪ Ambiente: el deli, campanita de la puerta', tienda: '♪ Ambiente: la tienda, campanita al entrar', clinica: '♪ Ambiente: la clínica, sala en calma', oficina: '♪ Ambiente: la oficina, teclas lejos', apartamento: '♪ Ambiente: tu apartamento, la casa respira', telefono: '♪ Ambiente: la llamada, línea abierta' };
  const ambChip = el('span', AMB_TXT[loc0.ambience] || '♪ Ambiente de la escena', 'gm-amb-chip');
  /* WOW 8/100 escena viva: objetos de la escena etiquetados en inglés al tocarlos, se oyen */
  const OBJ = { tienda: [['the counter', 'el mostrador', 18, 30], ['the shelf', 'el estante', 50, 16], ['the door', 'la puerta', 82, 30]],
    deli: [['the menu', 'el menú', 50, 14], ['the counter', 'el mostrador', 20, 30], ['the coffee', 'el café', 80, 34]],
    calle: [['the street', 'la calle', 50, 18], ['the train', 'el tren', 80, 30], ['the corner', 'la esquina', 18, 32]],
    oficina: [['the desk', 'el escritorio', 24, 32], ['the boss', 'el jefe', 76, 26], ['the schedule', 'el horario', 50, 14]],
    clinica: [['the doctor', 'el médico', 76, 26], ['the pharmacy', 'la farmacia', 22, 30], ['the appointment', 'la cita', 50, 14]],
    apartamento: [['the rent', 'la renta', 50, 14], ['the kitchen', 'la cocina', 20, 30], ['the key', 'la llave', 80, 32]],
    telefono: [['the phone', 'el teléfono', 50, 20], ['the number', 'el número', 22, 32], ['the message', 'el mensaje', 78, 32]] }[loc0.ambience] || [];
  let pauseForObject, clearDirector;
  OBJ.forEach(([en, es, x, y]) => { const dot = btn('✦', () => { try { narrator.unlock(); } catch {}
      pauseForObject?.();
      narrator.cancel();
      for (const open of frame.querySelectorAll('.gm-obj--open')) {
        open.classList.remove('gm-obj--open'); open.textContent = '✦';
      }
      dot.textContent = en + ' · ' + es; dot.classList.add('gm-obj--open'); speakPhrase(en); }, 'gm-obj');
    dot.style.left = x + '%'; dot.style.top = y + '%'; dot.setAttribute('aria-label', 'Objeto: ' + en + ', ' + es + '. Toca para oírlo');
    frame.append(dot); });
  ambChip.setAttribute('aria-hidden', 'true'); frame.append(ambChip);
  root.append(stage);
  /* WOW 5/100 escena viva: la puerta se abre y entra luz al empezar la escena */
  const doorLight = el('div', undefined, 'gm-door-light'); doorLight.setAttribute('aria-hidden', 'true'); frame.append(doorLight);
  /* WOW 12/100 escena viva: la luz de la escena sigue tu hora real, amanecer/día/atardecer/noche */
  const dayLight = el('div', undefined, 'gm-daylight'); dayLight.setAttribute('aria-hidden', 'true');
  const hr = new Date().getHours();
  dayLight.classList.add(hr < 6 || hr >= 21 ? 'gm-daylight--night' : hr < 10 ? 'gm-daylight--dawn' : hr >= 17 ? 'gm-daylight--dusk' : 'gm-daylight--day');
  frame.append(dayLight);
  /* WOW 13/100 escena viva: polvo dorado flotando en la luz de la escena */
  if (!reduced()) for (let i = 0; i < 16; i++) { const mote = el('span', undefined, 'gm-dust'); mote.setAttribute('aria-hidden', 'true');
    mote.style.left = (4 + Math.random() * 92) + '%'; mote.style.top = (18 + Math.random() * 70) + '%';
    mote.style.animationDelay = (-Math.random() * 9) + 's'; mote.style.animationDuration = (7 + Math.random() * 6) + 's';
    frame.append(mote); }
  later(() => doorLight.classList.add('gm-door-light--open'), 350); later(() => doorLight.remove(), 3400);
  try { kfPuppet = createTalkingPuppet({ character: 'kelffren', compact: true }); } catch { kfPuppet = null; }
  if (kfPuppet) { kfWrap.replaceChildren(kfPuppet.el); }
  else { try { kfScene = createKelffrenScene(kfWrap, { base: '../assets/kelffren-escena/', initial: 'saluda' }); } catch { kfScene = null; }
  if (!kfScene) { const f = el('img', undefined, 'gm-kf-fallback'); f.src = KELFFREN.saludo; f.alt = 'Kelffren, tu mentor'; kfWrap.append(f); } }
  narrator = createNarrator({ storage, bubble: mentorBubble });
  const nControls = narratorControls(narrator, { btn, el });
  const audioStatus = el('div', undefined, 'gm-audio-status');
  audioStatus.setAttribute('role', 'status');
  const guide = el('details', undefined, 'gm-guide');
  guide.append(el('summary', 'Explicación'));
  const toolbar = el('div', undefined, 'gm-study-tools');
  for (const control of Array.from(nControls.wrap.children)) {
    const repeat = control.classList.contains('gm-narrator-repeat');
    const glyph = repeat ? el('span', '↻') : icon('volume-2', 19);
    glyph.classList.add('gm-tool-icon');
    glyph.setAttribute('aria-hidden','true');
    control.parentNode.insertBefore(glyph, control);
  }
  root.append(toolbar, guide, nControls.wrap, audioStatus);
  root.addEventListener('play', event => {
    if (event.target.matches('audio[controls]')) { narrator.cancel(); stopCourseVoice(); }
  }, true);
  root.addEventListener('pointerdown', () => narrator.unlock(), { once: true });
  /* WOW 4/100 escena viva: campanita grabada al entrar en la tienda o el deli */
  if (['tienda', 'deli'].includes(loc0.ambience)) { if (mode !== 'resume') sfx('gem'); const bell = el('span', '🔔', 'gm-door-bell'); bell.setAttribute('aria-hidden', 'true'); frame.append(bell); later(() => bell.remove(), 2600); }
  const body = el('div', undefined, 'gm30-body'); root.append(body);
  /* PRO v2 (fundador 2026-12-27): BARRA DE ACCIÓN FIJA inferior. No inventa lógica
   * nueva: es el espejo del botón principal (.gm30-cta) que cada paso ya crea con
   * su handler de avance (cta() → stepListen/stepDeconstruct/stepExam/completeDay…).
   * La barra copia su texto, lo oculta en el flujo y al tocarla hace click() sobre
   * el botón original: manda el handler de siempre, con su sfx y su tick VIVO.
   * Si el paso no tiene CTA (grabar voz, elegir opción…), la barra se oculta. */
  const proBar = el('div', undefined, 'gm-pro-bar'); proBar.hidden = true;
  const proFb = el('div', undefined, 'gm-pro-fb'); proFb.hidden = true;
  proFb.setAttribute('role', 'status'); proFb.setAttribute('aria-live', 'polite');
  const proFbIcon = el('span', '', 'gm-pro-fb-icon'); proFbIcon.setAttribute('aria-hidden', 'true');
  const proFbText = el('span', '', 'gm-pro-fb-text');
  proFb.append(proFbIcon, proFbText);
  const proBtn = btn(undefined, () => { const t = proBar._target; if (t && t.isConnected && !t.disabled) t.click(); }, 'gm-pro-cta');
  const proBtnAlt = btn(undefined, () => { const t = proBar._alt; if (t && t.isConnected && !t.disabled) t.click(); }, 'gm-pro-cta-alt');
  proBtnAlt.hidden = true;
  proBar.append(proFb, proBtn, proBtnAlt);
  root.append(proBar);
  let revealedFeedback = null;
  const revealFeedbackOptions = () => {
    if (disposed || proBar.hidden) return;
    const active = proBar._fbEl;
    if (!active || !active.isConnected) return;
    const sc = root.closest('#scroll');
    if (!sc) return;
    const card = active.closest('.gm30-card') || body;
    const visible = e => !e.hidden && e.getClientRects().length > 0;
    const correct = [...card.querySelectorAll('.gm30-option.right,.gm-first-win-opt.is-win')].filter(visible).pop();
    const group = correct?.closest('.gm30-options') || [...card.querySelectorAll('.gm30-options')].filter(visible)[0];
    if (!group && !correct) return;
    const sr = sc.getBoundingClientRect();
    const head = root.querySelector('.gm-pro-head');
    const top = Math.max(sr.top, head && visible(head) ? head.getBoundingClientRect().bottom : 0, 0) + 10;
    const bottom = Math.min(proBar.getBoundingClientRect().top, sr.bottom || window.innerHeight, window.innerHeight) - 14;
    let r = group ? group.getBoundingClientRect() : correct.getBoundingClientRect();
    // Si todas las opciones caben, se muestran juntas; si no, tiene prioridad la correcta.
    if (correct && r.height + 6 > bottom - top) r = correct.getBoundingClientRect();
    if (r.bottom + 6 > bottom) sc.scrollTop += Math.ceil(r.bottom + 6 - bottom);
    else if (r.top < top) sc.scrollTop -= Math.ceil(top - r.top);
  };
  const syncFeedbackLayout = (active, msg) => {
    const h = active && msg ? proBar.offsetHeight : 0;
    const pad = h ? (h + 24) + 'px' : '';
    if (body.style.paddingBottom !== pad) body.style.paddingBottom = pad;
    if (!active || !msg) { revealedFeedback = null; return; }
    const prev = revealedFeedback;
    if (prev && prev.el === active && prev.msg === msg && prev.h === h) return;
    const state = { el: active, msg, h };
    revealedFeedback = state;
    requestAnimationFrame(() => { if (revealedFeedback === state) revealFeedbackOptions(); });
    // Repetir al terminar la animación de entrada del panel y del impacto.
    later(() => { if (revealedFeedback === state) revealFeedbackOptions(); }, 460);
  };

  const extractFeedbackText = (fbEl) => {
    const parts = [];
    for (const node of fbEl.childNodes) {
      if (node.nodeType === 3) {
        const t = node.textContent.trim();
        if (t) parts.push(t);
      } else if (node.nodeType === 1) {
        if (node.matches('button,details,.gm-humor,.gm-practice-joke')) continue;
        const t = node.textContent.trim().replace(/\s+/g, ' ');
        if (t) parts.push(t);
      }
    }
    return [...new Set(parts)].join(' ').trim();
  };
  let gmlRevealPending = false;
  const syncProBar = () => {
    if (disposed) return;
    const ctas = Array.from(body.querySelectorAll('.gm30-cta:not(.gm30-rec)'));
    let target = ctas[0] || null;
    let alt = ctas.length > 1 ? ctas[1] : null;
    const openScene = body.querySelector('.gm-scene-card');
    if (openScene) {
      const next = openScene.querySelector('.gm-scene-next:not([hidden])');
      const resume = openScene.querySelector('.gm-scene-resume');
      target = resume || next || openScene.querySelector('.gm-scene-start') || target;
      // Una sola acción principal: mientras la frase sigue tapada, manda la tarjeta-frase; la barra inferior espera.
      const pendingReveal = openScene.querySelector('.gm-hook-reveal');
      // Un solo botón primario abajo: antes de destapar dice «Destapar»; después, «Continuar».
      gmlRevealPending = !resume && !!next && !!pendingReveal && pendingReveal.isConnected && !openScene.querySelector('.gm-hook-mystery')?.hidden;
      if (gmlRevealPending) target = pendingReveal;
      alt = null;
    }
    if (proBar._target && proBar._target !== target) proBar._target.classList.remove('gm-pro-inbar');
    if (proBar._alt && proBar._alt !== alt) proBar._alt.classList.remove('gm-pro-inbar');
    proBar._target = target;
    proBar._alt = alt;
    const activeFb = body.querySelector('.gm30-feedback:not([hidden])');
    const fbState = activeFb ? (activeFb.classList.contains('ok') ? 'ok' : activeFb.classList.contains('retry') ? 'retry' : '') : '';
    const fbMsg = activeFb && fbState ? extractFeedbackText(activeFb) : '';
    if (proBar._fbEl && proBar._fbEl !== activeFb) {
      proBar._fbEl.classList.remove('gm-pro-mirrored');
      for (const node of [...proBar._fbEl.childNodes]) {
        if (node.nodeType === 1 && node.classList.contains('gm-pro-mirror-text')) node.replaceWith(...node.childNodes);
      }
    }
    proBar._fbEl = fbMsg ? activeFb : null;
    if (fbMsg) {
      activeFb.classList.add('gm-pro-mirrored');
      proBar.dataset.state = fbState;
      proFbIcon.textContent = fbState === 'ok' ? '✓' : '↺';
      proFbText.textContent = fbMsg;
      proFb.hidden = false;
    } else {
      delete proBar.dataset.state;
      proFb.hidden = true;
      proFbText.textContent = '';
    }
    if (target) {
      target.classList.add('gm-pro-inbar');
      proBtn.textContent = (target.textContent || 'Continuar').trim().replace(/\s+/g, ' ') || 'Continuar';
      if (gmlRevealPending && target.classList.contains('gm-hook-reveal')) proBtn.textContent = 'Destapar';
      else gmlRevealPending = false;
      proBtn.disabled = !!target.disabled;
      proBtn.hidden = false;
    } else {
      proBtn.hidden = true;
    }
    if (alt) {
      alt.classList.add('gm-pro-inbar');
      proBtnAlt.textContent = (alt.textContent || 'Seguir').trim().replace(/\s+/g, ' ') || 'Seguir';
      proBtnAlt.disabled = !!alt.disabled;
      proBtnAlt.hidden = false;
    } else {
      proBtnAlt.hidden = true;
    }
    const showBar = !!(target || fbMsg);
    proBar.hidden = !showBar;
    root.classList.toggle('has-pro-fb', !!fbMsg);
    if (activeFb) {
      // El panel inferior ya muestra este texto: envolver los nodos de texto originales permite ocultarlos con CSS.
      for (const node of [...activeFb.childNodes]) {
        if (fbMsg && node.nodeType === 3) {
          const copy = el('span', undefined, 'gm-pro-mirror-text');
          activeFb.insertBefore(copy, node);
          copy.append(node);
        } else if (!fbMsg && node.nodeType === 1 && node.classList.contains('gm-pro-mirror-text')) {
          node.replaceWith(...node.childNodes);
        }
      }
    }
    syncFeedbackLayout(activeFb, fbMsg);
  };
  onKeyDown = (e) => {
    if (disposed || e.metaKey || e.ctrlKey || e.altKey) return;
    if (document.querySelector('dialog[open]')) return;
    const tag = (document.activeElement?.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || document.activeElement?.isContentEditable) return;
    if (e.key >= '1' && e.key <= '4') {
      const opts = Array.from(body.querySelectorAll('.gm30-option:not(:disabled):not([hidden]), .gm-first-win-opt:not(:disabled):not([hidden]), .gm-turn-answer:not(:disabled):not([hidden])'));
      const pick = opts.filter(o => o.getClientRects().length > 0)[Number(e.key) - 1];
      if (pick) { e.preventDefault(); pick.click(); }
    } else if (e.key === 'Enter' && !proBar.hidden && !proBtn.hidden && !proBtn.disabled) {
      e.preventDefault();
      proBtn.click();
    }
  };
  document.addEventListener('keydown', onKeyDown);
  proObserver = new MutationObserver(() => syncProBar());
  proObserver.observe(body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['disabled'] });
  /* Cámara, reacción de Kelffren y háptica suave: el lenguaje de la serie. */
  const CAMERAS = ['open', 'scene', 'freeze', 'freeze', 'soft', 'turn', 'practice', 'decide', 'exam', 'turn', 'credits'];
  function setCamera(cam, speaker = 'none') {
    stage.dataset.camera = cam; stage.dataset.speaker = speaker;
    freezeChip.hidden = cam !== 'freeze';
    recChip.hidden = cam !== 'turn';
    if (speaker === 'none') speakerChip.hidden = true;
  }
  /* WOW 2/100 escena viva: boca que se mueve al hablar, ritmo irregular tipo amplitud de voz */
  [charArt, youArt].forEach(art => { const m = el('span', undefined, 'gm-mouth'); m.setAttribute('aria-hidden', 'true'); art.append(m); });
  function setSpeaker(who) {
    stage.dataset.speaker = who;
    stage.classList.toggle('gm-zoom-speaker', who !== 'none'); // mejora 48/50 enganche: la cámara se acerca suave a quien habla
    stage.classList.toggle('gm-pushin', who !== 'none'); /* WOW 11/100 push-in cinematográfico lento al que habla */
    charFig.classList.toggle('gm-talking', who === 'otro'); youFig.classList.toggle('gm-talking', who === 'tu'); /* WOW 2/100 lip-sync */
    /* WOW 3/100 escena viva: tú miras a quien habla, ella te mira a ti cuando hablas tú */
    youFig.classList.toggle('gm-look-left', who === 'otro'); charFig.classList.toggle('gm-look-right', who === 'tu');
    if (who === 'kelffren') { charFig.classList.add('gm-look-right'); youFig.classList.add('gm-look-left'); }
    /* Sin chip duplicado: la etiqueta completa bajo cada retrato + la luz de foco ya dicen
     * quién habla. El chip solo aparece cuando habla Kelffren desde la banda de mentor. */
    speakerChip.hidden = true;
    speakerChip.textContent = 'KELFFREN';
    speakerChip.className = 'gm-speaker gm-speaker--' + who;
  }
  let lastReactAt = 0;
  function react(state) {
    const now = Date.now();
    if (state !== 'celebra' && now - lastReactAt < 2500) return;
    lastReactAt = now;
    try { kfScene?.set(state); } catch {}
  }
  /* Reacción hablada breve con consejo rotativo: compañía viva, nunca loro. */
  let tipSeed = d.n;
  /* mejora 10/50 enganche: destellos dorados en cada acierto, junto al sonido oficial de acierto */
  let combo = 0;
  let sessionRight = 0;
  let sessionFails = 0; // mejora 21/50: fallos de la sesión para el cofre (solo pantalla, no se guarda)
  let halfCelebrated = false; // mejora 25/50: mitad de camino una sola vez por sesión
  let bestTake = null; // mejora 26/50: tu mejor grabación de la sesión, solo en tu teléfono
  const missedQueue = createMissedQueue();
  let activeQTimer = null;
  const recentAcc = () => (sessionRight + sessionFails) > 0 ? sessionRight / (sessionRight + sessionFails) : 0.75;
  function setComboDanger(on) { comboChip.classList.toggle('gmp-combo--danger', Boolean(on) && combo >= 2); }
  function paintCombo() {
    const mult = comboMultiplier(combo);
    comboChip.hidden = combo < 2;
    comboChip.classList.remove('gmp-combo--glow', 'gmp-combo--x2', 'gmp-combo--x3', 'gmp-combo--x5', 'gmp-combo--danger');
    if (combo >= 2) {
      comboChip.textContent = 'COMBO ×' + mult;
      comboChip.classList.add('gmp-combo--glow', 'gmp-combo--x' + mult);
      if (combo === 3 || combo === 5) { try { celebrateAcademy('combo', { combo }); } catch {} }
      comboChip.title = combo + ' aciertos seguidos';
      comboChip.setAttribute('aria-label', 'Combo por ' + mult + ', ' + combo + ' aciertos seguidos');
      comboChip.classList.remove('gm-combo-pop'); void comboChip.offsetWidth; comboChip.classList.add('gm-combo-pop');
    }
  }
  function resetCombo() { combo = 0; paintCombo(); } // sin culpa: el combo se apaga en silencio, nunca regaña
  function sparkleBurst() {
    combo++; sessionRight++; paintCombo();
  }
  /* mejora 13/50 enganche: reacción de Kelffren distinta y visible al acertar, fallar y completar */
  const reactBadge = el('span', '', 'gm-react-badge'); reactBadge.hidden = true; reactBadge.setAttribute('aria-hidden', 'true');
  kfWrap.append(reactBadge);
  /* mejora 47/50 enganche: Kelffren vivo en cada pantalla — mira hacia tu toque y parpadea */
  const kfLid = el('span', undefined, 'gm-kf-lid'); kfLid.setAttribute('aria-hidden', 'true'); kfWrap.append(kfLid);
  kfWrap.classList.add('gm-kf--alive'); /* WOW 9/100 escena viva: Kelffren respira y se balancea, nunca estatua */
  /* WOW 10/100 escena viva: Kelffren señala la frase activa cuando suena en pantalla */
  const kfPoint = el('span', '👉', 'gm-kf-point'); kfPoint.setAttribute('aria-hidden', 'true'); kfWrap.append(kfPoint);
  /* WOW 1/100 escena viva: los personajes de la escena parpadean cada 2-4 s, cada uno a su ritmo */
  [charArt, youArt].forEach(art => { ['gm-lid gm-lid--l', 'gm-lid gm-lid--r'].forEach(c => { const lid = el('span', undefined, c); lid.setAttribute('aria-hidden', 'true'); art.append(lid); }); });
  function blinkFig(fig) { if (disposed || reduced()) return; fig.classList.add('gm-fig--blink');
    later(() => fig.classList.remove('gm-fig--blink'), 170);
    later(() => blinkFig(fig), 2000 + Math.random() * 2000); }
  later(() => blinkFig(charFig), 900); later(() => blinkFig(youFig), 1600);
  root.addEventListener('pointerdown', e => { try { const r = kfWrap.getBoundingClientRect();
    const dx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / Math.max(1, innerWidth / 2)));
    kfWrap.style.setProperty('--kf-look', (dx * 7).toFixed(1) + 'px'); kfWrap.classList.add('gm-kf--looking');
    later(() => kfWrap.classList.remove('gm-kf--looking'), 1600); } catch {} });
  every(() => { if (disposed || reduced()) return; kfWrap.classList.add('gm-kf--blink');
    later(() => kfWrap.classList.remove('gm-kf--blink'), 180); }, 3400);
  /* WOW 7/100 escena viva: parallax leve del fondo siguiendo tu toque */
  root.addEventListener('pointerdown', e => { try { if (reduced()) return;
    const dx = (e.clientX / Math.max(1, innerWidth) - .5) * -14, dy = (e.clientY / Math.max(1, innerHeight) - .5) * -8;
    stageBg.style.setProperty('--gm-px', dx.toFixed(1) + 'px'); stageBg.style.setProperty('--gm-py', dy.toFixed(1) + 'px');
    stageBg.classList.add('gm-parallax-touch'); } catch {} });
  const REACT_TXT = { acierto: ['¡Eso!', '¡Así se dice!', '¡Lo tienes!'], fallo: ['Casi…', 'Piensa conmigo', 'Otra vez, tú puedes'], completa: ['¡Episodio ganado!'] };
  function reactFx(kind) {
    stage.dataset.react = kind;
    const txts = REACT_TXT[kind] || [];
    reactBadge.textContent = txts[tipSeed % Math.max(1, txts.length)] || '';
    reactBadge.className = 'gm-react-badge gm-react--' + kind;
    reactBadge.hidden = false;
    kfWrap.classList.remove('gm-kf--acierto', 'gm-kf--fallo', 'gm-kf--completa'); void kfWrap.offsetWidth;
    kfWrap.classList.add('gm-kf--' + kind);
    later(() => { reactBadge.hidden = true; }, kind === 'completa' ? 4200 : 1900);
  }
  /* mejora 22/50 enganche: errores que enseñan con humor — Kelffren actúa el malentendido,
   * te ríes del error y la pieza correcta se queda. Nunca burla de ti: la broma es la escena. */
  const HUMOR = [
    'Kelffren actúa el malentendido: pone cara de «¿me pediste un café o un taxi?» — así se siente cuando una pieza cambia. Por eso esta importa.',
    'Kelffren lo actúa: asiente muy serio… a la frase equivocada. La escena se congela y todos miran. Mejor reírse aquí que en la calle.',
    'Kelffren actúa el lío: le entrega a ' + 'la persona equivocada lo que no pidió. Ese segundo de confusión es justo el que tu frase correcta evita.',
  ];
  let humorSeed = 0;
  function humorEl() {
    const h = el('p', '🎭 ' + HUMOR[humorSeed++ % HUMOR.length], 'gm-humor');
    if ([IX.soft, IX.scaffold].includes(Number(root.dataset.step))) {
      const more = el('details', undefined, 'gm-practice-joke');
      more.append(el('summary', 'Un chiste de Kelffren'), h);
      return more;
    }
    h.setAttribute('role', 'status');
    return h;
  }
  function cheer(kind, feedback) {
    if (kind === 'fallo') resetCombo();
    if (kind === 'fallo') sessionFails++;
    react(kind === 'acierto' ? 'celebra' : 'piensa');
    try { kfPuppet?.setReaction(kind === 'acierto' ? 'happy' : 'encourage'); } catch {}
    try { scenePuppet?.setReaction(kind === 'acierto' ? 'happy' : 'encourage'); } catch {}
    if (kind === 'acierto') { charFig.classList.add('gm-smile'); later(() => charFig.classList.remove('gm-smile'), 2600); } /* WOW 15/100 el cliente sonríe si aciertas */
    reactFx(kind);
    if (kind === 'acierto') { sparkleBurst(); buzz(18); }
    tipSeed++;
    if (feedback) narrator.explain(feedback);
    else narrator.cancel();
  }
  function buzz(ms) { hapticFromLegacy(ms); } // sistema central kelo-haptics (usa navigator.vibrate en Android vía su adaptador web)
  let karaokeToken = 0;
  function showSubs(en, es) {
    duckAmbience(true); later(() => duckAmbience(false), 2600); // mejora 46/50: el ambiente baja solo bajo la voz de la escena
    stageSubs.hidden = false; stage.classList.add('has-subs'); subEs.textContent = es;
    kfWrap.classList.add('gm-kf--pointing'); later(() => kfWrap.classList.remove('gm-kf--pointing'), 2800); /* WOW 10/100 señala la frase */
    /* mejora 15/50 enganche: karaoke — la palabra se ilumina al ritmo de la voz nativa */
    const words = String(en || '').split(/\s+/).filter(Boolean);
    subEn.replaceChildren(...words.flatMap((w, i) => i ? [document.createTextNode(' '), el('span', w, 'gm-karaoke-word')] : [el('span', w, 'gm-karaoke-word')]));
    const token = ++karaokeToken;
    const spans = subEn.querySelectorAll('.gm-karaoke-word');
    let at = 120;
    spans.forEach((sp, i) => {
      later(() => { if (token !== karaokeToken) return; spans.forEach(x => x.classList.remove('is-on')); sp.classList.add('is-on', 'was-on'); }, at);
      at += 260 + words[i].length * 55; // ritmo aprox. de la voz: palabras largas, más tiempo
    });
    later(() => { if (token === karaokeToken) spans.forEach(x => x.classList.remove('is-on')); }, at + 350);
    stageSubs.classList.remove('gm-subs-in'); void stageSubs.offsetWidth; stageSubs.classList.add('gm-subs-in');
  }
  function hideSubs() { stageSubs.hidden = true; stage.classList.remove('has-subs'); }
  /* Ambiente sonoro generado en el dispositivo (WebAudio, sin archivos ni servidor): tono de sala
   * según el lugar, volumen muy bajo, solo tras el gesto de «Empezar el episodio» (política iOS)
   * y con mute visible persistente. Nunca compite con las voces de la escena. */
  let amb = null, soundOn = true;
  try { soundOn = storage.getItem('kelo-ganar-mas-cine-sound') !== 'off'; } catch {}
  function paintMute() { muteBtn.textContent = '♪'; muteBtn.classList.toggle('is-off', !soundOn); muteBtn.setAttribute('aria-pressed', String(soundOn)); muteBtn.title = soundOn ? 'Silenciar ambiente y efectos' : 'Activar ambiente y efectos';
    soundBtn.classList.toggle('is-off', !soundOn); soundBtn.setAttribute('aria-pressed', String(soundOn)); }
  function toggleSound() {
    soundOn = !soundOn; setEffects(soundOn); paintMute();
    try { storage.setItem('kelo-ganar-mas-cine-sound', soundOn ? 'on' : 'off'); } catch {}
    if (soundOn) startAmbience(); else stopAmbience();
  }
  paintMute();
  function startAmbience() {
    if (!soundOn || amb || disposed) return;
    try {
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) return;
      const ctx = new AC(); ctx.resume?.();
      const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), ch = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; ch[i] = last * 3.2; } // ruido rosa suave = aire de la sala
      const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      const filt = ctx.createBiquadFilter(); filt.type = 'lowpass';
      filt.frequency.value = { calle: 900, deli: 700, tienda: 520, clinica: 380, telefono: 300 }[loc0.ambience] || 460;
      const gain = ctx.createGain(); gain.gain.value = 0;
      gain.gain.linearRampToValueAtTime(loc0.ambience === 'calle' ? 0.05 : 0.032, ctx.currentTime + 1.6);
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
      const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.008;
      lfo.connect(lfoGain); lfoGain.connect(gain.gain);
      src.connect(filt); filt.connect(gain); gain.connect(ctx.destination);
      src.start(); lfo.start();
      amb = { ctx, src, gain };
      amb.base = loc0.ambience === 'calle' ? 0.05 : 0.032; amb.lfo = lfo; amb.lfoGain = lfoGain;
      /* mejora 46/50: firma sonora de cada lugar, lejana y rara, siempre bajo la voz */
      const SIG = { calle: [392, .010, 2600], clinica: [880, .006, 900], oficina: [2400, .004, 120], apartamento: [120, .008, 3000], telefono: [440, .005, 700] }[loc0.ambience];
      if (SIG) { const sig = () => { if (!amb || disposed) return;
          try { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = SIG[0]; o.type = 'sine';
            g.gain.setValueAtTime(0.0001, ctx.currentTime); g.gain.exponentialRampToValueAtTime(SIG[1], ctx.currentTime + 0.08);
            g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + SIG[2] / 1000);
            o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + SIG[2] / 1000 + 0.1); } catch {}
          later(sig, 16000 + Math.random() * 18000); };
        later(sig, 7000); }
      if (['tienda', 'deli'].includes(loc0.ambience)) { // campanita de la puerta, lejana y rara
        const bell = () => { if (!amb || disposed) return;
          try { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 1568; o.type = 'sine';
            g.gain.setValueAtTime(0.0001, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.012, ctx.currentTime + 0.02);
            g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.4);
            o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 1.5); } catch {}
          later(bell, 14000 + Math.random() * 16000); };
        later(bell, 6000);
      }
    } catch { amb = null; }
  }
  function stopAmbience() {
    if (!amb) return;
    try { amb.gain.gain.linearRampToValueAtTime(0.0001, amb.ctx.currentTime + 0.4); const a = amb; setTimeout(() => { try { a.src.stop(); a.ctx.close(); } catch {} }, 500); } catch {}
    amb = null;
  }
  /* mejora 24/50 enganche: ritmo suave del ambiente en práctica que baja cuando hablas.
   * Sin asset musical oficial en el repo: se usa el ambiente sonoro que ya suena (nada inventado),
   * con pulso lento en Practica y bajada automática al grabar tu voz. */
  function setPracticeRhythm(on) {
    if (!amb) return;
    try {
      amb.lfo.frequency.setTargetAtTime(on ? 0.9 : 0.07, amb.ctx.currentTime, 0.4);
      amb.lfoGain.gain.setTargetAtTime(on ? 0.015 : 0.008, amb.ctx.currentTime, 0.4);
    } catch {}
  }
  function duckAmbience(down) {
    if (!amb) return;
    try { amb.gain.gain.setTargetAtTime(down ? 0.004 : (amb.base || 0.032), amb.ctx.currentTime, 0.25); } catch {}
  }
  const t0 = Date.now();
  every(() => { const s = Math.floor((Date.now() - t0) / 1000); clock.textContent = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }, 500);

  /* Mecánica distinta todos los días, alternando (ciclo 8 bucle curso: romper la plantilla a diario):
   * día impar «Ordena la frase», día par «Escucha y elige». Hitos: examen de 5 preguntas. */
  const variant = isReview ? null : d.n % 2 === 1 ? 'order' : 'ear';
  const teach = DAY_TEACH[d.n];
  let rescue = false; // examen fallado: se repasa la frase hablando y se vuelve directo al examen
  let examQi = readResumeQi(); let examFails = {}; // ciclo 32: fallos por pregunta, sobrevive al rescate hablado // ciclos 12+24: tras el rescate hablado el examen sigue en tu pregunta, no reinicia
  const STEP_NAMES = isReview ? ['Repaso', 'Piezas', 'Habla', 'Listo']
    : ['Escena', 'Frases', 'Piezas', 'Plantilla', 'Comprueba', 'Habla', 'Practica', 'Decide', 'Examen', 'Conversación', 'Listo'];
  const IX = { phrases: 1, pieces: 2, structure: 3, soft: 4, voice: 5, scaffold: 6, decide: 7, exam: 8, roleplay: 9 };
  let prevStepPct = -1;
  function paintSteps(active) {
    const pct = Math.round(active / Math.max(1, STEP_NAMES.length - 1) * 100);
    liveFill.style.width = pct + '%';
    // Lección de juego: la barra son tramos (11 en el día); en el paso 1 ya está lleno el tramo 1.
    let segs = liveBar.querySelector('.gml-segs');
    if (!segs || segs.children.length !== STEP_NAMES.length) {
      segs = el('span', undefined, 'gml-segs'); segs.setAttribute('aria-hidden', 'true');
      for (let i = 0; i < STEP_NAMES.length; i++) segs.append(el('i'));
      liveBar.append(segs);
    }
    [...segs.children].forEach((sg, i) => sg.classList.toggle('is-on', i <= active));
    if (pct > prevStepPct && prevStepPct >= 0 && !reduced()) {
      liveFill.classList.remove('is-pulse'); void liveFill.offsetWidth; liveFill.classList.add('is-pulse');
      later(() => liveFill.classList.remove('is-pulse'), 650);
    }
    prevStepPct = pct;
    liveKf.style.left = 'calc(' + pct + '% - ' + (pct * 0.26) + 'px)'; // clamp: nunca cortado en los bordes
    liveBar.setAttribute('aria-valuenow', String(pct)); liveBar.setAttribute('aria-valuemin', '0'); liveBar.setAttribute('aria-valuemax', '100');
    liveLabel.textContent = active >= STEP_NAMES.length - 1 ? 'Episodio completo. Lo lograste.'
      : STEP_NAMES[active] + ' · Paso ' + (active + 1) + ' de ' + STEP_NAMES.length;
    /* PRO v2: ya no hay fila de pastillas de pasos; la única señal de avance es la
     * barra de la cabecera (liveFill, arriba) y esta línea de contexto. */
  }
  const ep = EPISODES[d.n], theme = THEMES[ep.theme];
  /* Arreglo de voces mezcladas (2026-12-17): cada frase suena con la voz de quien la dice
   * en la escena (SCRIPT: T = tú, el vendedor joven · O = el otro personaje), no con la
   * única voz genérica de antes. spkOf resuelve la voz de cualquier frase del día y
   * speakLine la aplica en todos los botones «oír» del reproductor. */
  const sceneSpeaker = (i) => speakerFor(ep, SCRIPT[d.n]?.who?.[i]);
  const spkOf = (text) => {
    const i = d.phrases.findIndex(p => p[0] === text);
    if (i >= 0) return sceneSpeaker(i);
    if (text === d.voice) return 'hombre';
    return undefined;
  };
  const speakLine = (text, rate = 1, automatic = false) => speakPhrase(text, rate, automatic, spkOf(text));
  const SCENE_KEYS = ['escena', 'frases', 'piezas', 'plantilla', 'comprueba', 'habla', 'practica', 'decide', 'examen', 'conversacion', 'listo'];
  function shell(stepIdx, kicker, title, explainSegs, part = 0) {
    narrator.cancel();
    stopCourseVoice();
    audioStatus.textContent = '';
    if (mentorBand.parentElement !== stage) stage.append(mentorBand);
    body.replaceChildren();
    clearDirector?.();clearDirector = null;
    pauseForObject = null;
    root.classList.remove('gm-cine-cover');
    const previousCover = root.querySelector(':scope > .gm-scene-stage');
    if (previousCover) { try { activeSceneStage?.destroy(); } catch {} previousCover.remove(); activeSceneStage = null; }
    root.dataset.step = String(stepIdx);
    root.classList.toggle('gm-open-scene', stepIdx === 0 || stepIdx === IX.roleplay);
    root.querySelector('.gm-scene-review')?.remove();
    const challenge = !isReview && (stepIdx === IX.decide || stepIdx === IX.exam);
    const study = !isReview && stepIdx >= IX.phrases && stepIdx <= IX.exam;
    root.classList.toggle('gm-challenge', challenge);
    dayChip.textContent = challenge ? 'Paso ' + (stepIdx + 1) + ' de ' + STEP_NAMES.length : 'Día ' + d.n + ' de 30';
    guide.querySelector('summary').textContent = challenge ? 'Pista de Kelffren' : 'Explicación';
    root.classList.remove('gml-save-score', 'gml-results');
    root.classList.toggle('gm-study', study);
    guide.hidden = !study || stepIdx === IX.phrases;
    guide.open = false;
    toolbar.hidden = guide.hidden;
    if (guide.hidden) toolbar.after(stage, guide, nControls.wrap);
    else {
      guide.append(stage);
      toolbar.append(guide, nControls.wrap);
    }
    root.closest('#scroll')?.scrollTo(0, 0);
    paintSteps(stepIdx);
    setPracticeRhythm(stepIdx === IX.scaffold); // mejora 24/50: pulso suave solo en Practica
    if (!isReview && stepIdx > 0) writeResume(stepIdx, part); // el gancho (0) no borra: ahí se lee la reanudación
    const card = el('section', undefined, 'gm30-card gm30-in');
    /* El escenario persiste y la cámara corta al paso: apertura, escena, momento congelado
     * (explicar), tu turno (voz), decisión congelada, examen y créditos. Kelffren habla desde
     * su ventana de mentor sobre la imagen, como director que congela la película. */
    const scene = STEP_SCENE[isReview ? (stepIdx === 2 ? 'habla' : stepIdx === 3 ? 'listo' : 'piezas') : SCENE_KEYS[stepIdx]] || STEP_SCENE.escena;
    setCamera(isReview ? ['open', 'freeze', 'turn', 'credits'][stepIdx] : CAMERAS[stepIdx]);
    hideSubs(); stageClock.hidden = true;
    const defaultExplain = explainSegs ? null : isReview
      ? [['es', scene.line]]
      : [
        [['es', ep.open + ' Soy Kelffren: te explico todo antes de preguntarte nada.']],
        [['es', 'Mira la escena completa con subtítulos. Todavía no te pregunto nada.']],
        [['es', 'Congelo el momento y desarmamos la frase pieza por pieza.']],
        [['es', 'Esta plantilla es tu llave para armar frases nuevas. Suena así:'], ['en', d.structure.pattern, 'hombre'], ['es', teach?.orden || '']],
        ...Array(6).fill(null), // De comprensión a conversación final, cada ejercicio aporta su propio guion.
        [['es', 'Episodio ganado. Mira tus créditos, protagonista.']],
      ][stepIdx];
    if (explainSegs !== 'defer') narrator.explain(explainSegs || defaultExplain || [['es', title]]);
    react(stepIdx === 0 ? 'saluda' : scene.face === 'celebra' ? 'celebra' : scene.face === 'piensa' || scene.face === 'concentrado' || scene.face === 'determinado' ? 'piensa' : 'idle');
    const label = el('p', kicker, 'gm30-kicker');
    const heading = el('h2', title, 'gm30-title');
    if (challenge) {
      const banner = el('header', undefined, 'gm-scene-cover');
      const img = el('img');
      img.src = './assets/ganar-mas-espacio/thumb-dia-' + d.n + '.webp';
      img.alt = '';
      banner.append(img, label, el('strong', d.place));
      card.append(banner, heading);
    } else if (study && stepIdx === IX.scaffold) {
      card.classList.add('gm-practice');
      const banner = el('header', undefined, 'gm-practice-banner');
      const art = el('img');
      art.src='./assets/ganar-mas-espacio/kelffren-retos.webp';
      art.alt = '';
      banner.append(art, label, heading);
      card.append(banner);
    } else if (study) {
      const header = el('header', undefined, 'gm-study-head');
      const art = el('span', undefined, 'gme-toy');
      const img = el('img');
      img.src='./assets/ganar-mas-espacio/menu-retos.webp';
      img.alt='';
      const tile = [null,4,6,3,7,5][stepIdx];
      img.style.left = -(tile%3)*100+'%';
      img.style.top = -Math.floor(tile/3)*100+'%';
      art.append(img);
      header.append(art, label, heading);
      card.append(header);
    } else card.append(label, heading);
    /* mejora 25/50 enganche: celebración de mitad de camino con confeti oficial al pasar
     * la mitad del episodio (llegar a Habla): se ve, suena y Kelffren celebra contigo. */
    if (!isReview && stepIdx === IX.voice && !halfCelebrated) {
      halfCelebrated = true;
      const half = el('p', '¡Ya completaste medio episodio!', 'gm-half');
      half.setAttribute('role', 'status');
      card.append(half);
      if (!reduced()) later(() => { try { celebrate(card, { pieces: 30 }); } catch {} }, 250);
      sfx('kelo.sfx.finish'); buzz([16, 40, 16]);
    }
    body.append(card);
    return card;
  }
  /* Subtítulos EN/ES sincronizados: aparecen cuando la frase suena, como en una serie. */
  /* Subtítulos sobre la imagen, como en una serie (EN blanco, ES dorado). */
  function subtitleBar() { return (enText, esText) => showSubs(enText, esText); }
  const cta = (label, fn, cls = 'gm30-cta') => { const b = btn(undefined, () => { sfx('tap'); fn(); }, cls); b.append(el('span', label), icon('next', 18)); return b; };

  /* ——— Paso 1 · HOOK ——— */
  function stepHook() {
    const card = shell(0, (isReview ? 'Repaso SRS · ' : 'La escena de hoy · ') + d.place, isReview ? 'Toca repasar: ' + d.title : d.title);
    const story = storyForDay(d.n);
    if (!isReview && story) {
      if (story.milestoneLabel) {
        const badge = el('span', '👑 ' + story.milestoneLabel, 'gm-story-milestone');
        card.append(badge);
      }
      const recap = el('p', undefined, 'gm-story-recap');
      if (d.n > 1) recap.append(el('strong', 'Antes en tu historia: '), document.createTextNode(story.recap));
      else recap.textContent = story.recap;
      card.append(recap);
    }
    /* mejora 3/50 enganche: Kelffren te saluda por tu nombre y te da la misión de hoy en una línea */
    if (!isReview) {
      const who = (plan.profile?.name || '').trim().split(/\s+/)[0] || 'Protagonista';
      const mission = el('p', undefined, 'gm-mission');
      mission.append(el('strong', who + ', tu misión de hoy: '), document.createTextNode(d.title.charAt(0).toLowerCase() + d.title.slice(1) + ' en inglés, sin congelarte.'));
      card.append(mission);
      /* mejora 6/50 enganche: elección A/B «¿qué te pasa hoy?» y Kelffren adapta el ejemplo a tu caso */
      const ab = el('div', undefined, 'gm-ab');
      ab.append(el('p', '¿Qué te pasa hoy? Elige y adapto tu ejemplo:', 'gm-ab-q'));
      const abFb = el('p', '', 'gm-ab-fb'); abFb.setAttribute('role', 'status');
      const abOpts = [
        ['Me congelo al hablar', 'Entonces hoy manda tu frase tapada: una sola, corta y tuya. La destapas, la oyes y la dices. Sin discursos.'],
        ['Entiendo, pero no respondo', 'Entonces hoy entrenamos responder rápido: tu frase sale en los primeros segundos y la repites hasta que salga sola.'],
      ];
      for (const [label, answer] of abOpts) {
        const b = btn(undefined, () => {
          ab.querySelectorAll('.gm-ab-opt').forEach(x => x.classList.toggle('is-picked', x === b));
          abFb.textContent = 'Kelffren: ' + answer;
          react('piensa'); buzz(10);
        }, 'gm-ab-opt');
        b.append(el('span', label));
        ab.append(b);
      }
      ab.append(abFb);
      card.append(ab);
      /* mejora 7/50 enganche: vista previa del premio al abrir, qué podrás decir al salir */
      const prize = el('p', undefined, 'gm-prize');
      prize.append(icon('cap', 18), el('span', 'Al salir podrás decir ' + d.phrases.length + ' frases en ' + d.place.toLowerCase() + ' · +' + d.xp + ' XP'));
      card.append(prize);
    }
    if (WEEK1_SCENES[d.n]) {
      try { activeSceneStage?.destroy(); } catch {}
      activeSceneStage = createSceneStage(d.n);
      if (activeSceneStage) card.append(activeSceneStage.el);
      const scW1 = WEEK1_SCENES[d.n];
      if (scW1.cast === 'mrs-johnson') {
        try { scenePuppet?.destroy(); } catch {}
        scenePuppet = createTalkingPuppet({ character: 'mrs-johnson', compact: true });
        if (scenePuppet) {
          const castStrip = el('div', undefined, 'gm-cast-strip');
          const castInfo = el('div', undefined, 'gm-cast-info');
          castInfo.append(el('span', 'MRS. JOHNSON · EN ESCENA', 'gm-cast-name'), el('p', '«' + scW1.sampleEn + '»', 'gm-cast-line'));
          const castBtn = btn('Oír voz', () => { narrator.unlock(); gmlHighlightWords(castStrip.querySelector('.gm-cast-line'), speakPhrase(scW1.sampleEn, 0.96, false, 'mujer-mayor')); }, 'gm-cast-speak');
          castBtn.setAttribute('aria-label', 'Escuchar a Mrs. Johnson en inglés');
          castStrip.append(scenePuppet.el, castInfo, castBtn);
          card.append(castStrip);
        }
      }
    }
    const poster = el('div', undefined, 'gm30-poster');
    poster.append(el('span', 'TEMPORADA 1 · ' + actOf(d.n).name.toUpperCase() + ' · EPISODIO ' + d.n, 'gm30-poster-kicker'),
      el('strong', '«' + ep.title + '»', 'gm30-poster-title'),
      el('p', ep.open, 'gm30-poster-open'),
      el('span', 'Con ' + ep.who, 'gm30-poster-who'));
    card.append(poster);
    card.append(el('p', d.hook, 'gm30-hook'));
    /* mejora 1/50 enganche: gancho de 3 s — el problema ya está en pantalla (d.hook arriba) y la frase
     * que salva entra tapada con «?» por palabra; lo que necesitas decir sí se lee en español y
     * destaparla es tu primer toque: suena la frase y Kelffren celebra. Deuda abierta sin quitar nada. */
    if (!isReview && d.phrases[0]) {
      const [pen, pes] = d.phrases[0];
      const pay = el('div', undefined, 'gm30-why gm-hook-mystery');
      const masked = pen.replace(/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ']+/g, w => '?'.repeat(Math.min(w.length, 6)));
      const enEl = el('strong', masked, 'gm-hook-masked'); enEl.lang = 'en';
      enEl.setAttribute('aria-label', 'Tu frase de hoy está tapada. Toca Destapar mi frase para verla y oírla.');
      /* mejora 2/50 enganche: Escuchar gigante con onda que baila mientras la frase suena de verdad */
      const wave = el('span', undefined, 'gm-listen-wave'); wave.setAttribute('aria-hidden', 'true');
      for (let i = 0; i < 5; i++) { const b = el('span'); b.style.animationDelay = (i * 110) + 'ms'; wave.append(b); }
      const soundPhrase = () => { pb.classList.add('is-sounding'); speakLine(pen, 1).finally(() => pb.classList.remove('is-sounding')); };
      const pb = btn(undefined, soundPhrase, 'gm30-listen gm-listen-giant'); pb.append(icon('volume-2', 22), el('span', 'Escuchar mi frase'), wave);
      const mini = el('span', 'Escucha y recuerda', 'gm30-mini');
      const reveal = btn(undefined, () => {
        enEl.textContent = pen; enEl.classList.add('is-revealed'); enEl.removeAttribute('aria-label');
        mini.textContent = 'Tu frase en inglés';
        reveal.replaceWith(pb);
        pay.classList.add('is-open');
        soundPhrase(); buzz(12); react('celebra');
        // Lección de juego: +XP pequeño al destapar (solo visual) y audio lento 🐢 junto al normal.
        const xpPop = el('span', '+2 XP', 'gml-xp-pop'); xpPop.setAttribute('aria-hidden', 'true'); pay.append(xpPop);
        later(() => xpPop.remove(), 1600);
        if (!pay.querySelector('.gml-slow')) {
          const slow = btn(undefined, () => { try { speakSlow(pen, () => speakLine(pen, 0.7)); } catch { speakLine(pen, 0.7); } buzz(8); }, 'gml-slow');
          slow.append(el('span', '🐢', 'gml-slow-ico'), el('span', 'Lento'));
          slow.setAttribute('aria-label', 'Escuchar mi frase despacio');
          pb.after(slow);
        }
        root.classList.add('gml-revealed');
        gmlSplitBubbles(mentorBubble);
        gmlPlaceControls(mentorBubble);
        syncProBar();
        later(() => {
          const sc = root.closest('#scroll');
          const bar = root.querySelector('.gm-pro-bar');
          if (!sc || !bar || bar.hidden) return;
          const limit = bar.getBoundingClientRect().top - 12;
          const bottom = Math.max(pay.getBoundingClientRect().bottom, ...[...pay.querySelectorAll('button')].map(b => b.getBoundingClientRect().bottom));
          if (bottom > limit) sc.scrollTop += Math.ceil(bottom - limit);
          // Si al terminar la animación todo cabe, vuelve arriba para que el globo no quede bajo la cabecera.
          later(() => {
            if (disposed || !sc.isConnected) return;
            const prev = sc.scrollTop;
            sc.scrollTop = 0;
            const b2 = Math.max(...[...pay.children].filter(c => !c.classList.contains('gml-xp-pop') && c.getClientRects().length).map(c => c.getBoundingClientRect().bottom));
            const comic = root.querySelector('.gml-comic');
            const cap = root.querySelector('.gm-pro-caption');
            const fits = b2 <= bar.getBoundingClientRect().top - 8;
            const comicOk = !comic || !cap || comic.getBoundingClientRect().top >= cap.getBoundingClientRect().bottom - 1;
            if (!(fits && comicOk)) sc.scrollTop = prev;
          }, 1100);
        }, 120);
      }, 'gm30-listen gm-hook-reveal gm-listen-giant gml-flip');
      const blurText = el('span', pen, 'gml-blur-text'); blurText.lang = 'en'; blurText.setAttribute('aria-hidden', 'true');
      reveal.append(blurText, el('span', 'Toca para destapar y oír', 'gml-blur-hint'));
      reveal.setAttribute('aria-label', 'Destapar mi frase y oírla');
      pay.append(mini, enEl, el('p', 'Necesitas decir: ' + pes), reveal);
      card.append(pay);
    }
    /* mejora 5/50 enganche: primera victoria en menos de 30 s, antes de cualquier explicación larga */
    if (!isReview && d.phrases.length >= 3) {
      const win = el('div', undefined, 'gm30-why gm-first-win');
      win.append(el('span', 'Primer reto', 'gm30-mini'),
        el('p', '¿Cómo lo dirías en inglés?'));
      const opts = [d.phrases[0], d.phrases[1], d.phrases[2]];
      const order = shuffledIdx(3);
      const fb = el('p', '', 'gm-first-win-fb'); fb.setAttribute('role', 'status');
      let won = false;
      for (const oi of order) {
        const [en] = opts[oi];
        const b = btn(undefined, () => {
          if (won) return;
          if (oi === 0) {
            won = true; b.classList.add('is-win');
            win.querySelectorAll('.gm-first-win-opt').forEach(x => { x.disabled = true; });
            fb.textContent = '¡Eso es! Ya puedes usarla en la escena.';
            sfx('kelo.sfx.correct'); react('celebra'); try { kfPuppet?.setReaction('happy'); scenePuppet?.setReaction('happy'); } catch {} sparkleBurst(); buzz(18);
          } else {
            b.disabled = true; b.classList.add('is-miss'); sfx('wrong');
            fb.textContent = 'Esta significa «' + opts[oi][1] + '». Inténtalo otra vez.';
            react('piensa'); try { kfPuppet?.setReaction('encourage'); scenePuppet?.setReaction('encourage'); } catch {}
          }
        }, 'gm-first-win-opt');
        b.lang = 'en'; b.append(el('span', en));
        win.append(b);
      }
      win.append(fb);
      card.append(win);
    }
    if (teach) { const why = el('div', undefined, 'gm30-why'); why.append(el('span', 'Por qué te sirve hoy', 'gm30-mini'), el('p', teach.why)); card.append(why); }
    const st = el('div', undefined, 'gm30-structure');
    st.append(el('span', 'Hoy te explico primero, paso a paso. Nada de preguntas sin explicación.', 'gm30-mini'), el('strong', d.structure.name), el('p', 'Primero escuchas las frases, luego las desarmamos pieza por pieza y recién después practicas y decides.', 'gm30-pattern'));
    card.append(st);
    if (!isReview && d.n > 1) {
      const know = shouldKnow(d.n);
      const panel = el('div', undefined, 'gm30-know');
      panel.append(el('strong', 'Ya deberías saber…'),
        el('p', 'Llegas al día ' + d.n + ' con ' + know.phrases + ' frases y ' + know.conversations.length + ' conversaciones que ya son tuyas. Si alguna cojea, hoy la repasas hablando.', 'gm30-know-sub'));
      const ul = el('ul', undefined, 'gm30-know-list');
      for (const t of know.conversations.slice(-3)) ul.append(el('li', '✓ ' + t));
      panel.append(ul);
      if (know.milestone) panel.append(el('p', 'Tu último hito: ' + know.milestone, 'gm30-know-mile'));
      card.append(panel);
    }
    const due = dueCards(plan, d.n);
    if (!isReview && due.length && onReview && !root.dataset.reviewDismissed) {
      const review = el('div', undefined, 'gm-scene-review');
      const goReview = btn('Hacer primero mi repaso de hoy (' + due.length + ') · Día ' + due[0].day, () => { dispose(); onReview(due[0].day); }, 'gm-scene-review-go');
      const dismiss = btn('×', () => { root.dataset.reviewDismissed = '1'; review.remove(); }, 'gm-scene-review-close');
      dismiss.setAttribute('aria-label', 'Descartar aviso de repaso');
      review.append(goReview, dismiss);
      proCaption.after(review);
    } // El repaso pendiente queda como aviso opcional arriba; la barra inferior tiene una sola acción.
    const resumeStep = isReview ? 0 : readResume();
    const startBtn = cta(isReview ? 'Repasar las piezas' : resumeStep ? 'Empezar desde el principio' : '▶  Empezar el episodio', () => { examQi = 0; narrator.unlock(); startAmbience(); react('saluda'); buzz(12); isReview ? stepReviewPieces() : stepListen(); });
    startBtn.classList.add('gm-start-ep', 'gm-scene-start');
    if (resumeStep) {
      const resumeBtn = cta('▶  Seguir donde ibas · paso ' + (resumeStep + 1) + ' de ' + STEP_NAMES.length + ': ' + STEP_NAMES[resumeStep], () => { resumeAt(resumeStep); });
      resumeBtn.classList.add('gm-start-ep', 'gm-scene-resume');
      card.append(resumeBtn, el('p', 'Saliste a mitad y tu avance de esta sesión te espera. Sin castigo y sin empezar de cero.', 'gm30-note'));
    }
    const context = el('details', undefined, 'gm-context');
    context.append(el('summary', 'Escena y explicaciones'));
    for (const node of [...card.children]) {
      if (!node.matches('.gm30-kicker,.gm30-title,.gm-scene-stage,.gm-cast-strip,.gm-story-milestone,.gm-story-recap,.gm-hook-mystery,.gm-first-win,.gm30-cta')) context.append(node);
    }
    if (!isReview && resumeStep) {
      const restart = btn('Empezar desde el principio', () => startBtn.click(), 'gm-scene-link');
      context.append(restart);
    }
    card.classList.add('gm-scene-card');
    card.append(startBtn);

    const listen = card.querySelector('.gm-hook-mystery');
    const firstWin = card.querySelector('.gm-first-win');
    if (listen && firstWin) {
      firstWin.hidden = true;
      const next = cta('Continuar al primer reto', () => {
        listen.hidden = true;
        next.hidden = true;
        root.classList.add('gml-challenge');
        firstWin.hidden = false;
        syncProBar();
        firstWin.querySelector('.gm-first-win-opt')?.focus({preventScroll:true});
      }, 'gm30-cta gm-scene-next');
      card.append(next);
      if (resumeStep) {
        const skip = btn('Ver el primer reto', () => next.click(), 'gm-scene-link');
        listen.append(skip);
      }
    }

    mentorText.append(nControls.wrap);
    const toggle = nControls.wrap.querySelector('.gm-narrator-toggle');
    const repeat = nControls.wrap.querySelector('.gm-narrator-repeat');
    const labelControls = () => {
      const label = narrator.enabled ? 'Silenciar explicación' : 'Escuchar explicación';
      toggle.setAttribute('aria-label', label);
      toggle.title = label;
    };
    labelControls();
    toggle.addEventListener('click', labelControls);
    repeat.setAttribute('aria-label', 'Repetir explicación');
    repeat.title = 'Repetir explicación';

    const dialogue = el('details', undefined, 'gm-scene-dialogue');
    dialogue.append(el('summary', 'Ver diálogo'));
    const lines = el('ol', undefined, 'gm-scene-lines');
    for (const [en, es] of d.phrases) {
      const li = el('li');
      const english = el('strong', en); english.lang = 'en';
      li.append(english, el('span', es));
      lines.append(li);
    }
    dialogue.append(lines);
    if (!isReview) context.append(el('p', 'Primero vives la escena completa con subtítulos. Después Kelffren congela el momento y te explica cada frase pieza por pieza. Nada se pregunta antes de explicarse.', 'gm30-note'));
    dialogue.append(context);
    card.append(dialogue);
    if (WEEK1_SCENES[d.n] && activeSceneStage) {
      /* La portada abre el día justo debajo de la cabecera; el resto conserva su contenido. */
      proCaption.after(activeSceneStage.el);
      root.classList.add('gm-cine-cover');
      card.classList.add('gm-cine-cover-card');
      const recap = card.querySelector(':scope > .gm-story-recap');
      if (recap) context.insertBefore(recap, context.querySelector('summary')?.nextSibling || null);
      const side = el('div', undefined, 'gm-cine-side');
      const intro = el('div', undefined, 'gm-cine-intro');
      for (const sel of ['.gm-story-milestone', '.gm30-kicker', '.gm30-title']) {
        const node = card.querySelector(':scope > ' + sel);
        if (node) intro.append(node);
      }
      intro.append(mentorBand);
      side.append(intro);
      for (const node of [...card.children]) {
        if (!node.matches('.gm30-cta')) side.append(node);
      }
      card.append(side);
    }
    /* Lección de juego (universo portada #908 + chat #915): portada a todo el ancho con el título
     * encima, Kelffren en burbuja de chat y la frase de Mrs. Johnson como burbuja sin duplicar su avatar. */
    root.classList.remove('gml-revealed', 'gml-challenge');
    const stageEl = root.querySelector(':scope > .gm-scene-stage');
    if (stageEl && !stageEl.querySelector('.gml-cover-copy')) {
      const copy = el('div', undefined, 'gml-cover-copy');
      const k = card.querySelector('.gm30-kicker'), t = card.querySelector('.gm30-title');
      if (k) copy.append(k);
      if (t) copy.append(t);
      stageEl.append(copy);
    }
    if (stageEl) {
      const sceneVideo = stageEl.querySelector('.gm-scene-video');
      if (sceneVideo?.poster) {
        const media = stageEl.querySelector('.gm-scene-media');
        if (media && !media.querySelector('.gml-scene-backdrop')) {
          const backdrop = document.createElement('img');
          backdrop.className = 'gml-scene-backdrop';
          backdrop.alt = '';
          backdrop.setAttribute('aria-hidden', 'true');
          backdrop.decoding = 'async';
          backdrop.setAttribute('src', sceneVideo.getAttribute('poster'));
          media.prepend(backdrop);
        }
      }
    }
    mentorName.textContent = 'Kelffren';
    // Kelffren: 🔊 y ↻ dentro de su última burbuja, con nombre accesible y tooltip.
    gmlNarratorControls.set(mentorBubble, nControls.wrap);
    if (nControls.wrap.parentElement !== mentorBubble.parentElement || !mentorBubble.contains(nControls.wrap)) mentorBubble.append(nControls.wrap);
    nControls.wrap.classList.add('gml-in-bubble');
    for (const c of nControls.wrap.querySelectorAll('button')) {
      const rep = c.classList.contains('gm-narrator-repeat');
      const label = rep ? 'Repetir explicación' : (narrator.enabled ? 'Silenciar explicación' : 'Escuchar explicación');
      c.setAttribute('aria-label', label); c.title = label;
    }
    gmlSplitBubbles(mentorBubble);
    if (!mentorBubble.dataset.gmlObs) {
      mentorBubble.dataset.gmlObs = '1';
      new MutationObserver(() => gmlSplitBubbles(mentorBubble)).observe(mentorBubble, { childList: true });
    }
    const cast = card.querySelector('.gm-cast-strip') || stageEl?.querySelector('.gm-cast-strip');
    if (cast) {
      cast.classList.add('gml-cast-bubble');
      // Globo de cómic de Mrs. Johnson encima de la imagen de la escena, con su voz dentro.
      if (stageEl && cast.parentElement !== stageEl) { stageEl.append(cast); cast.classList.add('gml-comic'); }
      const nm = cast.querySelector('.gm-cast-name');
      if (nm) nm.textContent = 'Mrs. Johnson';
      const cl = cast.querySelector('.gm-cast-line');
      if (cl && !cl.querySelector('.gml-w')) {
        const txt = cl.textContent;
        cl.textContent = '';
        txt.split(/(\s+)/).forEach(part => { if (!part) return; if (/^\s+$/.test(part)) cl.append(part); else { const w = el('span', part, 'gml-w'); cl.append(w); } });
      }
      const cb = cast.querySelector('.gm-cast-speak');
      if (cb) { cb.textContent = ''; cb.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 9.5v5h3.2L12 18.5v-13L7.2 9.5H4z" fill="currentColor"/><path d="M15.2 8.6a4.6 4.6 0 0 1 0 6.8M17.6 6.2a8 8 0 0 1 0 11.6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>'; }
      if (cb && !cast.querySelector('.gml-cast-repeat')) {
        const rp = btn(undefined, () => cb.click(), 'gml-cast-repeat');
        rp.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M4 4.5v4h4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        rp.setAttribute('aria-label', 'Repetir la frase de Mrs. Johnson'); rp.title = 'Repetir la frase de Mrs. Johnson';
        cb.after(rp);
      }
      if (cb) { cb.setAttribute('aria-label', 'Escuchar a Mrs. Johnson en inglés'); cb.title = 'Escuchar a Mrs. Johnson'; }
      const line = cast.querySelector('.gm-cast-line');
      if (line && !line.dataset.gmlTap) {
        line.dataset.gmlTap = '1';
        line.setAttribute('role', 'button'); line.tabIndex = 0;
        line.setAttribute('aria-label', 'Ver traducción');
        const toggle = () => {
          let es = cast.querySelector('.gml-cast-es');
          if (es) { es.remove(); return; }
          const said = line.textContent.replace(/[«»]/g, '').trim();
          const hit = d.phrases.find(([en]) => en.replace(/[^a-z ]/gi, '').toLowerCase().trim() === said.replace(/[^a-z ]/gi, '').toLowerCase().trim());
          es = el('p', hit ? hit[1] : (GML_CAST_ES[d.n] || ''), 'gml-cast-es');
          if (!es.textContent) return;
          line.after(es);
        };
        line.addEventListener('click', toggle);
        line.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
      }
    }
    for (const b of card.querySelectorAll('.gm30-cta')) b.classList.add('gm-pro-inbar');
    syncProBar();
    const dayContent = renderDayContentBlock(d.n);
    if (dayContent) body.append(dayContent);
  }

  /* ——— Paso 2 · LA ESCENA SE REPRODUCE (diálogo línea a línea, cortes de cámara, subtítulos) ——— */
  // El pulso orienta la mirada. Solo una elección correcta mueve la ronda.
  function turnGame(card, anchor, title, turns, next) {
    if (!turns.length) return;
    const panel = el('section', undefined, 'gm-turn');
    const head = el('div', undefined, 'gm-turn-head');
    const counter = el('span');
    head.append(el('strong', title), counter);
    const progress = el('div', undefined, 'gm-turn-dots');
    const dots = turns.map(() => {
      const dot = el('span');
      progress.append(dot);
      return dot;
    });
    const prompt = el('div', undefined, 'gm-turn-prompt');
    const clue = el('small', undefined, 'gm-turn-clue');
    const choices = el('div', undefined, 'gm-turn-choices');
    const status = el('div', undefined, 'gm-turn-status');
    status.setAttribute('role', 'status');
    prompt.setAttribute('aria-live', 'polite');
    panel.append(head, progress, prompt, clue, choices, status);
    anchor.after(panel);
    next.disabled = true;
    let index = 0;
    function draw(focus) {
      if (disposed || !card.isConnected) return;
      const turn = turns[index];
      counter.textContent = (index + 1) + ' / ' + turns.length;
      prompt.textContent = turn.prompt;
      clue.textContent = turn.hint || '';
      choices.replaceChildren();
      status.textContent = '';
      panel.dataset.state = 'waiting';
      dots[index].className = 'active';
      let answered = false;
      for (const n of shuffledIdx(2)) {
        const option = btn(n ? turn.other : turn.answer, () => {
          if (answered || option.disabled) return;
          narrator.cancel();
          stopCourseVoice();
          if (n) {
            option.disabled = true;
            option.classList.add('miss');
            panel.dataset.state = 'retry';
            status.textContent = 'Casi. Prueba la otra opción.';
            sfx('kelo.sfx.wrong');
            buzz(12);
            return;
          }
          answered = true;
          option.classList.add('hit');
          for (const b of choices.children) b.disabled = true;
          dots[index].className = 'won';
          panel.dataset.state = 'won';
          status.textContent = '¡Bien! ' + turn.answer;
          const final = index + 1 === turns.length;
          sfx(final ? 'streak' : 'kelo.sfx.correct');
          buzz(final ? [12, 35, 12] : 10);
          index++;
          if (index < turns.length) {
            later(() => draw(focus || option === document.activeElement), 380);
          } else {
            next.disabled = false;
            next.classList.add('gm-beat-ready');
            panel.classList.add('complete');
            prompt.textContent = '¡Ronda completa!';
            if (!reduced()) celebrate(panel, {pieces: 12});
            status.textContent = '';
            clue.remove();
            choices.remove();
            react('celebra');
            if (focus) next.focus({preventScroll:true});
            if (next.getBoundingClientRect().bottom > innerHeight - 12)
              next.scrollIntoView({block:'center', behavior:reduced() ? 'instant' : 'smooth'});
          }
        }, 'gm-turn-answer');
        choices.append(option);
      }
      if (focus) choices.firstElementChild.focus({preventScroll:true});
    }
    draw(false);
  }

  function renderDayContentBlock(dayNum) {
    const oficioId = readOficio(storage) || 'otro';
    const info = getDia(dayNum, oficioId);
    const unit = getUnidadDeDia(dayNum);
    if (!info) return null;
    const oficioLabel = oficioById(oficioId)?.label || 'Tu trabajo';
    const sec = el('section', undefined, 'gm-day-content');
    sec.dataset.dia = String(info.dia);
    sec.dataset.unidad = info.unidadId;
    sec.setAttribute('aria-label', 'Contenido del Día ' + info.dia);
    sec.style.cssText = 'padding:16px 4px 28px;margin:12px 0 0;scroll-margin-top:104px;border-top:1px solid rgba(15,23,42,.12);color:#0f172a;font-size:14px;line-height:1.45;max-width:100%;box-sizing:border-box;overflow-wrap:anywhere';

    if (unit) {
      const uEl = el('p', unit.nombre, 'gm-dc-unit');
      uEl.style.cssText = 'margin:0 0 6px;font-size:12px;font-weight:800;letter-spacing:.03em;text-transform:uppercase;color:#1d4ed8';
      sec.append(uEl);
    }

    const sc = el('div', undefined, 'gm-dc-scene');
    sc.style.cssText = 'margin:0 0 12px';
    const scT = el('h3', 'Escena · ' + info.escena.lugar);
    scT.style.cssText = 'margin:0 0 3px;font-size:15px;font-weight:800;color:#0f172a';
    const scP = el('p', info.escena.situacion);
    scP.style.cssText = 'margin:0;color:#334155';
    sc.append(scT, scP);
    sec.append(sc);

    const pod = el('p', undefined, 'gm-dc-podras');
    pod.style.cssText = 'margin:0 0 14px;color:#14532d;font-weight:600';
    pod.append(el('strong', 'Al terminar hoy podrás: '), document.createTextNode(info.podras));
    sec.append(pod);

    const makeHeading = (txt) => {
      const h = el('h4', txt);
      h.style.cssText = 'margin:14px 0 6px;font-size:13px;font-weight:800;text-transform:uppercase;letter-spacing:.03em;color:#475569';
      return h;
    };

    const makeAudioBtn = (enText) => {
      const b = btn('🔊', () => speakLine(enText, 1), 'gm-dc-audio');
      b.setAttribute('aria-label', 'Escuchar: ' + enText);
      b.style.cssText = 'flex:0 0 auto;min-width:36px;min-height:36px;border-radius:999px;border:1px solid #cbd5e1;background:#fff;cursor:pointer;font-size:15px;line-height:1';
      return b;
    };

    const phWrap = el('div', undefined, 'gm-dc-phrases');
    phWrap.append(makeHeading('Frases clave del día'));
    for (const f of info.frases) {
      const row = el('div', undefined, 'gm-dc-phrase-row');
      row.style.cssText = 'display:flex;align-items:flex-start;justify-content:space-between;gap:10px;padding:7px 0;border-bottom:1px solid rgba(15,23,42,.08)';
      const txt = el('div');
      txt.style.cssText = 'min-width:0;flex:1 1 auto';
      const en = el('strong', f.en);
      en.lang = 'en';
      en.style.cssText = 'display:block;color:#0f172a;font-size:14.5px';
      const es = el('span', f.es);
      es.style.cssText = 'display:block;color:#475569;font-size:13px';
      txt.append(en, es);
      row.append(txt, makeAudioBtn(f.en));
      phWrap.append(row);
    }
    sec.append(phWrap);

    const vocWrap = el('div', undefined, 'gm-dc-vocab');
    vocWrap.append(makeHeading('Vocabulario · ' + oficioLabel));
    const allVoc = [
      ...(info.vocabularioOficio || info.vocabulario.porOficio.otro || []).map(v => ({ ...v, tag: oficioLabel })),
      ...info.vocabulario.general.map(v => ({ ...v, tag: 'General' })),
    ];
    for (const v of allVoc) {
      const row = el('div', undefined, 'gm-dc-vocab-row');
      row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;padding:5px 0;border-bottom:1px solid rgba(15,23,42,.06)';
      const left = el('span');
      left.style.cssText = 'min-width:0;flex:1 1 auto';
      const ven = el('strong', v.en); ven.lang = 'en';
      left.append(ven, document.createTextNode(' — ' + v.es + ' (' + v.tag + ')'));
      row.append(left, makeAudioBtn(v.en));
      vocWrap.append(row);
    }
    sec.append(vocWrap);

    const tip = el('div', undefined, 'gm-dc-tip');
    tip.style.cssText = 'margin:14px 0 0;padding-left:10px;border-left:3px solid #2563eb';
    const tipT = el('h4', 'Consejo práctico · ' + info.consejo.titulo);
    tipT.style.cssText = 'margin:0 0 4px;font-size:14px;font-weight:800;color:#1e3a8a';
    const tipP = el('p', info.consejo.texto);
    tipP.style.cssText = 'margin:0;color:#334155;font-size:13.5px';
    tip.append(tipT, tipP);
    sec.append(tip);

    const dlg = el('div', undefined, 'gm-dc-dialogue');
    dlg.append(makeHeading('Mini diálogo real'));
    for (const line of info.dialogo) {
      const row = el('div', undefined, 'gm-dc-dlg-row');
      row.style.cssText = 'display:flex;align-items:flex-start;justify-content:space-between;gap:10px;padding:6px 0;border-bottom:1px solid rgba(15,23,42,.08)';
      const txt = el('div');
      txt.style.cssText = 'min-width:0;flex:1 1 auto';
      const who = el('span', line.quien + ': ');
      who.style.cssText = 'font-weight:800;color:#1d4ed8;font-size:12.5px';
      const en = el('strong', line.en); en.lang = 'en';
      en.style.cssText = 'color:#0f172a;font-size:14px';
      const es = el('span', line.es);
      es.style.cssText = 'display:block;color:#475569;font-size:13px;margin-top:2px';
      txt.append(who, en, es);
      row.append(txt, makeAudioBtn(line.en));
      dlg.append(row);
    }
    sec.append(dlg);

    return sec;
  }

  function stepListen() {
    const card = shell(IX.phrases, 'Diálogo', ep.title, 'defer');
    card.append(el('p', 'Elige Más lento o Siguiente tras cada frase. Para oírlas todas seguidas, reproduce la escena.', 'gm30-sub'));
    const script = SCRIPT[d.n];
    const heard = new Set();
    const goLabel = 'Explorar las palabras';
    const go = cta(goLabel + ' (0/' + d.phrases.length + ')', () => { stopScene(); stepDeconstruct(0); });
    const goSpan = go.querySelector('span');
    go.disabled = true; go.classList.add('is-off');
    const controls = el('div', undefined, 'gm-scene-controls');
    const playBtn = btn(undefined, () => playing ? pauseScene() : playScene(fromLine), 'gm30-listen gm-play-scene');
    const dots = el('div', undefined, 'gm-line-dots'); dots.setAttribute('aria-hidden', 'true');
    const dotEls = d.phrases.map(() => { const dot = el('span', undefined, 'gm-line-dot'); dots.append(dot); return dot; });
    controls.append(playBtn, dots);
    card.querySelector('.gm-study-head').after(controls);
    const list = el('div', undefined, 'gm30-phrases gm-script');
    const rows = [];
    d.phrases.forEach(([en, es], i) => {
      const who = script.who[i] === 'O' ? 'otro' : 'tu';
      const row = el('div', undefined, 'gm30-phrase gm-line-row gm-line--' + who);
      const texts = el('div', undefined, 'gm30-phrase-text');
      texts.append(el('span', (who === 'tu' ? 'TÚ' : shortWho(ep.who).toUpperCase()) + ' · ' + script.beats[i], 'gm-beat'),
        el('strong', en), el('span', es, 'gm30-es'));
      const b1 = btn(undefined, async () => { pauseScene(); await playLine(i, 1); }, 'gm30-listen');
      b1.append(icon('volume-2', 18), el('span', 'Escuchar'));
      const b2 = btn('Más lento', async () => { pauseScene(); await playLine(i, 0.62); }, 'gm30-slow');
      row.append(texts, b1, b2);
      rows.push(row); list.append(row);
    });
    const falta = el('p', 'Te faltan ' + d.phrases.length + ' frases por oír: toca Reproducir escena, o Escuchar / Más lento en cada frase. Al oírlas todas se abre el avance.', 'gm30-note'); // ciclo 31: avance bloqueado siempre explicado
    falta.setAttribute('role', 'status');
    const oficioExtra = oficioExtraForDay(readOficio(storage), d.n);
    if (oficioExtra?.phrase) {
      const [oen, oes] = oficioExtra.phrase;
      const extraWrap = el('div', undefined, 'gm-oficio-extra');
      extraWrap.append(
        el('span', (oficioExtra.oficio?.emoji || '💼') + ' Tu frase extra · ' + (oficioExtra.oficio?.short || 'Tu trabajo'), 'gm-oficio-extra-kicker'),
        el('strong', oen, 'gm-oficio-extra-en'),
        el('span', oes, 'gm-oficio-extra-es')
      );
      const oBtns = el('div', undefined, 'gm-oficio-extra-actions');
      const oPlay = btn('🔊 Escuchar', () => speakLine(oen, 1), 'gm-pron-btn');
      const oSlow = btn('🐢 Escúchalo lento', () => speakSlow(oen, speakLine), 'gm-pron-btn');
      oBtns.append(oPlay, oSlow);
      extraWrap.append(oBtns);
      card.append(list, extraWrap, falta, go);
    } else {
      card.append(list, falta, go);
    }
    let playing = false, fromLine = 0, playToken = 0;
    pauseForObject = () => { pauseScene(); hideSubs(); };
    // El marco permanece quieto para que la cámara nunca desplace los botones.
    const controlsBar = el('div', undefined, 'gm-director');
    controlsBar.setAttribute('role','group');
    controlsBar.setAttribute('aria-label','Controles de la escena');
    const view = btn('Cámara auto', cycle, 'gm-lens');
    const rewind = btn('Anterior', () => cue(-1));
    const repeat = btn('Más lento', () => cue(0, 0.62));
    const forward = btn('Siguiente', () => cue(1));
    const frameCount = el('strong', '1 / ' + d.phrases.length);
    controlsBar.append(view, frameCount, rewind, repeat, forward);
    stage.after(controlsBar);
    let position = 0;
    rewind.disabled = true;
    function cycle() {
      const shots = ['auto','close','wide'];
      const index = (shots.indexOf(stage.dataset.shot) + 1) % shots.length;
      stage.dataset.shot = shots[index];
      view.textContent = ['Cámara auto','Primer plano','Plano general'][index];
      sfx('tab');
    }
    function cue(delta, rate = 1) {
      const wanted = position + delta;
      if (wanted < 0 || wanted >= rows.length) return;
      pauseScene();
      fromLine = wanted;
      playLine(wanted, rate);
      paintPlay();
    }
    // Arrastrar de lado cambia el diálogo. El gesto vertical sigue desplazando la página.
    let finger;
    frame.onpointerdown = event => {
      finger = null;
      if (!event.isPrimary || event.target.closest('button,input')) return;
      finger = { id:event.pointerId, x:event.clientX, y:event.clientY };
    };
    frame.onpointerup = event => {
      if (finger?.id !== event.pointerId) return;
      const horizontal = event.clientX - finger.x, vertical = event.clientY - finger.y;
      finger = null;
      if (Math.abs(horizontal) > 55 && Math.abs(horizontal) > Math.abs(vertical)*2)
        cue(horizontal < 0 ? 1 : -1);
    };
    frame.onpointercancel = () => { finger = null; };
    clearDirector = () => {
      controlsBar.remove(); go.remove();
      frame.onpointerdown = frame.onpointerup = frame.onpointercancel = null;
      delete stage.dataset.shot;
      stageBg.classList.remove('gm-parallax-touch');
    };
    stage.dataset.shot = 'auto';
    function paintPlay() { playBtn.replaceChildren(el('span', playing ? 'Pausar escena' : (fromLine ? 'Seguir escena' : 'Reproducir escena'))); }
    function markHeard(i) {
      heard.add(i); rows[i].classList.add('heard'); dotEls[i].classList.add('done');
      goSpan.textContent = goLabel + ' (' + heard.size + '/' + d.phrases.length + ')';
      const quedan = d.phrases.length - heard.size;
      falta.textContent = quedan > 0 ? 'Te falta' + (quedan === 1 ? '' : 'n') + ' ' + quedan + ' frase' + (quedan === 1 ? '' : 's') + ' por oír: toca Seguir escena, o Escuchar / Más lento en la que falta.' : 'Escena completa oída: ya puedes desarmarla pieza por pieza.';
      if (heard.size >= d.phrases.length && go.disabled) {
        go.disabled = false;
        go.classList.remove('is-off');
        go.classList.add('gm-beat-ready');
        if (!playing) controlsBar.after(go);
      }
    }
    async function playLine(i, rate = 1) {
      position = i;
      rewind.disabled = i === 0;
      forward.disabled = i === d.phrases.length - 1;
      controlsBar.classList.toggle('gm-beat-ready', !playing);
      frameCount.textContent = (i+1) + ' / ' + d.phrases.length;
      frame.querySelectorAll('.gm-obj--open').forEach(dot => { dot.classList.remove('gm-obj--open'); dot.textContent = '✦'; });
      const [en, es] = d.phrases[i];
      const who = script.who[i] === 'O' ? 'otro' : 'tu';
      setSpeaker(who); showSubs(en, es);
      narrator.cancel(); mentorBubble.textContent = script.beats[i];
      rows.forEach((r, j) => r.classList.toggle('now', j === i));
      dotEls.forEach((dot, j) => dot.classList.toggle('now', j === i));
      react(who === 'tu' ? 'idle' : 'piensa');
      markHeard(i); // ciclo 15: escuchar lento también cuenta, el avance no se bloquea
      await speakLine(en, rate);
    }
    async function playScene(startAt) {
      playing = true; paintPlay(); startAmbience();
      const token = ++playToken;
      for (let i = startAt; i < d.phrases.length; i++) {
        if (!playing || token !== playToken || disposed) return;
        fromLine = i;
        await playLine(i, 1);
        if (!playing || token !== playToken || disposed) return;
        await new Promise(r => later(r, reduced() ? 250 : 650)); // respiro de cine entre líneas
      }
      playing = false; fromLine = 0; paintPlay();
      narrator.explain([['es', 'Escena completa. Ahora congelo el momento y desarmamos cada frase, pieza por pieza.']]);
      react('saluda'); buzz(15);
    }
    function pauseScene() { if (!playing) return; playing = false; playToken++; paintPlay(); stopCourseVoice(); }
    function stopScene() { pauseScene(); stopCourseVoice(); hideSubs(); }
    paintPlay();
    // El toque de inicio reproduce la primera línea. El alumno decide cuándo avanzar.
    playLine(0);
  }

  /* ——— Paso 3 · DECONSTRUCCIÓN (una frase por pantalla, bloques que aparecen uno a uno y se tocan) ——— */
  function blocksRow(x, { speak = true, speaker } = {}) {
    const wrap = el('div', undefined, 'gm30-blocks');
    const note = el('p', 'Toca una palabra para escucharla y ver cómo se pronuncia.', 'gm30-block-note');
    note.setAttribute('role', 'status');
    x.blocks.forEach((b, i) => {
      const chip = btn(undefined, () => {
        wrap.querySelectorAll('.gm30-block').forEach(c => {
          c.classList.remove('now'); c.setAttribute('aria-pressed', 'false');
        });
        chip.setAttribute('aria-pressed', 'true');
        chip.classList.add('now');
        note.textContent = '«' + b.en + '» = ' + b.es + ' · suena: ' + b.sound + (b.note ? ' · ' + b.note : '');
        if (speak) speakPhrase(b.en, 0.85, false, speaker);
      }, 'gm30-block');
      chip.style.animationDelay = (i * 35) + 'ms';
      chip.setAttribute('aria-pressed','false');
      chip.append(el('strong', b.en), el('span', b.es, 'gm30-block-es'), el('span', b.sound, 'gm30-block-sound'));
      wrap.append(chip);
    });
    return { wrap, note };
  }
  function stepDeconstruct(i) {
    const [en, es] = d.phrases[i];
    const x = explainPhrase(en, es);
    const focusBlock = x.blocks.find(b => b.note) || x.blocks.at(-1);
    const card = shell(IX.pieces, 'Pieza por pieza · frase ' + (i + 1) + ' de ' + d.phrases.length, en,
      [['en', en, sceneSpeaker(i)], ['es', es], ['en', focusBlock.en, sceneSpeaker(i)],
       ['es', focusBlock.note || 'Aquí significa «' + focusBlock.es + '».']], i);
    card.append(el('p', es, 'gm30-sub'));
    const { wrap, note } = blocksRow(x, { speaker: sceneSpeaker(i) });
    card.append(wrap, note);
    const lit = el('div', undefined, 'gm30-literal');
    lit.append(el('span', 'Pieza por pieza sería', 'gm30-mini'), el('p', x.literal),
      el('span', 'Y suena junto, a velocidad real', 'gm30-mini'), el('p', x.soundLine, 'gm30-soundline'));
    const breakdown = el('details', undefined, 'gm-expand');
    breakdown.append(el('summary', 'Traducción literal y pronunciación'), lit);
    card.append(breakdown);
    const btns = el('div', undefined, 'gm30-model-btns');
    const subs = subtitleBar(); setSpeaker('kelffren');
    const b1 = btn(undefined, () => { subs(en, es); speakLine(en, 1); }, 'gm30-listen'); b1.append(icon('volume-2', 18), el('span', 'Escuchar'));
    const b2 = btn('Más lento', () => { subs(en, es); speakLine(en, 0.55); }, 'gm30-slow');
    btns.append(b1, b2); card.querySelector('.gm30-sub').after(btns); subs(en, es); setSpeaker('kelffren');
    const last = i >= d.phrases.length - 1;
    const advance = cta(last ? 'Ver la estructura' : 'Siguiente frase', () => last ? stepStructure() : stepDeconstruct(i + 1));
    card.append(advance);
    const turns = wordTurns(x.blocks);
    turnGame(card, btns, turns.length ? 'Elige en inglés' : 'Completa la frase',
      turns.length ? turns : voiceTurns(en), advance);
  }
  /* Repaso SRS: recordar las piezas de la frase clave antes de decirla (ya fue explicada su día). */
  function stepReviewPieces() {
    const phrase = d.phrases.find(p => d.voice.startsWith(p[0].replace(/[.?!]$/, ''))) || d.phrases[0];
    const x = explainPhrase(phrase[0], phrase[1]);
    const phraseSpeaker = sceneSpeaker(d.phrases.indexOf(phrase));
    const card = shell(1, 'Repaso · recuerda las piezas', phrase[0], [['en', phrase[0], phraseSpeaker], ['es', phrase[1]], ['es', x.blocks.find(b => b.note)?.note || x.literal]]);
    card.append(el('p', '«' + phrase[1] + '» — toca las piezas si quieres oírlas otra vez, y luego la dices tú.', 'gm30-sub'));
    const { wrap, note } = blocksRow(x, { speaker: phraseSpeaker });
    card.append(wrap, note, cta('Ahora la digo yo', () => stepVoice()));
  }
  /* ——— Paso 4 · ESTRUCTURA MADRE (plantilla con huecos + ejemplos armados delante del alumno) ——— */
  function stepStructure() {
    const card = shell(IX.structure, 'Estructura', d.structure.name);
    const tpl = el('div', undefined, 'gm30-template');
    tpl.append(el('strong', teach.template.hueco), el('p', teach.template.como));
    card.append(tpl);
    card.append(el('p', 'Escucha los ejemplos', 'gm30-sub'));
    for (const [en, es] of teach.template.examples) {
      const row = el('div', undefined, 'gm30-phrase');
      const texts = el('div', undefined, 'gm30-phrase-text');
      texts.append(el('strong', en), el('span', es, 'gm30-es'));
      const b = btn(undefined, () => speakPhrase(en, 1, false, 'hombre'), 'gm30-listen');
      b.append(icon('volume-2', 18), el('span', 'Oír'));
      row.append(texts, b); card.append(row);
    }
    const why = el('div', undefined, 'gm30-why');
    why.append(el('span', 'Por qué va en ese orden', 'gm30-mini'), el('p', teach.orden));
    card.append(why);
    /* mejora 19/50 enganche: cliffhanger a mitad de lección — deuda abierta hacia Decide,
     * la respuesta del personaje queda tapada y se destapa solo cuando decides tú. */
    const cliffMid = el('div', undefined, 'gm-cliff-mid');
    cliffMid.append(el('span', 'Próxima escena', 'gm30-mini'),
      el('p', 'Descubre la respuesta de ' + shortWho(ep.who) + ' al tomar tu decisión.', 'gm-cliff-mid-txt'),
      el('strong', 'Respuesta oculta', 'gm-cliff-mid-masked'));
    card.append(cliffMid);
    const practice = cta('Practicar sin reloj', () => stepSoft(0));
    card.append(practice);
    turnGame(card, tpl, 'Completa el ejemplo', exampleTurns(teach.template.examples), practice);
  }
  /* ——— Paso 5 · COMPRENSIÓN SUAVE (reconocer lo ya explicado, sin reloj y sin castigo) ——— */
  function stepSoft(qi) {
    const picks = [0, 2, 4].filter(i => i < d.phrases.length);
    if (qi >= picks.length) return stepVoice();
    const target = d.phrases[picks[qi]];
    const card = shell(IX.soft, 'Comprensión · ' + (qi + 1) + ' de ' + picks.length, '¿Qué significa esta frase?', pistaDia(d.n, qi), qi);
    const model = el('div', undefined, 'gm30-model');
    model.append(el('strong', target[0], 'gm30-target'));
    const mb = btn(undefined, () => speakLine(target[0], 1), 'gm30-listen'); mb.append(icon('volume-2', 18), el('span', 'Escuchar'));
    model.append(mb); card.append(model);
    const timerSlot = el('div', undefined, 'gmp-tbar-slot');
    card.append(timerSlot);
    const opts = el('div', undefined, 'gm30-options');
    const fb = el('div', undefined, 'gm30-feedback'); fb.setAttribute('role', 'status'); fb.hidden = true;
    let done = false;
    activeQTimer?.stop();
    activeQTimer = mountQuestionTimer({
      host: timerSlot,
      totalSeconds: computeQuestionSeconds({ dayN: d.n, isAudio: true, recentAccuracy: recentAcc() }),
      storage,
      getCombo: () => combo,
      onCriticalChange: setComboDanger,
      onTimeout: () => {
        if (done) return;
        done = true;
        const hadCombo = combo >= 2;
        sessionFails++; resetCombo();
        opts.classList.remove('gm-beat-ready');
        for (const option of opts.children) {
          option.disabled = true;
          if (option.textContent === target[1]) option.classList.add('right');
        }
        fb.hidden = false; fb.className = 'gm30-feedback retry';
        fb.textContent = '⏱️ Se acabó el tiempo (sin bonus en esta). La respuesta correcta es «' + target[1] + '».';
        triggerFailImpact({ root, host: fb, dayN: d.n, hadCombo, storage });
        const optTexts = [...opts.children].map(o => o.textContent);
        missedQueue.add({ prompt: '¿Qué significa «' + target[0] + '»?', options: optTexts, correct: Math.max(0, optTexts.indexOf(target[1])) });
        fb.append(cta(qi + 1 >= picks.length ? 'Entendido · seguir a hablar' : 'Entendido · siguiente', () => stepSoft(qi + 1)));
      },
    });
    for (const i of shuffledIdx(d.phrases.length).filter(i => i === picks[qi] || i === (picks[qi] + 1) % d.phrases.length || i === (picks[qi] + 2) % d.phrases.length)) {
      const src = d.phrases[i];
      const b = btn(src[1], () => {
        if (done) return;
        const ok = src === target;
        fb.hidden = false; fb.className = 'gm30-feedback ' + (ok ? 'ok' : 'retry');
        if (ok) { activeQTimer?.stop(); opts.classList.remove('gm-beat-ready'); fb.classList.add('gm-beat-ready'); done = true; b.classList.add('right'); for (const option of opts.children) option.disabled = true; fb.textContent = '¡Correcto!'; sfx('kelo.sfx.correct'); cheer('acierto', [['en', target[0], sceneSpeaker(picks[qi])], ['es', target[1]]]); fb.append(cta(qi + 1 >= picks.length ? 'Entendido · seguir a hablar' : 'Entendido · siguiente', () => stepSoft(qi + 1))); } // ciclo 22: el acierto espera tu toque, sin auto-avance a 1,3 s
        if (ok) {
          /* mejora 20/50 enganche: pregunta relámpago sorpresa entre pasos, 5 s, XP extra de combo.
           * Opcional y sin castigo: si se acaba el tiempo, se revela y sigues igual. */
          if (qi + 1 >= picks.length && d.phrases.length >= 4 && !card.querySelector('.gm-flash')) {
            const flash = el('div', undefined, 'gm-flash');
            const flashTarget = d.phrases[1];
            flash.append(el('p', '⚡ Relámpago sorpresa · 5 segundos', 'gm-flash-title'),
              el('p', '¿Cómo se dice «' + flashTarget[1] + '»?', 'gm-flash-q'));
            const flashBar = el('div', undefined, 'gm-flash-bar'); flashBar.append(el('span', undefined, 'gm-flash-fill'));
            flash.append(flashBar);
            const flashFb = el('p', '', 'gm-flash-fb'); flashFb.setAttribute('role', 'status');
            let flashDone = false;
            const flashOpts = el('div', undefined, 'gm30-options');
            for (const i of shuffledIdx(3)) {
              const srcF = d.phrases[[1, 2, 3][i]];
              const fbBtn = btn(srcF[0], () => {
                if (flashDone) return; flashDone = true;
                flash.classList.add('is-done');
                flashOpts.querySelectorAll('button').forEach(x => { x.disabled = true; });
                narrator.explain([['en', flashTarget[0], sceneSpeaker(1)], ['es', flashTarget[1]]]);
                if (srcF === flashTarget) { flashFb.textContent = '⚡ ¡Relámpago ganado! ¡Bien hecho!'; sfx('kelo.sfx.correct'); sparkleBurst(); buzz(18); }
                else { flashFb.textContent = 'Era «' + flashTarget[0] + '». Compara esa frase con la traducción.'; react('piensa'); }
              }, 'gm30-option gm-flash-opt');
              flashOpts.append(fbBtn);
            }
            flash.append(flashOpts, flashFb);
            card.append(flash);
            later(() => { if (!flashDone && flash.isConnected) { flashDone = true; flash.classList.add('is-done'); flashOpts.querySelectorAll('button').forEach(x => { x.disabled = true; }); flashFb.textContent = 'Se acabó el relámpago: era «' + flashTarget[0] + '». Sin castigo, sigues igual.'; } }, 5000);
          }
        }
        else {
          const contrast = [['es', 'Esa opción corresponde a'], ['en', src[0], sceneSpeaker(i)],
            ['es', 'Vuelve a escuchar'], ['en', target[0], sceneSpeaker(picks[qi])]];
          const hadCombo = combo >= 2;
          fb.textContent = '«' + src[1] + '» corresponde a «' + src[0] + '».';
          triggerFailImpact({ root, host: fb, dayN: d.n, hadCombo, storage });
          const optTexts = [...opts.children].map(o => o.textContent);
          missedQueue.add({ prompt: '¿Qué significa «' + target[0] + '»?', options: optTexts, correct: Math.max(0, optTexts.indexOf(target[1])) });
          fb.append(humorEl());
          sfx('kelo.sfx.wrong'); cheer('fallo', contrast);
          b.disabled = true; b.classList.add('wrong');
          for (const option of opts.children) {
            if (option.textContent.replace(/\s+/g, ' ').trim() === target[1]) option.classList.add('right');
          }
          fb.append(cta(qi + 1 >= picks.length ? 'Entendido · seguir a hablar' : 'Entendido · siguiente', () => { done = true; activeQTimer?.stop(); stepSoft(qi + 1); }));
        }
      }, 'gm30-option');
      opts.append(b);
    }
    opts.classList.add('gm-beat-ready');
    card.append(opts, fb);
  }
  /* ——— Paso 7a · ANDAMIO: completar el hueco con una pieza ya explicada ——— */
  function stepGap() {
    const src = d.phrases.map(p => explainPhrase(p[0], p[1])).find(x => x.blocks.length >= 4) || explainPhrase(d.phrases[0][0], d.phrases[0][1]);
    const blankAt = Math.min(src.blocks.length - 1, Math.max(1, Math.floor(src.blocks.length / 2)));
    const answer = src.blocks[blankAt];
    const card = shell(IX.scaffold, 'Práctica · 1 de 2', '¿Qué pieza falta?',
      [['es', 'Busca la pieza que expresa «' + answer.es + '».'],
       ...src.blocks.slice(blankAt - 1, blankAt).flatMap(b => [['es', 'Va justo después de'], ['en', b.en]])]);
    const prompt = el('div', undefined, 'gm-practice-prompt');
    const built = el('div', undefined, 'gm30-built');
    const slot = el('span', '?', 'gm-gap-slot');
    slot.setAttribute('aria-label', 'Palabra que falta');
    // Conserva la puntuación y ubica la ocurrencia correcta si la pieza se repite.
    const phrase = src.en.replace(/[’‘]/g, "'");
    let cursor = 0, start = -1;
    for (const block of src.blocks.slice(0, blankAt + 1)) {
      start = phrase.indexOf(block.en, cursor);
      if (start < 0) break;
      cursor = start + block.en.length;
    }
    if (start >= 0) built.append(src.en.slice(0, start), slot, src.en.slice(cursor));
    else src.blocks.forEach((block, i) => {
      if (i) built.append(' ');
      built.append(i === blankAt ? slot : block.en);
    });
    prompt.append(el('p', src.es, 'gm30-sub'), built);
    const hint = btn('Ver pista', () => {
      hint.textContent = answer.es;
      hint.disabled = true;
      sfx('pop');
    }, 'gm-practice-hint');
    const tools = el('div', undefined, 'gm-practice-tools');
    const rhythmChip = el('span', undefined, 'gm-rhythm');
    rhythmChip.append(el('span', '♪', 'gm-rhythm-note'), el('span', 'Ritmo suave de práctica'));
    tools.append(rhythmChip, hint);
    card.append(prompt, tools);
    const pool = [...new Set(d.phrases.flatMap(p => explainPhrase(p[0], p[1]).blocks.map(b => b.en)))].filter(w => w.toLowerCase() !== answer.en.toLowerCase());
    const distract = shuffledIdx(pool.length).slice(0, 2).map(i => pool[i]);
    const opts = el('div', undefined, 'gm30-options');
    const fb = el('div', undefined, 'gm30-feedback'); fb.setAttribute('role', 'status'); fb.hidden = true;
    let done = false;
    for (const w of shuffledIdx(3).map(i => [answer.en, ...distract][i])) {
      const b = btn(w, () => {
        if (done) return;
        const ok = w === answer.en;
        fb.hidden = false; fb.className = 'gm30-feedback ' + (ok ? 'ok' : 'retry');
        if (ok) {
          done = true;
          b.classList.add('right');
          for (const item of opts.children) item.disabled = true;
          slot.removeAttribute('aria-label');
          slot.textContent = answer.en;
          slot.classList.add('filled');
          tools.hidden = true;
          fb.textContent = '¡Muy bien! ' + answer.en + ' · ' + answer.es;
          sfx('kelo.sfx.correct'); cheer('acierto'); speakLine(src.en, 1, true);
          // ciclo 23: la frase queda visible hasta continuar.
          fb.append(cta('Continuar', () => variant ? stepVariant() : stepDecide()));
        } else {
          fb.textContent = 'Busca la pieza que significa «' + answer.es + '».';
          narrator.explain([['es', fb.textContent], ['es', answer.note || 'Lee de nuevo la frase completa antes de elegir.']]);
          fb.append(humorEl());
          sfx('kelo.sfx.wrong'); b.disabled = true; b.classList.add('wrong');
          sessionFails++;
        }
      }, 'gm30-option');
      opts.append(b);
    }
    card.append(opts, fb);
  }

  /* ——— Paso 7b · ANDAMIO: mecánica distinta diaria alternando (ordenar / oído), sobre lo ya explicado ——— */
  function stepVariant() { variant === 'order' ? stepOrder() : stepEar(); }
  function stepOrder() {
    const [english, spanish] = d.phrases[0];
    const card = shell(IX.scaffold, 'Práctica · 2 de 2', 'Ordena la frase',
      [['es', teach?.orden || d.structure.name], ['es', 'Reconstruye esta idea en inglés.'], ['es', spanish]]);
    const target = english.replace(/[.!?…]/g, '').split(/\s+/).filter(Boolean);
    const built = el('div', undefined, 'gm30-built gm-order-tray');
    built.setAttribute('aria-live', 'polite');
    const tools = el('div', undefined, 'gm-practice-tools');
    const counter = el('strong', '', 'gm-order-count');
    const reset = btn('Reiniciar', () => {
      picked.length = 0;
      sfx('tokenRemove');
      paint();
    }, 'gm-practice-hint');
    tools.append(counter, reset);
    const chips = el('div', undefined, 'gm30-chips');
    const fb = el('div', undefined, 'gm30-feedback');
    fb.setAttribute('role', 'status');
    const picked = [];
    let solved = false;
    const order = shuffledIdx(target.length);
    if (order.every((v, i) => target[v] === target[i])) order.push(order.shift());
    // Los huecos del banco conservan su lugar para que no se mueva el siguiente botón.
    for (const i of order) {
      const chip = btn(target[i], () => {
        if (solved || picked.includes(i)) return;
        picked.push(i);
        if (picked.length < target.length) sfx('tokenPlace');
        paint(true);
        if (picked.length === target.length) check();
      }, 'gm30-chip-word');
      chips.append(chip);
    }
    function paint(added = false) {
      fb.hidden = true;
      fb.replaceChildren();
      reset.disabled = !picked.length;
      counter.textContent = picked.length + ' de ' + target.length + ' palabras';
      built.replaceChildren();
      if (!picked.length) built.append(el('span', 'Toca las palabras en orden', 'gm-order-empty'));
      // mejora 14/50 enganche: solo se anima la nueva ficha.
      picked.forEach((wi, pos) => {
        const word = btn(target[wi], () => {
          if (solved) return;
          picked.splice(pos, 1);
          sfx('tokenRemove');
          paint();
        }, 'gm30-built-word');
        word.setAttribute('aria-label', 'Quitar ' + target[wi]);
        if (added && pos === picked.length - 1) word.classList.add('gm30-built-fly');
        built.append(word);
      });
      Array.from(chips.children).forEach((chip, pos) => {
        chip.disabled = picked.includes(order[pos]);
      });
    }
    function check() {
      // Dos fichas de la misma palabra son intercambiables.
      solved = picked.every((wi, pos) => target[wi] === target[pos]);
      fb.hidden = false;
      fb.className = 'gm30-feedback ' + (solved ? 'ok' : 'retry');
      sfx(solved ? 'kelo.sfx.correct' : 'kelo.sfx.wrong');
      cheer(solved ? 'acierto' : 'fallo');
      if (solved) {
        built.textContent = english;
        built.classList.add('solved');
        tools.hidden = chips.hidden = tip.hidden = true;
        speakLine(english, 1, true);
        // ciclo 23: el alumno decide cuándo avanzar.
        fb.append('¡Frase completa!', cta('Continuar', () => stepDecide()));
      } else {
        const first = picked.findIndex((wi, pos) => target[wi] !== target[pos]);
        narrator.explain([['es', 'En la posición ' + (first + 1) + ' colocaste'], ['en', target[picked[first]]],
          ['es', 'En esta frase va'], ['en', target[first]]]);
        built.children[first].classList.add('misplaced');
        fb.textContent = 'En el lugar ' + (first + 1) + ' va «' + target[first] + '». Toca una ficha para quitarla.';
      }
    }
    const tip = el('p', 'Toca una ficha de arriba para devolverla.', 'gm-order-tip');
    card.append(el('p', spanish, 'gm30-sub'), built, tools, chips, tip, fb);
    paint();
  }
  function stepEar() {
    const target = d.phrases[2];
    const card = shell(IX.scaffold, 'Práctica · 2 de 2', '¿Qué escuchaste?', 'defer');
    card.classList.add('gm-practice-ear');
    narrator.explainText([['es', 'Escucha el final. ¿Qué opción termina con el sonido «' + explainPhrase(...target).blocks.at(-1).sound + '»?']]);
    card.append(el('p', 'Elige la frase que escuchas.', 'gm30-sub'));
    const playRow = el('div', undefined, 'gm30-model-btns');
    const pb1 = btn(undefined, () => speakLine(target[0], 1), 'gm30-listen'); pb1.append(icon('volume-2', 18), el('span', 'Escuchar'));
    const pb2 = btn('Más lento', () => speakLine(target[0], 0.62), 'gm30-slow');
    playRow.append(pb1, pb2);
    const opts = el('div', undefined, 'gm30-options');
    const fb = el('div', undefined, 'gm30-feedback'); fb.setAttribute('role', 'status'); fb.hidden = true;
    let doneEar = false;
    for (const i of shuffledIdx(3)) {
      const src = d.phrases[[1, 2, 3][i]];
      const b = btn(src[0], () => {
        if (doneEar) return;
        const ok = src === target;
        fb.hidden = false; fb.className = 'gm30-feedback ' + (ok ? 'ok' : 'retry');
        if (ok) {
          doneEar = true;
          b.classList.add('right');
          for (const item of opts.children) item.disabled = true;
          fb.textContent = '¡Buen oído! ' + target[1];
          sfx('kelo.sfx.correct'); cheer('acierto', [['en', target[0], sceneSpeaker(2)], ['es', target[1]]]);
          // ciclo 23: no avanzar sin confirmación.
          fb.append(cta('Continuar', () => stepDecide()));
        } else {
          fb.textContent = 'Tu opción significa «' + src[1] + '». Compara su sonido con la grabación.';
          narrator.explain([['es', 'Elegiste'], ['en', src[0], sceneSpeaker([1,2,3][i])], ['es', 'Compara con'], ['en', target[0], sceneSpeaker(2)]]);
          fb.append(humorEl());
          sfx('kelo.sfx.wrong'); b.disabled = true; b.classList.add('wrong'); sessionFails++;
        }
      }, 'gm30-option');
      opts.append(b);
    }
    card.append(playRow, opts, fb);
    speakLine(target[0], 1);
  }

  /* Decide. Dos intercambios por episodio. Solo el primer turno cronometrado
   * ajusta el ritmo. El segundo usa frases del alumno y permite ensayar de nuevo. */
  function stepDecide(second = false, retry = false) {
    const [line, hint, target] = replicas[d.n - 1];
    const alternatives = shuffledIdx(d.phrases.length).filter(i => i !== target).slice(0, 2);
    const q = second ? {
      q: line, options: [target, ...alternatives].map(i => d.phrases[i][0]),
      correct: 0, why: d.phrases[target][1],
    } : d.decision;
    const card = shell(IX.decide, second ? 'Tu réplica · 2 de 2' : 'En escena · 1 de 2', q.q,
      second ? [['en', line, speakerFor(ep,'O')], ['es', hint]] : pistaDecision(d.n));
    const total = adaptiveSeconds(15, plan.pace);
    let left = total, answered = false, timer = null;
    const barWrap = el('div', undefined, 'gm30-timer');
    const barFill = el('span'); barWrap.append(barFill); barWrap.hidden = true;
    const timeLabel = el('span', total + ' s', 'gm30-time');
    const tools = el('div', undefined, 'gm-turn-tools');
    const opts = el('div', undefined, 'gm30-options');
    const fb = el('div', undefined, 'gm30-feedback'); fb.setAttribute('role', 'status'); fb.hidden = true;
    const byIndex = [];
    const finish = (idx, timedOut) => {
      if (answered) return;
      answered = true;
      const ok = idx === q.correct;
      if (timer !== null) {
        clearInterval(timer); timers.delete(timer);
        plan.pace = nextPace(plan.pace, ok && left >= total / 2); writePlan(storage, plan);
      }
      barWrap.hidden = tools.hidden = true;
      guide.open = false;
      // mejora 18/50 enganche. La consecuencia conduce al turno de réplica.
      stage.dataset.conseq = ok ? 'ok' : 'fail';
      charFig.classList.remove('gm-conseq--ok', 'gm-conseq--fail'); void charFig.offsetWidth;
      charFig.classList.add(ok ? 'gm-conseq--ok' : 'gm-conseq--fail');
      if (!ok) { sessionFails++; resetCombo(); } else sparkleBurst();
      sfx(ok ? 'kelo.sfx.correct' : 'kelo.sfx.wrong'); react(ok ? 'celebra' : 'piensa'); buzz(ok ? 18 : 30);
      byIndex.forEach((b, i) => {
        b.disabled = true;
        if (i === q.correct) b.classList.add('right');
        else if (i === idx) b.classList.add('wrong');
        else b.hidden = true;
      });
      const model = q.options[q.correct];
      const spanish = !second && [9,21].includes(d.n);
      const replay = btn('Escuchar', () => {
        narrator.cancel();
        if (spanish) narrator.explain([['es', model]]);
        else speakLine(model, 0.86);
      }, 'gm-reply-audio');
      replay.prepend(icon('volume-2', 17));
      fb.hidden = false; fb.className = 'gm30-feedback ' + (ok ? 'ok' : 'retry');
      const verdict = timedOut ? 'Se acabó el tiempo' : !ok ? 'Prueba esta respuesta' :
        second ? '¡Conversación completa!' : '¡Bien hecho!';
      fb.append(el('strong', verdict), replay, el('p', q.why));
      narrator.explain([['es', q.why]]);
      if (!ok) fb.append(cta('Volver a intentarlo', () => stepDecide(second, true)));
      // ciclos 13+21. El alumno decide cuándo pasar al siguiente turno.
      if (second) fb.append(cta('Entendido · seguir al examen', () => stepExam()));
      else fb.append(cta(ok ? 'Escuchar la respuesta' : 'Seguir la conversación', () => stepDecide(true)));
      fb.lastChild.classList.toggle('gm-skip', !ok);
      root.closest('#scroll')?.scrollTo(0,0);
    };
    for (const i of shuffledIdx(q.options.length)) {
      const b = btn(q.options[i], () => finish(i, false), 'gm30-option');
      byIndex[i] = b; opts.append(b);
    }
    // Mejora del reloj (mejora 9/50 enganche). El reloj es opcional. Pausa cuando no se puede responder.
    const startClock = () => {
      if (answered || timer !== null) return;
      guide.open = false;
      tools.replaceChildren(el('strong','Contrarreloj'), timeLabel);
      barWrap.hidden = false;
      timer = every(() => {
        if (document.hidden || guide.open || document.querySelector('dialog[open]')) return;
        left = Math.max(0, left - 0.25);
        barFill.style.width = (left / total * 100) + '%';
        timeLabel.textContent = Math.ceil(left) + ' s';
        barWrap.classList.toggle('is-heartbeat', left <= 5 && left > 0);
        if (left <= 0) finish(-1, true);
      }, 250);
    };
    if (second) {
      const listen = btn('Oír', () => { narrator.cancel(); speakPhrase(line, 0.9, false, speakerFor(ep,'O')); }, 'gm-reply-audio');
      listen.prepend(icon('volume-2', 17));
      tools.append(el('span', hint), listen);
    } else {
      const gate = btn('Activar reloj · ' + total + ' s', startClock, 'gm-gate');
      gate.title = 'Si se acaba el tiempo, verás la respuesta explicada y podrás seguir.';
      tools.append(el('strong', retry ? 'Otro intento' : 'Elige tu frase'), gate);
    }
    card.append(tools, barWrap, opts, fb);
  }

  /* ——— Paso 6 · HABLA GUIADA (voz alta obligatoria, 100% local; sistema PR #222 intacto) ——— */
  function stepVoice() {
    const card = shell(isReview ? 2 : IX.voice, 'Pronunciación', 'Repítelo en voz alta', 'defer');
    setSpeaker('tu'); showSubs(d.voice, 'Tu línea. La escena espera tu voz.');
    const spoken = explainPhrase(d.voice, '').blocks;
    const lastSound = spoken.at(-1);
    narrator.explain([['es', 'Escucha cómo termina la frase.'], ['en', d.voice, 'hombre'],
      ['es', 'Al repetirla, conserva el sonido final de'], ['en', lastSound.en, 'hombre']]);
    const target = d.voice;
    card.append(el('p', 'Escucha la frase y graba tu versión.', 'gm30-sub'));
    const model = el('div', undefined, 'gm30-model');
    model.append(el('strong', target, 'gm30-target'));
    const mBtns = el('div', undefined, 'gm30-model-btns');
    const mb1 = btn(undefined, () => speakLine(target, 1), 'gm30-listen'); mb1.append(icon('volume-2', 18), el('span', 'Escuchar'));
    const mb2 = btn('Más lento', () => speakLine(target, 0.62), 'gm30-slow');
    mBtns.append(mb1, mb2); model.append(mBtns);
    card.append(model);
    /* mejora 23/50 enganche: modo «sin mirar» — la frase se tapa palabra a palabra hasta
     * decirla de memoria; destapar siempre a un toque, sin castigo. */
    const targetEl = model.querySelector('.gm30-target');
    const blindBtn = btn(undefined, null, 'gm30-slow gm-blind-btn');
    blindBtn.append(el('span', 'Ocultar una palabra'));
    blindBtn.setAttribute('aria-live', 'polite');
    let blindAt = 0;
    const blindWords = target.split(/\s+/).filter(Boolean);
    blindBtn.onclick = () => {
      if (blindAt >= blindWords.length) {
        blindAt = 0; targetEl.textContent = target;
        blindBtn.querySelector('span').textContent = 'Ocultar una palabra';
        return;
      }
      blindAt++;
      targetEl.replaceChildren(...blindWords.flatMap((w, i) => {
        const sp = el('span', w, i < blindAt ? 'gm-blind-word is-hidden' : 'gm-blind-word');
        if (i < blindAt) sp.setAttribute('aria-hidden', 'true');
        return i ? [document.createTextNode(' '), sp] : [sp];
      }));
      buzz(8);
      blindBtn.querySelector('span').textContent = blindAt >= blindWords.length
        ? 'Mostrar la frase'
        : 'Ocultar otra · ' + blindAt + ' de ' + blindWords.length;
      if (blindAt >= blindWords.length) { react('celebra'); narrator.explain([['es', 'Toda tapada. Ahora dila de memoria y grábate: eso es hablar de verdad.']]); }
    };
    card.append(blindBtn);
    const voicePhrase = d.phrases.find(p => target.startsWith(p[0].replace(/[.?!]$/, '')));
    if (voicePhrase) { const { wrap, note } = blocksRow(explainPhrase(voicePhrase[0], voicePhrase[1])); const help = el('details', undefined, 'gm-expand');
      help.append(el('summary', 'Repasar las palabras'), wrap, note);
      card.append(help); }
    const privacy = el('p', undefined, 'gm30-privacy');
    privacy.append(icon('locked', 14), el('span', ' Tu grabación se queda en este dispositivo.'));
    card.append(privacy);
    const recBtn = btn(undefined, null, 'gm30-rec');
    recBtn.append(icon('mic', 22), el('span', 'Grabar mi voz'));
    const status = el('p', 'Avanzas con ' + VOICE_PASS + ' puntos o tras ' + VOICE_ATTEMPTS_TO_PASS + ' intentos con voz.', 'gm30-rec-status');
    status.setAttribute('role', 'status');
    const result = el('div', undefined, 'gm30-voice-result'); result.hidden = true;
    const go = cta(isReview ? 'Terminar el repaso' : rescue ? 'Volver al examen' : 'Practicar con ayuda', () => isReview ? completeDay(true) : rescue ? stepExam() : stepGap());
    go.disabled = true; go.classList.add('is-off');
    let recording = false, starting = false, chunks = [], startedAt = 0, transcript = null, recToken = 0; /* ciclo 47: doble toque en Grabar no abre dos micrófonos; ciclo 49: la auto-parada de 15 s no corta tu segunda grabación */
    /* Medición EN VIVO de la voz (v2): un AnalyserNode escucha el micrófono MIENTRAS graba y guarda el RMS
     * cada 100 ms. Es la única medición fiable en iPhone: Safari no expone reconocimiento de voz a la web y
     * decodeAudioData suele fallar con el blob que graba su MediaRecorder — la v1, al fallar, puntuaba con
     * rms=0/silencio=1 por defecto y una frase bien dicha recibía 6/100. Nada de esto sale del dispositivo. */
    let liveSamples = null, liveCtx = null;
    function startLiveMeter(stream) {
      liveSamples = null;
      try {
        const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
        liveCtx = new AC();
        liveCtx.resume?.();
        const src = liveCtx.createMediaStreamSource(stream);
        const an = liveCtx.createAnalyser(); an.fftSize = 512;
        src.connect(an);
        const buf = new Float32Array(an.fftSize);
        const samples = [];
        every(() => {
          if (!recording) return;
          an.getFloatTimeDomainData(buf);
          let sum = 0; for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
          samples.push(Math.sqrt(sum / buf.length));
        }, 100);
        liveSamples = samples;
      } catch { liveSamples = null; /* sin medidor en vivo: se intenta decodificar, y si no, metrics:'none' */ }
    }
    function liveMetrics() {
      if (!liveSamples || !liveSamples.length) return null;
      let sumSq = 0, quiet = 0;
      for (const s of liveSamples) { sumSq += s * s; if (s < 0.012) quiet++; }
      return { rms: Math.sqrt(sumSq / liveSamples.length), silence: quiet / liveSamples.length, metrics: 'live' };
    }
    async function analyze(blob, seconds) {
      const live = liveMetrics();
      if (live) return voiceScore({ transcript, target, seconds, ...live, blobBytes: blob.size });
      let rms = 0, silence = 1, measured = false;
      try {
        const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
        const ctx = new AC();
        const buf = await ctx.decodeAudioData(await blob.arrayBuffer());
        const data = buf.getChannelData(0);
        let sum = 0, quiet = 0;
        const step = Math.max(1, Math.floor(data.length / 4000));
        let counted = 0;
        for (let i = 0; i < data.length; i += step) { const v = Math.abs(data[i]); sum += v * v; if (v < 0.012) quiet++; counted++; }
        rms = Math.sqrt(sum / Math.max(1, counted)); silence = quiet / Math.max(1, counted);
        measured = counted > 0;
        ctx.close?.();
      } catch { measured = false; }
      /* Si no se pudo medir NADA, no se finge silencio: voiceScore aplica el beneficio de la duda acotado. */
      if (!measured) return voiceScore({ transcript, target, seconds, metrics: 'none', blobBytes: blob.size });
      return voiceScore({ transcript, target, seconds, rms, silence, metrics: 'decode', blobBytes: blob.size });
    }
    function showScore(res, url) {
      result.hidden = false; result.replaceChildren();
      const pct = res.score;
      /* Intentos por frase, persistidos en el plan: solo cuentan los intentos CON VOZ detectada (hablar bajito
       * o con acento cuenta; el silencio y el ruido puro, no — no se puede «pasar» sin decir nada). */
      const prev = plan.days[d.n] || {};
      const attempts = (prev.voiceTries || 0) + (res.validVoice ? 1 : 0);
      const outcome = voiceAttemptOutcome({ score: pct, validVoice: res.validVoice, attempts });
      const passed = outcome !== 'retry';
      const ring = el('div', undefined, 'gm30-score' + (passed ? ' pass' : ' fail'));
      ring.append(el('strong', String(pct)), el('span', '/ 100'));
      result.append(ring);
      let noteText;
      if (outcome === 'pass') noteText = '¡Se te entiende! Puntaje aproximado ' + (res.mode === 'words' ? 'por las palabras que tu equipo reconoció' : 'por tu audio: duración, claridad y ritmo') + '.';
      else if (outcome === 'assisted') noteText = 'Pasas por constancia: lo intentaste ' + attempts + ' veces hablando, y eso también es aprender. Esta frase queda en tu repaso, con prioridad, para pulirla. Sigue.';
      else noteText = 'Te falta un poco: necesitas ' + VOICE_PASS + '. ' + (res.mode === 'words' && res.missing.length ? 'Repite estas palabras: ' + res.missing.join(', ') + '. ' : 'Escucha el modelo lento y dilo completo, con voz clara. ') + (res.validVoice ? 'Si lo intentas una vez más hablando, pasas igual y la frase queda en tu repaso.' : 'Ojo: no detecté tu voz (silencio o ruido no cuentan como intento).');
      result.append(el('p', noteText, 'gm30-score-note'));
      if (transcript && String(transcript).trim()) {
        const wf = renderWordFeedback(result, target, transcript, {
          onSlow: (t) => speakSlow(t, speakLine),
          onRetry: () => { if (!recording) recBtn.click(); },
        });
        recordPronunciation(storage, { day: d.n, phrase: target, accuracy: wf.accuracy, missed: wf.missed });
        if (wf.accuracy < 70) {
          const already = (plan.cards || []).some(c => c.day === d.n && !c.done && c.priority);
          if (!already) {
            plan.cards = plan.cards || [];
            plan.cards.push({ day: d.n, due: d.n, done: false, priority: true });
            writePlan(storage, plan);
          }
        }
      }
      /* mejora 17/50 enganche: «Dilo como él» — nota de parecido amable con el modelo, barra que se llena.
       * Solo con voz detectada; sin voz no se inventa parecido. Bandas de ánimo, nunca de vergüenza. */
      if (res.validVoice) {
        const like = el('div', undefined, 'gm-imita');
        const likeTxt = pct >= 85 ? '¡Casi su gemelo! Así suena un nativo.'
          : pct >= 65 ? 'Suenas muy parecido al modelo. Una toma más y lo clavas.'
          : pct >= VOICE_PASS ? 'Se te entiende y ya suena a la frase. Va saliendo.'
          : 'Primera toma: así empieza todo actor. Escúchalo lento y otra vez.';
        like.append(el('p', 'Dilo como él · parecido con el modelo: ' + pct + '%', 'gm-imita-title'));
        const track = el('div', undefined, 'gm-imita-track'); track.setAttribute('role', 'progressbar');
        track.setAttribute('aria-label', 'Parecido con el modelo: ' + pct + ' por ciento');
        track.setAttribute('aria-valuenow', String(pct)); track.setAttribute('aria-valuemin', '0'); track.setAttribute('aria-valuemax', '100');
        const fill = el('span', undefined, 'gm-imita-fill'); fill.style.width = '0%';
        track.append(fill);
        like.append(track, el('p', likeTxt, 'gm-imita-note'));
        result.append(like);
        later(() => { fill.style.width = pct + '%'; }, 60);
      }
      /* mejora 16/50 enganche: tu onda contra la onda nativa, lado a lado */
      try {
        const N = 28;
        const waveRow = (label, heights, cls) => {
          const row = el('div', undefined, 'gm-wave-row');
          const bars = el('span', undefined, 'gm-wave-bars ' + cls); bars.setAttribute('aria-hidden', 'true');
          heights.forEach(h => { const b = el('span'); b.style.height = Math.max(12, Math.min(100, h)) + '%'; bars.append(b); });
          row.append(el('span', label, 'gm-wave-label'), bars);
          return row;
        };
        const words = target.split(/\s+/).filter(Boolean);
        const nativeH = Array.from({ length: N }, (_, i) => 34 + ((words[i % words.length]?.length || 3) * 13 + (i * 17) % 29) % 62);
        const cmp = el('div', undefined, 'gm-wave-cmp');
        cmp.append(el('p', 'Tu voz contra la nativa', 'gm30-mini'), waveRow('Nativa', nativeH, 'is-native'));
        if (liveSamples && liveSamples.length > 3) {
          const peak = Math.max(...liveSamples, 0.001);
          const mineH = Array.from({ length: N }, (_, i) => {
            const a = Math.floor(i * liveSamples.length / N), b = Math.max(a + 1, Math.floor((i + 1) * liveSamples.length / N));
            return (Math.max(...liveSamples.slice(a, b)) / peak) * 100;
          });
          cmp.append(waveRow('Tu voz', mineH, 'is-mine'));
        }
        const hearNative = btn(undefined, () => speakLine(target, 1), 'gm30-listen');
        hearNative.append(icon('volume-2', 18), el('span', 'Escuchar la nativa'));
        cmp.append(hearNative);
        result.append(cmp);
      } catch {}
      if (url) { const a = el('audio'); a.src = url; a.className = 'gm30-audio'; result.append(el('p', 'Escúchate (solo existe en tu equipo):', 'gm30-mini'), a); }
      /* mejora 26/50 enganche: guardar tu mejor toma para la pantalla final */
      if (url && res.validVoice && (!bestTake || pct > bestTake.score)) bestTake = { url, score: pct, phrase: target };
      const dayRec = { ...prev, voiceTries: attempts };
      if (res.validVoice) dayRec.voiceLast = pct;
      if (outcome === 'pass') dayRec.voice = Math.max(prev.voice || 0, pct);
      if (outcome === 'assisted') {
        dayRec.voice = Math.max(prev.voice || 0, pct);
        dayRec.voiceAssisted = true;
        /* La frase pasa CON AYUDA: su tarjeta SRS entra ya, con prioridad y vencimiento cercano (+1 día). */
        const due = Math.min(30, d.n + 1);
        const existing = plan.cards.find(c => c.day === d.n && c.due === due && !c.done);
        if (existing) existing.priority = true;
        else plan.cards.push({ day: d.n, due, done: false, priority: true });
      }
      plan.days[d.n] = dayRec;
      writePlan(storage, plan);
    recordRouteActivity(storage);
      if (passed) {
        go.disabled = false; go.classList.remove('is-off');
        sfx('kelo.sfx.correct'); react('celebra'); buzz([18, 40, 18]);
        setSpeaker('otro'); showSubs(d.voice, shortWho(ep.who) + ' sonríe: te entendió. La escena sigue.');
        narrator.explain([['es', outcome === 'assisted' ? 'Pasaste por constancia, y eso también es aprender. La frase queda en tu repaso y la pulimos juntos.' : '¡Eso es! Se te entiende. La escena sigue porque tu voz la movió.']]);
      } else { sfx('kelo.sfx.wrong'); react('piensa'); narrator.explain([['es', 'Ensaya primero el final'], ['en', spoken.slice(-2).map(b => b.en).join(' '), 'hombre'],
        ['es', 'Ahora une esa parte al resto de la frase.'], ['en', d.voice, 'hombre']]); }
    }
    recBtn.onclick = async () => {
      if (recording) { try { recorder?.stop(); } catch {} try { recog?.stop(); } catch {} return; }
      if (starting) return; starting = true; // ciclo 47: mientras pide permiso, el segundo toque no abre otro stream huérfano
      transcript = null; chunks = [];
      try {
        narrator.cancel(); prepareMic();
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch { // ciclo 16: micrófono denegado no es callejón sin salida
        status.classList.add('error');
        status.textContent = 'No pude usar tu micrófono. Si fue el permiso, actívalo en tu navegador y toca «Grabar mi voz» otra vez. Y si hoy no se puede, no te quedas bloqueado: sigue y esta frase queda en tu repaso prioritario para decirla cuando el micrófono funcione.';
        if (!card.querySelector('.gm30-mic-rescue')) {
          const rescueBtn = cta('Seguir sin micrófono hoy · frase a mi repaso', () => {
            const due = Math.min(30, d.n + 1);
            const existing = plan.cards.find(c => c.day === d.n && c.due === due && !c.done);
            if (existing) existing.priority = true; else plan.cards.push({ day: d.n, due, done: false, priority: true });
            writePlan(storage, plan);
            go.disabled = false; go.classList.remove('is-off');
            status.textContent = 'Listo: la frase quedó en tu repaso prioritario. Toca el botón de seguir cuando quieras; tu voz la pulimos en el repaso.';
            rescueBtn.remove();
          });
          rescueBtn.classList.add('gm30-mic-rescue');
          status.after(rescueBtn);
        }
        starting = false; return;
      }
      if (disposed) { stream?.getTracks?.().forEach(t => t.stop()); stream = null; starting = false; return; } // ciclo 50: salir mientras pide permiso no abre el micrófono después
      try {
        recorder = new MediaRecorder(stream);
        recorder.ondataavailable = e => { if (e.data?.size) chunks.push(e.data); };
        recorder.onstop = async () => {
          recording = false;
          duckAmbience(false); // mejora 24/50: el ambiente vuelve al terminar de grabar
          try { liveCtx?.close?.(); } catch {} liveCtx = null;
          recBtn.classList.remove('recording'); stage.classList.remove('is-recording');
          recBtn.querySelector('span').textContent = 'Grabar otra vez';
          stream?.getTracks?.().forEach(t => t.stop()); stream = null;
          const seconds = (Date.now() - startedAt) / 1000;
          const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
          const url = URL.createObjectURL(blob);
          status.textContent = 'Procesando tu voz en tu equipo…';
          const res = await analyze(blob, seconds);
          if (!disposed) { status.textContent = 'Listo. Tu puntaje:'; showScore(res, url); }
        };
        recorder.start();
      } catch { recorder = null; }
      if (!recorder) { // ciclo 40: grabadora que no arranca no finge grabar ni deja callejón
        stream?.getTracks?.().forEach(t => t.stop()); stream = null;
        status.classList.add('error');
        status.textContent = 'Tu equipo no pudo grabar ahora. Toca «Grabar mi voz» otra vez, o sigue sin micrófono hoy: la frase queda en tu repaso prioritario.';
        if (!card.querySelector('.gm30-mic-rescue')) {
          const rescueBtn = cta('Seguir sin micrófono hoy · frase a mi repaso', () => {
            const due = Math.min(30, d.n + 1);
            const existing = plan.cards.find(c => c.day === d.n && c.due === due && !c.done);
            if (existing) existing.priority = true; else plan.cards.push({ day: d.n, due, done: false, priority: true });
            writePlan(storage, plan);
            go.disabled = false; go.classList.remove('is-off');
            status.textContent = 'Listo: la frase quedó en tu repaso prioritario. Toca el botón de seguir cuando quieras.';
            rescueBtn.remove();
          });
          rescueBtn.classList.add('gm30-mic-rescue');
          status.after(rescueBtn);
        }
        starting = false; return;
      }
      const SR = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
      if (SR) {
        try {
          recog = new SR(); recog.lang = 'en-US'; recog.interimResults = false; recog.maxAlternatives = 1;
          recog.onresult = e => { transcript = e.results?.[0]?.[0]?.transcript || transcript; };
          recog.onerror = () => {};
          recog.start();
        } catch { recog = null; }
      }
      recording = true; starting = false; startedAt = Date.now();
      duckAmbience(true); // mejora 24/50: el fondo baja para que tu voz mande
      startLiveMeter(stream);
      status.classList.remove('error');
      recBtn.classList.add('recording'); stage.classList.add('is-recording'); setSpeaker('tu'); narrator.cancel();
      recBtn.querySelector('span').textContent = 'Grabando… toca para parar';
      status.textContent = 'Te escucho: di la frase completa, en voz alta.';
      const myToken = ++recToken; later(() => { if (recording && recToken === myToken) { try { recorder?.stop(); } catch {} try { recog?.stop(); } catch {} } }, 15000); // ciclo 49: solo la grabación dueña del temporizador se para sola
    };
    /* ciclo 25: si hoy no puedes hablar en voz alta (bus, trabajo, timidez) no es callejón:
     * misma tarjeta prioritaria que el rescate de micrófono; la frase no se regala. */
    const quietBtn = cta('Hoy no puedo hablar en voz alta', () => {
      if (!go.disabled) { quietBtn.remove(); return; }
      const due = Math.min(30, d.n + 1);
      const existing = plan.cards.find(c => c.day === d.n && c.due === due && !c.done);
      if (existing) existing.priority = true; else plan.cards.push({ day: d.n, due, done: false, priority: true });
      writePlan(storage, plan);
      go.disabled = false; go.classList.remove('is-off');
      status.textContent = 'Sin culpa: la frase quedó en tu repaso prioritario para decirla en voz alta cuando puedas. Toca seguir.';
      quietBtn.remove();
    });
    quietBtn.classList.add('gm30-quiet-rescue');
    const reviewWords = card.querySelector('.gm-expand');
    card.append(recBtn, status, result);
    if (reviewWords) card.append(reviewWords);
    card.append(quietBtn, go);
    if (!isReview && !rescue) turnGame(card, model, 'Antes de hablar', voiceTurns(target), recBtn);
  }

  /* ——— Paso 9 · EXAMEN (recuperación sin apuntes, solo sobre lo explicado: 3 preguntas, 5 en hitos) ——— */
  function stepExam() {
    const QS = examQuestions(d, (n) => personalizeDay(DAYS[n - 1], plan.profile));
    let qi = Math.min(examQi, QS.length - 1);
    const ask = () => {
      const q = QS[qi];
      const card = shell(IX.exam, 'Examen · pregunta ' + (qi + 1) + ' de ' + QS.length, q.q, pistaExamen(d.n, qi, q.q));

      const timerSlot = el('div', undefined, 'gmp-tbar-slot');
      card.append(timerSlot);
      const opts = el('div', undefined, 'gm30-options');
      const fb = el('div', undefined, 'gm30-feedback'); fb.setAttribute('role', 'status'); fb.hidden = true;
      let answered = false;
      const byIndex = [];
      activeQTimer?.stop();
      activeQTimer = mountQuestionTimer({
        host: timerSlot,
        totalSeconds: computeQuestionSeconds({ dayN: d.n, isAudio: false, recentAccuracy: recentAcc() }),
        storage,
        getCombo: () => combo,
        onCriticalChange: setComboDanger,
        onTimeout: () => {
          if (answered) return;
          answered = true;
          const hadCombo = combo >= 2;
          sessionFails++; resetCombo();
          byIndex.forEach((x, j) => { x.disabled = true; if (j === q.correct) x.classList.add('right'); });
          fb.hidden = false; fb.className = 'gm30-feedback retry';
          fb.textContent = '⏱️ Se acabó el tiempo (sin bonus en esta). Respuesta correcta: «' + q.options[q.correct] + '». ' + q.why;
          triggerFailImpact({ root, host: fb, dayN: d.n, hadCombo, storage });
          missedQueue.add({ prompt: q.q, options: [...q.options], correct: q.correct });
          qi++; examQi = qi;
          fb.append(cta(qi >= QS.length ? 'Entendido · conversación final' : 'Entendido · siguiente pregunta', () => qi >= QS.length ? stepRoleplay() : ask()));
        },
      });
      for (const i of shuffledIdx(q.options.length)) {
        const b = btn(q.options[i], () => {
          if (answered) return; answered = true;
          activeQTimer?.stop();
          const ok = i === q.correct;
          const hadCombo = combo >= 2;
          fb.hidden = false; fb.className = 'gm30-feedback ' + (ok ? 'ok' : 'retry');
          fb.textContent = (ok ? 'Correcto. ' : 'Todavía no. ') + q.why; cheer(ok ? 'acierto' : 'fallo', [['es', q.why]]);
          sfx(ok ? 'kelo.sfx.correct' : 'kelo.sfx.wrong');
          byIndex.forEach((x, j) => { x.disabled = true; x.hidden = j !== q.correct && j !== i; if (j === q.correct) x.classList.add('right'); else if (j === i) x.classList.add('wrong'); });
          guide.open = false; root.closest('#scroll')?.scrollTo(0,0);
          if (ok) { qi++; examQi = qi; fb.append(cta(qi >= QS.length ? 'Entendido · conversación final' : 'Entendido · siguiente pregunta', () => qi >= QS.length ? stepRoleplay() : ask())); } // ciclo 18: la explicación del examen espera tu toque, sin auto-avance
          else {
            examFails[qi] = (examFails[qi] || 0) + 1;
            triggerFailImpact({ root, host: fb, dayN: d.n, hadCombo, storage });
            missedQueue.add({ prompt: q.q, options: [...q.options], correct: q.correct });
            if (examFails[qi] >= 2) fb.append(el('p', 'Segunda vez en esta pregunta, sin girar en círculo: la respuesta correcta es «' + q.options[q.correct] + '». Léela, repásala hablando y al volver ya la traes.', 'gm30-rescue-note')); // ciclo 32: el 2.º fallo ayuda de verdad
            const rescueBtn = cta('Repasar la frase hablando y reintentar', () => { rescue = true; stepVoice(); });
            fb.append(el('p', 'Practica la pronunciación y vuelve a esta pregunta.', 'gm30-rescue-note'), rescueBtn);
          }
        }, 'gm30-option');
        byIndex[i] = b;
        opts.append(b);
      }
      card.append(opts, fb);
    };
    ask();
  }

  /* ——— Paso 10 · CONVERSACIÓN FINAL HABLADA (Role-play) ——— */
  function stepRoleplay() {
    const story = storyForDay(d.n);
    const charName = shortWho(ep.who);
    const oficioExtra = oficioExtraForDay(readOficio(storage), d.n);

    // Construimos 3–4 turnos naturales con las frases del día (+ variante del oficio si aplica)
    const promptTemplates = [
      { en: 'Hi! Ready to practice? How do you say this in English?', es: '¡Hola! ¿Listo? ¿Cómo dices esto en inglés?' },
      { en: 'Good! Now answer me in English:', es: '¡Bien! Ahora respóndeme en inglés:' },
      { en: 'Great job! One more for our conversation:', es: '¡Muy bien! Una más para nuestra conversación:' },
    ];
    const basePhrases = d.phrases.slice(0, 3);
    const turns = basePhrases.map(([en, es], idx) => {
      const tpl = promptTemplates[idx % promptTemplates.length];
      return {
        prompt: idx === 0 && d.n === 1 ? 'Good morning! Excuse me, can you help me?' : tpl.en,
        promptEs: idx === 0 && d.n === 1 ? '¡Buenos días! Disculpe, ¿puede ayudarme?' : tpl.es,
        target: en,
        targetEs: es,
        tag: null,
      };
    });
    if (oficioExtra?.reply) {
      turns.push({
        prompt: oficioExtra.prompt,
        promptEs: oficioExtra.promptEs,
        target: oficioExtra.reply,
        targetEs: oficioExtra.replyEs,
        tag: (oficioExtra.oficio?.emoji || '💼') + ' Tu trabajo · ' + (oficioExtra.oficio?.short || 'Extra'),
      });
    }

    let turnIdx = 0;
    let rpRecog = null;
    const SR = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;

    function speakChar(text, rate = 0.95) {
      try {
        const ss = globalThis.speechSynthesis;
        if (ss && typeof globalThis.SpeechSynthesisUtterance === 'function') {
          ss.cancel();
          const u = new globalThis.SpeechSynthesisUtterance(String(text || ''));
          u.lang = 'en-US';
          u.rate = rate;
          const vs = ss.getVoices?.() || [];
          const en = vs.find(v => /^en[-_]US/i.test(v.lang)) || vs.find(v => /^en/i.test(v.lang));
          if (en) u.voice = en;
          ss.speak(u);
          return;
        }
      } catch {}
      speakLine(text, rate);
    }

    function drawTurn() {
      if (rpRecog) { try { rpRecog.stop(); } catch {} rpRecog = null; }
      const t = turns[turnIdx];
      const card = shell(
        IX.roleplay,
        'Turno ' + (turnIdx + 1) + ' de ' + turns.length,
        'Conversación final con ' + charName,
        'defer',
        turnIdx
      );
      card.classList.add('gm-roleplay-card');

      // Indicador de turnos
      const dots = el('div', undefined, 'gm-rp-dots');
      dots.setAttribute('aria-label', 'Turno ' + (turnIdx + 1) + ' de ' + turns.length);
      turns.forEach((_, i) => {
        const dot = el('span', undefined, i < turnIdx ? 'is-done' : i === turnIdx ? 'is-now' : '');
        dots.append(dot);
      });
      dots.append(card.querySelector(':scope > .gm30-kicker'));
      card.append(dots);

      // Iconos accesibles junto al diálogo; el nombre queda en aria-label y en el título.
      const audioIcon = (kind, label, handler) => {
        const control = btn(undefined, handler, 'gm-rp-icon');
        control.setAttribute('aria-label', label);
        control.title = label;
        if (kind === 'slow') {
          const turtle = el('span', '🐢', 'gm-rp-slow');
          turtle.setAttribute('aria-hidden', 'true');
          control.append(turtle);
          return control;
        }
        const ns = 'http://www.w3.org/2000/svg';
        const svg = document.createElementNS(ns, 'svg');
        for (const [attr, value] of Object.entries({
          viewBox: '0 0 24 24', width: '21', height: '21', fill: 'none',
          stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round',
          'stroke-linejoin': 'round', 'aria-hidden': 'true', focusable: 'false',
        })) svg.setAttribute(attr, value);
        for (const dPath of ['M11 5 6 9H3v6h3l5 4V5z', 'M15 8.5a5 5 0 0 1 0 7', 'M18.5 5a10 10 0 0 1 0 14']) {
          const path = document.createElementNS(ns, 'path');
          path.setAttribute('d', dPath);
          svg.append(path);
        }
        control.append(svg);
        return control;
      };

      // Escena abierta: avatar del personaje + burbuja de diálogo
      const actorRow = el('div', undefined, 'gm-rp-actor');
      const avWrap = el('div', undefined, 'gm-rp-avatar');
      const charArt = typeof characterArt === 'function' ? characterArt(ep.who || charName) : null;
      const initials = charName.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase() || 'K';
      if (typeof charArt === 'string' && charArt.trim().startsWith('<svg')) {
        avWrap.innerHTML = charArt;
        avWrap.classList.add('has-svg');
        avWrap.setAttribute('aria-hidden', 'true');
      } else if (charArt?.src) {
        const img = el('img'); img.src = charArt.src; img.alt = charName;
        img.onerror = () => { avWrap.replaceChildren(); avWrap.textContent = initials; };
        avWrap.append(img);
      } else {
        avWrap.textContent = initials;
      }
      const bubble = el('div', undefined, 'gm-rp-bubble');
      const bEn = el('p', t.prompt, 'gm-rp-en'); bEn.lang = 'en';
      const bEs = el('p', t.promptEs, 'gm-rp-es');
      const audioRow = el('div', undefined, 'gm-rp-audio');
      const hearBtn = audioIcon('listen', 'Escuchar a ' + charName, () => speakChar(t.prompt, 0.95));
      const slowBtn = audioIcon('slow', 'Escúchalo lento', () => speakSlow(t.prompt, speakLine));
      audioRow.append(hearBtn, slowBtn);
      const bubbleHead = el('div', undefined, 'gm-rp-bubble-head');
      bubbleHead.append(el('span', charName, 'gm-rp-who'), audioRow);
      bubble.append(bubbleHead, bEn, bEs);
      actorRow.append(avWrap, bubble);
      card.append(actorRow);

      // Objetivo de respuesta del alumno
      const goal = el('div', undefined, 'gm-rp-goal');
      const gTarget = el('strong', t.target, 'gm-rp-target'); gTarget.lang = 'en';
      const goalHead = el('div', undefined, 'gm-rp-goal-head');
      const goalLabel = el('div', undefined, 'gm-rp-goal-label');
      goalLabel.append(el('span', 'Tu respuesta en inglés', 'gm-rp-goal-kicker'));
      if (t.tag) goalLabel.append(el('span', t.tag, 'gm-rp-tag'));
      const replyHear = audioIcon('listen', 'Oír mi respuesta', () => speakChar(t.target, 0.95));
      const modelSlow = audioIcon('slow', 'Oír mi respuesta lento', () => speakSlow(t.target, speakLine));
      const replyAudio = el('div', undefined, 'gm-rp-audio');
      replyAudio.append(replyHear, modelSlow);
      goalHead.append(goalLabel, replyAudio);
      goal.append(
        goalHead,
        gTarget,
        el('p', t.targetEs, 'gm-rp-target-es')
      );
      card.append(goal);

      const fbArea = el('div', undefined, 'gm-rp-fb');
      fbArea.setAttribute('role', 'status');
      card.append(fbArea);

      const fallbackWrap = el('div', undefined, 'gm-rp-fallback');
      fallbackWrap.hidden = true;
      card.append(fallbackWrap);

      let turnDone = false;

      const finishTurn = (labelText) => {
        if (turnDone) return;
        turnDone = true;
        micBtn.remove();
        const isLast = turnIdx + 1 >= turns.length;
        const nextBtn = cta(
          labelText || (isLast ? 'Entendido · ver mi resultado' : 'Siguiente turno'),
          () => { if (isLast) { if (missedQueue.size > 0) stepSaveScore(); else completeDay(false); } else { turnIdx++; drawTurn(); } }
        );
        nextBtn.classList.add('gm-pro-inbar');
        card.append(nextBtn);
        syncProBar();
      };

      const showFallback = (reasonText) => {
        fallbackWrap.hidden = false;
        fallbackWrap.replaceChildren();
        fallbackWrap.append(el('p', reasonText || 'Tu navegador no activó el micrófono aquí. Elige tu respuesta tocando:', 'gm-rp-fallback-note'));
        // Construye 3 opciones: la correcta + 2 distractores del mismo día
        const others = d.phrases.map(p => p[0]).filter(p => p !== t.target);
        const distractors = others.slice(0, 2);
        while (distractors.length < 2) distractors.push(distractors.length === 0 ? 'Sorry, I do not understand.' : 'See you tomorrow, thank you.');
        const allOpts = [t.target, ...distractors];
        const optWrap = el('div', undefined, 'gm-rp-opts');
        for (const oi of shuffledIdx(allOpts.length)) {
          const txt = allOpts[oi];
          const b = btn(txt, () => {
            if (turnDone) return;
            const ok = txt === t.target;
            if (ok) {
              b.classList.add('right');
              optWrap.querySelectorAll('button').forEach(x => { x.disabled = true; });
              sfx('kelo.sfx.correct'); react('celebra'); combo++; sessionRight++; paintCombo();
              fbArea.replaceChildren();
              fbArea.append(el('p', '¡Perfecto! Así respondes en la vida real.', 'gm-rp-ok'));
              finishTurn();
            } else {
              b.classList.add('wrong'); b.disabled = true;
              sfx('kelo.sfx.wrong'); react('piensa');
              fbArea.replaceChildren();
              fbArea.append(el('p', 'Casi. Prueba la frase que practicaste arriba.', 'gm-rp-retry'));
            }
          }, 'gm30-option');
          b.lang = 'en';
          optWrap.append(b);
        }
        fallbackWrap.append(optWrap);
      };

      const handleTranscript = (heard) => {
        fbArea.replaceChildren();
        const wf = renderWordFeedback(fbArea, t.target, heard, {
          onSlow: (txt) => speakSlow(txt, speakLine),
          onRetry: () => {
            if (turnDone) return;
            fbArea.replaceChildren();
            startListening();
          },
        });
        recordPronunciation(storage, { day: d.n, phrase: t.target, accuracy: wf.accuracy, missed: wf.missed });
        later(() => {
          const sc = root.closest('#scroll');
          if (!sc || !fbArea.isConnected) return;
          const limit = (!proBar.hidden ? proBar.getBoundingClientRect().top : window.innerHeight) - 12;
          const bottom = card.getBoundingClientRect().bottom;
          if (bottom > limit + 1) sc.scrollBy({ top: Math.ceil(bottom - limit), behavior: reduced() ? 'auto' : 'smooth' });
        }, 60);
        if (wf.accuracy < 70) {
          const already = (plan.cards || []).some(c => c.day === d.n && !c.done && c.priority);
          if (!already) {
            plan.cards = plan.cards || [];
            plan.cards.push({ day: d.n, due: d.n, done: false, priority: true });
            writePlan(storage, plan);
          }
        }
        if (wf.accuracy >= 50) {
          sfx('kelo.sfx.correct'); react('celebra'); combo++; sessionRight++; paintCombo();
          finishTurn();
        } else {
          sfx('kelo.sfx.wrong'); react('anima');
          fbArea.append(el('p', 'Inténtalo una vez más o escucha lento. También puedes avanzar si ya lo practicaste.', 'gm-rp-retry'));
          const skipTurn = btn('Continuar de todas formas', () => finishTurn(), 'gm-pron-btn');
          fbArea.append(skipTurn);
        }
      };

      // Botón principal único en la barra inferior: micrófono
      const micBtn = btn(undefined, null, 'gm30-cta gm-rp-mic gm-pro-inbar');
      micBtn.append(icon('mic', 20), el('span', 'Responder en voz alta'));

      function startListening() {
        if (!SR) {
          showFallback('Este navegador no tiene reconocimiento de voz. Elige tu respuesta tocando:');
          return;
        }
        try {
          if (rpRecog) { try { rpRecog.stop(); } catch {} }
          rpRecog = new SR();
          rpRecog.lang = 'en-US';
          rpRecog.interimResults = false;
          rpRecog.maxAlternatives = 1;
          micBtn.classList.add('is-listening');
          micBtn.querySelector('span').textContent = 'Escuchando… habla ahora';
          let gotResult = false;
          rpRecog.onresult = (ev) => {
            gotResult = true;
            const heard = ev.results?.[0]?.[0]?.transcript || '';
            micBtn.classList.remove('is-listening');
            micBtn.querySelector('span').textContent = 'Responder en voz alta';
            handleTranscript(heard);
          };
          rpRecog.onerror = (ev) => {
            micBtn.classList.remove('is-listening');
            micBtn.querySelector('span').textContent = 'Responder en voz alta';
            const denied = ev?.error === 'not-allowed' || ev?.error === 'service-not-allowed';
            showFallback(denied
              ? 'El permiso del micrófono está bloqueado. Puedes responder tocando la opción correcta:'
              : 'No se pudo escuchar el micrófono ahora. Puedes responder tocando o intentar otra vez:');
          };
          rpRecog.onend = () => {
            micBtn.classList.remove('is-listening');
            micBtn.querySelector('span').textContent = 'Responder en voz alta';
            if (!gotResult && !turnDone && fallbackWrap.hidden) {
              fbArea.replaceChildren(el('p', 'No escuché tu voz. Toca el micrófono otra vez o responde tocando.', 'gm-rp-retry'));
            }
          };
          rpRecog.start();
        } catch {
          micBtn.classList.remove('is-listening');
          micBtn.querySelector('span').textContent = 'Responder en voz alta';
          showFallback('No pudimos iniciar el micrófono aquí. Elige tu respuesta tocando:');
        }
      }

      micBtn.addEventListener('click', () => {
        if (turnDone) return;
        startListening();
      });

      const tapAlt = btn('Prefiero responder tocando', () => showFallback('Elige la respuesta que dirías en esta escena:'), 'gm-rp-alt-link');
      card.append(tapAlt, micBtn);
      syncProBar();

      // Si no hay SpeechRecognition en el navegador, muestra el respaldo de inmediato sin bloquear
      if (!SR) {
        micBtn.remove();
        tapAlt.hidden = true;
        showFallback('Tu navegador no admite reconocimiento de voz aquí. Elige tu respuesta tocando:');
        syncProBar();
      } else {
        later(() => speakChar(t.prompt, 0.95), 250);
      }
    }

    drawTurn();
  }

  function stepSaveScore() {
    disposeTimersOnly();
    const card = shell(STEP_NAMES.length - 1, 'Salva tu puntuación', 'Recupera XP en las que fallaste hoy.', [['es', 'Antes de cerrar el episodio, recupera los puntos que se escaparon hoy. Sin reloj, tú puedes.']]);
    root.classList.add('gml-save-score');
    setCamera('turn');
    if (liveLabel) liveLabel.textContent = 'Salva tu puntuación';
    try { gmlNarratorControls.set(mentorBubble, nControls.wrap); gmlSplitBubbles(mentorBubble); } catch {}
    renderSaveScoreStep({
      host: card,
      missed: missedQueue.list(),
      onRecoverXp: (xpGain) => {
        plan.xp = (plan.xp || 0) + xpGain;
        writePlan(storage, plan);
        xpChip.textContent = (plan.xp || 0) + ' XP';
      },
      onDone: () => completeDay(false),
    });
  }

    /* ——— Paso 10 · RESULTADO ——— */
  function completeDay(reviewOnly) {
    disposeTimersOnly();
    let streakBefore = 0; try { streakBefore = routeStreak(storage); } catch {}
    const first = !plan.days[d.n]?.done;
    plan.days[d.n] = { ...(plan.days[d.n] || {}), done: true }; /* ciclo 35: sin hablar no se inventa puntaje de voz; el real ya lo guardó showScore */
    if (isReview) {
      for (const c of plan.cards) if (c.day === d.n && !c.done && c.due <= (currentPlanDay())) c.done = true;
    }
    const boostNow = !isReview ? activeXpBoost(storage) : { active: false, multiplier: 1 };
    const earnedXp = first && !isReview ? d.xp * boostNow.multiplier : 0;
    if (first && !isReview) {
      plan.xp = (plan.xp || 0) + earnedXp;
      for (const cardSrs of srsCardsFor(d.n)) if (!plan.cards.some(c => c.day === cardSrs.day && c.due === cardSrs.due)) plan.cards.push(cardSrs);
    }
    writePlan(storage, plan);
    if (first && !isReview) { try { storage.setItem('kelo-ganar-mas-unlock-v1', String(d.n)); } catch {} }
    recordRouteActivity(storage);
    xpChip.textContent = (plan.xp || 0) + ' XP';
    resetCombo();
    if (!isReview && readResume()) try { storage.removeItem(RESUME_KEY); } catch {}
    if (first && !isReview) try{window.KeloArbolBus?.desbloquear(d.words||[],'Curso','Día '+d.n+' completado')}catch(e){} // 🌳 +10 a cada palabra del día (solo gancho; curso intacto)
    const card = shell(STEP_NAMES.length - 1, isReview ? 'Repaso hecho' : 'Día ' + d.n + ' completado', isReview ? 'Memoria refrescada.' : 'Hoy hablaste inglés.', [['es', isReview ? 'Repaso completo. Tu memoria en inglés está más firme hoy.' : 'Episodio ' + d.n + ' ganado. Mira tus resultados, protagonista.']]);
    root.classList.add('gml-results');
    if (liveLabel) liveLabel.textContent = isReview ? 'Repaso listo' : 'Episodio ganado';
    try { gmlNarratorControls.set(mentorBubble, nControls.wrap); gmlSplitBubbles(mentorBubble); } catch {}
    if (!reduced()) celebrate(card, { pieces: 24 });
    const totalAns = sessionRight + sessionFails;
    const accPct = totalAns ? Math.round((sessionRight / totalAns) * 100) : 100;
    let doneStreak = 0;
    for (let n = d.n; n >= 1 && plan.days[n]?.done; n--) doneStreak++;
    const summary = el('div', undefined, 'gm-pro-summary');
    summary.setAttribute('aria-label', 'Resumen de la lección');
    const mkStat = (cls, label, targetVal, suffix = '') => {
      const boxStat = el('div', undefined, 'gm-pro-stat ' + cls);
      const valWrap = el('strong', undefined, 'gm-pro-stat-val');
      const numEl = el('span', '0');
      valWrap.append(numEl);
      if (suffix) valWrap.append(el('span', suffix));
      countUp(numEl, targetVal);
      boxStat.append(valWrap, el('span', label, 'gm-pro-stat-lbl'));
      return boxStat;
    };
    const realStreakNow = Math.max(1, computeStreakStatus(storage, readActivity(storage)).streak);
    summary.append(
      mkStat('gm-pro-stat--xp', first && !isReview ? (boostNow.active ? 'XP (2× activo)' : 'XP ganados') : 'XP totales', first && !isReview ? earnedXp : plan.xp || 0),
      mkStat('gm-pro-stat--acc', 'Precisión', accPct, '%'),
      mkStat('gm-pro-stat--streak', realStreakNow === 1 ? 'Día seguido' : 'Días seguidos', realStreakNow)
    );
    card.append(summary);
    const doneTotalNow = DAYS.filter(x => plan.days?.[x.n]?.done).length;
    card.append(renderTodayLearned({ dayN: d.n, storage, doneCount: doneTotalNow }));
    if (!isReview) {
      const oficioNow = oficioById(readOficio(storage));
      const nextDayObj = DAYS[d.n];
      card.append(renderClosingRetention({
        storage,
        dayN: d.n,
        nextDayTitle: nextDayObj ? nextDayObj.title : '',
        oficioShort: oficioNow ? oficioNow.short : '',
        keyPhraseEn: d.voice || d.phrases?.[0]?.[0] || '',
        keyPhraseEs: d.phrases?.[0]?.[1] || '',
        onSpeak: (phrase) => speakLine(phrase, 0.95),
        onOpenChest: () => { sfx('chest'); buzz([14, 35, 20]); },
        onNextDay: nextDayObj && onNext ? () => { dispose(); onNext(d.n + 1); } : null,
        onAwardXp: (bonus) => {
          plan.xp = (plan.xp || 0) + bonus;
          writePlan(storage, plan);
          xpChip.textContent = (plan.xp || 0) + ' XP';
        },
      }));
      recordSpokenPhrase(storage, d.voice || d.phrases?.[0]?.[0] || '');
      const spokenTotal = readHabit(storage).spokenCount;
      if (spokenTotal > 0) {
        card.append(el('p', '🗣️ Llevas ' + spokenTotal + (spokenTotal === 1 ? ' frase dicha en voz alta' : ' frases dichas en voz alta') + ' en el curso.', 'gmh-close-spoken'));
      }
      card.append(renderRoutineAnchor(storage, { onPick: () => sfx('shadow') }));
      card.append(renderLightningRound({
        dayObj: d,
        allDays: DAYS,
        profile: plan.profile,
        storage,
        onAwardXp: (bonus) => {
          plan.xp = (plan.xp || 0) + bonus;
          writePlan(storage, plan);
          xpChip.textContent = (plan.xp || 0) + ' XP';
        },
      }));
    }
    /* Fase 2 · Racha semanal real (7 días desde readActivity/routeStreak) + meta diaria */
    {
      const actSet = new Set(readActivity(storage));
      const realStreak = routeStreak(storage);
      const dayLabels = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
      const weekBox = el('section', undefined, 'gm-pro-week');
      weekBox.setAttribute('aria-label', 'Tu semana de práctica');
      const wHead = el('div', undefined, 'gm-pro-week-head');
      wHead.append(
        el('strong', 'Tu semana', 'gm-pro-week-title'),
        el('span', '🔥 ' + (realStreak === 1 ? '1 día seguido' : realStreak + ' días seguidos'), 'gm-pro-week-badge')
      );
      const strip = el('div', undefined, 'gm-pro-week-strip');
      const now = new Date(); now.setHours(12, 0, 0, 0);
      for (let offset = 6; offset >= 0; offset--) {
        const dt = new Date(now); dt.setDate(now.getDate() - offset);
        const key = dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0');
        const active = actSet.has(key);
        const isToday = offset === 0;
        const cell = el('div', undefined, 'gm-pro-wday' + (active ? ' is-active' : '') + (isToday ? ' is-today' : ''));
        const dot = el('span', active ? '✓' : '', 'gm-pro-wdot');
        dot.setAttribute('aria-hidden', 'true');
        cell.append(dot, el('span', dayLabels[dt.getDay()], 'gm-pro-wlbl'));
        cell.setAttribute('aria-label', (isToday ? 'Hoy' : key) + (active ? ': practicado' : ': sin práctica'));
        strip.append(cell);
      }
      weekBox.append(wHead, strip);
      card.append(weekBox);
      if (!isReview) {
        const META_KEY_Q = 'kelo-ganar-mas-meta-v1';
        const todayStr = new Date().toDateString();
        let metaQ = { date: todayStr, goal: 1, done: 0 };
        try {
          const v = JSON.parse(storage.getItem(META_KEY_Q) || 'null');
          if (v && v.date === todayStr) metaQ = v;
          else if (v && v.goal) metaQ.goal = v.goal;
        } catch {}
        const doneAfter = (metaQ.done || 0) + 1;
        const goalVal = Math.max(1, metaQ.goal || 1);
        const qWrap = el('div', undefined, 'gm-pro-quest');
        qWrap.append(questCard({
          title: 'Meta diaria · ' + Math.min(doneAfter, goalVal) + '/' + goalVal + (goalVal === 1 ? ' lección' : ' lecciones'),
          value: goalVal,
          current: doneAfter
        }));
        card.append(qWrap);
      }
    }
    /* Fase 2 · Repaso opcional de 1 minuto si hay tarjetas SRS vencidas */
    if (!isReview && onReview) {
      const dueNow = dueCards(plan, Math.min(currentPlanDay(), 30));
      if (dueNow.length > 0) {
        const revBox = el('section', undefined, 'gm-pro-review');
        revBox.setAttribute('aria-label', 'Repaso rápido opcional');
        const revCopy = el('div', undefined, 'gm-pro-review-copy');
        revCopy.append(
          el('strong', '⚡ Repaso rápido (1 min)', 'gm-pro-review-title'),
          el('p', dueNow.length === 1 ? 'Tienes 1 frase lista para reforzar ahora.' : 'Tienes ' + dueNow.length + ' frases listas para reforzar ahora.', 'gm-pro-review-sub')
        );
        const revActions = el('div', undefined, 'gm-pro-review-actions');
        const goRev = btn('Repasar ahora', () => { dispose(); onReview(dueNow[0].day); }, 'gm-pro-review-go');
        const skipRev = btn('Ahora no', () => { revBox.hidden = true; }, 'gm-pro-review-skip');
        revActions.append(goRev, skipRev);
        revBox.append(revCopy, revActions);
        card.append(revBox);
      }
    }
    /* mejora 29/50 enganche: monedas doradas que caen mientras el XP cuenta */
    if (first && !isReview && !reduced()) {
      const coins = el('div', undefined, 'gm-coins'); coins.setAttribute('aria-hidden', 'true');
      for (let i = 0; i < 9; i++) { const c = el('span', '🪙', 'gm-coin'); c.style.animationDelay = (i * 0.13) + 's'; coins.append(c); }
      card.append(coins);
    }
    const next = DAYS[d.n]; // el siguiente día (índice n = día n+1)
    card.append(el('p', isReview ? 'Esta frase vuelve a su ciclo de repaso. Lo que se repite en voz alta, se queda.' :
      d.n >= 30 ? 'Ruta de 30 días completada. Ya conversas en los temas de tu vida — y sigues aprendiendo: el repaso SRS y las lecciones de profundización te mantienen subiendo.' :
      'Siguiente: «' + next.title + '». ' + next.hook + ' Y tus repasos de hoy vuelven en 1, 3, 7 y 14 días, justo antes de que los olvides.', 'gm30-sub'));
    if (MILESTONE_TXT[d.n]) { const mile = el('p', undefined, 'gm30-milestone'); mile.append(icon('cap', 16), el('span', ' ' + actOf(d.n).finale + ' ' + MILESTONE_TXT[d.n])); card.append(mile); }
    if (!isReview) {
      const story = storyForDay(d.n);
      const cliff = el('div', undefined, 'gm30-cliff');
      if (story?.milestoneLabel) cliff.append(el('span', '👑 ' + story.milestoneLabel, 'gm-story-milestone'));
      cliff.append(
        el('span', d.n >= 30 ? 'FIN DE TEMPORADA' : 'EN EL PRÓXIMO EPISODIO…', 'gm30-mini'),
        el('p', story?.teaser || ep.cliff)
      );
      card.append(cliff);
      card.append(renderReminderControl(storage, { compact: false }));
      scheduleLocalReminder(storage);
      sendPushHeartbeat(storage, { studiedNow: true });
    }
    /* Créditos de episodio: tú como protagonista, el personaje y Kelffren; próximo episodio como póster. */
    const credits = el('div', undefined, 'gm-credits');
    const profName = (plan.profile?.name || '').trim();
    credits.append(el('span', 'CRÉDITOS DEL EPISODIO ' + d.n, 'gm30-mini'),
      el('p', 'Protagonista · ' + (profName ? profName + ' (tú)' : 'Tú'), 'gm-credit'),
      el('p', 'Con · ' + ep.who, 'gm-credit'),
      el('p', 'Mentor · Kelffren', 'gm-credit'),
      el('p', 'Tu voz · grabada solo en tu teléfono', 'gm-credit'));
    card.append(credits);
    /* mejora 26/50 enganche: pantalla final con tu mejor frase grabada, lista para
     * reproducir y compartir. Sin grabación hoy, se dice honesto y suena el modelo. */
    {
      const best = el('div', undefined, 'gm-best');
      if (bestTake) {
        best.append(el('p', '🏆 Tu mejor frase de hoy · ' + bestTake.score + '/100', 'gm-best-title'),
          el('strong', '«' + bestTake.phrase + '»', 'gm-best-phrase'));
        const a = el('audio'); a.src = bestTake.url; a.className = 'gm30-audio gm-best-audio';
        best.append(a);
        const shareBtn = btn(undefined, async () => {
          const txt = 'Hoy dije en inglés: «' + bestTake.phrase + '» (' + bestTake.score + '/100) · Día ' + d.n + ' de Inglés para Ganar Más · @keloacademy';
          try { if (navigator.share) { await navigator.share({ text: txt }); return; } throw 0; }
          catch { try { await navigator.clipboard.writeText(txt); shareBtn.querySelector('span').textContent = 'Copiado · pégalo donde quieras'; } catch {} }
        }, 'gm-best-share');
        shareBtn.append(icon('share', 18), el('span', 'Compartir mi frase'));
        best.append(shareBtn, el('p', 'Tu voz solo existe en tu teléfono: al compartir va el texto, nunca tu grabación.', 'gm-best-note'));
      } else {
        best.append(el('p', '🏆 Tu frase de hoy', 'gm-best-title'),
          el('strong', '«' + d.voice + '»', 'gm-best-phrase'),
          el('p', 'Hoy no quedó grabación (sin micrófono o sin voz alta): mañana la grabas y aquí sonará tu mejor toma.', 'gm-best-note'));
        const hear = btn(undefined, () => speakLine(d.voice, 1), 'gm30-listen');
        hear.append(icon('volume-2', 18), el('span', 'Oír cómo suena'));
        best.append(hear);
      }
      card.append(best);
    }
    /* mejora 27/50 enganche: «una más y desbloqueas…» — el premio siguiente visible y tapado a medias */
    if (!isReview && d.n < 30) {
      const w = next.phrases[0][0].split(/\s+/);
      const masked = w.slice(0, 2).join(' ') + ' ' + w.slice(2).map(x => '•'.repeat(Math.min(x.length, 6))).join(' ');
      const un = el('div', undefined, 'gm-unlock');
      un.append(el('p', '🔓 Una más y desbloqueas…', 'gm-unlock-title'),
        el('strong', '«' + masked + '»', 'gm-unlock-phrase'),
        el('p', 'Esa es la primera frase de mañana («' + next.title + '»). Una lección más y es tuya.', 'gm-unlock-txt'));
      card.append(un);
    }
    /* mejora 28/50 enganche: resumen de poder — «hoy ya puedes decir» con check animado por frase */
    {
      const power = el('div', undefined, 'gm-power');
      power.append(el('p', '💪 Hoy ya puedes decir', 'gm-power-title'));
      d.phrases.forEach(([en], i) => {
        const row = el('p', undefined, 'gm-power-row'); row.style.animationDelay = (i * 0.22) + 's';
        row.append(el('span', '✓', 'gm-power-check'), el('span', en));
        power.append(row);
      });
      card.append(power);
    }
    /* mejora 30/50 enganche: nivel y título con insignia y barra al siguiente título */
    {
      const TITLES = [[0, 'Novato'], [150, 'Superviviente'], [400, 'Vecino del Bronx'], [800, 'Voz de la calle'], [1400, 'Casi nativo'], [2200, 'Leyenda del Bronx']];
      const xp = plan.xp || 0;
      let li = 0; TITLES.forEach(([min], i) => { if (xp >= min) li = i; });
      const cur = TITLES[li], nxt = TITLES[li + 1];
      const lvl = el('div', undefined, 'gm-level');
      lvl.append(el('p', '🏅 Nivel ' + (li + 1) + ' · ' + cur[1], 'gm-level-title'));
      if (nxt) {
        const pct = Math.min(100, Math.round(((xp - cur[0]) / (nxt[0] - cur[0])) * 100));
        const track = el('div', undefined, 'gm-level-track'); track.setAttribute('role', 'progressbar');
        track.setAttribute('aria-label', 'Camino a ' + nxt[1] + ': ' + pct + ' por ciento');
        const fill = el('span', undefined, 'gm-level-fill'); fill.style.width = '0%'; track.append(fill);
        lvl.append(track, el('p', 'Te faltan ' + (nxt[0] - xp) + ' XP para ser «' + nxt[1] + '».', 'gm-level-txt'));
        later(() => { fill.style.width = pct + '%'; }, 80);
      } else lvl.append(el('p', 'Título máximo. La calle ya te conoce.', 'gm-level-txt'));
      card.append(lvl);
    }
    /* mejora 31/50 enganche: deuda abierta — la primera frase de mañana suena 2 s y se corta */
    if (!isReview && d.n < 30) {
      const debt = el('div', undefined, 'gm-debt');
      debt.append(el('p', '🎧 Escucha 2 segundos de mañana…', 'gm-debt-title'));
      const hearBtn = btn(undefined, () => {
        speakPhrase(next.phrases[0][0], 1);
        later(() => { note.hidden = false; }, 2000);
      }, 'gm30-listen');
      hearBtn.append(icon('volume-2', 18), el('span', 'Oír el adelanto'));
      const note = el('p', '…y ahí se corta. Mañana la dices tú, completa. ¿Te quedas con la duda?', 'gm-debt-txt');
      note.hidden = true;
      debt.append(hearBtn, note);
      card.append(debt);
    }
    /* mejora 33/50 enganche: racha con llama que crece por día seguido, sin culpa si se rompe */
    {
      let streak = 0;
      for (let n = d.n; n >= 1 && plan.days[n]?.done; n--) streak++;
      const fire = el('div', undefined, 'gm-streak');
      const flame = el('span', '🔥', 'gm-streak-flame');
      flame.style.fontSize = Math.min(26 + streak * 3, 52) + 'px';
      fire.append(flame, el('p', streak > 1 ? 'Racha de ' + streak + ' días seguidos. La llama crece contigo.' : 'Tu llama encendió hoy. Mañana crece.',
        'gm-streak-txt'),
        el('p', 'Y si un día no puedes, no pasa nada: la llama te espera, sin culpa.', 'gm-streak-note'));
      card.append(fire);
    }
    /* mejora 34/50 enganche: meta diaria elegida por ti (1, 2 o 3 lecciones) con anillo que se cierra.
     * Clave separada: nunca toca el progreso del curso. */
    if (!isReview) {
      const META_KEY = 'kelo-ganar-mas-meta-v1';
      const today = new Date().toDateString();
      let meta = { date: today, goal: 1, done: 0 };
      try { const v = JSON.parse(storage.getItem(META_KEY) || 'null'); if (v && v.date === today) meta = v; else if (v) meta.goal = v.goal || 1; } catch {}
      meta.done = (meta.done || 0) + 1;
      const saveMeta = () => { try { storage.setItem(META_KEY, JSON.stringify(meta)); } catch {} };
      saveMeta();
      const box = el('div', undefined, 'gm-goal');
      const ring = el('div', undefined, 'gm-goal-ring');
      const ringTxt = el('strong', '', 'gm-goal-num');
      ring.append(ringTxt);
      const paint = () => {
        const pct = Math.min(100, Math.round((meta.done / meta.goal) * 100));
        ring.style.background = 'conic-gradient(#e8c766 ' + pct + '%, rgba(255,255,255,.12) ' + pct + '%)';
        ringTxt.textContent = meta.done + '/' + meta.goal;
        msg.textContent = meta.done >= meta.goal ? 'Meta de hoy cerrada. Tú mandas: ¿una más o mañana?' : 'Vas ' + meta.done + ' de ' + meta.goal + ' hoy. El anillo se cierra contigo.';
      };
      const msg = el('p', '', 'gm-goal-txt');
      const picks = el('div', undefined, 'gm-goal-picks');
      [1, 2, 3].forEach(g => {
        const b = btn(g + (g === 1 ? ' lección' : ' lecciones'), () => { meta.goal = g; saveMeta(); paint(); picks.querySelectorAll('button').forEach(x => x.classList.toggle('is-on', x === b)); }, 'gm-goal-pick' + (meta.goal === g ? ' is-on' : ''));
        picks.append(b);
      });
      box.append(el('p', '🎯 Tu meta de hoy, elegida por ti', 'gm-goal-title'), ring, msg, picks);
      paint();
      card.append(box);
    }
    /* mejora 35/50 enganche: «tu yo de mañana» — Kelffren te deja el mensaje con la hora que elegiste.
     * Clave separada; sin promesa de notificación que no existe. */
    if (!isReview && d.n < 30) {
      const HOUR_KEY = 'kelo-ganar-mas-hora-v1';
      let hour = '19:00';
      try { hour = storage.getItem(HOUR_KEY) || hour; } catch {}
      const box = el('div', undefined, 'gm-tomorrow');
      const msg = el('p', '', 'gm-tomorrow-txt');
      const paint = () => { msg.textContent = '«Mañana a las ' + hour + ' tu yo te espera con «' + next.title + '». No le falles: ya sabes cómo suena el adelanto.» — Kelffren'; };
      const picks = el('div', undefined, 'gm-goal-picks');
      ['7:00', '12:00', '19:00'].forEach(h => {
        const b = btn(h, () => { hour = h; try { storage.setItem(HOUR_KEY, h); } catch {} paint(); picks.querySelectorAll('button').forEach(x => x.classList.toggle('is-on', x === b)); }, 'gm-goal-pick' + (hour === h ? ' is-on' : ''));
        picks.append(b);
      });
      box.append(el('p', '🌅 Tu yo de mañana', 'gm-tomorrow-title'), msg,
        el('p', 'Elige tu hora y te lo dejo apuntado aquí:', 'gm-tomorrow-note'), picks);
      paint();
      card.append(box);
    }
    /* mejora 21/50 enganche: cofre de frase secreta — se abre con lección sin fallos;
     * si hoy hubo fallos, el cofre espera mañana sin culpa y la frase sigue tapada. */
    if (!isReview) {
      const bonus = (teach?.template?.examples || []).at(-1) || d.phrases[0];
      const chest = el('div', undefined, 'gm-chest');
      if (sessionFails === 0) {
        chest.append(el('p', '🎁 Cofre de frase secreta · lección perfecta', 'gm-chest-title'),
          el('p', 'No fallaste ni una hoy. Toca el cofre y ábrelo:', 'gm-chest-txt'));
        const openBtn = btn(undefined, () => {
          openBtn.remove();
          const reveal = el('div', undefined, 'gm-chest-reveal');
          reveal.append(el('strong', bonus[0], 'gm-chest-phrase'), el('p', bonus[1], 'gm-chest-es'));
          const hear = btn(undefined, () => speakLine(bonus[0], 1), 'gm30-listen');
          hear.append(icon('volume-2', 18), el('span', 'Oír mi frase secreta'));
          reveal.append(hear);
          chest.append(reveal);
          sfx('kelo.sfx.finish'); sparkleBurst(); buzz([18, 40, 18]); react('celebra');
        }, 'gm-chest-btn');
        openBtn.append(el('span', '🎁 Abrir mi cofre'));
        chest.append(openBtn);
      } else {
        chest.append(el('p', '🎁 Cofre de frase secreta', 'gm-chest-title'),
          el('strong', '«???? ???? ????»', 'gm-cliff-mid-masked'),
          el('p', 'Hoy la frase secreta sigue tapada: el cofre se abre con una lección sin fallos. Mañana lo intentas otra vez, sin culpa: fallar hoy también te enseñó.', 'gm-chest-txt'));
      }
      card.append(chest);
    }
    if (!isReview && d.n < 30) {
      const nextEp = EPISODES[d.n + 1], nextTheme = THEMES[nextEp.theme];
      const mini = el('div', undefined, 'gm-next-poster gm-env--' + nextEp.theme);
      mini.style.background = nextTheme.glow + ',' + nextTheme.sky;
      const miniSet = el('div', undefined, 'gm-next-set'); miniSet.setAttribute('aria-hidden', 'true'); miniSet.innerHTML = setArt(nextEp.theme);
      mini.append(miniSet,el('span', 'PRÓXIMO EPISODIO · ' + (d.n + 1), 'gm30-poster-kicker'),
        el('strong', '«' + nextEp.title + '»', 'gm-next-title'),
        el('span', 'Con ' + nextEp.who, 'gm30-poster-who'));
      card.append(mini);
    }
    sfx(d.n % 7 === 0 || d.n === 30 ? 'levelUp' : 'finish');
    try {
      if (!isReview) {
        celebrateAcademy('leccion', { day: d.n, xp: first ? earnedXp : null });
        const streakNow = routeStreak(storage);
        if (first && streakNow > streakBefore) celebrateAcademy('racha', { streak: streakNow });
        if (first && d.n % 7 === 0) celebrateAcademy('semana', { week: d.n / 7 });
      }
    } catch {}
    react('celebra'); reactFx('completa'); buzz([20, 50, 20]); narrator.explain([['es', isReview ? 'Repaso hecho. Lo que repites en voz alta, se queda.' : 'Episodio ' + d.n + ' ganado, protagonista. ' + (d.n >= 30 ? 'Fin de temporada: ya conversas en los temas de tu vida.' : 'La historia sigue: sigue ahora con el próximo episodio o vuelve mañana. Tú mandas.')]]);
    pulseFx('completa'); // mejora 49/50: pulso doble al completar el episodio
    /* Seguir ahora: el enganche se mide aquí — tocar voluntariamente el día siguiente sin volver a la ruta. */
    /* mejora 50/50 enganche: final de semana cinematográfico — montaje de tus escenas con tu voz grabada */
    if (!isReview && (d.n % 7 === 0 || d.n >= 30)) {
      const from = Math.max(1, d.n - 6);
      const box = el('div', undefined, 'gm-weekfilm');
      box.append(el('p', '🎬 Tu semana en cine · Días ' + from + '–' + d.n, 'gm-weekfilm-title'),
        el('p', 'Estas escenas ya las viviste tú. Míralas pasar como los créditos de tu película.', 'gm-weekfilm-txt'));
      const strip = el('div', undefined, 'gm-weekfilm-strip');
      for (let n = from; n <= d.n; n++) { const e = EPISODES[n], t = THEMES[e.theme];
        const cell = el('div', undefined, 'gm-weekfilm-cell gm-env--' + e.theme);
        cell.style.background = t.glow + ',' + t.sky;
        const set = el('div', undefined, 'gm-next-set'); set.setAttribute('aria-hidden', 'true'); set.innerHTML = setArt(e.theme);
        cell.append(set, el('span', 'DÍA ' + n, 'gm-weekfilm-day'), el('strong', e.title, 'gm-weekfilm-name'));
        strip.append(cell); }
      box.append(strip);
      if (bestTake) { const a = el('audio'); a.src = bestTake.url; a.className = 'gm30-audio gm-weekfilm-voice';
        box.append(el('p', '🎙️ Y esta es tu voz sobre el montaje: «' + bestTake.phrase + '»', 'gm-weekfilm-txt'), a); }
      else box.append(el('p', '🎙️ La próxima semana tu voz grabada suena sobre este montaje.', 'gm-weekfilm-txt'));
      card.append(box);
    }
    /* mejora 32/50 enganche: el problema de la siguiente escena, justo antes de «Seguir ahora» */
    if (!isReview && d.n < 30 && onNext) {
      const teaser = el('div', undefined, 'gm-nextscene');
      teaser.append(el('span', '🎬 SIGUIENTE ESCENA · DÍA ' + (d.n + 1), 'gm30-mini'),
        el('strong', '«' + next.title + '»', 'gm-nextscene-title'),
        el('p', next.hook, 'gm-nextscene-hook'));
      card.append(teaser);
    }
    if (!isReview && d.n < 30 && onNext) {
      const goNext = cta('Seguir ahora · Día ' + (d.n + 1) + ': ' + next.title, () => { dispose(); onNext(d.n + 1); });
      card.append(goNext);
    }
    const back = cta(isReview ? 'Repaso hecho · Volver a la ruta' : d.n >= 30 ? 'Fin de temporada · Volver a la ruta' : 'Continuar mañana · Volver a la ruta' // ciclo 41: repaso hecho no dice continuar mañana
      , () => { dispose(); onDone?.(); });
    const recap = el('details', undefined, 'gm-context');
    recap.append(el('summary', 'Ver mis resultados y logros'));
    const teaser = card.querySelector('.gm-nextscene');
    const nextButton = teaser?.nextElementSibling;
    for (const node of [...card.children]) {
      if (node !== teaser && node !== nextButton && !node.matches('.gm30-kicker,.gm30-title,.gm30-xp-big,.gm-pro-summary,.gm-pro-week,.gm-pro-quest,.gm-pro-review,.gm-cert,.gm30-cliff,.gm-reminder,.gmr-close,.gmh-anchor,.gmh-close-spoken,.gmp-lightning')) recap.append(node);
    }
    back.classList.add('gm-finish-back');
    card.append(back);
    if (recap.childElementCount > 1) card.append(recap);
  }
  const MILESTONE_TXT = { 7: 'Conversación de supervivencia completa.', 14: 'Hablar con tu jefe sin miedo.', 21: 'Contar tu historia completa.', 30: 'Conversación real de 10 minutos sin ayuda.' };
  function currentPlanDay() { for (let n = 1; n <= 30; n++) if (!plan.days[n]?.done) return n; return 30; }
  function disposeTimersOnly() { activeQTimer?.stop(); activeQTimer = null; timers.forEach(clearTimeout); timers.forEach(clearInterval); }

  const savedStep = mode === 'resume' ? readResume() : 0;
  if (savedStep) resumeAt(savedStep); else stepHook();
  return dispose;
}
