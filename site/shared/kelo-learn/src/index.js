// @kelo/learn public API (pure, works in Node and the browser). The DOM player lives in ./ui.js.
//   import { createRunner, validateLesson, listExercises } from '…/kelo-learn/src/index.js';
export { registerExercise, getExercise, hasExercise, listExercises } from './registry.js';
export { LESSON_SCHEMA, validateLesson, assertLesson } from './schema.js';
export { createRunner, XP_FIRST_TRY, XP_RETRY } from './runner.js';
export { normalize, levenshtein, seededShuffle, words } from './text.js';
export { ESSENTIAL, SIMULATIONS, ENGINES_2, ENGINES_3, ENGINES_4, ENGINES_5, ENGINES_6, ENGINES_7 } from './exercises/index.js';
export { simulate, checkSim } from './exercises/_sim.js';
export { matchTurn } from './exercises/call-sim.js';
export { quality, updateItem, updateMemory, skillOf, planLesson, dueItems, reviewLesson, weakSpots, REVIEW_ID, MIN_SESSION, DAY } from './adaptive.js';
export { exerciseTemplate, templateTypes, addTemplate, blankLesson } from './templates.js';
