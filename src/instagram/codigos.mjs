/**
 * KELO Instagram — Sistema de códigos por video (tipo Rozzy).
 *
 * Guía rápida (60 segundos):
 * - Qué hace: cada video/reel de @keloacademy tiene UNA palabra código
 *   propia (ej. «INON»). Quien la comenta recibe por DM la lección
 *   completa DE ESE VIDEO (su página en keloacademy.com/aprende/…),
 *   pasando por el mismo follow gate del flujo «100»: el link solo
 *   sale si la persona sigue la cuenta (verificado por la API oficial
 *   de Meta al pulsar «Ya te sigo»).
 * - El flujo «100»/«cien» → libro gratis NO se toca: convive intacto.
 *   Si un comentario trae código Y keyword, manda el código (es la
 *   intención más específica: la lección de ese video).
 * - Cómo se añade un video nuevo: una fila más en CODIGOS_POR_VIDEO
 *   (código, tema, URL de su página) y desplegar. Nada más. Ver
 *   docs/INSTAGRAM-100-GATE.md y el documento operativo
 *   SISTEMA-CODIGOS-POR-VIDEO.md.
 * - Reglas que respeta: el link de la lección NUNCA va en la respuesta
 *   pública ni en el DM del gate; solo en el DM de entrega tras follow
 *   confirmado (fail-closed igual que el libro). Un private reply por
 *   comentario, dedupe por claims del motor.
 * - Medición: el motor registra cada disparo y cada entrega en el log
 *   estructurado `[instagram-codigos]` (JSON: código, tema, fecha,
 *   usuario si la API lo da), el mismo mecanismo de log del robot.
 */
import { normalizar } from './mensajes.mjs';

/** Normaliza igual que el gate: minúsculas, sin acentos, recortado. */
function normalizeText(text) {
  return normalizar(text).trim();
}

/**
 * Tabla de códigos: una fila por video. `codigo` se escribe en
 * mayúsculas por legibilidad; la comparación es sin caso ni acentos y
 * por token completo (ver buscarCodigo). `pregunta` es la pregunta
 * fácil que cierra el DM de entrega (regla de oro del prompt maestro:
 * una sola, respondible en 2-5 palabras). `entrega` (opcional) dice
 * en palabras qué se manda cuando no es una página de lección
 * (ej. un video completo de YouTube); los textos la usan tal cual.
 */
export const CODIGOS_POR_VIDEO = [
  {
    codigo: 'INON',
    tema: 'IN vs ON',
    url: 'https://keloacademy.com/aprende/in-vs-on-en-ingles/',
    pregunta: '¿Dónde te confundes más tú: en el bus o en el carro?',
  },
  {
    codigo: 'AINA',
    tema: 'Ainara',
    url: 'https://youtu.be/CuQpuufHJYA',
    entrega: 'el video completo de Ainara en YouTube',
    pregunta: '¿Qué es lo que más te gusta de Ainara, la bebé?',
  },
  {
    // «SO» es una palabra inglesa común: con `exacto: true` el
    // comentario debe ser SOLO ese token (misma regla que el robot de
    // YouTube), porque si bastara contenerlo, «so good», «I think so»
    // o «quiero el SO por favor» dispararían el DM sin ser el código.
    codigo: 'SO',
    tema: 'El SO en inglés',
    url: 'https://keloacademy.com/aprende/el-so-en-ingles/',
    pregunta: '¿Cuál no conocías tú: so be it o so long?',
    exacto: true,
  },
];

/** Mapa código normalizado -> fila, para búsqueda O(1). */
const INDICE_CODIGOS = new Map(
  CODIGOS_POR_VIDEO.map((fila) => [normalizeText(fila.codigo), fila]),
);

/**
 * ¿El texto contiene un código válido como token completo?
 * «INON», «¡inon!», «#INON» y «quiero el INON» sí; «inonx» y
 * «quieroinon» no (misma tokenización que matchesKeyword del gate).
 * @param {string} text - comentario o DM.
 * @returns {object|null} la fila del código o null.
 */
export function buscarCodigo(text) {
  const tokens = normalizeText(text).split(/[^a-z0-9]+/).filter(Boolean);
  for (const token of tokens) {
    const fila = INDICE_CODIGOS.get(token);
    if (!fila) continue;
    // Filas con `exacto: true` (hoy solo SO): el comentario debe ser
    // únicamente ese token tras quitar puntuación/emojis; con más
    // palabras no es el código, es inglés corriente.
    if (fila.exacto && tokens.length !== 1) continue;
    return fila;
  }
  return null;
}

/** Índice determinista por semilla (misma idea que el rotador del gate). */
function indicePorSemilla(seed, total) {
  const s = String(seed || '');
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return total > 0 ? h % total : 0;
}

/**
 * Respuesta pública bajo el comentario con código: corta, cálida,
 * como WhatsApp hablado. Nunca lleva el link (el follow gate manda).
 * @param {object} fila - fila de CODIGOS_POR_VIDEO.
 * @param {{seed?:string}} [opts]
 * @returns {string}
 */
export function textoPublicoCodigo(fila, { seed = '' } = {}) {
  const variantes = [
    'Esa es la buena 👌 te mando la lección completa por DM, revisa tus mensajes 📩',
    '¡Esa misma! 🔑 Te dejé la lección completa en tu DM, búscala en tus mensajes',
    `Buena esa 🙌 ${fila.entrega || `la lección de «${fila.tema}» completa`} te espera en tu DM`,
  ];
  return variantes[indicePorSemilla(seed, variantes.length)];
}

/**
 * Texto del DM con el follow gate para un código: nombra la lección
 * de ese video y explica el paso, SIN el link. El motor lo envuelve
 * en la plantilla de botones estándar («Ver perfil» / «Ya te sigo»).
 * @param {object} fila
 * @param {{nombre?:string, reintento?:boolean}} [opts] - reintento=true
 *   cuando Meta no pudo verificar el follow (fail-closed, sin link).
 * @returns {string}
 */
export function textoGateCodigo(fila, { nombre = '', reintento = false } = {}) {
  const saludo = nombre ? `¡Hola, ${nombre}! ` : '';
  const loQue = fila.entrega || `la lección completa de «${fila.tema}», con el quiz y todo`;
  if (reintento) {
    return (
      `⏳ ${saludo}No pude verificar si me sigues en este momento. ` +
      `Confirma que me sigues y pulsa «Ya te sigo» otra vez, y te mando ${fila.entrega || `tu lección de «${fila.tema}»`} de una 🙌`
    );
  }
  return (
    `🔑 ${saludo}Esa palabra es la llave: te dejo ${loQue}, ` +
    'aquí mismo en el DM.\n' +
    '👋 Sígueme si aún no me sigues, y pulsa «Ya te sigo» y te la suelto de una 🙌'
  );
}

/**
 * DM de entrega de la lección (solo tras follow confirmado): nombra
 * el tema, trae el link de LA lección de ese video y cierra con una
 * pregunta fácil (la de la fila, si la tiene).
 * @param {object} fila
 * @param {{nombre?:string}} [opts]
 * @returns {string}
 */
export function textoLeccion(fila, { nombre = '' } = {}) {
  const saludo = nombre ? `¡Listo, ${nombre}! ` : '¡Listo! ';
  const pregunta = fila.pregunta || '¿Qué es lo primero que quieres poder decir en inglés?';
  if (fila.entrega) {
    return (
      `${saludo}Aquí está ${fila.entrega}:\n` +
      `${fila.url}\n` +
      `Es el capítulo completo de la bebé, para verlo entero y sin cortes. ${pregunta}`
    );
  }
  return (
    `${saludo}Aquí está tu lección de «${fila.tema}», completa y con el quiz:\n` +
    `${fila.url}\n` +
    `Es cortica y sales usándolo hoy mismo. ${pregunta}`
  );
}
