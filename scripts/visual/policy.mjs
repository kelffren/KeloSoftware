/**
 * Política de licencia por recurso del KELO Visual Extraction Engine.
 *
 * Una licencia MIT del repositorio NO autoriza ilustraciones, marcas, audio ni tipografías de terceros.
 * Esta tabla es la fuente única: el importador Python y el extractor la consultan, no la duplican.
 *
 * Estados:
 * - commercial: reutilización comercial permitida (p. ej. CC0).
 * - attribution: permitida si se conserva la atribución.
 * - special: solo bajo condiciones que este motor no puede cumplir solo.
 * - unknown: no publicar.
 * - denied: reutilización no autorizada (marca, secreto, contenido activo).
 */

/** SVG de interfaz y personajes que el README de Lingo atribuye a Kenney (CC0). */
export const KENNEY_SVG = [
  'mascot.svg', 'mascot_bad.svg', 'mascot_sad.svg',
  'man.svg', 'woman.svg', 'boy.svg', 'girl.svg', 'robot.svg', 'zombie.svg',
  'heart.svg', 'points.svg', 'quests.svg', 'shop.svg', 'learn.svg',
  'leaderboard.svg', 'unlimited.svg', 'finish.svg', 'hero.svg',
];

/** Banderas que el README de Lingo atribuye a Flagpack (MIT, Yummygum). No hay us.svg en el SHA fijado. */
export const FLAGPACK_SVG = ['es.svg', 'fr.svg', 'it.svg', 'jp.svg', 'hr.svg'];

export const AUDIO_EXT = new Set(['.wav', '.mp3', '.ogg', '.m4a', '.aac', '.flac']);
export const VISUAL_EXT = new Set(['.svg', '.png', '.jpg', '.jpeg', '.webp', '.gif', '.avif']);

const KENNEY = new Set(KENNEY_SVG);
const FLAGS = new Set(FLAGPACK_SVG);

const KENNEY_NOTE = 'Kenney (https://kenney.nl), CC0 1.0. El README de sanidhyy/duolingo-clone @ d55da9588f92f08b3c704bd7efbf0bf131c0e5ca acredita «Kenney Assets». Crédito voluntario. La mascota es un personaje cuadrado de ese estilo, no la marca del búho de Duolingo.';
const FLAG_NOTE = 'Flagpack de Yummygum (https://flagpack.xyz), licencia MIT. El README del mismo snapshot acredita Flagpack. Conservar este aviso.';
const GAME_ICONS_NOTE = 'game-icons.net, licencia CC-BY declarada en el README de game-icons/icons (https://github.com/game-icons/icons). Atribución obligatoria al autor de la carpeta y a game-icons.net. El fondo negro a pantalla completa se elimina y el blanco pasa a currentColor; la geometría no se redibuja.';

/**
 * @param {{repo?: string, path: string, size?: number}} file
 * @returns {{status: string, license: string, attribution: string, evidence: string, reason: string|null, publish: boolean}}
 */
export function decide(file) {
  const path = String(file.path || '').replaceAll('\\', '/');
  const name = path.split('/').pop().toLowerCase();
  const dot = name.lastIndexOf('.');
  const ext = dot >= 0 ? name.slice(dot) : '';
  const repo = file.repo || '';
  if (path.split('/').includes('..') || path.startsWith('/')) {
    return block('denied', 'UNLICENSED', '', 'Ruta insegura.', 'unsafe-path');
  }
  if (name === 'github.svg' || name.startsWith('github-')) {
    return block('denied', 'UNLICENSED', '', 'Logotipo de GitHub: marca de terceros, la MIT del repo no la cubre.', 'trademark');
  }
  if (AUDIO_EXT.has(ext)) {
    return block('unknown', 'UNKNOWN', '', 'El README de Lingo acredita Freesound y ElevenLabs. Esas licencias no son la MIT del código y no hay licencia por archivo. No se copian wav/mp3.', 'audio-license-unknown');
  }
  if (ext === '.svg' && repo === 'sanidhyy/duolingo-clone' && KENNEY.has(name)) {
    return allow('commercial', 'CC0-1.0', KENNEY_NOTE, 'README Kenney Assets + licencia pública CC0 de kenney.nl.');
  }
  if (ext === '.svg' && repo === 'sanidhyy/duolingo-clone' && FLAGS.has(name)) {
    return allow('attribution', 'MIT', FLAG_NOTE, 'README Flagpack + repositorio Yummygum/flagpack-core MIT.');
  }
  if (ext === '.svg' && repo === 'game-icons/icons') {
    const author = path.split('/').filter(Boolean).at(-2) || 'autor de game-icons';
    return allow('attribution', 'CC-BY-3.0', `${GAME_ICONS_NOTE} Autor del archivo: ${author}.`, 'README del repo game-icons/icons: sección License «CC-BY».');
  }
  if (VISUAL_EXT.has(ext)) {
    return block('unknown', 'UNKNOWN', '', 'La licencia del código no se hereda a este recurso y no hay una regla por archivo.', 'visual-license-unknown');
  }
  return block('unknown', 'UNKNOWN', '', 'No es un recurso visual de este motor.', 'not-visual');
}

function allow(status, license, attribution, evidence) {
  return { status, license, attribution, evidence, reason: null, publish: true };
}
function block(status, license, attribution, evidence, reason) {
  return { status, license, attribution, evidence, reason, publish: false };
}

/** Reglas serializadas para el importador Python (un solo proceso Node, no uno por archivo). */
export function rulesExport() {
  return {
    kenneySvg: KENNEY_SVG,
    flagpackSvg: FLAGPACK_SVG,
    denyNames: ['github.svg'],
    audioExt: [...AUDIO_EXT],
    visualExt: [...VISUAL_EXT],
    lingoRepo: 'sanidhyy/duolingo-clone',
    gameIconsRepo: 'game-icons/icons',
  };
}
