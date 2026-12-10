import test from 'node:test';
import assert from 'node:assert/strict';
import { original } from '../site/academy/original.mjs';
import { validateCatalog, emptyProgress, recordAnswer } from '../site/academy/engine.mjs';
import {
  MY_COURSES_KEY, PAID_COURSE, readEnrollments, writeEnrollments,
  enroll, unenroll, togglePin, isEnrolled, progressFor, organize, filterRows, lastActivityLabel,
} from '../site/academy/my-courses.mjs';

const courses = validateCatalog(original);
const mem = () => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };

test('storage: round-trip, corrupt data → empty list, never throws', () => {
  const s = mem();
  assert.deepEqual(readEnrollments(s), []);
  const items = enroll([], 'english-sales', { source: 'free', now: 1000 });
  assert.equal(writeEnrollments(s, items), true);
  assert.deepEqual(readEnrollments(s).map(e => e.id), ['english-sales']);
  s.setItem(MY_COURSES_KEY, '{roto');
  assert.deepEqual(readEnrollments(s), []);
  s.setItem(MY_COURSES_KEY, JSON.stringify({ items: [{ id: 'english-sales' }, { id: 'english-sales' }, { id: 'MAL ID' }, { id: 'ventas-practicas', source: 'paid', pinned: true }] }));
  const clean = readEnrollments(s);
  assert.deepEqual(clean.map(e => e.id), ['english-sales', 'ventas-practicas']);
  assert.equal(clean[1].pinned, true);
});

test('enroll: idempotent, keeps first date, touch updates last activity, invalid id throws', () => {
  let items = enroll([], 'english-sales', { source: 'free', now: 100 });
  items = enroll(items, 'english-sales', { source: 'started', now: 200 });
  assert.equal(items.length, 1);
  assert.equal(items[0].at, 100); assert.equal(items[0].lastAt, 100); assert.equal(items[0].source, 'free');
  items = enroll(items, 'english-sales', { source: 'started', now: 300, touch: true });
  assert.equal(items[0].lastAt, 300);
  assert.throws(() => enroll(items, 'mal id'));
  assert.equal(isEnrolled(items, 'english-sales'), true);
  assert.deepEqual(unenroll(items, 'english-sales'), []);
  assert.equal(togglePin(items, 'english-sales')[0].pinned, true);
});

test('progress: derived from real Academy state; paid course uses the 30-day route', () => {
  const c = courses.find(x => x.id === 'english-sales');
  const empty = emptyProgress();
  assert.deepEqual(progressFor(c, empty), { done: 0, total: 2, percent: 0, started: false, completed: false });
  const s1 = recordAnswer(empty, c, c.lessons[0], c.lessons[0].quiz.correct).state;
  const p1 = progressFor(c, s1);
  assert.equal(p1.done, 1); assert.equal(p1.percent, 50); assert.equal(p1.started, true); assert.equal(p1.completed, false);
  const s2 = recordAnswer(s1, c, c.lessons[1], c.lessons[1].quiz.correct).state;
  assert.equal(progressFor(c, s2).completed, true);
  const paid = progressFor(PAID_COURSE, empty);
  assert.ok(paid.total > 10); assert.equal(paid.done, 0); assert.equal(paid.started, false);
});

test('organize: groups, hero = most recent in progress, pins first-class, stats honest', () => {
  const a = courses.find(x => x.id === 'english-sales');
  const b = courses.find(x => x.id === 'ventas-practicas');
  const c3 = courses.find(x => x.id === 'marketing-medible');
  let items = [];
  items = enroll(items, a.id, { source: 'free', now: 100 });
  items = enroll(items, b.id, { source: 'free', now: 200 });
  items = enroll(items, c3.id, { source: 'free', now: 300 });
  items = enroll(items, PAID_COURSE.id, { source: 'paid', now: 400 });
  items = togglePin(items, c3.id);
  let state = emptyProgress();
  state = recordAnswer(state, a, a.lessons[0], a.lessons[0].quiz.correct).state; // a en curso
  state = recordAnswer(state, b, b.lessons[0], b.lessons[0].quiz.correct).state;
  state = recordAnswer(state, b, b.lessons[1], b.lessons[1].quiz.correct).state; // b completado
  const view = organize(items, [...courses, PAID_COURSE], state);
  assert.equal(view.stats.courses, 4);
  assert.equal(view.stats.completed, 1);
  // El héroe es el curso en curso tocado más recientemente: «Ganar Más» comparte progreso
  // real con las lecciones de english-sales, así que también está en curso y es el más reciente.
  assert.equal(view.hero.course.id, PAID_COURSE.id);
  assert.deepEqual(view.pinned.map(r => r.course.id), [c3.id]);
  assert.deepEqual(view.inProgress.map(r => r.course.id), [PAID_COURSE.id, a.id]);
  assert.deepEqual(view.notStarted.map(r => r.course.id), []);
  assert.deepEqual(view.completed.map(r => r.course.id), [b.id]);
  assert.equal(view.stats.lessonsDone, 4); // 1 de english-sales + 2 de ventas + 1 compartida en la ruta de Ganar Más
  assert.equal(filterRows(view.rows, 'paid').length, 1);
  assert.equal(filterRows(view.rows, 'free').length, 3);
  assert.equal(filterRows(view.rows, 'completed').length, 1);
  // Inscripción de un curso que ya no existe: se ignora, no se inventa.
  const ghost = organize(enroll([], 'curso-fantasma', { now: 1 }), courses, state);
  assert.equal(ghost.stats.courses, 0); assert.equal(ghost.hero, null);
});

test('lastActivityLabel: hoy, ayer, días y meses', () => {
  const now = 100 * 86400000;
  assert.equal(lastActivityLabel(now, now), 'Hoy');
  assert.equal(lastActivityLabel(now - 86400000, now), 'Ayer');
  assert.equal(lastActivityLabel(now - 5 * 86400000, now), 'Hace 5 días');
  assert.equal(lastActivityLabel(now - 65 * 86400000, now), 'Hace 2 meses');
  assert.equal(lastActivityLabel(0, now), 'Sin actividad todavía');
});
