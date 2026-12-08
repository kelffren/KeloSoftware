// The 10 essential engines of phase 1 + 4 simulators of phase 4 + 9 engines of phase 5 + 6 speaking/retention engines. Importing this file registers all of them.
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
import errorSpot from './error-spot.js';
import explain from './explain.js';
import dragDrop from './drag-drop.js';
import classify from './classify.js';
import hotspot from './hotspot.js';
import shadowing from './shadowing.js';
import minimalPairs from './minimal-pairs.js';
import speedListening from './speed-listening.js';
import mission from './mission.js';
import timedAnswer from './timed-answer.js';
import translate from './translate.js';
import buildDialogue from './build-dialogue.js';
import listenAnswer from './listen-answer.js';
import pictureWord from './picture-word.js';
import sentenceTransform from './sentence-transform.js';
import recall from './recall.js';
import spotDifference from './spot-difference.js';
import labelDiagram from './label-diagram.js';
import slider from './slider.js';
import conceptMap from './concept-map.js';
import chartRead from './chart-read.js';
import wordPuzzle from './word-puzzle.js';
import processCards from './process-cards.js';
import problemSolve from './problem-solve.js';
import interviewSim from './interview-sim.js';
import budgetSim from './budget-sim.js';
import labSim from './lab-sim.js';
import pronounce from './pronounce.js';
import voiceAnswer from './voice-answer.js';
import intonation from './intonation.js';
import freeChat from './free-chat.js';
import factCheck from './fact-check.js';
import incompleteCase from './incomplete-case.js';
import defend from './defend.js';
import teachBot from './teach-bot.js';
import transfer from './transfer.js';
import cumulative from './cumulative.js';
import adaptiveExam from './adaptive-exam.js';
import masteryMission from './mastery-mission.js';
import proSim from './pro-sim.js';
import cinematicScene from './cinematic-scene.js';

export const ESSENTIAL = [choice, trueFalse, fillBlanks, reconstruct, order, match, flashcard, listenSelect, dictation, decision];
// Phase 4 simulators (WhatsApp, phone call, customer service, negotiation).
export const SIMULATIONS = [chatSim, callSim, serviceSim, negotiationSim];
// Phase 5 engines (toward the 50 of the spec): comprehension, visual, listening and the role-play mission.
export const ENGINES_2 = [errorSpot, explain, dragDrop, classify, hotspot, shadowing, minimalPairs, speedListening, mission];
// Speaking and retention engines (phase 6 batch 1).
export const ENGINES_3 = [timedAnswer, translate, buildDialogue, listenAnswer, pictureWord, sentenceTransform];
// Visual and recall engines (phase 6 batch 2, spec 8, 14, 15, 16, 18, 19, 20).
export const ENGINES_4 = [recall, spotDifference, labelDiagram, slider, conceptMap, chartRead, wordPuzzle];
// Practice simulators and voice engines (phase 6 batch 3, spec 17, 25, 27, 28, 29, 33, 37, 39, 40).
export const ENGINES_5 = [processCards, problemSolve, interviewSim, budgetSim, labSim, pronounce, voiceAnswer, intonation, freeChat];
// Advanced mastery engines (phase 6 batch 4, spec 41–44 and 46–50): the last of the 50.
export const ENGINES_6 = [factCheck, incompleteCase, defend, teachBot, transfer, cumulative, adaptiveExam, masteryMission, proSim];
// Cinematic English bridge (phase 5): scenes of the Academy series played as lessons.
export const ENGINES_7 = [cinematicScene];
for (const def of [...ESSENTIAL, ...SIMULATIONS, ...ENGINES_2, ...ENGINES_3, ...ENGINES_4, ...ENGINES_5, ...ENGINES_6, ...ENGINES_7]) registerExercise(def);
