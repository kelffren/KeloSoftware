// Lesson JSON schema "kelo-learn/lesson@1". A lesson is plain data, so admins (and the future visual editor)
// can write it without programming. Example in README and site/academy/learn/lessons/.
//
// {
//   "schema": "kelo-learn/lesson@1",
//   "id": "taller-mecanico",            kebab-case, unique
//   "course": "KELO English",           shown as eyebrow
//   "section": "Situaciones reales",
//   "title": "En el taller mecánico",
//   "goal": "Explicar una avería…",      one sentence: what the learner can DO afterwards
//   "lang": "en-US",                     default language for audio in this lesson
//   "minutes": 6,
//   "hearts": 5,                         optional, default 5
//   "pace": "rapid",                     optional: instant submit on single-tap steps + auto-advance < 0.5 s
//   "passMastery": 0.8,                  optional, share of exercises right on the first try to «dominar»
//   "exercises": [ { "id": "e1", "type": "choice", "difficulty": 1|2|3 (opcional, 2), "hint": "pista opcional", … } ]
// }
import { getExercise } from './registry.js';

export const LESSON_SCHEMA = 'kelo-learn/lesson@1';
const ID = /^[a-z0-9][a-z0-9-]{0,79}$/;

/**
 * Checks a lesson against the schema and every exercise against its engine's own validate().
 * @returns {string[]} list of readable errors; [] means the lesson can be played.
 */
export function validateLesson(lesson) {
  const errors = [];
  if (!lesson || typeof lesson !== 'object') return ['La lección no es un objeto'];
  if (lesson.schema !== LESSON_SCHEMA) errors.push('schema debe ser ' + LESSON_SCHEMA);
  if (!ID.test(lesson.id || '')) errors.push('id inválido');
  for (const k of ['course', 'section', 'title', 'goal']) if (typeof lesson[k] !== 'string' || !lesson[k].trim()) errors.push('Falta ' + k);
  if (!Number.isFinite(lesson.minutes) || lesson.minutes <= 0) errors.push('minutes debe ser > 0');
  if (lesson.hearts !== undefined && !(Number.isInteger(lesson.hearts) && lesson.hearts >= 1 && lesson.hearts <= 10)) errors.push('hearts entre 1 y 10');
  if (lesson.passMastery !== undefined && !(lesson.passMastery > 0 && lesson.passMastery <= 1)) errors.push('passMastery entre 0 y 1');
  if (lesson.pace !== undefined && !['normal', 'rapid'].includes(lesson.pace)) errors.push('pace debe ser normal o rapid');
  if (!Array.isArray(lesson.exercises) || !lesson.exercises.length) { errors.push('La lección necesita ejercicios'); return errors; }
  const seen = new Set();
  lesson.exercises.forEach((ex, i) => {
    const at = 'Ejercicio ' + (i + 1) + (ex?.id ? ' (' + ex.id + ')' : '');
    if (!ex || !ID.test(ex.id || '')) return errors.push(at + ': id inválido');
    if (seen.has(ex.id)) errors.push(at + ': id repetido');
    seen.add(ex.id);
    const def = getExercise(ex.type);
    if (!def) return errors.push(at + ': tipo desconocido «' + ex.type + '»');
    if (typeof ex.explain !== 'string' || !ex.explain.trim()) errors.push(at + ': falta explain (la explicación que se muestra al corregir)');
    if (ex.difficulty !== undefined && ![1, 2, 3].includes(ex.difficulty)) errors.push(at + ': difficulty debe ser 1, 2 o 3');
    if (ex.hint !== undefined && (typeof ex.hint !== 'string' || !ex.hint.trim())) errors.push(at + ': hint debe ser texto');
    for (const e of def.validate(ex, lesson)) errors.push(at + ': ' + e);
  });
  return errors;
}

/** Same as validateLesson but throws one Error with every problem, for loaders. */
export function assertLesson(lesson) {
  const errors = validateLesson(lesson);
  if (errors.length) throw Error('Lección inválida: ' + errors.join('; '));
  return lesson;
}
