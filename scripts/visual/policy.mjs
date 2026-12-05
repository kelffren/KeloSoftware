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
/** 9 audios de Lingo: el dueño de KELO los autorizó el 2026-12-05 con la MIT del repo (t57u). */
export const LINGO_AUDIO_FILES = new Set(['correct.wav', 'incorrect.wav', 'finish.mp3', 'es_boy.mp3', 'es_girl.mp3', 'es_man.mp3', 'es_woman.mp3', 'es_robot.mp3', 'es_zombie.mp3']);
const LINGO_AUDIO_NOTE = 'sanidhyy/duolingo-clone, licencia MIT (LICENSE) @ d55da9588f92f08b3c704bd7efbf0bf131c0e5ca. Autorización del dueño de KELO el 2026-12-05. El README acredita además Freesound (https://freesound.org/) y ElevenLabs (https://elevenlabs.io/). Conservar este aviso.';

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
  if (AUDIO_EXT.has(ext) && repo === 'sanidhyy/duolingo-clone' && LINGO_AUDIO_FILES.has(path.replace(/^public\//, '') || name)) {
    return allow('owner-approved', 'MIT', LINGO_AUDIO_NOTE, 'Dueño de KELO, 2026-12-05: la MIT del repositorio cubre estos 9 archivos; el README también acredita Freesound y ElevenLabs.');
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

/**
 * Clasificación honesta de lo que queda en cuarentena (quarantine/visual). Nunca autoriza: solo explica por qué no se
 * publica y qué lo sustituye en KELO. `kind` audio|image; `status` unknown|denied; `why` motivo concreto.
 */
const TRADEMARK = /(^|\/)(github|vite|react|next|vercel|nextjs|supabase|stripe|instagram|linkedin|whatsapp|youtube|facebook|twitter|x-logo|tiktok|appstore|app-store|play-store|google|apple|microsoft|discord|slack|paypal|visa|mastercard)[-_.]/i;
const BRAND = /(brand|logo|favicon|apple-icon|(^|\/)icon\d*\.(png|svg|ico)$|og-image|opengraph|banner)/i;
const SHOT = /(docs\/|\.github\/|screenshot|evidence|readme|preview|demo|\.agents\/|\.claude\/|release-film)/i;
const LINGO_AUDIO = {
  'public/correct.wav': ['lingo.sfx.correct', 'Kenney Interface Sounds confirmation_001 (CC0)'],
  'public/incorrect.wav': ['lingo.sfx.wrong', 'Kenney Interface Sounds error_006 (CC0)'],
  'public/finish.mp3': ['lingo.sfx.finish', 'Mezcla KELO de Kenney Interface Sounds maximize_006 + confirmation_003 (CC0)'],
};
export function classifyQuarantine({ repo = '', path = '', reason = '' }) {
  const p = String(path).replaceAll('\\', '/'), name = p.split('/').pop().toLowerCase();
  const kind = AUDIO_EXT.has(name.slice(name.lastIndexOf('.'))) ? 'audio' : 'image';
  const d = decide({ repo, path: p });
  if (d.publish) return { kind, status: d.status, license: d.license, why: 'Autorizado: ' + d.evidence + ' Publicado por el motor en @kelo/visual (copia de referencia aquí).', replacement: null };
  if (kind === 'audio') {
    if (repo === 'sanidhyy/duolingo-clone' && LINGO_AUDIO[p]) {
      const [id, by] = LINGO_AUDIO[p];
      return { kind, status: 'unknown', license: 'UNKNOWN', why: 'El README de Lingo solo acredita «Freesound» y «Elevenlabs AI» en general; el archivo no trae metadatos ni ID de Freesound (las licencias de Freesound van de CC0 a CC-BY-NC), así que no se puede demostrar el permiso comercial.', replacement: { id, source: by } };
    }
    if (/\/es_[a-z]+\.mp3$/.test(p)) return { kind, status: 'unknown', license: 'UNKNOWN', why: 'Voz generada con ElevenLabs por el autor upstream; los términos de ElevenLabs dependen del plan del autor (el gratuito exige atribución y no permite uso comercial) y no está declarado.', replacement: { id: 'speechSynthesis', source: 'Voz del navegador (Web Speech API), sin archivo; dice la palabra en el idioma del curso.' } };
    return { kind, status: 'unknown', license: 'UNKNOWN', why: 'Audio sin licencia por archivo.', replacement: { id: 'kelo.sfx.*', source: 'Kenney Interface Sounds (CC0)' } };
  }
  if (name === 'github.svg' || TRADEMARK.test(p) || TRADEMARK.test('/' + name)) return { kind, status: 'denied', license: 'TRADEMARK', why: 'Logotipo o marca de un tercero; la licencia del código no concede uso de la marca.', replacement: { id: 'kelo-assets icons', source: 'Iconos Lucide (ISC) ya en @kelo/assets cuando hace falta un icono equivalente.' } };
  if (BRAND.test(p)) return { kind, status: 'denied', license: 'TRADEMARK', why: 'Identidad de marca del proyecto upstream (logo, favicon, icono de app); no es un recurso genérico reutilizable.', replacement: { id: 'kelo logo', source: 'Logo «K» propio de KELO.' } };
  if (SHOT.test(p)) return { kind, status: 'unknown', license: 'UNKNOWN', why: 'Captura o material de documentación del producto upstream (muestra su interfaz y marcas); no es un recurso de diseño.', replacement: null };
  return { kind, status: 'unknown', license: 'UNKNOWN', why: 'Imagen sin licencia por archivo; la MIT del código no se hereda a ilustraciones/fotos sin declaración (' + (reason || 'visual-license-unknown') + ').', replacement: { id: 'kelo-assets art', source: 'Ilustraciones 3D propias de KELO (@kelo/assets art/*.webp) o game-icons CC-BY del motor.' } };
}
