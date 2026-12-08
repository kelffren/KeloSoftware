// The 10 essential engines of phase 1 + 4 simulators of phase 4. Importing this file registers all of them.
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
import chatSim from './chat-sim.js';
import callSim from './call-sim.js';
import serviceSim from './service-sim.js';
import negotiationSim from './negotiation-sim.js';

export const ESSENTIAL = [choice, trueFalse, fillBlanks, reconstruct, order, match, flashcard, listenSelect, dictation, decision];
// Phase 4 simulators (WhatsApp, phone call, customer service, negotiation).
export const SIMULATIONS = [chatSim, callSim, serviceSim, negotiationSim];
for (const def of [...ESSENTIAL, ...SIMULATIONS]) registerExercise(def);
