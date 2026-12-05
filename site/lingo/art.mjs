// Ilustraciones de KeloLingo. Los SVG autorizados viven en @kelo/visual (identificador estable).
// La bandera «kelo» sigue siendo un dibujo propio: no había un archivo upstream que la cubriera.
import { illustrationElement, preloadPractice } from '../shared/kelo-visual/src/index.js';

export const IDS = {
  man: 'lingo.character.man', woman: 'lingo.character.woman', boy: 'lingo.character.boy', girl: 'lingo.character.girl',
  robot: 'lingo.character.robot', zombie: 'lingo.character.zombie',
  mascot: 'lingo.mascot', 'mascot-sad': 'lingo.mascot.sad', 'mascot-bad': 'lingo.mascot.bad', 'mascot-cheer': 'lingo.mascot',
  heart: 'lingo.ui.heart', points: 'lingo.ui.points',
};
export const VOCAB_IDS = {
  apple: 'vocab.apple', bread: 'vocab.bread', water: 'vocab.water', dog: 'vocab.dog', cat: 'vocab.cat',
  hammer: 'vocab.hammer', house: 'vocab.house', school: 'vocab.school', car: 'vocab.car', book: 'vocab.book',
  run: 'vocab.action.run', meal: 'vocab.meal',
};
export const FLAG_IDS = { es: 'lingo.flag.es', fr: 'lingo.flag.fr', it: 'lingo.flag.it', jp: 'lingo.flag.jp', hr: 'lingo.flag.hr', us: 'lingo.flag.us' };

const keloFlag = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 40" role="img"><rect width="60" height="40" rx="6" fill="#087f69"/><text x="30" y="27" text-anchor="middle" font-family="DM Sans,system-ui,sans-serif" font-weight="800" font-size="16" fill="#fff">KELO</text></svg>`;
export const FLAGS = { kelo: keloFlag };
export const ART = IDS;

export function preloadArt() { return preloadPractice(); }

function fromMarkup(markup, label, doc) {
  const holder = doc.createElement('span');
  holder.className = 'kelo-visual';
  holder.innerHTML = markup;
  const svg = holder.firstElementChild;
  if (label && svg) svg.setAttribute('aria-label', label);
  return holder;
}

/** Elemento listo para insertar. `table === FLAGS` resuelve banderas; el resto, personajes y vocabulario. */
export function artElement(key, label, doc = globalThis.document, table = ART) {
  if (table === FLAGS && key === 'kelo') return fromMarkup(keloFlag, label || 'KELO', doc);
  const id = (table === FLAGS ? FLAG_IDS : { ...IDS, ...VOCAB_IDS })[key];
  if (!id) return null;
  return illustrationElement(id, label || key, doc);
}

/** SVG suelto (corazón, puntos) para medidores que ya dibujan su propio texto. */
export function artSvg(key, doc = globalThis.document) {
  return artElement(key, key, doc)?.querySelector('svg') || null;
}
