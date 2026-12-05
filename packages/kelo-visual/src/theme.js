/**
 * Tema y movimiento adaptados de los componentes MIT de Lingo (botón 3D, estados de acierto/error).
 * No se copia la hoja Tailwind. Los tokens viven en KELO y el botón conserva el borde inferior grueso.
 */
export const THEMES = {
  lingo: {
    id: 'lingo',
    name: 'KeloLingo',
    tokens: {
      buttonRadius: '14px',
      buttonBorder: '2px solid',
      buttonDepth: '4px',
      pressShift: '2px',
      correct: '#15803d',
      correctSurface: '#dcfce7',
      wrong: '#be123c',
      wrongSurface: '#ffe4e6',
      heart: '#f8312f',
      point: '#f59e0b',
    },
    origin: 'sanidhyy/duolingo-clone components/ui/button.tsx y app/lesson/footer.tsx @ d55da958 (MIT), reexpresados como tokens.',
  },
};

export const ANIMATIONS = {
  'button-press': { id: 'button-press', css: 'transform .1s', reduced: 'none', origin: 'borde inferior de 4px a 2px al pulsar (button.tsx)' },
  'answer-correct': { id: 'answer-correct', css: 'background #dcfce7', reduced: 'color only', origin: 'result-card / footer de lección' },
  'answer-wrong': { id: 'answer-wrong', css: 'background #ffe4e6', reduced: 'color only', origin: 'footer de lección' },
  celebrate: { id: 'celebrate', css: 'kelo-motion via @kelo/ui celebrate()', reduced: 'sin confeti', origin: 'react-confetti sustituido por celebrate() propio' },
};

/** Sonidos. El wav/mp3 upstream no se publica: licencia por archivo desconocida. El sustituto es síntesis local. */
export const SOUNDS = {
  'lingo.sfx.correct': { id: 'lingo.sfx.correct', authorization: 'original', license: 'UNLICENSED', notes: [[660, 0.12], [990, 0.22]], type: 'sine', substituteFor: 'public/correct.wav' },
  'lingo.sfx.wrong': { id: 'lingo.sfx.wrong', authorization: 'original', license: 'UNLICENSED', notes: [[220, 0.18], [180, 0.26]], type: 'triangle', substituteFor: 'public/incorrect.wav' },
  'lingo.sfx.finish': { id: 'lingo.sfx.finish', authorization: 'original', license: 'UNLICENSED', notes: [[523, 0.14], [659, 0.14], [784, 0.14], [1047, 0.4]], type: 'sine', substituteFor: 'public/finish.mp3' },
};

export function getTheme(id = 'lingo') {
  const theme = THEMES[id];
  if (!theme) throw new RangeError('Tema visual desconocido: ' + id);
  return theme;
}
export function getDesignTokens(id = 'lingo') { return getTheme(id).tokens; }
export function getAnimation(id) {
  const animation = ANIMATIONS[id];
  if (!animation) throw new RangeError('Animación visual desconocida: ' + id);
  return animation;
}
export function getSoundEffect(id) {
  const sound = SOUNDS[id];
  if (!sound) throw new RangeError('Efecto de sonido desconocido: ' + id);
  return sound;
}
