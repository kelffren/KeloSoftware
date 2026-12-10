// KeloLingo · companion.mjs
// Kelffren, tu compañero 3D ANIMADO en KeloLingo (ruta destino: site/lingo/companion.mjs).
//
// Usa los clips reales ya publicados en el repo (site/assets/, PR #195):
//   idle/celebra/piensa/apura en .mp4 y anima en .webp animado, con kelffren-3d.webp
//   como póster/respaldo. La máquina de reacciones responde a EVENTOS REALES de la
//   lección (acierto, fallo, racha, poco tiempo de corazones, fin de lección),
//   igual que en Word Rush y Time Rush. Textos 100% originales KELO, cortos, en tú.

export const CLIPS = {
  idle: { kind: 'video', src: '../assets/kelffren-idle.mp4' },
  celebra: { kind: 'video', src: '../assets/kelffren-celebra.mp4' },
  piensa: { kind: 'video', src: '../assets/kelffren-piensa.mp4' },
  apura: { kind: 'video', src: '../assets/kelffren-apura.mp4' },
  anima: { kind: 'image', src: '../assets/kelffren-anima.webp' },
};
export const POSTER = '../assets/kelffren-3d.webp';

// Frases de Kelffren por momento. Cortas, como habla él: directo, cálido, sin rodeos.
export const LINES = {
  welcome: [
    '¡Hola! Soy Kelffren. Hoy hablamos inglés de verdad, el de la calle.',
    'Qué bueno verte. Diez minutos hoy y tu inglés sube de nivel.',
    'Vamos paso a paso. Yo te acompaño en cada lección.',
  ],
  lessonStart: [
    'Escucha primero, repite después. Así se aprende.',
    'Sin pena: equivocarse aquí es parte del plan.',
    'Esta lección es de la vida real. Vamos.',
  ],
  thinking: [
    'Piensa en la escena: ¿dónde estás, con quién hablas?',
    'Léelo en voz alta. Tu oído también aprende.',
    'Despacio, sin prisa. Tú puedes.',
  ],
  correct: [
    '¡Eso es! Así mismo se dice.',
    '¡Bien! Eso fue inglés de verdad.',
    'Perfecto. Guárdalo: lo vas a usar esta semana.',
    '¡Duro! Vas subiendo.',
  ],
  combo: [
    '¡Racha de aciertos! Estás encendido.',
    '¡Tres seguidas! Así se construye un idioma.',
    'Nadie te para hoy. ¡Sigue!',
  ],
  wrong: [
    'Casi. Escucha la respuesta correcta y repítela.',
    'No pasa nada: ese error ya entró a tu repaso.',
    'Tranquilo, así aprende todo el mundo aquí.',
    'Esa palabra vuelve en el repaso. La vas a dominar.',
  ],
  heartsLow: [
    'Te queda un corazón. Respira y vamos con calma.',
    'Si te quedas sin corazones, practica una lección vieja y recuperas uno.',
  ],
  noHearts: [
    'Sin corazones por ahora. Practica una lección completada y vuelves con uno.',
    'Los corazones vuelven solos, uno cada 30 minutos. Tu racha no se pierde.',
  ],
  finish: [
    '¡Lección completa! Esto ya es tuyo.',
    'Lo lograste. Mañana, otro escalón.',
    'Orgulloso de ti. Esto es constancia de verdad.',
  ],
  perfect: [
    '¡Sin un solo fallo! Nivel Bronx desbloqueado.',
    'Perfecta. Esa lección quedó grabada.',
  ],
  review: [
    'Esto es lo que fallaste antes. Ahora sí sale.',
    'El repaso es donde el inglés se queda para siempre.',
  ],
  league: [
    'La liga es semanal: cada XP de hoy cuenta.',
    'Compite contigo primero. La tabla viene sola.',
  ],
  chest: [
    '¡Unidad completa! Abre tu cofre, te lo ganaste.',
    'Cofre desbloqueado: gemas KELO para ti.',
  ],
};

function pick(lines, seedText) {
  let h = 0; const t = String(seedText || '');
  for (let i = 0; i < t.length; i++) h = (Math.imul(h, 31) + t.charCodeAt(i)) >>> 0;
  return lines[h % lines.length];
}

/**
 * Reacción del compañero ante un evento real.
 * event: 'welcome'|'lessonStart'|'thinking'|'correct'|'combo'|'wrong'|'heartsLow'|
 *        'noHearts'|'finish'|'perfect'|'review'|'league'|'chest'
 * Devuelve { clip, line } con clip ∈ CLIPS.
 */
export function reactionFor(event, seed = '') {
  const map = {
    welcome: 'idle', lessonStart: 'piensa', thinking: 'piensa', correct: 'celebra',
    combo: 'celebra', wrong: 'anima', heartsLow: 'apura', noHearts: 'anima',
    finish: 'celebra', perfect: 'celebra', review: 'piensa', league: 'idle', chest: 'celebra',
  };
  const clip = map[event] || 'idle';
  return { clip, line: pick(LINES[event] || LINES.welcome, seed + event) };
}

/** HTML del compañero: video animado (o webp animado) + burbuja de texto. */
export function companionHTML(reaction, { size = 'md' } = {}) {
  const clip = CLIPS[reaction.clip] || CLIPS.idle;
  const media = clip.kind === 'video'
    ? `<video class="klf-media" src="${clip.src}" poster="${POSTER}" autoplay loop muted playsinline aria-hidden="true"></video>`
    : `<img class="klf-media" src="${clip.src}" alt="" aria-hidden="true">`;
  return `<div class="klf klf-${size}" role="status">
    <div class="klf-figure">${media}</div>
    <p class="klf-bubble">${reaction.line}</p>
  </div>`;
}
