// KELO Academy · Entrenamiento interactivo. Lists the kelo-learn lessons, plays one with the shared player and
// saves the real result in the Academy guest store. Route: #<lessonId> opens a lesson, empty hash = list.
import { mountLesson } from '../../shared/kelo-learn/src/ui.js';
import { validateLesson, listExercises, planLesson, reviewLesson, dueItems, weakSpots, skillOf, REVIEW_ID } from '../../shared/kelo-learn/src/index.js';
import { playSpeech, unlockAudio } from '../../shared/kelo-visual/src/speech.js';
import { sfx, isMuted } from '../sfx.mjs';
import { recordLesson, learnStats, openStore } from './progress.mjs';
import { learningStats } from '../engine.mjs';
import { original } from '../original.mjs';
import { playableDrafts, isAdminUser, loadUser } from './drafts.mjs';

const app = document.getElementById('app');
const store = openStore();
let lessons = [], admin = false, courses = original; // courses = the Academy catalog, to show the ONE XP counter shared with Academy
fetch('../imported.json').then(r => r.ok ? r.json() : []).then(x => { courses = [...original, ...x]; }).catch(() => {});

/** Pre-generated clip first (gTTS, same as KeloLingo); browser voice only when no clip exists. */
async function speak(text, lang = 'en-US', { rate = 1 } = {}) {
  if (isMuted()) return false;
  if (await playSpeech(text, lang, { rate })) return true;
  try {
    const synth = window.speechSynthesis; if (!synth) return false;
    synth.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = lang; u.rate = 0.92 * rate; synth.speak(u); return true;
  } catch { return false; }
}

async function load() {
  const index = await (await fetch('./lessons/index.json')).json();
  const all = await Promise.all(index.lessons.map(async id => (await fetch('./lessons/' + id + '.json')).json()));
  return all.filter(l => { const errors = validateLesson(l); if (errors.length) console.error('Lección ' + l.id + ' no válida:', errors); return !errors.length; });
}

const el = (tag, text, cls) => { const n = document.createElement(tag); if (text !== undefined) n.textContent = text; if (cls) n.className = cls; return n; };

function home() {
  document.title = 'Entrenamiento interactivo · KELO Academy';
  const state = store.get(), stats = learnStats(state, lessons.map(l => l.id)), total = learningStats(state, courses);
  const shell = el('div', undefined, 'kl-shell kl-home');
  const top = el('header', undefined, 'kl-top');
  const back = el('a', '‹ Academy', 'kl-back'); back.href = '../';
  top.append(back); shell.append(top);
  const stage = el('main', undefined, 'kl-stage');
  stage.append(el('h1', 'Entrenamiento'), el('p', 'Lecciones interactivas: decides, escuchas, escribes y practicas situaciones reales. Corrección inmediata, vidas y repaso.', 'kl-intro'));
  const sum = el('div', undefined, 'kl-stats kl-summary');
  for (const [v, l] of [[total.xp + ' XP', 'Nivel ' + total.level + ' · mismo contador que Academy'], [stats.mastered + '/' + lessons.length, 'dominadas'], [String(stats.due.length), 'para repasar']]) { const x = el('div', undefined, 'kl-stat'); x.append(el('strong', v), el('span', l)); sum.append(x); }
  stage.append(sum);
  /* smart review (phase 3): real due exercises from the SM-2 memory */
  const memory = state.learn?.memory || {}, due = dueItems(memory).length;
  if (due) {
    const r = el('button', undefined, 'kl-lesson kl-review'); r.type = 'button';
    r.append(el('span', 'REPASO INTELIGENTE', 'kl-tag'), el('h2', due + (due === 1 ? ' ejercicio para repasar hoy' : ' ejercicios para repasar hoy')), el('p', 'Justo antes de que se te olviden. Máximo 8 por sesión.'));
    r.setAttribute('aria-label', 'Empezar repaso inteligente, ' + due + ' pendientes');
    r.addEventListener('click', () => { unlockAudio(window); location.hash = REVIEW_ID; });
    stage.append(r);
  }
  const weak = weakSpots(memory);
  if (weak.length) {
    const w = el('div', undefined, 'kl-weakspots'); w.append(el('p', 'Tus puntos débiles', 'kl-sub'));
    const row = el('div', undefined, 'kl-row'); for (const t of weak) row.append(el('span', t.title + ' · ' + Math.round(t.rate * 100) + ' % errores', 'kl-pill due')); w.append(row); stage.append(w);
  }
  const list = el('div', undefined, 'kl-lessons');
  for (const l of lessons) {
    const p = state.learn?.lessons?.[l.id];
    const b = el('button', undefined, 'kl-lesson'); b.type = 'button';
    b.append(el('span', l.course.toUpperCase() + ' · ' + l.section, 'kl-tag'), el('h2', l.title), el('p', l.goal));
    const row = el('div', undefined, 'kl-row');
    row.append(el('span', l.exercises.length + ' ejercicios', 'kl-pill'), el('span', l.minutes + ' min', 'kl-pill'));
    if (l.draft) row.append(el('span', 'Borrador · este dispositivo', 'kl-pill due'));
    if (p?.mastered) row.append(el('span', 'Dominada · ' + p.best + ' %', 'kl-pill done'));
    else if (p) row.append(el('span', 'Mejor: ' + p.best + ' %', 'kl-pill'));
    if (p && p.due <= Date.now()) row.append(el('span', 'Repaso pendiente', 'kl-pill due'));
    const skill = skillOf(memory, l);
    if (skill.level !== 'nuevo') row.append(el('span', 'Nivel: ' + skill.level, 'kl-pill'));
    b.append(row);
    b.setAttribute('aria-label', 'Empezar ' + l.title + ', ' + l.course);
    b.addEventListener('click', () => { unlockAudio(window); location.hash = l.id; });
    list.append(b);
  }
  stage.append(list);
  stage.append(el('p', 'Tipos de ejercicio activos: ' + listExercises().map(t => t.title).join(' · ') + '.', 'kl-types'));
  shell.append(stage);
  app.replaceChildren(shell);
  if (admin) addEditorLink();
}

function play(source) {
  // Adaptive plan: first time the full lesson; later only what is weak or due (min 5), weak items with hint open.
  const lesson = source.id === REVIEW_ID ? source : planLesson(source, store.get().learn?.memory || {});
  document.title = lesson.title + ' · KELO Academy';
  mountLesson(app, lesson, {
    sound: id => sfx(id),
    speak,
    onFinish: summary => { store.save(recordLesson(store.get(), summary, Date.now(), lesson)); },
    onExit: () => { location.hash = ''; },
  });
  window.scrollTo(0, 0);
}

function route() {
  const id = decodeURIComponent(location.hash.slice(1));
  const lesson = id === REVIEW_ID ? reviewLesson(lessons, store.get().learn?.memory || {}) : lessons.find(l => l.id === id);
  if (lesson) play(lesson); else home();
}

load().then(list => { lessons = [...list, ...playableDrafts().filter(d => !list.some(l => l.id === d.id))]; route();
  loadUser().then(u => { admin = isAdminUser(u); if (admin && !location.hash) addEditorLink(); }); window.addEventListener('hashchange', route); })
  .catch(err => { app.replaceChildren(el('p', 'No se pudieron cargar las lecciones. Revisa tu conexión y recarga.', 'kl-loading')); console.error(err); });

/** Admins (KELO account with kelo_admin) get a link to the visual editor in the list header. */
function addEditorLink() {
  const top = document.querySelector('.kl-home .kl-top'); if (!top || top.querySelector('.kl-edit')) return;
  const a = el('a', 'Editor de lecciones ›', 'kl-back kl-edit'); a.href = './editor/'; a.style.marginLeft = 'auto'; top.append(a);
}
