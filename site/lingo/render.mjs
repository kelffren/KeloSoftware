// KeloLingo · render.mjs
// Render puro (estado → HTML) de todas las pantallas de KeloLingo.
// Sin DOM: main.mjs inyecta estas cadenas y delega los eventos por data-action.
// Pantallas: Inicio, Camino, Lección (9 tipos de ejercicio), Resultado,
// Repaso, Ligas, Misiones y Tienda de gemas. Branding KELO: crema #fff7e6,
// verde #1f1a14, dorado #f2b01e (acentos, fonética y recompensas).

import { city, stamps, suggested, turn, choiceOrder, nextStop } from './city.mjs?v=city-1';
import { MEMORY_ROUNDS } from './content.mjs?v=city-1';
import { characterHTML, chestHTML, moodFor, artURL } from './cast.mjs';
import * as E from './engine.mjs?v=city-1';
import { companionHTML, reactionFor } from './companion.mjs';
import { icon } from './icons.mjs';
import { offerCardHTML } from './offer.mjs';

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** v5 · Aurora KELO: manchas suaves verde/dorado sobre crema (CSS puro). */
export function auroraHTML() {
  return `<div class="kl-aurora" aria-hidden="true"><i class="kl-aurora-a"></i><i class="kl-aurora-b"></i><i class="kl-aurora-c"></i></div>`;
}

/** v5 · Meta diaria de XP (anillo del héroe de Inicio). */
export const DAILY_GOAL_XP = 50;

/** v5 · Anillo SVG de meta diaria: xpToday sobre DAILY_GOAL_XP. */
export function dailyRingHTML(state) {
  const { target: goal, value, unit } = E.goalProgress(state);
  const pct = Math.max(0, Math.min(100, Math.round(100 * (value) / goal)));
  const C = 163.4; // 2π·26
  const off = (C * (1 - pct / 100)).toFixed(1);
  return `<div class="kl-goal" role="img" aria-label="Meta diaria: ${value} de ${goal} ${unit}">
    <svg class="kl-ring" viewBox="0 0 64 64" aria-hidden="true">
      <circle class="kl-ring-bg" cx="32" cy="32" r="26"></circle>
      <circle class="kl-ring-fg" cx="32" cy="32" r="26" stroke-dasharray="${C}" stroke-dashoffset="${off}"></circle>
    </svg>
    <span class="kl-goal-num"><b>${value}</b><small>/ ${goal} ${unit}</small></span>
    <span class="kl-goal-label">${value >= goal ? '¡Meta cumplida!' : 'Meta diaria'}</span>
  </div>`;
}

/** v5 · Acentos de mundo por unidad (apagados y elegantes, paleta KELO). */
export const UNIT_ACCENTS = ['#9c5a18', '#0b7f7b', '#b3412f', '#8f5e00', '#4f6579', '#7a4b2a'];

/** v5 · Medidor de combo de la lección: el fuego crece con la racha. */
export function comboMeterHTML(combo) {
  if (!combo || combo < 1) return '';
  const lvl = Math.min(5, combo);
  return `<div class="kl-combo-meter" data-combo="${combo}" style="--combo:${lvl}">
    <span class="kl-combo-flame">${icon('flame')}</span>
    <span class="kl-combo-label">Combo ×${combo}</span>
    <span class="kl-combo-bar"><i style="width:${lvl * 20}%"></i></span>
  </div>`;
}

/** v5 · Estrellas del resultado según precisión: 3 (≥90), 2 (≥60), 1 (resto). */
export function starsFor(accuracy) {
  return accuracy >= 90 ? 3 : accuracy >= 60 ? 2 : 1;
}

/** v5 · Fila de estrellas con pop secuencial (CSS: --delay). */
export function starsHTML(accuracy) {
  const n = starsFor(accuracy);
  return `<div class="kl-stars" role="img" aria-label="${n} de 3 estrellas">${[0, 1, 2].map(i =>
    `<span class="kl-star ${i < n ? 'is-on' : 'is-off'}" style="--delay:${i}">${icon('star')}</span>`).join('')}</div>`;
}

/** v5 · Podio visual de la liga (orden en pantalla: 2º, 1º, 3º). */
export function podiumHTML(rows) {
  const top = (rows || []).slice(0, 3);
  if (top.length < 3) return '';
  return `<div class="kl-podium" aria-hidden="true">${[top[1], top[0], top[2]].map(r =>
    `<div class="kl-podium-col is-rank${r.rank}${r.me ? ' is-me' : ''}"><span class="kl-podium-name">${esc(r.name)}</span><span class="kl-podium-xp">${r.xp} XP</span><span class="kl-podium-step">${r.rank}</span></div>`).join('')}</div>`;
}

/** Botón de silencio de efectos (usa state.muted, ya persistido). Pulsado = silenciado. */
export function muteBtnHTML(state) {
  const m = state?.muted === true;
  return `<button type="button" class="kl-icon-btn kl-mute" data-action="toggle-mute" aria-label="Silenciar efectos de sonido" aria-pressed="${m}" title="${m ? 'Efectos silenciados: toca para activarlos' : 'Silenciar efectos'}">${icon(m ? 'speakerOff' : 'speaker')}</button>`;
}

/** Barra superior de juego: racha, XP de hoy, gemas y corazones. */
export function topBarHTML(state, now = new Date()) {
  const hearts = Array.from({ length: E.MAX_HEARTS }, (_, i) =>
    `<span class="kl-heart ${i < state.hearts ? 'is-full' : 'is-empty'}" aria-hidden="true">${icon(i < state.hearts ? 'heart' : 'heartEmpty')}</span>`).join('');
  const nextHeart = state.hearts < E.MAX_HEARTS ? ` · +1 en ${E.minutesToNextHeart(state, now)} min` : '';
  return `<header class="kl-top">
    <span class="kl-logo">KELO<em>Lingo</em></span>
    <div class="kl-stats" role="status" aria-label="Tu progreso de hoy">
      <span class="kl-chip kl-chip-streak" title="Racha de días"><span class="kl-flame">${icon('flame')}</span> <b>${state.streak}</b></span>
      <span class="kl-chip" title="XP de hoy">${icon('bolt')} <b>${state.xpToday}</b> XP</span>
      <span class="kl-chip kl-chip-gems" title="Gemas KELO">${icon('gem')} <b>${state.gems}</b></span>
      <span class="kl-chip" title="Corazones${esc(nextHeart)}">${hearts}</span>
    </div>
    ${muteBtnHTML(state)}
  </header>`;
}

/** Navegación inferior (iPhone primero). */
export function navHTML(view) {
  const order = ['home', 'path', 'review', 'leagues', 'missions'];
  const active = Math.max(0, order.indexOf(view));
  const item = (id, iconName, label) => `<button class="kl-nav-btn ${view === id ? 'is-active' : ''}" data-action="go" data-view="${id}" aria-current="${view === id ? 'page' : 'false'}"><span class="kl-nav-icon" aria-hidden="true">${icon(iconName)}</span>${label}</button>`;
  return `<nav class="kl-nav" style="--active-i:${active}" aria-label="KeloLingo">
    <span class="kl-nav-pill" aria-hidden="true"></span>
    ${item('home', 'home', 'Inicio')}${item('path', 'map', 'Camino')}${item('review', 'review', 'Repaso')}${item('leagues', 'trophy', 'Liga')}${item('missions', 'target', 'Misiones')}
  </nav>`;
}

function shell(view, state, body, now) {
  return `${auroraHTML()}${topBarHTML(state, now)}<main class="kl-main">${body}</main>${navHTML(view)}`;
}

/** INICIO: saludo de Kelffren, continuar, resumen y accesos rápidos. */
export function homeHTML(state, course, now = new Date(), opts = {}) {
  const states = E.lessonStates(course, state);
  const current = states.find(s => s.isCurrent) || states[states.length - 1];
  const placed = states.filter(l => state.lessonsDone[l.lesson.id]?.placed).length;
  const doneCount = states.filter(l => state.lessonsDone[l.lesson.id]).length;
  const complete = doneCount === states.length;
  const due = E.dueReviews(state, now).length;
  const missions = E.dailyMissions(state, now);
  const missionsDone = missions.filter(m => m.done).length;
  const resume = E.resumeLesson(state, current.lesson);
  const next = resume ? (resume.index === resume.queue.length ? 'Ver resultado' :
    `Retomar · ${resume.index + 1} de ${resume.queue.length}`) : 'Continuar';
  const reaction = reactionFor('welcome', E.dayKey(now));
  const body = `
  <section class="kl-screen kl-home">
    <div class="kl-hero">
      <div class="kl-hero-scene">
        <picture><source media="(min-width:700px)" srcset="${artURL('escena-ny-escritorio')}"><img class="kl-hero-bg" src="${artURL('escena-ny-movil')}" alt="" width="560" height="700" decoding="async" fetchpriority="high" draggable="false"></picture>
        <i class="kl-cloud kl-cloud-a" aria-hidden="true"></i><i class="kl-cloud kl-cloud-b" aria-hidden="true"></i>
        <i class="kl-glint kl-glint-a" aria-hidden="true"></i><i class="kl-glint kl-glint-b" aria-hidden="true"></i><i class="kl-glint kl-glint-c" aria-hidden="true"></i>
        <p class="kl-hero-bubble" role="status">${reaction.line}</p>
        <span class="kl-hero-guide">${characterHTML('kelito', { size: 180, mood: 'idle', enter: true, label: 'Tu guía te saluda' })}</span>
      </div>
      <div class="kl-hero-body">
      <div class="kl-hero-cta">
        <p class="kl-eyebrow kl-hero-eyebrow">Tu camino · ${esc(course.title)}</p>
        <h1>${complete ? '¡Camino completado!' : resume ? 'Retoma tu lección' : doneCount === 0 ? 'Empieza tu primera lección' : 'Sigue donde ibas'}</h1>
        <p class="kl-hero-sub">${esc(current.unit.title)} · <b>${esc(current.lesson.title)}</b><br><span class="kl-scene">${esc(current.lesson.scene)}</span></p>
        ${due ? `<button class="kl-btn kl-btn-primary" data-action="start-review">Repasar ahora · ${due}</button>` : ''}
        <button class="kl-btn kl-btn-gold kl-btn-hero" data-action="start-lesson" data-lesson="${current.lesson.id}">${complete ? 'Practicar la última lección' : next}</button>
        ${cityButton(state)}
        <div class="city-tools">
          <button data-action="go" data-view="city">Pasaporte · ${stamps(state).slice(0,6).filter(Boolean).length}/6</button>
          <button data-action="start-memory">${state.memoryRun ? 'Retomar' : 'Memoria'} · ${state.memoryRun ? Number(state.memoryRun.index) + '/' : ''}${E.memoryBlock(state, MEMORY_ROUNDS.length).count}</button>
        </div>
        <p class="kl-progress-line kl-hero-progress">${doneCount - placed} de ${states.length} lecciones completadas${placed ? ' · ' + placed + ' por nivel' : ''} · ${state.xp} XP en total</p>
      </div>
      <div class="kl-hero-meta">
        ${dailyRingHTML(state)}
        <span class="kl-hero-streak">${characterHTML('chispa', { size: 54, mood: state.streak > 0 ? 'idle' : 'sad' })} <span class="kl-streak-txt"><b>${state.streak}</b><small>${state.streak === 1 ? 'día de racha' : 'días de racha'}</small></span></span>
      </div>
      <button class="kl-btn kl-btn-ghost" data-action="edit-goal">Cambiar meta diaria</button>
      </div>
    </div>
    <div class="kl-grid2">
      <button class="kl-card kl-mini" data-action="go" data-view="review">
        <b>${icon('review')} Repaso de errores</b><span>${due ? `${due} ejercicio${due === 1 ? '' : 's'} vencido${due === 1 ? '' : 's'} hoy` : 'Nada vencido hoy. ¡Vas bien!'}</span>
      </button>
      <button class="kl-card kl-mini" data-action="go" data-view="missions">
        <b>${icon('target')} Misiones de hoy</b><span>${missionsDone} de ${missions.length} completadas</span>
      </button>
      <button class="kl-card kl-mini" data-action="go" data-view="leagues">
        <b>${icon('trophy')} ${esc(E.leagueTable(state, now).league)}</b><span>Vas en el puesto ${E.leagueTable(state, now).myRank} esta semana</span>
      </button>
      <button class="kl-card kl-mini" data-action="go" data-view="shop">
        <b>${icon('shop')} Tienda de gemas</b><span>Recarga corazones con tus gemas KELO</span>
      </button>
    </div>
    <div class="kl-rpg-links">
      <a class="kl-rpg-link kl-rpg-boss" href="../rpg/?tab=jefes">${icon('trophy')} Jefe de capítulo</a>
      <a class="kl-rpg-link kl-rpg-mastery" href="../rpg/?tab=maestria">${icon('target')} RPG · Maestría</a>
    </div>
    ${doneCount >= 1 ? offerCardHTML('home') : ''}
    ${guestCardHTML(opts.persistent !== false)}
    <p class="kl-note">Gratis y dentro de KELO. Tu progreso se guarda en este teléfono.</p>
  </section>`;
  return shell('home', state, body, now);
}

/** Aviso de modo invitado + exportar/importar progreso (JSON). */
export function guestCardHTML(persistent = true) {
  return `${persistent ? '' : '<div class="kl-card kl-warn" role="alert"><b>No se puede guardar aquí</b><p class="kl-muted">Este navegador bloquea el almacenamiento (¿modo privado?). Lo que avances se perderá al cerrar. Exporta tu progreso para no perderlo.</p></div>'}
    <div class="kl-card kl-guest" role="note"><b>Modo invitado</b>
      <p class="kl-muted">Tu progreso vive en este dispositivo. Descárgalo para no perderlo si cambias de teléfono o borras los datos del navegador.</p>
      <div class="kl-actions kl-actions-row"><button class="kl-btn" data-action="export-progress">Exportar progreso</button><button class="kl-btn" data-action="import-progress">Importar</button></div>
      <input type="file" accept="application/json,.json" data-role="import-file" hidden aria-label="Archivo de progreso KeloLingo">
      <p class="kl-muted kl-io-msg" data-role="io-msg" role="status"></p>
    </div>`;
}

/** BIENVENIDA: pasos welcome → goal → placeAsk → place (6 preguntas) → result. ob = { step, goalMin, q, answers, placed, skipUnits }. */
export function onboardingHTML(ob, questions = [], now = new Date()) {
  const skip = '<button class="kl-btn kl-btn-text" data-action="ob-skip">Saltar por ahora</button>';
  const dots = ob.edit ? [] : ob.placed ? ['welcome', 'place', 'result'] : ['welcome', 'goal'];
  const bar = `<div class="kl-ob-dots" aria-hidden="true">${dots.map(s => `<i class="${s === ob.step ? 'is-on' : ''}"></i>`).join('')}</div>`;
  let inner;
  if (ob.step === 'welcome') {
    inner = `<div class="kl-ob-guide">${characterHTML('kelito', { size: 150, mood: 'idle', enter: true })}</div>
      <h1>¡Bienvenido a KeloLingo!</h1>
      <p>Son las 7 de la mañana en la bodega. ¿Cómo dices «buenos días»?</p>
      ${ob.retry ? '<p role="status">Inténtalo otra vez. Morning significa mañana.</p>' : ''}
      <div class="kl-actions">
        ${['Good night', 'Good morning', 'Goodbye'].map((text,i) => `<button class="kl-btn kl-btn-ghost" data-action="ob-try" data-choice="${i}">${text}</button>`).join('')}
        <button class="kl-btn kl-btn-primary" data-action="ob-place-start">Ya sé inglés · Prueba de nivel</button>${skip}
      </div>`;
  } else if (ob.step === 'goal') {
    inner = `<h1>¿Cuánto quieres practicar al día?</h1>
      <p class="kl-muted">${ob.quick ? '¡Bien hecho! Good morning · +10 XP. ' : ''}Cada acierto cuenta, también al repasar.</p>
      <div class="kl-options kl-goal-opts" role="radiogroup" aria-label="Meta diaria">${E.GOAL_OPTIONS.map(g => `<button class="kl-option ${ob.goalMin === g.min ? 'is-selected' : ''}" role="radio" aria-checked="${ob.goalMin === g.min}" data-action="ob-goal" data-min="${g.min}"><span class="kl-opt-letter" aria-hidden="true">${g.count}</span><span class="kl-opt-text"><b>${g.count} aciertos</b> · ${g.label}</span></button>`).join('')}</div>
      <div class="kl-actions"><button class="kl-btn kl-btn-primary" data-action="ob-next">${ob.edit ? 'Guardar meta' : 'Continuar'}</button>${ob.edit ? '<button class="kl-btn kl-btn-ghost" data-action="ob-cancel">Cancelar</button>' : skip}</div>`;
  } else if (ob.step === 'placeAsk') {
    inner = `<div class="kl-ob-guide">${characterHTML('kelito', { size: 130, mood: 'think', enter: true })}</div><h1>¿Ya sabes algo de inglés?</h1>
      <p class="kl-muted">Una prueba rápida (6 preguntas, 1 minuto) puede llevarte directo a la unidad que te toca. Si prefieres, empiezas desde cero.</p>
      <div class="kl-actions"><button class="kl-btn kl-btn-primary" data-action="ob-place-start">Hacer la prueba rápida</button><button class="kl-btn" data-action="ob-place-zero">Empiezo desde cero</button>${skip}</div>`;
  } else if (ob.step === 'place') {
    const q = questions[ob.q]; const ex = q.exercise;
    inner = `<p class="kl-eyebrow">Prueba rápida · ${ob.q + 1} de ${questions.length}</p>
      <div class="kl-bar" role="progressbar" aria-valuenow="${Math.round(100 * ob.q / questions.length)}" aria-valuemin="0" aria-valuemax="100"><span style="width:${100 * ob.q / questions.length}%"></span></div>
      <h2 class="kl-ex-q">${esc(ex.question)}</h2>
      <div class="kl-options">${ex.options.map((o, i) => `<button class="kl-option" data-action="ob-pick" data-index="${i}"><span class="kl-opt-letter" aria-hidden="true">${'ABCD'[i] || ''}</span><span class="kl-opt-text">${esc(o.text)}</span></button>`).join('')}</div>
      ${skip}`;
  } else {
    const g = E.GOAL_OPTIONS.find(x => x.min === ob.goalMin) || E.GOAL_OPTIONS[1];
    const start = ob.skipUnits > 0 ? `Empiezas en la <b>Unidad ${ob.skipUnits + 1}</b>: la prueba mostró que ya dominas lo anterior.` : 'Empiezas en la <b>Unidad 1</b>, paso a paso.';
    inner = `<div class="kl-ob-guide">${characterHTML('kelito', { size: 140, mood: 'jump', enter: true })}</div><h1>¡Todo listo!</h1>
      <div class="kl-card"><p><b>Tu meta:</b> ${g.count} aciertos al día.</p><p>${start}</p></div>
      <div class="kl-actions"><button class="kl-btn kl-btn-gold kl-btn-hero" data-action="ob-finish">Ir a mi primera lección</button></div>`;
  }
  return `${auroraHTML()}<main class="kl-main kl-onboard"><section class="kl-screen kl-ob kl-ob-${ob.step}">${bar}${inner}</section></main>`;
}

/** CAMINO: mapa de unidades y nodos con estados real (hecho/actual/bloqueado) + cofres. */
/** Geometría del mapa: nodos en zigzag suave (seno) con espaciado fijo. x en % del ancho, y en px. */
export const MAP_ROW = 136, MAP_TOP = 64;
export function mapPoints(n) {
  return Array.from({ length: n }, (_, i) => ({ x: Math.round((50 + 27 * Math.sin(i * 1.05 + 0.35)) * 10) / 10, y: MAP_TOP + i * MAP_ROW }));
}
/** Curva S entre nodos consecutivos (coordenadas del viewBox: x 0–100, y px). Centro del nodo = y + 40. */
export function trailPath(points, upTo = points.length - 1) {
  if (points.length < 2) return '';
  let d = `M ${points[0].x} ${points[0].y + 40}`;
  for (let i = 1; i <= Math.min(upTo, points.length - 1); i++) {
    const p = points[i - 1], q = points[i], m = (p.y + q.y) / 2 + 40;
    d += ` C ${p.x} ${m}, ${q.x} ${m}, ${q.x} ${q.y + 40}`;
  }
  return d;
}

export function pathHTML(state, course, now = new Date()) {
  const states = E.lessonStates(course, state);
  const byUnit = new Map();
  for (const s of states) { if (!byUnit.has(s.unit.id)) byUnit.set(s.unit.id, { unit: s.unit, items: [] }); byUnit.get(s.unit.id).items.push(s); }
  const unitsHTML = [...byUnit.values()].map(({ unit, items }, ui) => {
    const complete = E.unitComplete(course, unit, state);
    const pts = mapPoints(items.length + 1); // el último punto es el cofre
    const chestY = pts[items.length].y;
    const chest = complete
      ? (state.chests[unit.id]
        ? `<span class="kl-chest kl-chest-node is-open" style="--y:${chestY}px">${chestHTML('open', 96)}<span>${items.every(s => state.lessonsDone[s.lesson.id]?.placed) ? 'Unidad acreditada por nivel' : 'Cofre abierto · +' + E.GEMS_PER_CHEST + ' gemas'}</span></span>`
        : `<button class="kl-chest kl-chest-node" data-action="claim-chest" data-unit="${unit.id}" style="--y:${chestY}px">${chestHTML('ready', 100)}<span>Abrir cofre de la unidad · +${E.GEMS_PER_CHEST} gemas</span></button>`)
      : `<span class="kl-chest-node is-locked" style="--y:${chestY}px" aria-label="Cofre de la unidad (bloqueado)">${chestHTML('locked', 88)}<span>Cofre de la unidad</span></span>`;
    const curIdx = items.findIndex(s => s.isCurrent);
    const doneUpTo = curIdx >= 0 ? curIdx : (complete ? items.length : -1);
    const nodes = items.map((s, i) => {
      const cls = s.state === 'done' ? 'is-done' : s.isCurrent ? 'is-current' : 'is-locked';
      const isBoss = i === items.length - 1 && s.state !== 'done';
      const art = s.state === 'done' ? 'nodo-completado' : isBoss ? 'nodo-jefe' : s.isCurrent ? 'nodo-disponible' : 'nodo-bloqueado';
      const nodeIcon = `<img class="kl-node-art" src="${artURL(art)}" alt="" width="256" height="${art === 'nodo-jefe' ? 236 : 240}" ${s.isCurrent ? '' : 'loading="lazy" '}decoding="async" draggable="false">`;
      const { x, y } = pts[i];
      const guide = s.isCurrent ? `<span class="kl-guide ${x < 50 ? 'is-right' : 'is-left'}">${characterHTML('kelito', { size: 76, mood: 'talk' })}</span>` : '';
      return `<div class="kl-node-row" style="--x:${x};--y:${y}px;--delay:${i}">
        ${s.isCurrent ? '<span class="kl-node-bubble" aria-hidden="true">EMPIEZA</span>' : ''}${guide}
        <button class="kl-node ${cls}" data-action="start-lesson" data-lesson="${s.lesson.id}" ${s.state === 'locked' ? 'disabled' : ''}
          aria-label="${esc(s.lesson.title)}${s.state === 'done' ? ' (completada, practicar)' : s.isCurrent ? ' (actual)' : ' (bloqueada)'}">
          <span class="kl-node-icon">${nodeIcon}</span>
        </button>
        <div class="kl-node-label"><b>${esc(s.lesson.title)}</b><span>${s.isCurrent ? 'Tú vas aquí' : esc(s.lesson.scene)}</span></div>
      </div>`;
    }).join('');
    const H = chestY + 150;
    const trail = `<svg class="kl-map-trail" viewBox="0 0 100 ${H}" preserveAspectRatio="none" aria-hidden="true"><path class="kl-trail-bg" d="${trailPath(pts, items.length)}"/>${doneUpTo > 0 ? `<path class="kl-trail-done" d="${trailPath(pts, doneUpTo)}"/>` : ''}</svg>`;
    return `<section class="kl-unit kl-world" style="--unit-accent:${UNIT_ACCENTS[ui % UNIT_ACCENTS.length]}">
      <header class="kl-unit-head"><img class="kl-unit-art" src="${artURL('unidad-' + (ui % 6 + 1))}" alt="" width="256" height="256" loading="lazy" decoding="async" draggable="false"><div><h2>${esc(unit.title)}</h2><p>${esc(unit.desc)}</p></div><span class="kl-unit-num">Unidad ${ui + 1}</span></header>
      <div class="kl-path kl-map" style="height:${H}px">${trail}${nodes}${chest}</div>
    </section>`;
  }).join('');
  const reaction = reactionFor('lessonStart', E.dayKey(now));
  return shell('path', state, `<section class="kl-screen">${companionHTML(reaction, { size: 'sm' })}${unitsHTML}</section>`, now);
}

/** Cabecera de lección: salir, progreso y corazones. */
export function lessonHeadHTML(state, percent, label = '') {
  const hearts = Array.from({ length: E.MAX_HEARTS }, (_, i) => `<span class="kl-heart ${i < state.hearts ? 'is-full' : 'is-empty'}">${icon(i < state.hearts ? 'heart' : 'heartEmpty')}</span>`).join('');
  return `<div class="kl-lesson-head">
    <button class="kl-icon-btn" data-action="exit-lesson" aria-label="Guardar y salir" title="Guardar y salir">Salir</button>
    <div class="kl-bar" role="progressbar" aria-valuenow="${Math.round(percent)}" aria-valuemin="0" aria-valuemax="100"><span style="width:${percent}%"></span></div>
    ${label ? `<span class="kl-step">${esc(label)}</span>` : ''}
    <span class="kl-hearts">${hearts}</span>
    ${muteBtnHTML(state)}
  </div>`;
}

const listenBtn = (extra = '') => `<button class="kl-listen" data-action="listen" ${extra} aria-label="Escuchar en inglés">${icon('speaker')} Escuchar</button>`;
const fonLine = ex => ex.fon ? `<p class="kl-fon">Se dice: <b>${esc(ex.fon)}</b></p>` : '';

/** Un ejercicio según su tipo (los 9 tipos de KeloLingo). */
export function exerciseHTML(ex, ui = {}) {
  // Conserva las mismas opciones y validación al pasar de voz a lectura.
  const listening = ex.type === 'LISTEN_SELECT' || ex.type === 'LISTEN_WRITE';
  const written = listening && ui.textMode;
  const question = ex.id?.startsWith('mem-') ? '¿Qué significa «' + ex.say + '»?' : written ? (ex.type === 'LISTEN_SELECT' ? '¿Qué significa «' + ex.say + '»?' : 'Traduce al inglés «' + ex.hint + '»') : ex.question;
  const controls = listening && !ui.reveal ? `<div class="kl-audio-controls">
    ${listenBtn()}<button class="kl-listen" data-action="listen" data-slow="1">Más lento</button>
    ${written ? '<small role="status">Modo texto · Sin perder corazones. Pulsa Escuchar para probar la voz.</small>' : '<button class="kl-listen" data-action="text-mode">Usar texto</button>'}
  </div>` : '';
  const head = `<p class="kl-ex-type">${written ? "Practica leyendo" : esc({
    SELECT: 'Elige la respuesta', ASSIST: '¿Qué significa?', LISTEN_SELECT: 'Escucha y elige',
    LISTEN_WRITE: 'Escucha y escribe', TRANSLATE_WRITE: 'Traduce al inglés', MATCH: 'Empareja',
    FILL: 'Completa la frase', ORDER: 'Ordena la frase', TRUE_FALSE: '¿Verdadero o falso?',
  }[ex.type] || 'Ejercicio')}</p>`;
  let body = '';
  if (ex.type === 'SELECT' || ex.type === 'ASSIST' || ex.type === 'FILL') {
    body = `<h2 class="kl-ex-q">${esc(question)}</h2>${ex.say && (ui.reveal || ex.type !== 'SELECT' && ex.type !== 'FILL') ? listenBtn() + fonLine(ex) : ''}
      <div class="kl-options">${ex.options.map((o, i) => `<button class="kl-option ${ui.selected === i ? 'is-selected' : ''} ${ui.reveal ? (o.correct ? 'is-correct' : (ui.selected === i ? 'is-wrong' : '')) : ''}" data-action="pick" data-index="${i}" ${ui.reveal ? 'disabled' : ''}><span class="kl-opt-letter" aria-hidden="true">${'ABCD'[i] || ''}</span><span class="kl-opt-text">${esc(o.text)}</span>${ui.reveal && o.correct ? '<span class="kl-sparks" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>' : ''}</button>`).join('')}</div>`;
  } else if (ex.type === 'LISTEN_SELECT') {
    body = `<h2 class="kl-ex-q">${esc(question)}</h2>${controls}${fonLine(ex)}
      <div class="kl-options">${ex.options.map((o, i) => `<button class="kl-option ${ui.selected === i ? 'is-selected' : ''} ${ui.reveal ? (o.correct ? 'is-correct' : (ui.selected === i ? 'is-wrong' : '')) : ''}" data-action="pick" data-index="${i}" ${ui.reveal ? 'disabled' : ''}><span class="kl-opt-letter" aria-hidden="true">${'ABCD'[i] || ''}</span><span class="kl-opt-text">${esc(o.text)}</span>${ui.reveal && o.correct ? '<span class="kl-sparks" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>' : ''}</button>`).join('')}</div>`;
  } else if (ex.type === 'LISTEN_WRITE' || ex.type === 'TRANSLATE_WRITE') {
    body = `<h2 class="kl-ex-q">${esc(question)}</h2>${controls}${ex.hint && !written ? `<p class="kl-muted">Pista: significa «${esc(ex.hint)}»</p>` : ''}
      <input class="kl-input" data-role="write-input" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Escribe aquí en inglés" value="${esc(ui.typed || '')}" ${ui.reveal ? 'disabled' : ''}>${ui.reveal ? fonLine(ex) : ''}`;
  } else if (ex.type === 'ORDER') {
    const chosen = ui.order || [];
    const remaining = ex.tokens.map((t, i) => i).filter(i => !chosen.includes(i));
    body = `<h2 class="kl-ex-q">${esc(ex.question)}</h2>${listenBtn()}
      <div class="kl-order-answer" aria-label="Tu frase">${chosen.length ? chosen.map(i => `<button class="kl-token is-placed" data-action="unpick-token" data-token="${i}">${esc(ex.tokens[i])}</button>`).join('') : '<span class="kl-muted">Toca las palabras en orden…</span>'}</div>
      <div class="kl-order-pool">${remaining.map(i => `<button class="kl-token" data-action="pick-token" data-token="${i}">${esc(ex.tokens[i])}</button>`).join('')}</div>${ui.reveal ? fonLine(ex) : ''}`;
  } else if (ex.type === 'MATCH') {
    const matched = ui.matched || {}; const sel = ui.matchSel;
    body = `<h2 class="kl-ex-q">${esc(ex.question)}</h2>
      <div class="kl-match"><div class="kl-match-col">${ex.pairs.map((p, i) => `<button class="kl-match-item ${matched[i] != null ? 'is-matched' : ''} ${sel === i ? 'is-selected' : ''}" data-action="match-left" data-index="${i}" ${matched[i] != null ? 'disabled' : ''}>${esc(p.en)}</button>`).join('')}</div>
      <div class="kl-match-col">${ex.rightOrder.map(es => { const used = Object.values(matched).includes(es); return `<button class="kl-match-item ${used ? 'is-matched' : ''}" data-action="match-right" data-value="${esc(es)}" ${used ? 'disabled' : ''}>${esc(es)}</button>`; }).join('')}</div></div>
      <p class="kl-muted">Toca una palabra en inglés y luego su significado.</p>`;
  } else if (ex.type === 'TRUE_FALSE') {
    body = `<h2 class="kl-ex-q">${esc(ex.question)}</h2>${ex.say ? listenBtn() : ''}${fonLine(ex)}
      <div class="kl-options kl-tf">
        <button class="kl-option ${ui.selected === true ? 'is-selected' : ''} ${ui.reveal ? (ex.answer === true ? 'is-correct' : (ui.selected === true ? 'is-wrong' : '')) : ''}" data-action="pick-tf" data-value="true" ${ui.reveal ? 'disabled' : ''}><span class="kl-opt-letter" aria-hidden="true">A</span><span class="kl-opt-text">Verdadero</span></button>
        <button class="kl-option ${ui.selected === false ? 'is-selected' : ''} ${ui.reveal ? (ex.answer === false ? 'is-correct' : (ui.selected === false ? 'is-wrong' : '')) : ''}" data-action="pick-tf" data-value="false" ${ui.reveal ? 'disabled' : ''}><span class="kl-opt-letter" aria-hidden="true">B</span><span class="kl-opt-text">Falso</span></button>
      </div>`;
  }
  return `${head}${body}`;
}

/** Pie de lección tras responder: Kelffren reacciona + respuesta correcta leída. */
export function feedbackHTML(result, ex) {
  const reaction = reactionFor(result.combo >= 3 ? 'combo' : result.ok ? 'correct' : 'wrong', ex.id + result.ok);
  return `<div class="kl-feedback ${result.ok ? 'is-ok' : 'is-bad'}">
    ${characterHTML('kelito', { size: 84, mood: moodFor(result.combo >= 3 ? 'combo' : result.ok ? 'correct' : 'wrong'), enter: true })}
    ${result.ok ? '<b>¡Correcto!</b>' : `<b>Casi.</b> <span>La respuesta correcta es: <strong class="kl-correct-answer"></strong></span>`}
    ${!result.ok && ['good evening','good night'].includes(ex.say) ? '<small>Good evening al llegar. Good night al despedirte.</small>' : ''}
    ${!result.ok && ex.say === 'job' ? '<small>A job es un empleo. Con work dirías «I am looking for work».</small>' : ''}
    ${result.combo >= 2 ? `<span class="kl-combo">${result.combo} seguidas</span>` : ''}
    <button class="kl-btn ${result.ok ? 'kl-btn-primary' : 'kl-btn-danger'}" data-action="next">Continuar</button>
  </div>`;
}

/** RESULTADO de lección: XP, precisión, gemas, errores a repaso y celebración. */
export function resultHTML(state, summary, now = new Date()) {
  const reaction = reactionFor(summary.perfect ? 'perfect' : 'finish', summary.lessonId);
  if (summary.memory) reaction.line = `${summary.memorySize - summary.errors.length} de ${Number(summary.memorySize)} palabras a la primera.`;
  const errList = summary.errors.length
    ? `<div class="kl-card"><h3>Entró a tu repaso</h3><ul class="kl-err-list">${summary.errors.map(e => `<li><b>${esc(e.say || e.question)}</b>${e.fon ? ` <span class="kl-fon-inline">${esc(e.fon)}</span>` : ''}</li>`).join('')}</ul><p class="kl-muted">Consulta la próxima fecha en Repaso.</p></div>`
    : `<div class="kl-card"><h3>Sin errores</h3><p class="kl-muted">Nada que repasar de esta lección. Limpio.</p></div>`;
  // Confeti CSS original KELO: SOLO en esta pantalla de resultado (lección
  // completada; en perfecto cae la tanda completa, si hubo errores, media).
  const confettiCount = summary.perfect ? 24 : 12;
  const confetti = `<div class="kl-confetti" aria-hidden="true">${Array.from({ length: confettiCount }, (_, i) =>
    `<i style="--x:${(i * 41) % 100};--d:${(i % 8) * 0.14};--r:${(i * 67) % 360};--c:${i % 3}"></i>`).join('')}</div>`;
  const body = `<section class="kl-screen kl-result">
    ${confetti}
    <div class="kl-cast-row">${characterHTML('kelito', { size: 150, mood: 'jump', enter: true })}${characterHTML('chispa', { size: 78, mood: 'cheer', enter: true })}<span class="kl-streak-chip"><b>${state.streak}</b>${state.streak === 1 ? 'día de racha' : 'días de racha'}</span></div>
    ${companionHTML(reaction)}
    <h1>${summary.memory ? (summary.memoryEnd === MEMORY_ROUNDS.length ? '¡Completaste las 89 palabras!' : '¡Ronda de memoria!') : summary.practice ? '¡Práctica completada!' : '¡Lección completada!'}</h1>
    ${starsHTML(summary.accuracy)}
    <div class="kl-results">
      <div class="kl-result-card is-xp"><span>XP ganada</span><b class="kl-count" data-count-up="${summary.xp}" data-prefix="+">+${summary.xp}</b></div>
      <div class="kl-result-card is-acc"><span>Precisión</span><b class="kl-count" data-count-up="${summary.accuracy}" data-suffix="%">${summary.accuracy}%</b></div>
      <div class="kl-result-card is-gems"><span>Gemas KELO</span><b class="kl-count" data-count-up="${summary.gems}" data-prefix="+">+${summary.gems}</b></div>
    </div>
    ${!summary.nextLesson && !summary.memory && !summary.practice && summary.tomorrow ? '<h2>¡Terminaste el camino de 24 lecciones!</h2>' : ''}
    ${summary.memory ? `<p>Progreso · ${Number(summary.memoryEnd)} de ${MEMORY_ROUNDS.length} palabras${summary.restored ? ' · +1 corazón' : ''}</p>` : ''}
    ${E.goalProgress(state).value >= E.goalProgress(state).target ? '<b class="kl-note">¡Meta diaria cumplida!</b>' : ''}
    <div class="kl-actions kl-continue">
      ${cityButton(state, Number(summary.lessonId?.match(/^u(\d+)/)?.[1]) - 1)}
      ${summary.memory ? '<button class="kl-btn kl-btn-gold" data-action="start-memory">Otra ronda</button>' : summary.nextLesson ? `<button class="kl-btn kl-btn-gold" data-action="start-lesson" data-lesson="${esc(summary.nextLesson.id)}">Siguiente · ${esc(summary.nextLesson.title)}</button>` : ''}
      <button class="kl-btn kl-btn-ghost" data-action="go" data-view="home">Guardar y salir</button>
    </div>
    ${summary.unitJustCompleted ? `<div class="kl-card kl-chest-card"><b>¡Unidad completa!</b><p class="kl-muted">Tu cofre te espera en el Camino.</p><button class="kl-btn kl-btn-gold" data-action="go" data-view="path">Ir por mi cofre</button></div>` : ''}
    ${summary.missionGems ? `<p class="kl-note">Incluye ${summary.missionGems} gemas de misiones ya abonadas.</p>` : ''}
    ${summary.tomorrow ? `<div class="kl-card"><h3>Tu reto de mañana</h3>
      <p>${esc(summary.tomorrow)}</p>
      <label>Hora local <input type="time" data-role="reminder" value="09:00" required></label>
      <button class="kl-btn kl-btn-ghost" data-action="calendar">Añadir al calendario (.ics)</button></div>` : ''}
    ${errList}
    ${summary.nextMission ? `<p class="kl-note">Siguiente misión · ${esc(summary.nextMission.title)} (${summary.nextMission.progress}/${summary.nextMission.target})</p>` : ''}
    ${summary.practice || summary.memory ? '' : offerCardHTML('result')}
    <div class="kl-actions">
      <button class="kl-btn kl-btn-primary" data-action="go" data-view="path">Seguir en el Camino</button>
      <button class="kl-btn" data-action="go" data-view="home">Ir a Inicio</button>
    </div>
  </section>`;
  return shell('path', state, body, now);
}

/** REPASO: errores vencidos con repetición espaciada. */
export function reviewHTML(state, course, now = new Date()) {
  const dueIds = E.dueReviews(state, now);
  const byId = new Map(course.units.flatMap(u => u.lessons.flatMap(l => l.exercises.map(e => [e.id, { e, lesson: l }]))));
  for (const e of MEMORY_ROUNDS) byId.set(e.id, { e, lesson: { title: 'Memoria' } });
  const items = dueIds.map(id => byId.get(id)).filter(Boolean);
  const totalErrors = Object.keys(state.errors).length;
  const reaction = reactionFor('review', E.dayKey(now));
  const body = `<section class="kl-screen">
    ${companionHTML(reaction)}
    <div class="kl-card">
      <h1>Repaso de errores</h1>
      <p class="kl-muted">Repetición espaciada: lo que fallas vuelve al día siguiente, luego a los 3, 7, 16 y 35 días. Cada acierto en la fecha indicada amplía el intervalo.</p>
      <p><b>${items.length}</b> ${items.length === 1 ? "ejercicio disponible" : "ejercicios disponibles"} · <b>${totalErrors}</b> en tu lista de repaso</p>
      ${items.length ? `<button class="kl-btn kl-btn-primary" data-action="start-review">Empezar repaso (${items.length})</button>` : `<p class="kl-note">${totalErrors ? 'Próximo repaso · ' + esc(Object.values(state.errors).map(e => e.due).sort()[0]) : 'Aquí aparecerán las frases que te cuesten más.'}</p>`}
    </div>
    ${items.length ? `<div class="kl-card"><h3>Lo que toca hoy</h3><ul class="kl-err-list">${items.map(({ e, lesson }) => `<li><b>${esc(e.say || e.question)}</b> <span class="kl-muted">· ${esc(lesson.title)} · fallado ${state.errors[e.id].fails} vez${state.errors[e.id].fails === 1 ? '' : 'es'}</span></li>`).join('')}</ul></div>` : ''}
  </section>`;
  return shell('review', state, body, now);
}

/** LIGA semanal local con compañeros KELO generados. */
export function leaguesHTML(state, now = new Date()) {
  const table = E.leagueTable(state, now);
  const reaction = reactionFor('league', table.week);
  const rows = table.rows.map(r => `<li class="kl-league-row ${r.me ? 'is-me' : ''} ${r.rank <= 3 ? 'is-promo' : ''} ${r.rank >= 9 ? 'is-danger' : ''}">
    <span class="kl-rank">${r.rank}</span><span class="kl-league-name">${esc(r.name)}</span><b>${r.xp} XP</b></li>`).join('');
  const body = `<section class="kl-screen">
    ${companionHTML(reaction, { size: 'sm' })}
    <div class="kl-card">
      <h1>${esc(table.league)}</h1>
      <p class="kl-muted">Semana ${esc(table.week)} · Avanzas de liga cada 500 XP acumulados. Tabla local de este teléfono: tus compañeros son alumnos KELO de práctica generados por la app.</p>
      <p>Récord semanal · <b>${Math.max(0, ...Object.values(state.xpByWeek))} XP</b></p>
      <p>${table.myRank === 1 ? '¡Vas en primer lugar!' : `Te faltan ${table.rows[table.myRank - 2].xp - table.rows[table.myRank - 1].xp + 1} XP para superar al siguiente rival.`}</p>
      ${podiumHTML(table.rows)}
      <ol class="kl-league">${rows}</ol>
    </div>
  </section>`;
  return shell('leagues', state, body, now);
}

/** MISIONES diarias con reclamo de gemas. */
export function missionsHTML(state, now = new Date()) {
  const missions = E.dailyMissions(state, now);
  const cards = missions.map(m => `<div class="kl-card kl-mission">
      <div class="kl-mission-top"><b>${esc(m.title)}</b><span class="kl-mission-reward">${icon('gem')} ${m.reward}</span></div>
      <div class="kl-bar"><span style="width:${Math.min(100, Math.round(100 * m.progress / m.target))}%"></span></div>
      <p class="kl-muted">${m.progress} de ${m.target}</p>
      ${!m.done ? `<button class="kl-btn kl-btn-primary" data-action="${m.kind === 'review' && E.dueReviews(state, now).length ? 'start-review' : ['correct','xp'].includes(m.kind) ? 'start-memory' : 'mission-play'}">${m.kind === 'review' && !E.dueReviews(state, now).length ? 'Sin repaso pendiente · Practicar' : 'Jugar ahora'}</button>` : ''}
      ${m.claimed ? `<span class="kl-done-tag">Recompensa reclamada ${icon('check')}</span>` : m.done ? `<button class="kl-btn kl-btn-gold" data-action="claim-mission" data-mission="${m.id}">Reclamar ${m.reward} gemas</button>` : ''}
    </div>`).join('');
  const quests = [20, 50, 100, 250, 500, 1000].map(v => `<div class="kl-quest"><span>Gana ${v} XP en total</span><b>${Math.min(state.xp, v)} / ${v}</b></div>`).join('');
  const body = `<section class="kl-screen">
    ${companionHTML(reactionFor('welcome', E.dayKey(now)), { size: 'sm' })}
    <div class="kl-card"><h1>Misiones de hoy</h1><p class="kl-muted">Se renuevan cada día. Las gemas se abonan automáticamente.</p></div>
    ${cards}
    <div class="kl-card"><h3>Metas de siempre</h3>${quests}</div>
  </section>`;
  return shell('missions', state, body, now);
}

/** TIENDA de gemas: recarga de corazones sin dinero real. */
export function shopHTML(state, now = new Date()) {
  const full = state.hearts >= E.MAX_HEARTS;
  const poor = state.gems < E.GEMS_TO_REFILL;
  const body = `<section class="kl-screen">
    ${companionHTML(reactionFor('chest', E.dayKey(now)), { size: 'sm' })}
    <div class="kl-card">
      <h1>Tienda KELO</h1>
      <p class="kl-muted">Sin dinero real y sin pagos: aquí solo mandan tus gemas KELO y tu constancia.</p>
      <div class="kl-shop-item">
        <div><b>Recargar corazones</b><p class="kl-muted">${full ? 'Ya tienes los 5 corazones.' : `Te faltan ${E.MAX_HEARTS - state.hearts}. También vuelven solos: 1 cada ${E.HEART_REGEN_MINUTES} min.`}</p></div>
        <button class="kl-btn kl-btn-gold" data-action="refill" ${full || poor ? 'disabled' : ''}>${E.GEMS_TO_REFILL} ${icon('gem')}</button>
      </div>
      <div class="kl-shop-item">
        <div><b>Practicar y recuperar</b><p class="kl-muted">Completa una lección ya hecha en modo práctica y recuperas 1 corazón, gratis.</p></div>
        <button class="kl-btn" data-action="go" data-view="path">Practicar</button>
      </div>
      <p class="kl-note">Tienes <b>${state.gems} gemas KELO</b>. Ganas gemas completando lecciones, misiones y cofres de unidad.</p>
    </div>
  </section>`;
  return shell('missions', state, body, now);
}

/** Modal sin corazones. */
export function noHeartsHTML(state, now = new Date()) {
  const reaction = reactionFor('noHearts', E.dayKey(now));
  return `<section class="kl-screen"><div class="kl-cast-sad">${characterHTML('kelito', { size: 120, mood: 'sad', enter: true })}</div>${companionHTML(reaction)}
    <div class="kl-card"><h1>Te quedaste sin corazones</h1>
    <p class="kl-muted">Vuelven solos, 1 cada ${E.HEART_REGEN_MINUTES} minutos (el próximo en ${E.minutesToNextHeart(state, now)} min). También puedes practicar una lección completada para recuperar 1, o recargar con gemas.</p>
    <div class="kl-actions">
      <button class="kl-btn kl-btn-gold" data-action="refill" ${state.gems < E.GEMS_TO_REFILL ? 'disabled' : ''}>Recargar por ${E.GEMS_TO_REFILL} gemas</button>
      <button class="kl-btn kl-btn-primary" data-action="start-memory">Memoria · Recupera un corazón con un acierto al terminar</button>
    </div></div></section>`;
}

/** Recomendación contextual. Se puede explorar cualquier capítulo desde el pasaporte. */
function cityButton(state, focus) {
  const saved = city.findIndex((_, i) => state.trips?.[i] && (i !== 6 || suggested(state) === 6));
  const id = saved >= 0 ? saved : Number.isInteger(focus) && city[focus] && !stamps(state)[focus] ? focus : suggested(state);
  const remaining = (id === 6 ? 6 : 3) - (Number(state.trips?.[id]?.step) || 0);
  const title = saved >= 0 ? 'Retomar' : id === 6 ? 'Gran final' : 'Jugar escena';
  return `<button class="kl-btn city-link" data-action="city-start" data-id="${id}">
    <img src="${artURL(id === 6 ? 'chispa' : 'unidad-' + (id + 1))}" alt="">
    <span><small>${title} · ${remaining} ${remaining === 1 ? 'frase' : 'frases'}</small>${city[id].title}</span>
    ${icon('map')}</button>`;
}

/** Pasaporte, conversación y desenlace se generan solo con contenido local. */
export function cityHTML(state, id = null, feedback = {}) {
  const scores = stamps(state);
  const total = scores.slice(0, 6).filter(Boolean).length;
  const board = id == null;
  const card = city[id];
  const trip = state.trips?.[id];
  const back = `<button class="city-back" data-action="go" data-view="${board ? 'home' : 'city'}">‹ ${board ? 'Inicio' : 'Pasaporte'}</button>`;
  const heading = `<div class="city-nav">${back}<strong>${total}/6 sellos · ${scores.reduce((a,b) => a+b,0)}/21 ★</strong></div>`;
  const image = i => `<img src="${artURL(i === 6 ? 'chispa' : 'unidad-' + (i+1))}" alt="">`;
  let body;
  if (board) {
    body = `<div class="city-cover"><small>KELO · NUEVA YORK</small><h1>${scores[6] ? '¡Fiesta completada!' : 'Una fiesta en el Bronx'}</h1>
      <p>${scores[6] ? 'Vuelve a las escenas para explorar otra ruta o mejorar tus estrellas.' : total === 6 ? 'Ya tienes todos los sellos. ¡Es tu turno al micrófono!' : total ? 'Elige tu próxima parada o descubre la otra ruta de una escena.' : 'Reúne seis sellos para abrir la fiesta. Elige tu primera parada.'}</p></div>
      <div class="city-stops">${city.map((c,i) => `<button class="city-stop" data-action="city-start" data-id="${i}" ${i === 6 && total < 6 ? 'disabled' : ''}>
        <span class="city-no">${i+1}</span>${image(i)}<span><b>${c.title}</b><small>${state.trips?.[i] ? 'Retomar' : scores[i] ? c.stamp + ' · ' + '★'.repeat(scores[i]) + (i < 6 ? (state.routes?.[i] === 3 ? ' · 2/2 rutas' : ' · 1/2 rutas') : '') : i === 6 && total < 6 ? 'Faltan ' + (6-total) + ' sellos' : c.time}</small></span>
      </button>`).join('')}</div>`;
  } else if (feedback.complete) {
    const next = nextStop(state, id);
    body = `<article class="city-ticket city-won">${image(id)}
      <small>${id === 6 ? 'FINAL · EL BRONX' : 'SELLO ' + (id+1) + ' · ' + card.stamp}</small>
      <h1>${id === 6 ? '¡El barrio está de fiesta!' : card.title}</h1>
      ${starsHTML(feedback.stars === 3 ? 100 : feedback.stars === 2 ? 75 : 30)}
      <p>${id === 6 ? card.payoff : card.routes[feedback.route][3]}</p>
      <p class="city-earned">${Number(feedback.xp)} XP · ${Number(feedback.gems)} gemas</p>
      ${feedback.gems > feedback.bonus ? `<small>${feedback.bonus} por el sello · ${feedback.gems - feedback.bonus} por misiones</small>` : ''}
      ${id === 6 ? `<div class="city-finish">${city.slice(0,6).map((_,i) => image(i)).join('')}</div>` : ''}
      <div class="kl-actions">
        ${id !== 6 && !scores[6] ? `<button class="kl-btn kl-btn-gold" data-action="city-start" data-id="${next}">Siguiente · ${city[next].title}</button>` : ''}
        <button class="kl-btn kl-btn-primary" data-action="go" data-view="city">Ver mi pasaporte</button>
        <button class="kl-btn kl-btn-ghost" data-action="city-start" data-id="${id}">${id === 6 ? 'Repetir el final' : 'Probar otra ruta'}</button>
        <button class="city-back" data-action="go" data-view="home">Guardar y salir</button>
      </div></article>`;
  } else {
    const q = turn(state, id);
    const count = id === 6 ? 6 : 3;
    const order = q ? choiceOrder(trip) : [0,1];
    body = `<div class="city-location">${image(id)}<div><small>${card.time} · ${trip.step}/${count} frases</small><h1>${card.title}</h1></div></div>
      <div class="city-rail">${Array.from({length: count},(_,i) => `<i class="${i<trip.step ? 'done' : ''}"></i>`).join('')}</div>
      ${!trip.step ? `<p class="city-setup">${card.setup}</p>` : ''}
      <div class="city-ticket">
        ${q ? `<div class="city-speaker"><b>${card.speaker}</b><button class="kl-listen" data-action="city-audio">${icon('speaker')} Escuchar</button></div>
        <h2 lang="en">${q.prompt}</h2><p>${q.goal}</p>` : `<small>TÚ DECIDES · AMBAS RUTAS VALEN</small><h2>${card.fork}</h2>`}
        ${q && !feedback.wrong ? `<details class="city-help"><summary>Ver pista</summary><p>${q.clue}</p></details>` : ''}
        ${feedback.wrong ? `<p role="status" class="city-clue">${q.clue} Prueba otra vez.</p>` : feedback.xp ? '<b role="status" class="city-credit">¡Bien! +10 XP</b>' : ''}
        <div class="city-choices">${order.map((i, pos) => `<button class="kl-option" data-action="city-answer" data-choice="${i}" ${feedback.miss === i ? 'disabled' : ''}>
          <span class="kl-opt-letter">${'ABC'[pos]}</span><span lang="${q ? 'en' : 'es'}">${q ? q.choices[i] : card.routes[i][0] + ((state.routes?.[id] & (1 << i)) ? ' · Ya jugada' : '')}</span>
        </button>`).join('')}</div>
      </div><button class="city-back" data-action="go" data-view="home">Guardar y salir</button>`;
  }
  return `${auroraHTML()}<main class="kl-main"><section class="city">${heading}${body}</section></main>`;
}
