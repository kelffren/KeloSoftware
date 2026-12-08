// The 10 essential engines of phase 1. Importing this file registers all of them.
import { registerExercise } from '../registry.js';
import choice from './choice.js';
import trueFalse from './true-false.js';
import fillBlanks from './fill-blanks.js';
import reconstruct from './reconstruct.js';
import order from './order.js';
import match from './match.js';
import flashcard from './flashcard.js';
import listenSelect from './listen-select.js';
import dictation from './dictation.js';
import decision from './decision.js';

export const ESSENTIAL = [choice, trueFalse, fillBlanks, reconstruct, order, match, flashcard, listenSelect, dictation, decision];
for (const def of ESSENTIAL) registerExercise(def);
