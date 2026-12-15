// KeloLingo · cast.mjs (v7)
// Elenco ILUSTRADO de KeloLingo (arte 3D generado con IA para KELO a partir de la foto del dueño, con su permiso; ver NOTICE.md):
//   · Guía   — el dueño de KELO en estilo 3D animado. 6 poses WebP con transparencia (assets/art/guia-*.webp).
//   · Chispa — la llama de la racha. Moods: idle · cheer · sad.
//   · Cofre  — el cofre de la unidad. Estados: locked · ready · open (cerrado/abierto con gemas).
// Las expresiones vienen en el arte; las reacciones (rebote, salto, encogerse, ladeo) siguen siendo CSS en juice.css.
// El nombre interno 'kelito' se conserva por compatibilidad con render/main/fx (ahora dibuja al guía).

export const MOODS = ['idle', 'talk', 'cheer', 'jump', 'sad', 'think'];
export const ART_BASE = new URL('./assets/art/', import.meta.url).href;
/** Pose del guía por mood. */
export const POSE = { idle: 'saluda', talk: 'senala', cheer: 'celebra', jump: 'salta', sad: 'triste', think: 'piensa' };
export const ART_FILES = [
  'guia-saluda', 'guia-salta', 'guia-piensa', 'guia-triste', 'guia-celebra', 'guia-senala',
  'chispa', 'cofre-cerrado', 'cofre-abierto',
  'nodo-bloqueado', 'nodo-disponible', 'nodo-completado', 'nodo-jefe',
  'unidad-1', 'unidad-2', 'unidad-3', 'unidad-4', 'unidad-5', 'unidad-6', 'fondo-mapa', 'escena-ny-escritorio', 'escena-ny-movil',
].map(n => n + '.webp');
export const artURL = (name) => ART_BASE + name + '.webp';

const NAMES = { kelito: 'Tu guía de KeloLingo', chispa: 'Chispa, la llama de tu racha', cofre: 'Cofre de la unidad' };
const srcFor = (char, mood) => char === 'kelito' ? artURL('guia-' + (POSE[mood] || 'saluda'))
  : char === 'chispa' ? artURL('chispa')
  : artURL(mood === 'open' ? 'cofre-abierto' : 'cofre-cerrado');
export const CAST = { kelito: true, chispa: true, cofre: true };

/** Personaje animado. mood ∈ MOODS (cofre: locked|ready|open). enter=true hace entrada con rebote. */
export function characterHTML(name, { mood = 'idle', size = 96, enter = false, label } = {}) {
  if (!CAST[name]) return '';
  const cls = name === 'chispa' ? 'kc-svg kc-img kc-flame' : name === 'kelito' ? 'kc-svg kc-img kc-body' : 'kc-svg kc-img';
  return `<span class="kc kc-${name}${enter ? ' kc-enter' : ''}" data-char="${name}" data-mood="${mood}" style="--kc-size:${size}px;--kc-d:-${(Math.random() * 4).toFixed(2)}s" role="img" aria-label="${label || NAMES[name]}"><img class="${cls}" src="${srcFor(name, mood)}" alt="" decoding="async" draggable="false"></span>`;
}
export const chestHTML = (state = 'locked', size = 84) => characterHTML('cofre', { mood: state, size });

/** Qué mood usa el guía en cada evento de la app (render + main). */
export function moodFor(event) {
  return { welcome: 'idle', lessonStart: 'talk', thinking: 'think', correct: 'cheer', combo: 'jump', wrong: 'sad', heartsLow: 'think', noHearts: 'sad', finish: 'jump', perfect: 'jump', review: 'think', league: 'idle', chest: 'cheer' }[event] || 'idle';
}

/** Cambia el mood de un personaje ya montado; con ms vuelve a 'idle'. Cambia también la pose/estado del arte. */
export function setMood(el, mood, ms = 0) {
  if (!el) return;
  const apply = (m) => {
    el.dataset.mood = m;
    const img = el.querySelector('img.kc-img'); const src = srcFor(el.dataset.char, m);
    if (img && img.src !== src) img.src = src;
  };
  apply(mood);
  clearTimeout(el._kcT);
  if (ms > 0) el._kcT = setTimeout(() => apply(el.dataset.char === 'cofre' ? 'ready' : 'idle'), ms);
}
