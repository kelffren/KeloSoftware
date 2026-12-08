// Exercise-type registry. Every exercise engine (choice, dictation, WhatsApp simulation, Cinematic English
// scene…) registers ONE definition object here; lessons only name the type. Adding a new engine never touches
// the runner or the lesson schema.
//
// Definition contract (see README «Crear un tipo de ejercicio»):
//   type      'kebab-case' id used in lesson JSON ("type": "choice")
//   title     human label in Spanish, shown in the catalog and the lesson header
//   category  'comprension' | 'visual' | 'simulacion' | 'auditivo' | 'avanzado' (the five families of the order)
//   graded    false for self-rated engines (flashcards): no heart is lost on «Otra vez»
//   validate(ex) → string[]    authoring errors for one exercise (empty array = valid). Pure.
//   check(ex, answer) → {correct, expected, feedback?, near?}   pure grading of the learner's answer.
//   render(ex, ctx) → {node, ready(), answer(), reveal(result)}  browser only; see ui.js for ctx.

const TYPES = new Map();
const CATEGORIES = new Set(['comprension', 'visual', 'simulacion', 'auditivo', 'avanzado']);

/** Registers (or replaces, for hot reload) an exercise engine. Throws on an incomplete definition. */
export function registerExercise(def) {
  if (!def || !/^[a-z][a-z0-9-]{1,40}$/.test(def.type)) throw Error('Tipo de ejercicio inválido');
  if (!def.title || !CATEGORIES.has(def.category)) throw Error('Ejercicio ' + def.type + ': título o categoría inválidos');
  for (const fn of ['validate', 'check', 'render']) if (typeof def[fn] !== 'function') throw Error('Ejercicio ' + def.type + ': falta ' + fn + '()');
  TYPES.set(def.type, Object.freeze({ graded: true, ...def }));
  return def.type;
}
export const getExercise = type => TYPES.get(type) || null;
export const hasExercise = type => TYPES.has(type);
/** Catalog for docs, the editor and the lesson list: [{type,title,category,graded,description}]. */
export const listExercises = () => [...TYPES.values()].map(({ type, title, category, graded, description = '' }) => ({ type, title, category, graded, description }));
