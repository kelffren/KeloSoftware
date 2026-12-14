// KeloLingo · onboarding.mjs
// Bienvenida, meta diaria y prueba de nivel opcional. Puro (sin DOM): usa los ejercicios SELECT que ya existen
// en la última lección de las primeras unidades; no añade contenido nuevo. La prueba puede saltar hasta 3 unidades.
import { COURSE } from './content.mjs';

export const PLACEMENT_UNITS = 3;          // unidades evaluables (máximo que se puede saltar)
export const QUESTIONS_PER_UNIT = 2;       // 2 preguntas por unidad = 6 en total

/** Preguntas de la prueba de nivel: [{ unitId, exercise }] en orden de dificultad creciente. */
export function placementQuestions(course = COURSE) {
  const out = [];
  for (const unit of course.units.slice(0, PLACEMENT_UNITS)) {
    const last = unit.lessons[unit.lessons.length - 1];
    const picks = last.exercises.filter(e => e.type === 'SELECT').slice(0, QUESTIONS_PER_UNIT);
    for (const exercise of picks) out.push({ unitId: unit.id, exercise });
  }
  return out;
}

/** Cuántas unidades se saltan: unidades consecutivas con TODAS sus preguntas bien (de la primera en adelante). */
export function placementResult(answers, questions = placementQuestions()) {
  let skipUnits = 0;
  for (let u = 0; u < PLACEMENT_UNITS; u++) {
    const idx = questions.map((q, i) => (q.unitId === COURSE.units[u].id ? i : -1)).filter(i => i >= 0);
    if (idx.length && idx.every(i => answers[i] === true)) skipUnits++; else break;
  }
  return { skipUnits, correct: answers.filter(Boolean).length, total: questions.length };
}
