// KeloLingo · companion.mjs
// Kelffren vive en la ESCENA COMPLETA aprobada (fondo fijo, puerta verde):
// idle/saluda/piensa/celebra comparten encuadre y pose neutra, así que las
// reacciones se sienten en el mismo mundo y no como videos pegados.
// Reproductor compartido con doble buffer en
// site/assets/kelffren-escena/scene-player.mjs (poster, muted/playsinline,
// reduced-motion y pausa fuera de pantalla). Idle primero; reacciones lazy.
import { createKelffrenScene, SCENE_CLIPS, SCENE_POSTER } from '../assets/kelffren-escena/scene-player.mjs';
import { characterHTML } from './cast.mjs';
// v8: la tarjeta de escena con video/foto del dueño ya NO se pinta en KeloLingo. El compañero es ahora el guía 3D (cast.mjs)
// con su burbuja de diálogo; los clips y el reproductor siguen exportados por compatibilidad y para otras pantallas de KELO.

export const SCENE_BASE = '../assets/kelffren-escena/';
// Compatibilidad histórica: algunos módulos/tests importaban ALFA_BASE.
export const ALFA_BASE = SCENE_BASE;
export const CLIPS = SCENE_CLIPS;
export function clipUrls(name) {
  const clip = CLIPS[name] || CLIPS.idle;
  return { mp4: SCENE_BASE + clip.file, poster: SCENE_BASE + SCENE_POSTER };
}
export const POSTER = clipUrls('idle').poster;
export function isSafariOrIOS(userAgent = '') {
  const ua = String(userAgent);
  return /iP(hone|ad|od)/.test(ua) || (/Safari/.test(ua) && !/Chrome|Chromium|CriOS|Edg|OPR/.test(ua));
}
/** Formato escena: MP4 en todos; póster fijo con movimiento reducido. */
export function alphaFormat({ reducedMotion = false } = {}) { return reducedMotion ? 'poster' : 'mp4'; }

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
    '¡Sin un solo fallo! Acertaste todo a la primera.',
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
    welcome: 'saluda', lessonStart: 'saluda', thinking: 'idle', correct: 'idle',
    combo: 'celebra', wrong: 'piensa', heartsLow: 'piensa', noHearts: 'piensa',
    finish: 'celebra', perfect: 'celebra', review: 'piensa', league: 'idle', chest: 'celebra',
  };
  const clip = map[event] || 'idle';
  return { clip, line: pick(LINES[event] || LINES.welcome, seed + event) };
}

const CLIP_MOOD = { idle: 'idle', saluda: 'idle', piensa: 'think', celebra: 'cheer' };
/** HTML del compañero: guía 3D (pose según la reacción) + burbuja de diálogo. Sin video. */
export function companionHTML(reaction, { size = 'md' } = {}) {
  const name = CLIPS[reaction.clip] ? reaction.clip : 'idle';
  return `<div class="klf klf-${size}" role="status" data-clip="${name}">
    <span class="klf-guide">${characterHTML('kelito', { mood: CLIP_MOOD[name] || 'idle', size: size === 'sm' ? 66 : 84 })}</span>
    <p class="klf-bubble">${reaction.line}</p>
  </div>`;
}

/**
 * Monta la escena en cada escenario dentro de `scope` (main.mjs lo llama
 * tras cada render). Reacción una vez y regreso a idle sin flash; las demás
 * reacciones se calientan tras la primera interacción, no al cargar.
 */
export function enhanceCompanions(scope, env = {}) {
  if (!scope || typeof scope.querySelectorAll !== 'function') return 0;
  let mounted = 0;
  scope.querySelectorAll('[data-klf-stage]').forEach(stage => {
    if (stage.dataset.klfEnhanced) return;
    stage.dataset.klfEnhanced = '1';
    const scene = createKelffrenScene(stage, {
      base: SCENE_BASE,
      initial: CLIPS[stage.dataset.clip] ? stage.dataset.clip : 'idle',
      env,
    });
    if (!scene) return;
    stage._kelffrenScene = scene;
    mounted += 1;
    const doc = stage.ownerDocument;
    if (doc && doc.addEventListener) {
      doc.addEventListener('pointerdown', () => scene.preload(['saluda', 'piensa', 'celebra']), { once: true });
    }
  });
  return mounted;
}
