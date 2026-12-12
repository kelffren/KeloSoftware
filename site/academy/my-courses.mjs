// «Mis cursos» — el organizador personal del estudiante (pedido del fundador, 2026-12-10).
//
// Qué es: la lista de cursos que el estudiante ya tiene — porque los añadió gratis, porque
// empezó a estudiarlos o porque son de pago y entró en ellos — ordenada para seguir aprendiendo
// sin buscar nada. Vive al lado de «Explorar» en la rueda de navegación de Academy.
//
// Dónde vive el dato: clave propia `kelo-mis-cursos-v1` en el mismo almacenamiento local del
// navegador (mismo patrón que «Inglés para Ganar Más» con su COURSE_KEY). NO se toca el estado
// invitado de Academy (`kelo-academy-guest-v1`): el progreso real (lecciones dominadas) se LEE
// de ese estado, nunca se duplica aquí. Aquí solo se guarda la inscripción: qué curso, cuándo
// entró, cómo entró y si está fijado.
//
// Fuentes de inscripción (todas reales, sin simular compras):
// - 'free'  → el estudiante pulsa «Añadir gratis» en un curso gratuito del catálogo.
// - 'paid'  → el estudiante entra en un curso de pago (hoy: «Inglés para Ganar Más»). Todavía no
//             hay cobro en la web (CHECKOUT_URL vacío en ganar-mas-model.mjs): inscribirse no
//             cobra nada y la tarjeta lo dice («De pago» se refiere al tipo de curso).
// - 'started' → el estudiante abre su primera lección: el curso se añade solo.
// - 'manual' → cualquier otra vía futura.
//
// Este módulo es puro (sin DOM): la pantalla vive en my-courses-ui.mjs y las pruebas en
// tests/academy-my-courses.test.mjs. Ejemplo rápido:
//   const list = enroll(readEnrollments(storage), 'english-sales', { source: 'free' });
//   const view = organize(list, courses, academyState); // → { hero, pinned, inProgress, … }

import { courseProgress, lessonKey } from './engine.mjs';
import { COURSE_ID as GANAR_MAS_ID, courseProgress as ganarMasProgress } from './ganar-mas-model.mjs';

/** Clave de almacenamiento de las inscripciones (separada del progreso, como COURSE_KEY). */
export const MY_COURSES_KEY = 'kelo-mis-cursos-v1';

/** Curso ACTIVO de la Academia (orden del fundador 2026-12-12): solo uno a la vez; «Tu clase»
 * del menú muestra este curso. Cambiarlo nunca borra progreso: el progreso vive en el estado
 * de Academy y en la clave de cada curso, no aquí. Clave propia para no tocar el formato de
 * inscripciones `kelo-mis-cursos-v1` que ya leen otras pantallas. */
export const ACTIVE_COURSE_KEY = 'kelo-curso-activo-v1';

/** Lee el curso activo; sin dato o dato corrupto → el curso principal de la academia. */
export function readActiveCourse(storage, fallback = GANAR_MAS_ID) {
  try {
    const id = storage.getItem(ACTIVE_COURSE_KEY);
    return idOk(id) ? id : fallback;
  } catch { return fallback; }
}

/** Marca un curso como activo (sustituye al anterior). Devuelve false si no se pudo guardar. */
export function writeActiveCourse(storage, id) {
  if (!idOk(id)) return false;
  try { storage.setItem(ACTIVE_COURSE_KEY, id); return true; }
  catch { return false; }
}

/** El curso de pago actual de la academia, como ficha de catálogo para poder organizarlo igual
 *  que los gratuitos. Sus «lecciones» no son del catálogo: su progreso sale de ganar-mas-model. */
export const PAID_COURSE = Object.freeze({
  id: GANAR_MAS_ID,
  title: 'Inglés para Ganar Más',
  category: 'Inglés',
  description: 'El curso serio de 30 días: hablar desde el día 1, con repaso y presión de avance.',
  access: 'paid',
  priceLabel: '$1 los primeros 7 días · luego $30/mes',
  lessons: [],
});

const idOk = id => typeof id === 'string' && /^[a-z0-9-]{1,80}$/.test(id);
const plain = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const SOURCES = new Set(['free', 'paid', 'started', 'manual']);

/** Lee las inscripciones guardadas. Datos corruptos o ajenos → lista vacía (nunca rompe la app). */
export function readEnrollments(storage) {
  try {
    const raw = JSON.parse(storage.getItem(MY_COURSES_KEY) || 'null');
    if (!plain(raw) || !Array.isArray(raw.items)) return [];
    const seen = new Set();
    const out = [];
    for (const item of raw.items) {
      if (!plain(item) || !idOk(item.id) || seen.has(item.id)) continue;
      seen.add(item.id);
      out.push({
        id: item.id,
        at: Number.isFinite(item.at) ? item.at : 0,
        lastAt: Number.isFinite(item.lastAt) ? item.lastAt : (Number.isFinite(item.at) ? item.at : 0),
        source: SOURCES.has(item.source) ? item.source : 'manual',
        pinned: item.pinned === true,
      });
    }
    return out;
  } catch { return []; }
}

/** Guarda las inscripciones. Devuelve false si el almacenamiento no está disponible. */
export function writeEnrollments(storage, items) {
  try { storage.setItem(MY_COURSES_KEY, JSON.stringify({ version: 1, items })); return true; }
  catch { return false; }
}

export const isEnrolled = (items, id) => items.some(e => e.id === id);

/**
 * Inscribe un curso. Idempotente: si ya estaba, solo actualiza la última actividad cuando
 * `touch` es true (abrir el curso cuenta como actividad; re-añadirlo, no).
 */
export function enroll(items, id, { source = 'manual', now = Date.now(), touch = false } = {}) {
  if (!idOk(id)) throw Error('Curso inválido');
  const found = items.find(e => e.id === id);
  if (!found) return [...items, { id, at: now, lastAt: now, source: SOURCES.has(source) ? source : 'manual', pinned: false }];
  if (!touch) return items;
  return items.map(e => e.id === id ? { ...e, lastAt: Math.max(e.lastAt || 0, now) } : e);
}

/** Saca un curso de «Mis cursos». El progreso del estudiante NO se borra: vive en el estado de Academy. */
export function unenroll(items, id) { return items.filter(e => e.id !== id); }

/** Fija o desfija un curso (los fijados van primero, en su propio grupo). */
export function togglePin(items, id) { return items.map(e => e.id === id ? { ...e, pinned: !e.pinned } : e); }

/**
 * Progreso real de un curso inscrito, leído del estado de Academy.
 * Devuelve { done, total, percent, started, completed }.
 * Para «Inglés para Ganar Más» el total es su ruta de 30 días (ganar-mas-model), no el catálogo.
 */
export function progressFor(course, state) {
  if (course.id === GANAR_MAS_ID) {
    const p = ganarMasProgress(state || {});
    return { done: p.done, total: p.total, percent: p.percent, started: p.started || p.done > 0, completed: p.total > 0 && p.done >= p.total };
  }
  const total = course.lessons?.length || 0;
  const done = state ? courseProgress(state, course) : 0;
  const started = !!state && course.lessons.some(l => { const k = lessonKey(course, l); return state.lessons?.[k] || state.bookmarks?.[k] || state.last === k; });
  return { done, total, percent: total ? Math.round(done * 100 / total) : 0, started, completed: total > 0 && done >= total };
}

/** Estado de organización de un curso inscrito: de aquí salen los grupos de la pantalla. */
export function statusOf(entry, course, state) {
  const p = progressFor(course, state);
  if (p.completed) return 'completed';
  if (p.started || p.done > 0) return 'in-progress';
  return 'not-started';
}

const byRecent = (a, b) => (b.entry.lastAt || 0) - (a.entry.lastAt || 0) || (b.entry.at || 0) - (a.entry.at || 0);
const byTitle = (a, b) => a.course.title.localeCompare(b.course.title, 'es');
const byProgress = (a, b) => b.progress.percent - a.progress.percent || byRecent(a, b);
export const SORTERS = Object.freeze({ recent: byRecent, az: byTitle, progress: byProgress });

/**
 * Organiza las inscripciones en la forma exacta que pinta la pantalla:
 * - hero: el curso en curso tocado más recientemente («Sigue donde ibas»), o null.
 * - pinned / inProgress / notStarted / completed: grupos ya ordenados con el criterio pedido.
 * - stats: totales honestos (cursos, completados, % global = lecciones dominadas / totales).
 * Las inscripciones cuyo curso ya no existe en el catálogo se ignoran (no se inventan fichas).
 */
export function organize(items, courses, state, { sort = 'recent' } = {}) {
  const byId = new Map(courses.map(c => [c.id, c]));
  const sorter = SORTERS[sort] || byRecent;
  const rows = [];
  for (const entry of items) {
    const course = byId.get(entry.id);
    if (!course) continue;
    const progress = progressFor(course, state);
    rows.push({ entry, course, progress, status: statusOf(entry, course, state) });
  }
  const pinned = rows.filter(r => r.entry.pinned).sort(sorter);
  const rest = rows.filter(r => !r.entry.pinned);
  const inProgress = rest.filter(r => r.status === 'in-progress').sort(byRecent);
  const notStarted = rest.filter(r => r.status === 'not-started').sort(sorter);
  const completed = rest.filter(r => r.status === 'completed').sort(sorter);
  const heroRow = [...rows].filter(r => r.status === 'in-progress').sort(byRecent)[0] || null;
  const done = rows.reduce((n, r) => n + r.progress.done, 0);
  const total = rows.reduce((n, r) => n + r.progress.total, 0);
  return {
    rows, hero: heroRow, pinned,
    inProgress: rest.filter(r => r.status === 'in-progress').sort(sorter),
    notStarted, completed,
    stats: {
      courses: rows.length,
      completed: rows.filter(r => r.status === 'completed').length,
      inProgress: rows.filter(r => r.status === 'in-progress').length,
      percent: total ? Math.round(done * 100 / total) : 0,
      lessonsDone: done, lessonsTotal: total,
    },
  };
}

/** Filtro de las pestañas de la pantalla: todos, por estado o por tipo de acceso. */
export function filterRows(rows, filter = 'all') {
  if (filter === 'all') return rows;
  if (filter === 'free' || filter === 'paid') return rows.filter(r => (r.course.access || 'free') === filter);
  return rows.filter(r => r.status === filter);
}

/** Texto humano de última actividad («hoy», «ayer», «hace 3 días»…), sin librerías. */
export function lastActivityLabel(lastAt, now = Date.now()) {
  if (!Number.isFinite(lastAt) || lastAt <= 0) return 'Sin actividad todavía';
  const days = Math.floor((now - lastAt) / 86400000);
  if (days <= 0) return 'Hoy';
  if (days === 1) return 'Ayer';
  if (days < 30) return 'Hace ' + days + ' días';
  const months = Math.floor(days / 30);
  return months === 1 ? 'Hace 1 mes' : 'Hace ' + months + ' meses';
}
