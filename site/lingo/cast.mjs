// KeloLingo · cast.mjs (v6)
// Elenco ORIGINAL de personajes SVG de KELO (sin assets de terceros), animados con CSS (juice.css):
//   · Kelito  — el diamante guía de KELO (guiño a Kelo Diamonds). Moods: idle · talk · cheer · sad · think.
//   · Chispa  — la llama de la racha. Moods: idle · cheer · sad.
//   · Cofre   — el cofre de la unidad. Estados: locked · ready · open.
// Todo es SVG en línea (≈1–2 KB por personaje): sin imágenes, sin video, carga instantánea.
// Paleta KELO: verde #263D30, dorado #B59A69, crema #FAF6ED, terracota #B45A32, turquesa #2F6F6A.
// Kelffren (video de escena) sigue siendo el compañero humano; el elenco reacciona en los momentos de juego.

export const MOODS = ['idle', 'talk', 'cheer', 'sad', 'think'];
const INK = '#1B2C22';

const KELITO = `<svg class="kc-svg" viewBox="0 0 120 132" aria-hidden="true" focusable="false">
<defs><linearGradient id="kc-gem" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E4D3A8"/><stop offset="1" stop-color="#B59A69"/></linearGradient></defs>
<ellipse class="kc-shadow" cx="60" cy="123" rx="30" ry="5.5" fill="#263D30" opacity=".18"/>
<g class="kc-body">
 <g class="kc-leg-l"><rect x="45" y="98" width="10" height="18" rx="5" fill="${INK}"/></g><g class="kc-leg-r"><rect x="65" y="98" width="10" height="18" rx="5" fill="${INK}"/></g>
 <g class="kc-arm kc-arm-l"><path d="M28 58 Q14 62 10 76" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><circle cx="10" cy="77" r="6" fill="#FAF6ED" stroke="${INK}" stroke-width="3"/></g>
 <g class="kc-arm kc-arm-r"><path d="M92 58 Q106 62 110 76" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><circle cx="110" cy="77" r="6" fill="#FAF6ED" stroke="${INK}" stroke-width="3"/></g>
 <g class="kc-gem">
  <path d="M24 40 L42 14 L78 14 L96 40 L60 108 Z" fill="url(#kc-gem)" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
  <path d="M42 14 L52 40 L60 14 Z M78 14 L68 40 L60 14 Z" fill="#FAF6ED" opacity=".42"/>
  <path d="M24 40 L42 14 L50 40 Z" fill="#FAF6ED" opacity=".22"/>
  <path d="M96 40 L78 14 L70 40 Z" fill="#8C7348" opacity=".25"/>
  <path d="M24 40 L96 40" stroke="${INK}" stroke-width="2.5" opacity=".35"/>
  <ellipse cx="38" cy="26" rx="4" ry="2.4" fill="#fff" opacity=".85" transform="rotate(-35 38 26)"/>
 </g>
 <g class="kc-face">
  <circle cx="38" cy="62" r="5" fill="#B45A32" opacity=".32"/><circle cx="82" cy="62" r="5" fill="#B45A32" opacity=".32"/>
  <g class="kc-eyes"><g class="kc-eye"><ellipse cx="47" cy="54" rx="5" ry="7" fill="${INK}"/><circle cx="48.6" cy="51.4" r="2" fill="#fff"/></g><g class="kc-eye"><ellipse cx="73" cy="54" rx="5" ry="7" fill="${INK}"/><circle cx="74.6" cy="51.4" r="2" fill="#fff"/></g></g>
  <g class="kc-eyes-happy" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"><path d="M41 56 Q47 47 53 56"/><path d="M67 56 Q73 47 79 56"/></g>
  <g class="kc-brows" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"><path class="kc-brow-l" d="M41 44 L53 41"/><path class="kc-brow-r" d="M79 44 L67 41"/></g>
  <path class="kc-mouth kc-mouth-smile" d="M52 70 Q60 78 68 70" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
  <g class="kc-mouth kc-mouth-open"><path d="M50 68 Q60 70 70 68 Q68 82 60 82 Q52 82 50 68 Z" fill="${INK}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><path d="M54 77 Q60 73 66 77 Q64 81 60 81 Q56 81 54 77Z" fill="#B45A32"/></g>
  <path class="kc-mouth kc-mouth-sad" d="M52 77 Q60 68 68 77" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
  <path class="kc-mouth kc-mouth-flat" d="M54 74 L66 74" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
  <path class="kc-tear" d="M36 62 Q32 70 36 72 Q40 70 36 62Z" fill="#7FB6D5" stroke="${INK}" stroke-width="1.2"/>
 </g>
</g>
<g class="kc-spark" fill="#E4D3A8" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"><path class="kc-spark-a" d="M14 22 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3z"/><path class="kc-spark-b" d="M104 12 l2.4 5.6 5.6 2.4 -5.6 2.4 -2.4 5.6 -2.4 -5.6 -5.6 -2.4 5.6 -2.4z"/></g>
</svg>`;

const CHISPA = `<svg class="kc-svg" viewBox="0 0 80 100" aria-hidden="true" focusable="false">
<defs><linearGradient id="kc-fire" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E08A4F"/><stop offset=".6" stop-color="#B45A32"/><stop offset="1" stop-color="#8E3F20"/></linearGradient></defs>
<ellipse class="kc-shadow" cx="40" cy="95" rx="20" ry="4" fill="#263D30" opacity=".16"/>
<g class="kc-body"><g class="kc-flame">
 <path d="M40 6 C44 22 66 34 66 60 C66 80 54 92 40 92 C26 92 14 80 14 60 C14 46 22 40 26 30 C30 38 32 40 34 40 C34 28 36 16 40 6Z" fill="url(#kc-fire)" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>
 <path class="kc-inner" d="M40 44 C44 54 54 58 54 70 C54 80 48 86 40 86 C32 86 26 80 26 70 C26 62 34 58 40 44Z" fill="#F3D58E"/>
 <g class="kc-eyes"><ellipse cx="32" cy="66" rx="3.6" ry="5.2" fill="${INK}"/><ellipse cx="48" cy="66" rx="3.6" ry="5.2" fill="${INK}"/><circle cx="33.2" cy="64" r="1.4" fill="#fff"/><circle cx="49.2" cy="64" r="1.4" fill="#fff"/></g>
 <g class="kc-eyes-happy" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"><path d="M27 68 Q32 61 37 68"/><path d="M43 68 Q48 61 53 68"/></g>
 <path class="kc-mouth kc-mouth-smile" d="M35 74 Q40 79 45 74" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/>
 <path class="kc-mouth kc-mouth-open" d="M34 73 Q40 74 46 73 Q45 82 40 82 Q35 82 34 73Z" fill="${INK}"/>
 <path class="kc-mouth kc-mouth-sad" d="M35 79 Q40 73 45 79" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/>
</g></g></svg>`;

const COFRE = `<svg class="kc-svg" viewBox="0 0 120 104" aria-hidden="true" focusable="false">
<ellipse class="kc-shadow" cx="60" cy="98" rx="42" ry="5" fill="#263D30" opacity=".18"/>
<g class="kc-rays" stroke="#E4D3A8" stroke-width="5" stroke-linecap="round" opacity="0"><path d="M60 10 V-2"/><path d="M34 18 L26 8"/><path d="M86 18 L94 8"/><path d="M18 34 L8 30"/><path d="M102 34 L112 30"/></g>
<g class="kc-chest-body"><rect x="14" y="48" width="92" height="46" rx="8" fill="#2F4A3A" stroke="${INK}" stroke-width="5"/><rect x="14" y="62" width="92" height="9" fill="#B59A69" stroke="${INK}" stroke-width="3"/><rect x="26" y="48" width="9" height="46" fill="#B59A69" opacity=".9"/><rect x="85" y="48" width="9" height="46" fill="#B59A69" opacity=".9"/>
 <g class="kc-gems"><path d="M44 50 l7 -9 l8 9z" fill="#E4D3A8" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><circle cx="72" cy="46" r="6" fill="#B45A32" stroke="${INK}" stroke-width="2.5"/><path d="M58 52 l5 -6 5 6z" fill="#2F6F6A" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/></g></g>
<g class="kc-lid"><path d="M14 50 V38 Q14 18 36 18 H84 Q106 18 106 38 V50 Z" fill="#3A5C48" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M14 40 H106" stroke="#B59A69" stroke-width="7"/><path d="M26 22 Q32 20 40 20" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".5" fill="none"/></g>
<g class="kc-lock"><rect x="51" y="52" width="18" height="20" rx="5" fill="#B59A69" stroke="${INK}" stroke-width="4"/><circle cx="60" cy="61" r="3" fill="${INK}"/><rect x="58.8" y="62" width="2.4" height="6" rx="1.2" fill="${INK}"/></g>
</svg>`;

export const CAST = { kelito: KELITO, chispa: CHISPA, cofre: COFRE };
const NAMES = { kelito: 'Kelito, el diamante guía', chispa: 'Chispa, la llama de tu racha', cofre: 'Cofre de la unidad' };

/** Personaje animado. mood ∈ MOODS (cofre: locked|ready|open). enter=true hace entrada con rebote. */
export function characterHTML(name, { mood = 'idle', size = 96, enter = false, label } = {}) {
  const svg = CAST[name]; if (!svg) return '';
  return `<span class="kc kc-${name}${enter ? ' kc-enter' : ''}" data-char="${name}" data-mood="${mood}" style="--kc-size:${size}px;--kc-d:-${(Math.random() * 4).toFixed(2)}s" role="img" aria-label="${label || NAMES[name]}">${svg}</span>`;
}
export const chestHTML = (state = 'locked', size = 84) => characterHTML('cofre', { mood: state, size });

/** Qué mood usa Kelito en cada evento de la app (render + main). */
export function moodFor(event) {
  return { welcome: 'talk', lessonStart: 'talk', thinking: 'think', correct: 'cheer', combo: 'cheer', wrong: 'sad', heartsLow: 'think', noHearts: 'sad', finish: 'cheer', perfect: 'cheer', review: 'think', league: 'idle', chest: 'cheer' }[event] || 'idle';
}

/** Cambia el mood de un personaje ya montado; con ms vuelve a 'idle'. */
export function setMood(el, mood, ms = 0) {
  if (!el) return;
  el.dataset.mood = mood;
  clearTimeout(el._kcT);
  if (ms > 0) el._kcT = setTimeout(() => { el.dataset.mood = el.dataset.char === 'cofre' ? 'ready' : 'idle'; }, ms);
}
