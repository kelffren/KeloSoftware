/**
 * KELO Instagram «Comenta 100» — motor propio con follow gate (API oficial de Meta).
 *
 * Guía rápida (60 segundos):
 * - Qué hace: alguien comenta «100»/«cien» en un reel de @keloacademy →
 *   respuesta pública breve → DM privado (private reply) con botones
 *   «Ver perfil» y «Ya te sigo 👍» → al tocar «Ya te sigo» se consulta
 *   `is_user_follow_business` → si sigue, se manda el link del libro;
 *   si no sigue, se repite el gate SIN link.
 * - Códigos por video (orden del fundador 2026-12-19, sistema tipo
 *   Rozzy): cada reel tiene su palabra código en src/instagram/
 *   codigos.mjs (primera fila: INON → lección «IN vs ON»). Comentar el
 *   código dispara el MISMO esqueleto (DM con gate + respuesta
 *   pública), pero al confirmar el follow se entrega LA lección de ese
 *   video en vez del libro. El flujo «100» queda intacto; si un
 *   comentario trae código y keyword, manda el código. Cada disparo y
 *   entrega se registra en el log `[instagram-codigos]` (JSON) para
 *   medir qué video convierte. La tabla activa se verifica en
 *   GET /instagram/health (campo `codigos`).
 * - Dónde vive: se monta en server.mjs con mountInstagramGate(app, ...).
 *   Rutas: GET /instagram/callback (OAuth Unified Login), GET/POST
 *   /instagram/webhook, GET /instagram/health y GET/POST
 *   /instagram/backfill (disparo manual del fundador con su frase de
 *   verificación para contestar comentarios «100» de <7 días previos
 *   al webhook, mismo private reply + gate, dedupe por autor/comment, ritmo 3 s, freno tras 5 fallos seguidos
 *   o de inmediato ante rate limit de Meta (códigos 4/613/429), y
 *   diagnóstico failureCodes sin datos personales). La corrida es
 *   ASÍNCRONA: el POST responde 202 con jobId y el resultado
 *   (summary + results por autor) se consulta en
 *   GET /instagram/backfill/status?jobId=... con el token/frase en
 *   header; así un corte de conexión no pierde los results (pasó en
 *   la corrida real 2026-12-11 07:38–07:43 ET: el POST síncrono se
 *   cortó a los 270 s y los results por persona se perdieron).
 * - Comunicación humanizada (orden del fundador 2026-12-11): KELO es el
 *   amigo que sabe inglés, no un robot que distribuye enlaces. La
 *   biblioteca editable vive en src/instagram/mensajes.mjs (≥100
 *   respuestas públicas, 50 DM de bienvenida, 56 preguntas, 70
 *   continuaciones). Pública = amable con nombre si se conoce (sin «con cariño», orden 2026-12-22) +
 *   confirmación del regalo solo si el DM salió + UNA pregunta fácil.
 *   DM de gate cálido con botones y sin link; desbloqueo con regalo +
 *   pregunta de conexión (el regalo no depende de responder). Frases
 *   robóticas prohibidas con test. Rotación sin repetir respuesta en la
 *   misma publicación ni pregunta a la misma persona (memoria del
 *   proceso). Continuidad por reglas si la persona responde en DM
 *   (país/motivo/oficio/dificultad/nivel, frase útil, máx. 4 turnos,
 *   cierre cálido, honestidad si preguntan si es un robot; estado en
 *   memoria, un reinicio lo pierde). Modo prueba sin envíos:
 *   node scripts/simular-instagram.mjs o GET/POST /instagram/simulacion
 *   con la frase del fundador.
 * - Personalización solo desde señales explícitas y legítimas: primer
 *   nombre si Graph lo da, oficio o país/bandera escritos en
 *   nombre/username, tema del reel (caption) o tono del comentario
 *   («100 gracias», «100 please»). Sin scraping, sin inventar nombre,
 *   país ni género, sin inferir atributos sensibles. La API en este
 *   flujo da id/username (y name tras consentimiento de mensajería);
 *   no da bio, país, trabajo ni edad.
 * - Inerte sin credenciales: si faltan env vars, las rutas responden 503
 *   y no se toca PvP/Meet/Library/WhatsApp. Ver docs/INSTAGRAM-100-GATE.md.
 * - Reglas Meta que respeta: un solo private reply por comentario (≤7 días),
 *   follow-ups solo tras respuesta/tap de la persona (ventana 24 h),
 *   firma X-Hub-Signature-256 validada con el app secret, sin bots
 *   no oficiales ni scraping.
 * - Deduplicación: Meta reintenta webhooks; cada comentario/mensaje se
 *   reclama una sola vez (claim atómico) antes de enviar, para no mandar
 *   dos DM. Persistencia best-effort en Supabase (tabla
 *   kelo_instagram_gate_events, ver docs/sql/kelo_instagram_gate.sql);
 *   si la tabla no existe o Supabase falla, cae a memoria del proceso
 *   (límite honesto: un reinicio de Render olvida los claims en memoria;
 *   pasó en el disparo real de la segunda tanda, 2026-12-11: duplicates 0
 *   y Meta rechazó con código -1 el segundo private reply a comentarios
 *   ya contestados). Por eso el backfill, antes de enviar a cada
 *   candidato, consulta las respuestas públicas del comentario vía Graph
 *   y salta como duplicate si ya hay una de la propia cuenta: ese
 *   marcador vive en Instagram y sobrevive reinicios/deploys. Si esa
 *   lectura falla, NO se envía a ciegas (replyCheckErrors).
 * - Autoridad de verdad (orden del fundador 2026-12-11): el registro
 *   LOCAL de Muse (archivo fuera del repo, nunca se sube) manda sobre
 *   quién ya fue contestado y quién falta; Render/Meta ejecutan. El
 *   POST del backfill acepta `skipAuthorIds` (ya-contestados según el
 *   registro local: se saltan como duplicates sin consultar replies ni
 *   enviar) y devuelve `results` por autor (solo IDs) para actualizar
 *   ese registro tras cada corrida. El chequeo de respuesta pública
 *   previa queda como red de seguridad secundaria.
 * - Fail-closed deliberado: si Meta no devuelve is_user_follow_business
 *   (error o campo ausente) NO se manda el link; se reintenta el chequeo
 *   una vez y, si sigue sin dato, se responde «no pude verificar, toca
 *   de nuevo» con los botones. Justificación: la orden del fundador es
 *   que solo seguidores vean el link; el reintento evita atrapar a un
 *   seguidor real por un fallo transitorio de la API.
 * - Pruebas: node --test tests/instagram-100-gate.test.mjs
 */
import express from 'express';
import { timingSafeEqual, createHash, randomUUID } from 'node:crypto';
import { verifyMetaSignature } from '../whatsapp/signature.mjs';
import {
  MENSAJES_BIENVENIDA_DM, MENSAJES_DESBLOQUEO_DM, MENSAJES_NO_SIGUE,
  MENSAJES_REINTENTO, RESPUESTAS_PUBLICAS, crearRotador, mensajeBienvenida,
  mensajeDesbloqueo, mensajeNoSigue, mensajeReintento, continuidad,
  estadoInicial, rellenar,
} from './mensajes.mjs';
import {
  CODIGOS_POR_VIDEO, buscarCodigo, textoGateCodigo, textoLeccion,
  textoPublicoCodigo,
} from './codigos.mjs';

/** Payload del botón/postback «Ya te sigo» (contrato propio, versionado). */
export const FOLLOW_CHECK_PAYLOAD = 'KELO_IG100_FOLLOW_CHECK_V1';

/** Link por defecto del libro gratis: la landing nueva de un solo campo
 * (go.keloacademy.com/libro-gratis/), orden del fundador 2026-12-22. */
export const DEFAULT_BOOK_LINK =
  'https://go.keloacademy.com/libro-gratis/';

/** Perfil público por defecto para el botón «Ver perfil». */
export const DEFAULT_PROFILE_URL = 'https://www.instagram.com/keloacademy/';

/** URL de redirección OAuth registrada en Meta (debe coincidir al carácter). */
export const DEFAULT_REDIRECT_URI =
  'https://kelo-software-inbox.onrender.com/instagram/callback';

/** Texto público base (compatibilidad); en vivo rota PUBLIC_REPLY_TEMPLATES. */
export const PUBLIC_REPLY_TEXT = 'Brenda ya te dejé tu libro en los mensajes privados de Instagram, en el DM, donde se envían los mensajes directos, para encontrarlo ve a tu inicio, toca arriba a la derecha el avioncito de mensajes y busca @keloacademy, y si no aparece entra a Solicitudes. ¿De dónde nos estás viendo?';

/**
 * Biblioteca humanizada (src/instagram/mensajes.mjs, editable por el
 * fundador). Estos alias conservan los nombres históricos del motor:
 * gate = DM de bienvenida sin link, book = desbloqueo con link y
 * pregunta, public = respuesta pública cálida y profesional
 * (sin «con cariño», orden 2026-12-22) + pregunta de cierre en
 * rotación de 3, que dice literal
 * que el libro quedó en los mensajes privados de Instagram, en el
 * DM, donde se envían los mensajes directos, y cómo encontrarlo
 * (inicio → avioncito arriba a la derecha → @keloacademy →
 * Solicitudes) + una pregunta fácil.
 * Tono: español hablado simple, como WhatsApp entre amigos
 * (órdenes del fundador 2026-12-11 y 2026-12-17; ver mensajes.mjs).
 * Placeholders: {saludo}, {nombre}, {nombreComa}, {holaNombre},
 * {conexion}, {pregunta}, {link} (solo desbloqueo).
 */
export const GATE_TEMPLATES = MENSAJES_BIENVENIDA_DM;
export const NOT_FOLLOWING_TEMPLATES = MENSAJES_NO_SIGUE;
export const BOOK_TEMPLATES = MENSAJES_DESBLOQUEO_DM;
export const PUBLIC_REPLY_TEMPLATES = RESPUESTAS_PUBLICAS;
export const VERIFY_RETRY_TEMPLATES = MENSAJES_REINTENTO;

/** Hash determinista simple (FNV-1a) para elegir plantilla sin azar. */
export function templateIndex(seed, count) {
  const text = String(seed || 'kelo');
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return count > 0 ? hash % count : 0;
}

/** Primer nombre presentable desde name; username como respaldo; sin inventar. */
export function displayName({ name = '', username = '' } = {}) {
  const first = String(name || '').trim().split(/\s+/)[0] || '';
  const clean = first.replace(/[^\p{L}'-]/gu, '');
  if (clean.length >= 2) return clean.charAt(0).toUpperCase() + clean.slice(1);
  const user = String(username || '').replace(/^@/, '').trim();
  return user ? '@' + user : '';
}

/**
 * Señales explícitas y legítimas para una línea de conexión. Solo lo que
 * la persona escribió en su nombre/username/comentario o el tema del
 * reel; jamás inferencias sensibles ni datos que la API no entrega.
 */
const PROFESSION_SIGNALS = [
  [/drummer|baterista|percusion/, 'oye con ingles en la musica te va mejor de verdad'],
  [/chef|cocinero|cocinera|kitchen/, 'en una cocina de aqui el ingles ayuda full con ordenes y clientes'],
  [/barber|barbero|barberia|salon|peluquer/, 'con clientes en ingles eso crece rapido'],
  [/driver|conductor|chofer|trucker|camionero|delivery|repartidor/, 'manejando aqui el ingles te ayuda con clientes y direcciones'],
  [/nurse|enfermer|doctor|medic/, 'en salud atender en ingles vale mucho'],
  [/teacher|maestro|maestra|profesor/, 'enseñar y hablar ingles eso esta duro'],
  [/mechanic|mecanico|electrician|electricista|plumber|plomero|carpenter|carpintero|painter|pintor|welder|soldador|construction|construccion/, 'en los oficios de aqui con ingles salen mejores trabajos'],
  [/cleaning|limpieza|housekeep/, 'con ingles hablas directo con tus clientes y cobras mejor'],
  [/nails|manicur|makeup|maquillaj|estetic/, 'con clientas en ingles eso llega mas lejos'],
  [/photograph|fotograf|videograf|filmmaker/, 'el ingles te trae clientes nuevos en foto y video'],
  [/\bdj\b|singer|cantante|musico|musician|guitarr/, 'en la musica el ingles te conecta con mas gente'],
  [/warehouse|almacen|security|seguridad|guard/, 'en ese trabajo entender y responder en ingles ayuda mucho'],
];

const COUNTRY_SIGNALS = [
  ['🇩🇴', 'República Dominicana'], ['dominican', 'República Dominicana'],
  ['🇲🇽', 'México'], ['mexican', 'México'],
  ['🇨🇴', 'Colombia'], ['colombian', 'Colombia'],
  ['🇻🇪', 'Venezuela'], ['venezolan', 'Venezuela'],
  ['🇵🇷', 'Puerto Rico'], ['boricua', 'Puerto Rico'], ['puertorriquen', 'Puerto Rico'],
  ['🇨🇺', 'Cuba'], ['cuban', 'Cuba'],
  ['🇬🇹', 'Guatemala'], ['guatemaltec', 'Guatemala'],
  ['🇭🇳', 'Honduras'], ['honduren', 'Honduras'],
  ['🇸🇻', 'El Salvador'], ['salvadoren', 'El Salvador'],
  ['🇳🇮', 'Nicaragua'], ['nicaraguen', 'Nicaragua'],
  ['🇨🇷', 'Costa Rica'], ['costarricen', 'Costa Rica'],
  ['🇵🇦', 'Panamá'], ['panamen', 'Panamá'],
  ['🇪🇨', 'Ecuador'], ['ecuatorian', 'Ecuador'],
  ['🇵🇪', 'Perú'], ['peruan', 'Perú'],
  ['🇧🇴', 'Bolivia'], ['bolivian', 'Bolivia'],
  ['🇨🇱', 'Chile'], ['chilen', 'Chile'],
  ['🇦🇷', 'Argentina'], ['argentin', 'Argentina'],
  ['🇺🇾', 'Uruguay'], ['uruguay', 'Uruguay'],
  ['🇵🇾', 'Paraguay'], ['paraguay', 'Paraguay'],
  ['🇪🇸', 'España'], ['espanol', 'España'],
];

const TOPIC_SIGNALS = [
  [/trabajo|empleo|entrevista|\bjob\b|work/, 'eso del trabajo es de lo primero que uno necesita aqui'],
  [/pregunta|question|preguntar/, 'saber preguntar te resuelve el dia a dia aqui'],
  [/pasado|\bpast\b|ayer/, 'el pasado cuesta al principio pero practicando se suelta'],
  [/presentarte|presentacion|introduce|tu nombre/, 'presentarte bien ayuda mucho aqui de verdad'],
  [/restaurante|comida|pedir|ordenar|food|restaurant/, 'pedir comida en ingles la primera vez se siente duro jaja'],
  [/dinero|precio|cuanto cuesta|money|price/, 'hablar de precios en ingles te ayuda full'],
  [/salud|doctor|hospital|farmacia/, 'en temas de salud poder explicarte ayuda mucho'],
  [/familia|escuela|hijos|school/, 'para la familia y la escuela cada frase nueva ayuda'],
  [/calle|transporte|bus|tren|direccion/, 'moverte por la ciudad en ingles te hace sentir en casa'],
];

const GENERIC_CONNECTIONS = [
  'oye eso de querer aprender esta bien',
  'todos empezamos de cero lo importante es no parar',
  'cada frase nueva te da mas confianza en la calle',
  'esto es pa nuestra gente que esta luchando aqui',
];

/**
 * Una sola línea de conexión, por prioridad: oficio explícito, país/
 * bandera explícita, tema del reel, tono del comentario, genérica cálida.
 * @param {{name?:string,username?:string,commentText?:string,caption?:string,seed?:string}} signals
 */
export function connectionLine({ name = '', username = '', commentText = '', caption = '', seed = '' } = {}) {
  const identity = normalizeText(`${name} ${username}`);
  for (const [pattern, line] of PROFESSION_SIGNALS) {
    if (pattern.test(identity)) return line;
  }
  const rawIdentity = `${name} ${username}`;
  for (const [signal, country] of COUNTRY_SIGNALS) {
    const found = signal.length <= 4 && /[^\x00-\x7F]/.test(signal)
      ? rawIdentity.includes(signal)
      : identity.includes(signal);
    if (found) return `saludos a mi gente de ${country} estamos en la misma lucha`;
  }
  const topic = normalizeText(caption);
  if (topic) {
    for (const [pattern, line] of TOPIC_SIGNALS) {
      if (pattern.test(topic)) return line;
    }
  }
  const comment = normalizeText(commentText);
  if (/\bgracias\b|thank/.test(comment)) return 'oye que buena energia traes';
  if (/\bplease\b|por favor|porfa/.test(comment)) return 'claro que si te lo paso';
  if (/\bcien\b/.test(comment)) return 'ese cien vino con ganas jaja';
  return GENERIC_CONNECTIONS[templateIndex(seed || identity || comment, GENERIC_CONNECTIONS.length)];
}

/** Rellena una plantilla de la biblioteca; máximo dos emojis. */
export function renderTemplate(template, { name = '', username = '', commentText = '', caption = '', seed = '', link = '', opener = '' } = {}) {
  const who = displayName({ name, username });
  const cleanOpener = sanitizeOpener(opener);
  return rellenar(template, {
    nombre: who,
    conexion: cleanOpener || connectionLine({ name, username, commentText, caption, seed }),
    link,
  });
}

/** Elige y rellena la plantilla determinista para una persona/comentario. */
export function personalizedText(templates, context = {}) {
  const seed = context.seed || context.username || context.name || 'kelo';
  return renderTemplate(templates[templateIndex(seed, templates.length)], context);
}

/**
 * Apertura personalizada externa (análisis de perfil público hecho fuera
 * del motor): solo la línea de conexión. Se valida aquí: longitud sana,
 * una sola línea y SIN URLs ni link del libro; si trae URL se descarta
 * y manda la plantilla. Vive solo en memoria durante la corrida.
 */
export function sanitizeOpener(opener) {
  if (typeof opener !== 'string') return '';
  const clean = opener.replace(/\s+/g, ' ').trim();
  if (clean.length < 10 || clean.length > 220) return '';
  if (/https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|io|co|me|link|site)\b/i.test(clean)) return '';
  return /[.!?…]$/.test(clean) ? clean : clean + '.';
}

/**
 * Hash SHA-256 de un token de un solo uso para disparar el backfill con
 * openers (autorizado por el fundador). El token (256 bits) vive fuera
 * del repo; tras una corrida exitosa queda consumido y el hash se
 * retira en un PR posterior. El formulario con la frase del fundador
 * sigue siendo la vía alterna sin openers.
 * Segunda tanda (2026-12-11): token NUEVO; el de la primera corrida
 * (2026-12-10: 33 enviados, 39 fallos sin diagnosticar) ya se consumió
 * y su hash se reemplazó, así el token anterior quedó rechazado.
 * Tercera corrida asíncrona (2026-12-11, v4): token-3 NUEVO; el
 * token-2 se consumió en la corrida real 07:38–07:43 ET (sent 37) y
 * su hash se reemplaza aquí, así el token-2 queda rechazado también
 * para consultar status. El token-3 además autentica (por header)
 * la consulta de estado del job que él mismo disparó.
 * Verificación fresca (2026-12-11 10:34 ET, orden del fundador
 * «verifica y contesta a los nuevos que falten»): token-4 NUEVO; el
 * token-3 se consumió en el reintento 09:05 ET (sent 2, backfill
 * cerrado con 87 autores) y su hash se reemplaza aquí, así el
 * token-3 queda rechazado también para consultar status.
 */
export const BACKFILL_ONE_TIME_TOKEN_SHA256 =
  '5caaa9820b6643667870df30bc73cd66e8a2ddf44eeb2483fed91c0f2cc5d115';

/** Ritmo prudente del backfill entre personas (antes 1 s; segunda tanda 3 s). */
export const BACKFILL_DEFAULT_PACE_MS = 3000;

/** Tope duro de envíos por corrida de backfill. */
export const BACKFILL_MAX_SENDS_CAP = 100;

/**
 * Freno de seguridad: tras este número de fallos consecutivos de
 * private reply la corrida se detiene (no insistir contra un posible
 * límite de Meta); los no intentados quedan en `remaining` y los que
 * fallaron no quedan marcados (claims liberados), así que se pueden
 * reintentar en otra tanda sin duplicar a los que ya recibieron DM.
 */
export const BACKFILL_CONSECUTIVE_FAILURE_LIMIT = 5;

/**
 * Códigos de rate limit de Meta que detienen la corrida DE INMEDIATO
 * (no esperar a 5 fallos seguidos): 4 = «Application request limit
 * reached» (pasó al final de la corrida real 2026-12-11 07:43 ET:
 * 2 fallos código 4 tras 37 envíos), 613 = límite de llamadas de la
 * API de mensajería, 429 = status HTTP de límite sin código Meta.
 * Seguir intentando contra el límite solo quema cuota y arriesga la
 * app; los no intentados quedan pendientes en el registro local.
 */
export const BACKFILL_RATE_LIMIT_CODES = ['4', '613', '429'];

/** ¿Este código de error (Meta o status HTTP, como string) es rate limit? */
export function isBackfillRateLimitCode(code) {
  return BACKFILL_RATE_LIMIT_CODES.includes(String(code ?? ''));
}

/**
 * Normaliza `maxSends` del POST/engine: entero entre 0 y el tope duro;
 * ausente o no entero → tope (100). Permite disparar en tandas pequeñas.
 */
export function normalizeBackfillMaxSends(value) {
  if (!Number.isInteger(value)) return BACKFILL_MAX_SENDS_CAP;
  return Math.min(BACKFILL_MAX_SENDS_CAP, Math.max(0, value));
}

/** Tope de autores ya-contestados que acepta una corrida (registro local). */
export const BACKFILL_SKIP_AUTHOR_IDS_CAP = 500;

/**
 * Normaliza `skipAuthorIds` del POST/engine: la lista de ya-contestados
 * del registro local de Muse (autoridad de verdad, orden del fundador
 * 2026-12-11). Solo strings/números no vacíos, recortados, sin
 * duplicados, tope 500; cualquier otra cosa se ignora sin romper la
 * corrida (un registro mal formado no debe tumbar el backfill, y la red
 * de respuesta pública previa sigue protegiendo contra duplicados).
 * Acepta author_id de Graph y también la clave `user:<username>` que
 * usa el motor cuando Graph no da id de autor.
 * @param {*} value
 * @returns {string[]}
 */
export function normalizeSkipAuthorIds(value) {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  const out = [];
  for (const entry of value) {
    if (typeof entry !== 'string' && typeof entry !== 'number') continue;
    const id = String(entry).trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    out.push(id);
    if (out.length >= BACKFILL_SKIP_AUTHOR_IDS_CAP) break;
  }
  return out;
}

/** Compara un secreto contra un hash SHA-256 hex en tiempo constante. */
export function secretMatchesHash(secret, expectedHex) {
  if (typeof secret !== 'string' || !secret) return false;
  const digest = createHash('sha256').update(secret).digest();
  const expected = Buffer.from(String(expectedHex || ''), 'hex');
  return expected.length === digest.length && timingSafeEqual(digest, expected);
}

/** Compara dos secretos en tiempo constante vía hash (sin filtrar longitud). */
export function secretsEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || !a || !b) return false;
  return timingSafeEqual(
    createHash('sha256').update(a).digest(),
    createHash('sha256').update(b).digest(),
  );
}

/**
 * Lee la configuración desde env vars (sin valores en código ni en repo).
 * @param {object} env - process.env o equivalente.
 * @returns {object} config con `enabled` y `missing` (nombres de env vars).
 */
export function configFromEnv(env = {}) {
  const pick = (name) => (typeof env[name] === 'string' ? env[name].trim() : '');
  const config = {
    appId: pick('INSTAGRAM_APP_ID'),
    appSecret: pick('INSTAGRAM_APP_SECRET'),
    verifyToken: pick('INSTAGRAM_VERIFY_TOKEN'),
    accessToken: pick('INSTAGRAM_ACCESS_TOKEN'),
    igUserId: pick('INSTAGRAM_USER_ID'),
    // Host según setup: Unified Login (recomendado por Meta para apps
    // nuevas, sin página de Facebook) = graph.facebook.com; Instagram
    // Login = graph.instagram.com. El motor es agnóstico al host.
    apiHost: pick('INSTAGRAM_API_HOST') || 'graph.facebook.com',
    apiVersion: pick('INSTAGRAM_API_VERSION') || 'v27.0',
    keywords: (pick('INSTAGRAM_GATE_KEYWORDS') || '100,cien')
      .split(',').map((k) => normalizeText(k)).filter(Boolean),
    bookLink: pick('INSTAGRAM_GATE_LINK') || DEFAULT_BOOK_LINK,
    profileUrl: pick('INSTAGRAM_PROFILE_URL') || DEFAULT_PROFILE_URL,
    redirectUri: pick('INSTAGRAM_REDIRECT_URI') || DEFAULT_REDIRECT_URI,
    // El callback es público: solo se acepta la cuenta esperada, para que
    // nadie pueda conectar otra cuenta y pisar el token del motor.
    expectedUsername: (pick('INSTAGRAM_EXPECTED_USERNAME') || 'keloacademy')
      .replace(/^@/, '').toLowerCase(),
  };
  if (!config.bookLink.startsWith('https://')) config.bookLink = DEFAULT_BOOK_LINK;
  if (!config.profileUrl.startsWith('https://')) config.profileUrl = DEFAULT_PROFILE_URL;
  if (!config.redirectUri.startsWith('https://')) config.redirectUri = DEFAULT_REDIRECT_URI;
  return refreshConfig(config);
}

/**
 * Recalcula `missing`/`enabled` tras conectar la cuenta por OAuth: el
 * callback puede completar accessToken/igUserId en caliente (y al arrancar
 * se cargan sellados desde Supabase), sin reiniciar ni pegar el token.
 */
export function refreshConfig(config) {
  const required = [
    ['INSTAGRAM_APP_SECRET', config.appSecret],
    ['INSTAGRAM_VERIFY_TOKEN', config.verifyToken],
    ['INSTAGRAM_ACCESS_TOKEN', config.accessToken],
    ['INSTAGRAM_USER_ID', config.igUserId],
  ];
  config.missing = required.filter(([, v]) => !v).map(([name]) => name);
  // Allowlist de host: el Bearer token solo viaja a dominios oficiales de Meta.
  if (!['graph.facebook.com', 'graph.instagram.com'].includes(config.apiHost)) {
    config.missing.push('INSTAGRAM_API_HOST (graph.facebook.com|graph.instagram.com)');
  }
  config.enabled = config.missing.length === 0;
  // El callback solo necesita app id/secret: es quien consigue el token.
  config.callbackReady = Boolean(config.appId && config.appSecret);
  return config;
}

/**
 * Normaliza texto para comparar keywords: minúsculas y sin acentos.
 * @param {string} text
 * @returns {string}
 */
export function normalizeText(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * ¿El comentario contiene la keyword como token completo?
 * «100», «¡100!», «#100» y «Cien» sí; «1000», «2100», «ciencias» y
 * «quiero100» no (evita falsos positivos razonables).
 * @param {string} text - texto del comentario o DM.
 * @param {string[]} keywords - ya normalizadas.
 * @returns {boolean}
 */
export function matchesKeyword(text, keywords) {
  const tokens = normalizeText(text).split(/[^a-z0-9]+/).filter(Boolean);
  return tokens.some((token) => keywords.includes(token));
}

/**
 * Store de claims en memoria: claim() es atómico dentro del proceso
 * (Set síncrono), suficiente contra reintentos concurrentes de Meta.
 * Límite: se olvida al reiniciar el proceso.
 */
export function createMemoryGateStore({ ttlMs = 7 * 24 * 3600 * 1000, now = Date.now } = {}) {
  const claimed = new Map(); // key -> timestamp; poda >7 días (Meta reintenta ≤36 h)
  return {
    async claim(key) {
      const at = now();
      for (const [k, ts] of claimed) if (at - ts > ttlMs) claimed.delete(k);
      if (claimed.has(key)) return false;
      claimed.set(key, at);
      return true;
    },
    async release(key) { claimed.delete(key); },
  };
}

/**
 * Store de claims persistente en Supabase (best-effort).
 * La PK de event_key hace el claim atómico entre procesos/reinicios:
 * insert con ignore-duplicates devuelve fila solo si insertó de verdad.
 * Si la tabla no existe o Supabase falla, cae a memoria y avisa una vez;
 * nunca rompe el webhook.
 * @param {{url:string,key:string,fetchImpl?:Function,log?:Function}} deps
 */
export function createSupabaseGateStore({ url, key, fetchImpl = fetch, log = console }) {
  const memory = createMemoryGateStore();
  let warned = false;
  const headers = {
    apikey: key,
    ...(key.startsWith('sb_secret_') ? {} : { Authorization: 'Bearer ' + key }),
    'Content-Type': 'application/json',
  };
  function fallback(reason) {
    if (!warned) {
      warned = true;
      log.warn?.('[instagram-gate] dedupe en memoria (Supabase no disponible):', reason);
    }
  }
  return {
    async claim(eventKey) {
      // Memoria primero y siempre: si Supabase parpadea entre reintentos,
      // el claim en memoria sigue bloqueando el duplicado en este proceso.
      if (!await memory.claim(eventKey)) return false;
      if (!url || !key) { fallback('sin SUPABASE_URL/SUPABASE_SERVICE_KEY'); return true; }
      try {
        const r = await fetchImpl(url + '/rest/v1/kelo_instagram_gate_events?on_conflict=event_key', {
          method: 'POST',
          headers: { ...headers, Prefer: 'resolution=ignore-duplicates,return=representation' },
          body: JSON.stringify({ event_key: eventKey }),
          signal: AbortSignal.timeout(8000),
        });
        if (!r.ok) { fallback('HTTP ' + r.status); return true; }
        const rows = await r.json().catch(() => []);
        // Sin fila insertada = otro proceso/reinicio ya lo reclamó.
        return Array.isArray(rows) && rows.length > 0;
      } catch (e) {
        fallback(e.message);
        return true;
      }
    },
    async release(eventKey) {
      await memory.release(eventKey);
      if (!url || !key) return;
      try {
        await fetchImpl(url + '/rest/v1/kelo_instagram_gate_events?event_key=eq.' + encodeURIComponent(eventKey), {
          method: 'DELETE', headers, signal: AbortSignal.timeout(8000),
        });
      } catch { /* best-effort: un claim huérfano solo bloquea ese evento */ }
    },
  };
}

/**
 * Construye el payload del DM con botones (button template de Instagram):
 * «Ver perfil» abre la URL del perfil; «Ya te sigo 👍» es postback con
 * nuestro payload, y ese tap abre la ventana de 24 h y da el consentimiento
 * para consultar is_user_follow_business. El texto rota plantillas
 * personalizadas (contexto) o usa un texto literal (compatibilidad).
 * @param {object} config
 * @param {string|object} [context] - texto literal o {seed,name,username,
 *   commentText,caption,opener,kind:'gate'|'notFollowing'|'verifyRetry'}.
 * @returns {object} objeto `message` para la Send API.
 */
export function gateMessage(config, context = {}) {
  let text;
  if (typeof context === 'string') text = context;
  else {
    const nombre = displayName(context);
    const conexion = sanitizeOpener(context.opener)
      || connectionLine({ ...context, seed: context.seed || '' });
    if (context.kind === 'notFollowing') text = mensajeNoSigue({ nombre, seed: context.seed });
    else if (context.kind === 'verifyRetry') text = mensajeReintento({ nombre, seed: context.seed });
    else text = mensajeBienvenida({ nombre, conexion, seed: context.seed });
  }
  return {
    attachment: {
      type: 'template',
      payload: {
        template_type: 'button',
        text,
        buttons: [
          { type: 'web_url', url: config.profileUrl, title: 'Ver perfil' },
          { type: 'postback', title: 'Ya te sigo 👍', payload: FOLLOW_CHECK_PAYLOAD },
        ],
      },
    },
  };
}

/**
 * Texto del DM que desbloquea el libro (solo tras follow confirmado):
 * reacción corta + regalo con link + una pregunta que no se
 * le haya hecho antes a esta persona. El regalo no depende de responder.
 */
export function bookMessage(config, context = {}) {
  return {
    text: mensajeDesbloqueo({
      nombre: displayName(context),
      link: config.bookLink,
      seed: context.seed || '',
      personaId: context.personaId || context.seed || '',
      rotador: context.rotador || null,
    }),
  };
}

/**
 * ¿Esta respuesta pública a un comentario es de la propia cuenta?
 * Marcador anti-duplicado del backfill que sobrevive reinicios: en el
 * flujo del gate la respuesta pública solo sale tras el DM, así que si
 * ya existe una propia, esa persona ya recibió su private reply (Meta
 * solo permite uno por comentario y rechaza el segundo con código -1).
 * Se acepta coincidencia por id (from.id === igUserId) o por username
 * (username o from.username === expectedUsername, sin @ y sin caso),
 * porque Graph no siempre entrega ambos campos en comentarios/replies.
 * @param {object} reply - reply de Graph {username?, from?:{id?,username?}}.
 * @param {{igUserId?:string,expectedUsername?:string}} own - cuenta propia.
 * @returns {boolean}
 */
export function isOwnPublicReply(reply, { igUserId = '', expectedUsername = '' } = {}) {
  if (!reply || typeof reply !== 'object') return false;
  if (igUserId && reply.from?.id != null
      && String(reply.from.id) === String(igUserId)) return true;
  const expected = String(expectedUsername || '').replace(/^@/, '').toLowerCase();
  if (!expected) return false;
  return [reply.username, reply.from?.username]
    .filter(Boolean)
    .some((name) => String(name).replace(/^@/, '').toLowerCase() === expected);
}

/** Respuesta pública corta y humana: regalo + una pregunta fácil. */
export function publicReplyText(context = {}, rotador = null) {
  if (rotador) {
    return rotador.respuestaPublica({
      nombre: displayName(context),
      mediaId: context.mediaId || '',
      personaId: context.personaId || context.seed || '',
      seed: context.seed || '',
    }).texto;
  }
  return personalizedText(PUBLIC_REPLY_TEMPLATES, context);
}

/**
 * Motor del gate: procesa payloads de webhook ya verificados por firma.
 * Todas las llamadas a Meta salen por fetchImpl (mockeable en tests).
 * @param {{config:object,fetchImpl?:Function,store?:object,log?:Function,retryDelayMs?:number}} deps
 */
export function createGateEngine({ config, fetchImpl = fetch, store, log = console, retryDelayMs = 1500, sendRetryDelaysMs = [2000, 10000, 30000], backfillPaceMs = BACKFILL_DEFAULT_PACE_MS }) {
  const claims = store || createMemoryGateStore();
  const base = `https://${config.apiHost}/${config.apiVersion}`;
  const captionCache = new Map(); // mediaId -> caption (tema del reel)
  // Rotación humanizada y estado de continuidad: memoria del proceso.
  // Un reinicio de Render los olvida (límite honesto documentado); la
  // tabla de dedupe de Supabase dio 404 en producción, así que no se
  // asume persistencia que no existe.
  const rotador = crearRotador();
  const conversaciones = new Map(); // senderId -> estado de continuidad
  // Códigos por video (codigos.mjs): senderId -> fila pendiente de
  // entregar cuando confirme el follow. Memoria del proceso, con la
  // misma honestidad que `conversaciones`: un reinicio lo olvida y la
  // persona puede repetir su código sin castigo. TTL = ventana del
  // private reply de Meta (7 días).
  const pendientesCodigo = new Map();
  const CODIGO_PENDIENTE_TTL_MS = 7 * 24 * 3600 * 1000;
  function guardarPendienteCodigo(personaId, fila) {
    pendientesCodigo.set(String(personaId), { ...fila, at: Date.now() });
  }
  function tomarPendienteCodigo(personaId) {
    const pendiente = pendientesCodigo.get(String(personaId));
    if (!pendiente) return null;
    if (Date.now() - pendiente.at > CODIGO_PENDIENTE_TTL_MS) {
      pendientesCodigo.delete(String(personaId));
      return null;
    }
    return pendiente;
  }
  function borrarPendienteCodigo(personaId) {
    pendientesCodigo.delete(String(personaId));
  }
  /**
   * Registro medible de códigos: línea JSON estructurada en el mismo
   * log del robot (visible en Render), sin secretos. Es el conteo con
   * el que se mide qué video convierte: disparo y leccion_entregada.
   */
  function registrarCodigo(datos) {
    try {
      log.log?.('[instagram-codigos]', JSON.stringify({
        fecha: new Date().toISOString(), ...datos,
      }));
    } catch { /* el registro nunca rompe el flujo */ }
  }

  /** Llamada a la Graph API con Bearer; lanza Error con status si Meta rechaza. */
  async function graph(path, { method = 'GET', body } = {}) {
    // Reintento propio solo ante 5xx definitivos de Meta: el webhook ya
    // respondió 200, así que Meta no reintentará por nosotros. Ante
    // rate limit (429 o códigos 4/613) NO se reintenta: insistir contra
    // el límite quema cuota; el backfill detiene la corrida al verlo.
    // Errores de red ambiguos no se reintentan en envíos (duplicarían).
    for (let attempt = 0; ; attempt++) {
      const r = await fetchImpl(base + path, {
        method,
        headers: {
          Authorization: 'Bearer ' + config.accessToken,
          ...(body ? { 'Content-Type': 'application/json' } : {}),
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
        signal: AbortSignal.timeout(10000),
      });
      const json = await r.json().catch(() => ({}));
      if (r.ok) return json;
      const err = new Error(json?.error?.message || 'Meta HTTP ' + r.status);
      err.status = r.status;
      err.metaCode = json?.error?.code;
      const retryable = r.status >= 500;
      if (!retryable || attempt >= sendRetryDelaysMs.length) throw err;
      const delay = sendRetryDelaysMs[attempt];
      if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  /** Envía un DM (private reply si recipient es comment_id; normal si es id). */
  function sendDm(recipient, message) {
    return graph(`/${config.igUserId}/messages`, { method: 'POST', body: { recipient, message } });
  }

  /**
   * Consulta si la persona sigue la cuenta y, de paso, su nombre/username
   * para personalizar (solo tras su mensaje/tap: consentimiento). Es lo
   * que la API da en este flujo; no hay bio, país, trabajo ni edad.
   * follows: true/false, o null si Meta no entrega el dato (fail-closed).
   */
  async function checkFollowsProfile(igsid) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const profile = await graph(
          `/${encodeURIComponent(igsid)}?fields=name,username,is_user_follow_business,is_business_follow_user`,
        );
        if (typeof profile?.is_user_follow_business === 'boolean') {
          return {
            follows: profile.is_user_follow_business,
            name: profile.name || '',
            username: profile.username || '',
          };
        }
      } catch (e) {
        log.warn?.('[instagram-gate] chequeo follow falló:', e.message);
      }
      if (attempt === 0 && retryDelayMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
      }
    }
    return { follows: null, name: '', username: '' };
  }

  /** Compatibilidad: solo el booleano de seguimiento. */
  async function checkFollows(igsid) {
    return (await checkFollowsProfile(igsid)).follows;
  }

  /** Caption del reel (tema) best-effort con caché; '' si Meta no lo da. */
  async function mediaCaption(mediaId) {
    if (!mediaId) return '';
    const key = String(mediaId);
    if (captionCache.has(key)) return captionCache.get(key);
    let caption = '';
    try {
      const media = await graph(`/${encodeURIComponent(key)}?fields=caption`);
      caption = typeof media?.caption === 'string' ? media.caption : '';
    } catch { /* sin tema: plantilla cálida genérica */ }
    captionCache.set(key, caption);
    return caption;
  }

  /**
   * ¿El comentario ya tiene respuesta pública de la propia cuenta?
   * GET /{comment-id}/replies?fields=id,username,from&limit=50,
   * paginado con cursor (tope 10 páginas = 500 replies). Es la fuente
   * de verdad anti-duplicado del backfill tras un reinicio: los claims
   * en memoria se olvidan y la persistencia en Supabase es best-effort,
   * pero la respuesta pública ya publicada sigue en Instagram.
   * Lanza si la lectura falla o queda inconclusa (respuesta sin `data`
   * o paginación agotada sin encontrar la propia): el backfill trata
   * ese caso como «no enviar a ciegas», nunca como «sin respuesta».
   * @param {string} commentId
   * @returns {Promise<boolean>}
   */
  async function hasOwnPublicReply(commentId) {
    let after;
    for (let page = 0; page < 10; page++) {
      const params = new URLSearchParams({ fields: 'id,username,from', limit: '50' });
      if (after) params.set('after', after);
      const json = await graph(
        `/${encodeURIComponent(commentId)}/replies?${params}`,
      );
      if (!Array.isArray(json?.data)) {
        const err = new Error('replies sin data: lectura inconclusa');
        err.code = 'replies_no_data';
        throw err;
      }
      if (json.data.some((reply) => isOwnPublicReply(reply, config))) return true;
      after = json?.paging?.cursors?.after;
      if (!json.data.length || !after) return false;
    }
    const err = new Error('replies: paginación agotada sin concluir');
    err.code = 'replies_pagination_exhausted';
    throw err;
  }

  /**
   * Comentario nuevo: si trae keyword, respuesta pública + private reply
   * con el gate. Cada envío se reclama por separado: si uno falla, se
   * libera su claim para que un reintento de Meta pueda completarlo sin
   * duplicar el que ya salió.
   */
  async function handleComment(value, entryId, { caption = '', opener = '', live = false } = {}) {
    const commentId = value?.id;
    const text = value?.text || '';
    const fromId = value?.from?.id;
    if (!commentId || !fromId) return { skipped: 'comment_incomplete' };
    if (String(fromId) === String(config.igUserId)) return { skipped: 'own_comment' };
    if (entryId && String(entryId) !== String(config.igUserId)) return { skipped: 'other_account' };
    // Código por video manda sobre la keyword: es la intención más
    // específica (la lección de ESE video, no el libro genérico).
    const codigo = buscarCodigo(text);
    if (codigo) return handleCommentCodigo(value, codigo, { live });
    if (!matchesKeyword(text, config.keywords)) return { skipped: 'no_keyword' };

    const result = { commentId, publicReply: 'skipped', privateReply: 'skipped', ...(live ? { live: true, source: 'live' } : {}) };
    const context = {
      seed: String(commentId),
      name: value?.from?.name || '',
      username: value?.from?.username || '',
      commentText: text,
      caption: caption || value?.media?.caption || await mediaCaption(value?.media?.id),
      opener,
      mediaId: value?.media?.id ? String(value.media.id) : '',
      personaId: String(fromId),
    };
    // DM primero: la respuesta pública promete «te lo mandé por DM» y solo
    // debe salir si el DM salió (o ya había salido en un intento anterior).
    if (await claims.claim(`comment:${commentId}:dm`)) {
      try {
        // Private reply: recipient.comment_id, uno solo por comentario (≤7 días).
        await sendDm({ comment_id: commentId }, gateMessage(config, context));
        result.privateReply = 'sent';
        if (!conversaciones.has(String(fromId))) {
          conversaciones.set(String(fromId), estadoInicial(context.name));
        }
      } catch (e) {
        await claims.release(`comment:${commentId}:dm`);
        result.privateReply = 'failed';
        // Diagnóstico sin datos personales: código de Meta si lo hay,
        // si no el status HTTP. Lo agrega el backfill en failureCodes.
        result.privateReplyErrorCode = String(e.metaCode ?? e.status ?? 'unknown');
        log.warn?.('[instagram-gate] private reply falló:', e.message);
        return result;
      }
    } else result.privateReply = 'duplicate';

    // En directo NO hay respuesta pública: el endpoint de replies puede
    // fallar en comentarios live y ensucia el chat; solo el private
    // reply (que Meta solo permite mientras el directo está en vivo,
    // por eso el envío ya fue inmediato, justo arriba).
    if (live) {
      try {
        log.log?.('[instagram-gate]', JSON.stringify({
          evento: 'live_comment', source: 'live', commentId,
          privateReply: result.privateReply,
        }));
      } catch { /* el registro nunca rompe el flujo */ }
      return result;
    }

    if (await claims.claim(`comment:${commentId}:public`)) {
      try {
        await graph(`/${encodeURIComponent(commentId)}/replies`, {
          method: 'POST', body: { message: publicReplyText(context, rotador) },
        });
        result.publicReply = 'sent';
      } catch (e) {
        await claims.release(`comment:${commentId}:public`);
        result.publicReply = 'failed';
        // Igual que el private reply: código sin datos personales, para
        // que el backfill frene de inmediato si es rate limit (4/613/429)
        // aunque el DM de esta persona sí haya salido.
        result.publicReplyErrorCode = String(e.metaCode ?? e.status ?? 'unknown');
        log.warn?.('[instagram-gate] respuesta pública falló:', e.message);
      }
    } else result.publicReply = 'duplicate';
    return result;
  }

  /**
   * Comentario con código por video: mismo esqueleto que el flujo
   * «100» (DM primero con el gate, respuesta pública después, claims
   * por envío), pero el gate nombra LA lección de ese video y queda
   * pendiente por persona: cuando confirme el follow en
   * handleMessaging se le entrega esa lección, no el libro.
   */
  async function handleCommentCodigo(value, fila, { live = false } = {}) {
    const commentId = value?.id;
    const text = value?.text || '';
    const fromId = value?.from?.id;
    const result = {
      commentId, flujo: 'codigo', codigo: fila.codigo,
      publicReply: 'skipped', privateReply: 'skipped',
      ...(live ? { live: true, source: 'live' } : {}),
    };
    const context = {
      seed: String(commentId),
      name: value?.from?.name || '',
      username: value?.from?.username || '',
    };
    if (await claims.claim(`comment:${commentId}:dm`)) {
      try {
        await sendDm(
          { comment_id: commentId },
          gateMessage(config, textoGateCodigo(fila, { nombre: displayName(context) })),
        );
        result.privateReply = 'sent';
        guardarPendienteCodigo(fromId, fila);
        registrarCodigo({
          evento: 'disparo', via: live ? 'live' : 'comentario', codigo: fila.codigo,
          tema: fila.tema, usuario: context.username || String(fromId),
        });
        if (!conversaciones.has(String(fromId))) {
          conversaciones.set(String(fromId), estadoInicial(context.name));
        }
      } catch (e) {
        await claims.release(`comment:${commentId}:dm`);
        result.privateReply = 'failed';
        result.privateReplyErrorCode = String(e.metaCode ?? e.status ?? 'unknown');
        log.warn?.('[instagram-gate] private reply (código) falló:', e.message);
        return result;
      }
    } else result.privateReply = 'duplicate';

    // En directo tampoco hay respuesta pública en el flujo por código.
    if (live) return result;

    if (await claims.claim(`comment:${commentId}:public`)) {
      try {
        await graph(`/${encodeURIComponent(commentId)}/replies`, {
          method: 'POST',
          body: { message: textoPublicoCodigo(fila, { seed: String(commentId) }) },
        });
        result.publicReply = 'sent';
      } catch (e) {
        await claims.release(`comment:${commentId}:public`);
        result.publicReply = 'failed';
        result.publicReplyErrorCode = String(e.metaCode ?? e.status ?? 'unknown');
        log.warn?.('[instagram-gate] respuesta pública (código) falló:', e.message);
      }
    } else result.publicReply = 'duplicate';
    return result;
  }

  /**
   * Mensaje/postback entrante: tap «Ya te sigo» (postback o quick reply),
   * texto «ya te sigo», o keyword por DM como respaldo.
   * Con follow confirmado manda el link; sin follow repite el gate;
   * sin dato de Meta, fail-closed con mensaje de reintento (sin link).
   */
  async function handleMessaging(event, entryId) {
    const senderId = event?.sender?.id;
    if (!senderId || String(senderId) === String(config.igUserId)) return { skipped: 'own_or_missing_sender' };
    if (entryId && String(entryId) !== String(config.igUserId)) return { skipped: 'other_account' };
    if (event?.message?.is_echo) return { skipped: 'echo' };

    const payload = event?.postback?.payload || event?.message?.quick_reply?.payload || '';
    const text = event?.message?.text || '';
    const cleanText = normalizeText(text).replace(/[^a-z ]+/g, ' ').replace(/\s+/g, ' ').trim();
    const isFollowCheck = payload === FOLLOW_CHECK_PAYLOAD || cleanText === 'ya te sigo';
    const codigoDm = !isFollowCheck ? buscarCodigo(text) : null;
    const isKeywordDm = !isFollowCheck && !codigoDm && matchesKeyword(text, config.keywords);
    // Continuidad: si ya hay conversación abierta con esta persona (le
    // mandamos gate/desbloqueo con pregunta) o pregunta si es un robot,
    // se responde con valor y una siguiente pregunta. Sin conversación
    // previa no se interviene en DM ajenos al flujo.
    const esPreguntaRobot = /\brobot\b|automatico|eres (una )?(ia|inteligencia)|eres humano/.test(normalizeText(text));
    const esContinuidad = !isFollowCheck && !isKeywordDm && !codigoDm && text
      && (conversaciones.has(String(senderId)) || esPreguntaRobot);
    if (!isFollowCheck && !isKeywordDm && !codigoDm && !esContinuidad) return { skipped: 'unrelated_message' };

    // Dedupe por mid del mensaje; postbacks sin mid usan timestamp+sender.
    // Sin mid ni timestamp no hay clave segura: mejor procesar que
    // bloquear al usuario para siempre con una clave constante.
    const eventKey = event?.message?.mid
      ? `msg:${event.message.mid}`
      : (event?.timestamp ? `postback:${senderId}:${event.timestamp}` : null);
    if (eventKey && !await claims.claim(eventKey)) return { skipped: 'duplicate' };

    try {
      const seed = String(senderId);
      if (esContinuidad) {
        const estado = conversaciones.get(seed) || estadoInicial();
        const paso = continuidad(text, estado);
        if (!paso) return { skipped: 'conversacion_cerrada' };
        await sendDm({ id: senderId }, { text: paso.respuesta });
        conversaciones.set(seed, paso.estado);
        return { action: paso.estado.cerrada ? 'continuidad_cierre' : 'continuidad', etapa: paso.estado.etapa };
      }
      if (codigoDm) {
        // Código escrito directo por DM (respaldo si el comentario no
        // llegó): mismo gate de la lección, queda pendiente por persona.
        await sendDm({ id: senderId }, gateMessage(config, textoGateCodigo(codigoDm)));
        guardarPendienteCodigo(senderId, codigoDm);
        registrarCodigo({
          evento: 'disparo', via: 'dm', codigo: codigoDm.codigo,
          tema: codigoDm.tema, usuario: String(senderId),
        });
        if (!conversaciones.has(seed)) conversaciones.set(seed, estadoInicial());
        return { action: 'codigo_gate_sent', codigo: codigoDm.codigo };
      }
      if (isKeywordDm) {
        await sendDm({ id: senderId }, gateMessage(config, { seed, commentText: text }));
        if (!conversaciones.has(seed)) conversaciones.set(seed, estadoInicial());
        return { action: 'gate_sent' };
      }
      const profile = await checkFollowsProfile(senderId);
      const context = { seed, name: profile.name, username: profile.username, personaId: seed, rotador };
      // Si esta persona llegó por un código, su entrega es LA lección
      // de ese video (no el libro). Sin pendiente, el flujo «100»
      // sigue exactamente como estaba.
      const pendiente = tomarPendienteCodigo(senderId);
      if (profile.follows === true) {
        if (pendiente) {
          await sendDm({ id: senderId }, {
            text: textoLeccion(pendiente, { nombre: displayName(context) }),
          });
          borrarPendienteCodigo(senderId);
          registrarCodigo({
            evento: 'leccion_entregada', codigo: pendiente.codigo,
            tema: pendiente.tema, usuario: profile.username || String(senderId),
          });
          conversaciones.set(seed, estadoInicial(profile.name));
          return { action: 'leccion_sent', codigo: pendiente.codigo };
        }
        await sendDm({ id: senderId }, bookMessage(config, context));
        // La pregunta del desbloqueo abre la continuidad: estado fresco.
        conversaciones.set(seed, estadoInicial(profile.name));
        return { action: 'book_sent' };
      }
      if (profile.follows === false) {
        if (pendiente) {
          await sendDm({ id: senderId }, gateMessage(
            config, textoGateCodigo(pendiente, { nombre: displayName(context) }),
          ));
          return { action: 'codigo_gate_repeated', codigo: pendiente.codigo };
        }
        await sendDm({ id: senderId }, gateMessage(config, { ...context, kind: 'notFollowing' }));
        return { action: 'gate_repeated' };
      }
      if (pendiente) {
        await sendDm({ id: senderId }, gateMessage(
          config, textoGateCodigo(pendiente, { nombre: displayName(context), reintento: true }),
        ));
        return { action: 'codigo_verify_retry', codigo: pendiente.codigo };
      }
      await sendDm({ id: senderId }, gateMessage(config, { ...context, kind: 'verifyRetry' }));
      return { action: 'verify_retry' };
    } catch (e) {
      if (eventKey) await claims.release(eventKey);
      log.warn?.('[instagram-gate] envío DM falló:', e.message);
      return { action: 'failed', error: e.message };
    }
  }

  /**
   * Backfill manual (orden del fundador): recorre media recientes y sus
   * comentarios vía Graph, filtra keyword token completo y antigüedad
   * <7 días (ventana del private reply), excluye la propia cuenta,
   * deduplica por autor (solo su comentario más reciente), por
   * comment_id ya procesado (claims existentes, p. ej. la prueba del
   * webhook) y por respuesta pública propia ya publicada en el
   * comentario (hasOwnPublicReply: sobrevive reinicios aunque los
   * claims se hayan perdido; si esa lectura falla no se envía), y
   * manda el mismo private reply + respuesta pública del
   * flujo en vivo, del comentario más viejo al más nuevo para no perder
   * ventana. Tope de envíos y ritmo prudente ante rate limits; el link
   * sigue fail-closed tras «Ya te sigo». Openers externos opcionales por
   * author_id: solo en memoria, validados sin URLs, nunca en logs.
   * @returns resumen sin datos personales.
   */
  async function backfill({
    now = Date.now(), maxSends = 100, paceMs = backfillPaceMs,
    maxMedia = 50, openers = {}, skipAuthorIds = [], onProgress = null,
  } = {}) {
    const summary = {
      mediaScanned: 0, commentsScanned: 0, candidates: 0, uniqueAuthors: 0,
      sent: 0, publicReplies: 0, duplicates: 0, authorDuplicates: 0,
      failed: 0, failureCodes: {}, stoppedEarly: false, stoppedReason: null,
      replyCheckErrors: 0, replyCheckErrorCodes: {},
      errors: 0, capReached: false, remaining: 0,
      // Por autor procesado (solo IDs, sin usernames/nombres/textos):
      // {authorId, commentId, status, failureCode?} con status
      // sent|duplicate|failed|skipped_reply_check_failed. Es lo que el
      // agente principal usa para actualizar el registro local tras
      // cada corrida; los no intentados (tope/freno) no aparecen y
      // siguen pendientes en ese registro.
      results: [],
    };
    const skipAuthors = new Set(normalizeSkipAuthorIds(skipAuthorIds));
    if (!config.enabled) { summary.errors++; return summary; }
    const cutoff = now - 7 * 24 * 3600 * 1000;
    const byAuthor = new Map();

    // Media recientes (paginado con cursor, tope duro de media).
    const mediaList = [];
    let after;
    try {
      for (let page = 0; page < 5 && mediaList.length < maxMedia; page++) {
        const params = new URLSearchParams({
          fields: 'id,timestamp,comments_count,caption', limit: '25',
        });
        if (after) params.set('after', after);
        const json = await graph(`/${config.igUserId}/media?${params}`);
        const data = Array.isArray(json?.data) ? json.data : [];
        mediaList.push(...data);
        after = json?.paging?.cursors?.after;
        if (!data.length || !after) break;
      }
    } catch (e) {
      summary.errors++;
      log.warn?.('[instagram-gate] backfill: listar media falló:', e.message);
      return summary;
    }

    for (const media of mediaList.slice(0, maxMedia)) {
      if (!media?.id || media.comments_count === 0) continue;
      summary.mediaScanned++;
      let commentAfter;
      for (let page = 0; page < 10; page++) {
        let json;
        try {
          const params = new URLSearchParams({
            fields: 'id,text,timestamp,username,from', limit: '50',
          });
          if (commentAfter) params.set('after', commentAfter);
          json = await graph(`/${encodeURIComponent(media.id)}/comments?${params}`);
        } catch (e) {
          summary.errors++;
          log.warn?.('[instagram-gate] backfill: comentarios fallaron:', e.message);
          break;
        }
        const comments = Array.isArray(json?.data) ? json.data : [];
        let allOld = comments.length > 0;
        for (const comment of comments) {
          summary.commentsScanned++;
          const ts = Date.parse(comment?.timestamp || '');
          if (!Number.isFinite(ts) || ts <= cutoff) continue;
          allOld = false;
          if (ts > now + 5 * 60 * 1000) continue;
          if (!matchesKeyword(comment.text || '', config.keywords)) continue;
          const authorId = comment.from?.id ? String(comment.from.id) : '';
          const username = comment.from?.username || comment.username || '';
          if (authorId && authorId === String(config.igUserId)) continue;
          if (username && username.toLowerCase() === config.expectedUsername) continue;
          const authorKey = authorId || (username ? 'user:' + username.toLowerCase() : '');
          if (!authorKey) continue;
          summary.candidates++;
          const prev = byAuthor.get(authorKey);
          if (!prev || ts > prev.ts) {
            byAuthor.set(authorKey, {
              ts, authorKey, authorId, username,
              name: comment.from?.name || '',
              commentId: String(comment.id), text: comment.text || '',
              caption: media.caption || '', mediaId: String(media.id),
            });
          }
        }
        commentAfter = json?.paging?.cursors?.after;
        if (!comments.length || !commentAfter || allOld) break;
      }
    }

    const selected = [...byAuthor.values()].sort((a, b) => a.ts - b.ts);
    summary.uniqueAuthors = selected.length;
    summary.authorDuplicates = summary.candidates - selected.length;
    const batch = selected.slice(0, normalizeBackfillMaxSends(maxSends));
    summary.remaining = selected.length - batch.length;
    summary.capReached = summary.remaining > 0;

    let consecutiveFailures = 0;
    let sendAttempts = 0;
    // Freno: 5 fallos seguidos (de private reply o de lectura de
    // replies) = posible límite/problema de Meta; parar y dejar el
    // resto (incluidos los no intentados) en remaining. Un envío OK o
    // un duplicado detectado reinician el conteo.
    const brakeTripped = (i) => {
      if (consecutiveFailures < BACKFILL_CONSECUTIVE_FAILURE_LIMIT
          || i >= batch.length - 1) return false;
      summary.stoppedEarly = true;
      summary.stoppedReason = 'consecutive_failures';
      summary.remaining += batch.length - i - 1;
      summary.capReached = summary.remaining > 0;
      return true;
    };
    // Freno inmediato por rate limit de Meta (4/613/429): parar ahí
    // mismo, sin gastar los 5 fallos del freno general contra el
    // límite. Los no intentados quedan en remaining/pendientes.
    const stopForRateLimit = (i) => {
      summary.stoppedEarly = true;
      summary.stoppedReason = 'rate_limit';
      summary.remaining += batch.length - i - 1;
      summary.capReached = summary.remaining > 0;
    };
    // Progreso parcial para el job asíncrono: foto del resumen tras
    // cada autor procesado (el status lo sirve mientras corre; el
    // resumen final sigue siendo el autoritativo). Best-effort.
    const emitProgress = () => {
      if (!onProgress) return;
      try { onProgress(JSON.parse(JSON.stringify(summary))); } catch { /* best-effort */ }
    };
    for (let i = 0; i < batch.length; i++) {
      const item = batch[i];
      const record = (status, failureCode) => {
        summary.results.push({
          authorId: item.authorId || item.authorKey,
          commentId: item.commentId,
          status,
          ...(failureCode ? { failureCode } : {}),
        });
        emitProgress();
      };
      // Autoridad principal: el registro local de Muse. Si el autor
      // ya fue contestado según ese registro, se salta como duplicate
      // sin consultar replies ni enviar (y sin sembrar claims: el
      // comentario elegido hoy podría no ser el ya contestado; manda
      // el registro, que se inyecta en cada corrida).
      if (skipAuthors.has(item.authorId) || skipAuthors.has(item.authorKey)) {
        summary.duplicates++;
        consecutiveFailures = 0;
        record('duplicate');
        continue;
      }
      // Red secundaria anti-duplicado que sobrevive reinicios: si el comentario ya
      // tiene respuesta pública propia, esa persona ya recibió su DM
      // (la pública solo sale tras el DM en este flujo). Saltar sin
      // enviar y sin consumir ritmo: es solo una lectura secuencial.
      // Si la lectura falla, no enviar a ciegas: podría ser justo una
      // de las ya contestadas y Meta rechazaría el segundo private
      // reply (-1) o, peor, duplicaría. Cuenta como replyCheckErrors
      // (con su código) y suma al freno; queda reintentable en otra
      // tanda porque no se reclama ningún claim.
      let alreadyReplied;
      try {
        alreadyReplied = await hasOwnPublicReply(item.commentId);
      } catch (e) {
        summary.replyCheckErrors++;
        const code = String(e.metaCode ?? e.status ?? e.code ?? 'unknown');
        summary.replyCheckErrorCodes[code] =
          (summary.replyCheckErrorCodes[code] || 0) + 1;
        consecutiveFailures++;
        record('skipped_reply_check_failed', code);
        log.warn?.('[instagram-gate] backfill: leer replies falló, no envío:', e.message);
        // Rate limit también al leer: parar de inmediato, no seguir
        // gastando cuota de la app contra el límite.
        if (isBackfillRateLimitCode(code)) { stopForRateLimit(i); break; }
        if (brakeTripped(i)) break;
        continue;
      }
      if (alreadyReplied) {
        summary.duplicates++;
        consecutiveFailures = 0;
        // Sembrar los claims (best-effort): repara el dedupe perdido
        // para el webhook y para futuras corridas si Supabase responde.
        try {
          await claims.claim(`comment:${item.commentId}:dm`);
          await claims.claim(`comment:${item.commentId}:public`);
        } catch { /* best-effort: el marcador público sigue protegiendo */ }
        record('duplicate');
        continue;
      }
      // Ritmo prudente entre intentos de envío (3 s por defecto): los
      // duplicados detectados por lectura no lo consumen, así la tanda
      // llega rápido a los que faltan sin acelerar los private replies.
      if (sendAttempts > 0 && paceMs > 0) {
        await new Promise((r) => setTimeout(r, paceMs));
      }
      sendAttempts++;
      const opener = sanitizeOpener(
        openers?.[item.authorId] || openers?.[item.authorKey] || '',
      );
      const result = await handleComment(
        {
          id: item.commentId, text: item.text,
          media: { id: item.mediaId || '' },
          from: { id: item.authorId || item.authorKey, username: item.username, name: item.name },
        },
        config.igUserId,
        { caption: item.caption, opener },
      );
      if (result.privateReply === 'sent') { summary.sent++; consecutiveFailures = 0; }
      else if (result.privateReply === 'duplicate') {
        summary.duplicates++; consecutiveFailures = 0;
      } else {
        summary.failed++;
        const code = result.privateReplyErrorCode || 'unknown';
        summary.failureCodes[code] = (summary.failureCodes[code] || 0) + 1;
        consecutiveFailures++;
      }
      if (result.publicReply === 'sent') summary.publicReplies++;
      record(
        result.privateReply === 'sent' ? 'sent'
          : result.privateReply === 'duplicate' ? 'duplicate' : 'failed',
        result.privateReply === 'failed'
          ? (result.privateReplyErrorCode || 'unknown') : undefined,
      );
      // Rate limit (DM o respuesta pública): detener la corrida ahí.
      const rateLimited =
        (result.privateReply === 'failed'
          && isBackfillRateLimitCode(result.privateReplyErrorCode))
        || (result.publicReply === 'failed'
          && isBackfillRateLimitCode(result.publicReplyErrorCode));
      if (rateLimited) { stopForRateLimit(i); break; }
      if (brakeTripped(i)) break;
    }
    emitProgress();
    // Logs sin IDs por persona: el detalle `results` viaja solo en la
    // respuesta JSON al agente principal para su registro local.
    const { results: _results, ...summaryForLog } = summary;
    log.log?.('[instagram-gate] backfill:', JSON.stringify({
      ...summaryForLog, results: summary.results.length,
    }));
    return summary;
  }

  /**
   * Procesa un payload completo de webhook (object=instagram).
   * Nunca lanza: devuelve resumen por evento para logs/tests.
   */
  async function handlePayload(payload) {
    const results = [];
    for (const entry of payload?.entry || []) {
      for (const change of entry?.changes || []) {
        if (change?.field === 'comments') results.push(await handleComment(change.value, entry.id));
        else if (change?.field === 'live_comments') results.push(await handleComment(change.value, entry.id, { live: true }));
      }
      for (const event of entry?.messaging || []) {
        results.push(await handleMessaging(event, entry.id));
      }
    }
    return results;
  }

  return { handlePayload, handleComment, handleMessaging, checkFollows, backfill, hasOwnPublicReply, claims, backfillPaceMs };
}


/**
 * Suscribe la cuenta a los campos de webhook del gate (segundo nivel de
 * suscripción que pide Meta, además del callback en el App Dashboard):
 * comments, live_comments, messages y messaging_postbacks. Se corre una vez tras conectar
 * la cuenta; idempotente del lado de Meta.
 * @param {{config:object,fetchImpl?:Function}} deps
 */
export async function subscribeGateWebhooks({ config, fetchImpl = fetch }) {
  const fields = 'comments,live_comments,messages,messaging_postbacks';
  const r = await fetchImpl(
    `https://${config.apiHost}/${config.apiVersion}/${config.igUserId}/subscribed_apps?subscribed_fields=${fields}`,
    {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + config.accessToken },
      signal: AbortSignal.timeout(10000),
    },
  );
  const json = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(json?.error?.message || 'subscribed_apps HTTP ' + r.status);
  return json;
}

/**
 * Refresca un token long-lived de Instagram Login (dura ~60 días; se puede
 * refrescar si tiene ≥24 h y no expiró). Devuelve el token nuevo para que
 * el fundador lo pegue en Render; NUNCA se registra el token en logs.
 * Solo aplica al setup Instagram Login (graph.instagram.com).
 */
export async function refreshLongLivedToken({ accessToken, fetchImpl = fetch }) {
  const url = 'https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=' +
    encodeURIComponent(accessToken);
  const r = await fetchImpl(url, { signal: AbortSignal.timeout(10000) });
  const json = await r.json().catch(() => ({}));
  if (!r.ok || !json.access_token) throw new Error(json?.error?.message || 'Refresh HTTP ' + r.status);
  return { accessToken: json.access_token, expiresInSeconds: json.expires_in || null };
}


/** Escapa texto para la página del callback (nunca se refleja input crudo). */
function escapeHtml(text) {
  return String(text || '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

/** Página mínima en español para el fundador tras el login de Meta. */
export function callbackPage(title, body) {
  return '<!doctype html><html lang="es"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    `<title>${escapeHtml(title)}</title></head>` +
    '<body style="font-family:system-ui,sans-serif;max-width:34rem;margin:3rem auto;padding:0 1rem;line-height:1.5">' +
    `<h1>${escapeHtml(title)}</h1><p>${escapeHtml(body)}</p></body></html>`;
}

/**
 * Intercambia el código OAuth de Unified Login por el token de usuario del
 * sistema (SUAT). Endpoint oficial de Facebook Login for Business:
 * GET graph.facebook.com/{version}/oauth/access_token con client_id,
 * client_secret, redirect_uri EXACTO y code. La URL lleva el secret: jamás
 * se registra en logs ni se devuelve al navegador.
 */
export async function exchangeOAuthCode({ config, code, fetchImpl = fetch }) {
  const url = new URL(`https://graph.facebook.com/${config.apiVersion}/oauth/access_token`);
  url.search = new URLSearchParams({
    client_id: config.appId,
    client_secret: config.appSecret,
    redirect_uri: config.redirectUri,
    code,
  }).toString();
  const r = await fetchImpl(url.toString(), { signal: AbortSignal.timeout(15000) });
  const json = await r.json().catch(() => ({}));
  if (!r.ok || typeof json.access_token !== 'string' || !json.access_token) {
    throw new Error('Intercambio OAuth rechazado por Meta (HTTP ' + r.status + ')');
  }
  return json.access_token;
}

/**
 * Descubre la cuenta de Instagram compartida con el token SUAT:
 * GET /me/assigned_instagram_accounts?fields=id,username (paginado).
 * Solo se acepta la cuenta esperada (o el IG user ID ya configurado);
 * cualquier otra se rechaza sin guardar nada.
 */
export async function discoverInstagramAccount({ config, token, fetchImpl = fetch }) {
  const accounts = new Map();
  let after;
  for (let page = 0; page < 20; page++) {
    const url = new URL(`https://graph.facebook.com/${config.apiVersion}/me/assigned_instagram_accounts`);
    url.searchParams.set('fields', 'id,username');
    if (after) url.searchParams.set('after', after);
    const r = await fetchImpl(url.toString(), {
      headers: { Authorization: 'Bearer ' + token },
      signal: AbortSignal.timeout(15000),
    });
    const json = await r.json().catch(() => ({}));
    if (!r.ok || !Array.isArray(json.data)) {
      throw new Error('No se pudo leer la cuenta de Instagram (HTTP ' + r.status + ')');
    }
    for (const a of json.data) {
      if (a?.id != null) accounts.set(String(a.id), { id: String(a.id), username: a.username || '' });
    }
    const next = json.paging?.cursors?.after;
    if (!json.data.length || !next || next === after) break;
    after = next;
  }
  const list = [...accounts.values()];
  const byId = config.igUserId && list.find((a) => a.id === String(config.igUserId));
  if (byId) return byId;
  const byName = list.find((a) => a.username.toLowerCase() === config.expectedUsername);
  if (byName) return byName;
  return null;
}

/**
 * Flujo completo del callback OAuth. Nunca expone el token: lo deja en
 * config (motor usable en caliente) y lo persiste sellado vía tokenStore
 * (patrón del repo: seal AES-256-GCM + tabla kelo_accounts en Supabase,
 * adaptado en server.mjs). Sin tokenStore queda solo en memoria y la
 * página avisa que la vía manual de Render sigue disponible.
 * @returns {{status:number,title:string,body:string,username?:string}}
 */
export async function handleOAuthCallback({ config, query = {}, fetchImpl = fetch, tokenStore, log = console }) {
  if (!config.callbackReady) {
    return {
      status: 503,
      title: 'Falta configuración en Render',
      body: 'El motor aún no tiene INSTAGRAM_APP_ID e INSTAGRAM_APP_SECRET en Render Environment. Pégalos ahí (nunca por chat), despliega y vuelve a abrir la URL de inicio de sesión de Meta.',
    };
  }
  if (query.error) {
    return {
      status: 400,
      title: 'Autorización cancelada',
      body: 'Meta no completó la autorización. Vuelve a la URL de inicio de sesión y acepta los permisos de @' + config.expectedUsername + '.',
    };
  }
  const code = typeof query.code === 'string' ? query.code.trim() : '';
  if (!code) {
    return {
      status: 400,
      title: 'Falta el código de Meta',
      body: 'Esta página solo funciona llegando desde el inicio de sesión de Meta. Abre la URL de inicio de sesión generada en el panel de la app.',
    };
  }
  let token;
  let account;
  try {
    token = await exchangeOAuthCode({ config, code, fetchImpl });
    account = await discoverInstagramAccount({ config, token, fetchImpl });
  } catch (e) {
    log.warn?.('[instagram-gate] callback OAuth falló:', e.message);
    return {
      status: 502,
      title: 'Meta rechazó la conexión',
      body: 'No se pudo completar el intercambio con Meta. Revisa que la URL de redirección registrada sea exactamente ' + config.redirectUri + ' y vuelve a intentarlo desde la URL de inicio de sesión.',
    };
  }
  if (!account) {
    return {
      status: 403,
      title: 'Cuenta no reconocida',
      body: 'La autorización no incluyó a @' + config.expectedUsername + ', así que no se guardó nada. Repite el inicio de sesión compartiendo esa cuenta profesional.',
    };
  }
  config.accessToken = token;
  config.igUserId = account.id;
  refreshConfig(config);
  let persisted = false;
  if (tokenStore?.save) {
    try {
      await tokenStore.save({ igUserId: account.id, username: account.username, token });
      persisted = true;
    } catch (e) {
      log.warn?.('[instagram-gate] no se pudo sellar el token:', e.message);
    }
  }
  let subscribed = false;
  try {
    await subscribeGateWebhooks({ config, fetchImpl });
    subscribed = true;
  } catch (e) {
    log.warn?.('[instagram-gate] subscribed_apps falló:', e.message);
  }
  return {
    status: 200,
    username: account.username,
    title: '✅ @' + account.username + ' conectado',
    body: 'Autorización completada. El token quedó ' +
      (persisted ? 'guardado sellado en el servidor (no necesitas pegarlo en ningún sitio). ' : 'activo en memoria; si el servidor reinicia, repite el inicio de sesión o usa la vía manual de Render. ') +
      (subscribed ? 'Webhooks de comentarios y mensajes suscritos. ' : 'Falta suscribir los webhooks en el panel de Meta. ') +
      (config.enabled
        ? 'El motor «Comenta 100» ya está activo: prueba comentando 100 en un reel.'
        : 'Falta en Render: ' + config.missing.join(', ') + '. Al pegarlas y desplegar, el motor queda activo.'),
  };
}


/**
 * Página del backfill para el fundador (formulario con su frase).
 * Con `statusJobId` muestra además el formulario de estado: la corrida
 * es asíncrona, así que tras dispararla el fundador vuelve a escribir
 * su frase para ver si sigue corriendo o el resumen final (la frase
 * nunca va en la URL ni en logs).
 */
export function backfillPage({ title, body, showForm = false, statusJobId = '' }) {
  const form = showForm
    ? '<form method="post" action="/instagram/backfill">' +
      '<label>Tu frase de verificación de Render<br>' +
      '<input type="password" name="verify_token" autocomplete="off" required ' +
      'style="width:100%;padding:.6rem;margin:.4rem 0 1rem"></label>' +
      '<button type="submit" style="padding:.7rem 1.2rem">Contestar a todos los «100» de menos de 7 días</button></form>'
    : '';
  const statusForm = statusJobId
    ? '<form method="post" action="/instagram/backfill/status">' +
      `<input type="hidden" name="jobId" value="${escapeHtml(statusJobId)}">` +
      '<label>Tu frase de verificación de Render<br>' +
      '<input type="password" name="verify_token" autocomplete="off" required ' +
      'style="width:100%;padding:.6rem;margin:.4rem 0 1rem"></label>' +
      '<button type="submit" style="padding:.7rem 1.2rem">Ver estado / resumen</button></form>'
    : '';
  return '<!doctype html><html lang="es"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    `<title>${escapeHtml(title)}</title></head>` +
    '<body style="font-family:system-ui,sans-serif;max-width:34rem;margin:3rem auto;padding:0 1rem;line-height:1.5">' +
    `<h1>${escapeHtml(title)}</h1><p>${escapeHtml(body)}</p>${form}${statusForm}</body></html>`;
}

/** Resumen del backfill en español, sin datos personales. */
export function backfillSummaryText(summary) {
  return `Listo: revisé ${summary.mediaScanned} publicaciones y ${summary.commentsScanned} comentarios. ` +
    `Encontré ${summary.candidates} comentarios «100» de menos de 7 días de ${summary.uniqueAuthors} personas ` +
    `(${summary.authorDuplicates} duplicados de la misma persona omitidos). ` +
    `Envié el DM con botones a ${summary.sent}, respuestas públicas ${summary.publicReplies}, ` +
    `ya contestados antes ${summary.duplicates}, fallos ${summary.failed}` +
    (summary.failed ? ` (códigos: ${Object.entries(summary.failureCodes || {}).map(([c, n]) => `${c}×${n}`).join(', ')})` : '') +
    `, errores de lectura ${summary.errors}` +
    (summary.replyCheckErrors
      ? `, sin enviar por no poder verificar respuestas previas ${summary.replyCheckErrors}` +
        ` (códigos: ${Object.entries(summary.replyCheckErrorCodes || {}).map(([c, n]) => `${c}×${n}`).join(', ')})`
      : '') +
    (summary.stoppedEarly
      ? (summary.stoppedReason === 'rate_limit'
        ? `, y me detuve de inmediato porque Meta marcó límite de la aplicación (rate limit): quedaron ${summary.remaining} sin intentar o por reintentar cuando el límite se levante.`
        : `, y me detuve por seguridad tras ${BACKFILL_CONSECUTIVE_FAILURE_LIMIT} fallos seguidos: quedaron ${summary.remaining} sin intentar o por reintentar.`)
      : summary.capReached ? `, y quedaron ${summary.remaining} por el tope de seguridad: vuelve a dispararlo para seguir.` : '.');
}

/**
 * Monta las rutas del gate en la app Express existente.
 * - GET /instagram/webhook: verificación hub.challenge de Meta.
 * - POST /instagram/webhook: valida firma, responde 200 rápido y procesa
 *   en segundo plano (Meta reintenta si tardamos; el dedupe protege).
 * - GET /instagram/callback: intercambio OAuth Unified Login, sin filtrar token.
 * - GET /instagram/health: {enabled, missing:[nombres]} sin secretos.
 * - GET/POST /instagram/backfill: formulario del fundador (frase de
 *   verificación, tiempo constante) o JSON {token, openers} con token
 *   de un solo uso; rate-limit de intentos, no-store, frase jamás en
 *   logs ni URL, openers solo en memoria. La corrida es ASÍNCRONA:
 *   el POST acepta el job y responde 202 {jobId} al instante (una
 *   corrida tarda minutos y el proxy corta conexiones largas; pasó
 *   el 2026-12-11 y se perdieron los results).
 * - GET /instagram/backfill/status?jobId=...: estado del último job
 *   (running|done|error) con summary+results; sin jobId también
 *   devuelve el último job (folio recuperable si el 202 se cortó);
 *   auth por header
 *   x-kelo-backfill-token (token de un solo uso) o
 *   x-kelo-verify-token (frase del fundador), nunca en la URL.
 *   POST /instagram/backfill/status: misma consulta desde el
 *   formulario del fundador (frase en el body). El job vive solo en
 *   memoria del proceso: si Render reinicia, se pierde y el registro
 *   local + el chequeo de respuestas públicas reconstruyen el estado.
 * Sin env vars: todo responde 503 seguro y el resto del servidor vive.
 * @param {import('express').Express} app
 * @param {{env?:object,fetchImpl?:Function,store?:object,log?:Function}} deps
 */
export function mountInstagramGate(app, { env = process.env, fetchImpl = fetch, store, tokenStore, log = console, resubscribeOnMount = false, backfillTokenHash = (typeof env?.INSTAGRAM_BACKFILL_TOKEN_SHA256 === 'string' && /^[0-9a-f]{64}$/i.test(env.INSTAGRAM_BACKFILL_TOKEN_SHA256.trim()) ? env.INSTAGRAM_BACKFILL_TOKEN_SHA256.trim().toLowerCase() : BACKFILL_ONE_TIME_TOKEN_SHA256), backfillPaceMs = BACKFILL_DEFAULT_PACE_MS } = {}) {
  const config = configFromEnv(env);
  const gateStore = store || createSupabaseGateStore({
    url: env.SUPABASE_URL || '', key: env.SUPABASE_SERVICE_KEY || '', fetchImpl, log,
  });
  const engine = createGateEngine({ config, fetchImpl, store: gateStore, log, backfillPaceMs });

  // Re-suscripción best-effort al arrancar (opt-in desde server.mjs):
  // activa live_comments en la cuenta sin obligar al fundador a
  // re-autorizar por OAuth. Solo se loguea si falla; jamás rompe el
  // arranque. Opt-in para que los tests que montan la app no disparen
  // llamadas extra a Meta.
  const tryResubscribeOnMount = () => {
    if (!resubscribeOnMount || !config.enabled) return;
    Promise.resolve()
      .then(() => subscribeGateWebhooks({ config, fetchImpl }))
      .then(() => log.log?.('[instagram-gate] webhooks re-suscritos al arrancar (comments, live_comments, messages, messaging_postbacks)'))
      .catch((e) => log.warn?.('[instagram-gate] re-suscripción al arrancar falló:', e.message));
  };
  tryResubscribeOnMount();

  // Token sellado de una autorización anterior: completa la config sin
  // que el fundador pegue el token en Render (env siempre manda si existe).
  if (tokenStore?.load && !config.accessToken) {
    Promise.resolve()
      .then(() => tokenStore.load())
      .then((saved) => {
        if (saved?.token && saved?.igUserId && !config.accessToken) {
          config.accessToken = saved.token;
          config.igUserId = String(saved.igUserId);
          refreshConfig(config);
          log.log?.('[instagram-gate] token sellado cargado, motor', config.enabled ? 'activo' : 'inerte');
          tryResubscribeOnMount();
        }
      })
      .catch((e) => log.warn?.('[instagram-gate] carga de token sellado falló:', e.message));
  }

  app.get('/instagram/health', (_q, s) => {
    s.json({
      enabled: config.enabled,
      missing: config.missing,
      callbackReady: config.callbackReady,
      backfillReady: config.enabled,
      simulacionReady: config.enabled,
      redirectUri: config.redirectUri,
      // Códigos por video activos (codigos.mjs): verificación pública
      // de que la tabla nueva está servida tras un despliegue.
      codigos: CODIGOS_POR_VIDEO.map((fila) => fila.codigo),
    });
  });

  app.get('/instagram/callback', async (q, s) => {
    const result = await handleOAuthCallback({ config, query: q.query, fetchImpl, tokenStore, log });
    s.status(result.status)
      .set('Cache-Control', 'no-store')
      .set('Referrer-Policy', 'no-referrer')
      .set('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'")
      .type('html')
      .send(callbackPage(result.title, result.body));
  });

  app.get('/instagram/webhook', (q, s) => {
    if (!config.enabled) return s.sendStatus(503);
    const mode = q.query['hub.mode'];
    const token = q.query['hub.verify_token'];
    const challenge = q.query['hub.challenge'];
    const tokenOk = typeof token === 'string' && token.length === config.verifyToken.length &&
      timingSafeEqual(Buffer.from(token), Buffer.from(config.verifyToken));
    if (mode === 'subscribe' && tokenOk && challenge) {
      return s.status(200).type('text/plain').send(String(challenge));
    }
    return s.sendStatus(403);
  });

  app.post('/instagram/webhook', express.raw({ type: 'application/json', limit: '1mb' }), (q, s) => {
    if (!config.enabled) return s.sendStatus(503);
    if (!verifyMetaSignature(q.body, q.get('x-hub-signature-256'), config.appSecret)) {
      return s.sendStatus(403);
    }
    let payload;
    try { payload = JSON.parse(q.body.toString('utf8')); }
    catch { return s.sendStatus(400); }
    s.sendStatus(200);
    // Segundo plano: la respuesta a Meta no espera las llamadas a la Graph API.
    setImmediate(() => {
      engine.handlePayload(payload).catch((e) => log.warn?.('[instagram-gate] payload falló:', e.message));
    });
  });


  // Backfill manual ASÍNCRONO: una corrida a la vez, intentos
  // limitados. El POST acepta el job y responde 202 con jobId sin
  // esperar los minutos que tarda la corrida (el proxy de Render
  // corta conexiones largas: en la corrida real 2026-12-11
  // 07:38–07:43 ET el POST síncrono se cortó a los 270 s, el servidor
  // terminó igual y los results por persona se perdieron). El job
  // (último solamente) vive en memoria del proceso con su progreso
  // parcial y, al terminar, summary + results completos; se consulta
  // en /instagram/backfill/status autenticado por header. Si Render
  // reinicia a mitad, el job se pierde: el registro local de Muse
  // (autoridad de verdad) + el chequeo de respuestas públicas
  // reconstruyen quién ya fue contestado en la siguiente corrida.
  let backfillJob = null; // {id,status,startedAt,finishedAt,summary,error}
  const backfillAttempts = [];
  const backfillStatusFailures = [];
  const backfillHeaders = (res) => res
    .set('Cache-Control', 'no-store')
    .set('Referrer-Policy', 'no-referrer')
    .set('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'")
    .type('html');
  const pruneAttempts = (list, nowMs) => {
    while (list.length && nowMs - list[0] > 10 * 60 * 1000) list.shift();
  };

  /**
   * Lanza la corrida en segundo plano y devuelve el job. El token de
   * un solo uso se reclama ANTES de aceptar (al disparar): si el job
   * termina con sent>0 queda consumido; si sent:0 con errores/fallos
   * se libera para reintentar (misma regla que la corrida síncrona);
   * si el job explota, también se libera. Consultar el status con el
   * mismo token sigue funcionando tras consumirse: el status solo
   * verifica el hash, no el claim.
   */
  function startBackfillJob({ openers, maxSends, skipAuthorIds, oneTime, claimKey }) {
    const job = {
      id: randomUUID(),
      status: 'running',
      startedAt: new Date().toISOString(),
      finishedAt: null,
      summary: null,
      error: null,
    };
    backfillJob = job;
    (async () => {
      try {
        const summary = await engine.backfill({
          openers, maxSends, skipAuthorIds,
          onProgress: (partial) => { job.summary = partial; },
        });
        job.summary = summary;
        job.status = 'done';
        if (oneTime && summary.sent === 0
            && (summary.errors > 0 || summary.failed > 0 || summary.replyCheckErrors > 0)) {
          await gateStore.release(claimKey); // no consumido si no salió nada
        }
      } catch (e) {
        job.status = 'error';
        job.error = e.message;
        if (oneTime) await gateStore.release(claimKey);
        log.warn?.('[instagram-gate] backfill falló:', e.message);
      } finally {
        job.finishedAt = new Date().toISOString();
      }
    })();
    return job;
  }

  app.get('/instagram/backfill', (_q, s) => {
    if (!config.enabled) {
      return backfillHeaders(s).status(503).send(backfillPage({
        title: 'Motor inerte',
        body: 'Faltan variables en Render: ' + config.missing.join(', ') + '.',
      }));
    }
    return backfillHeaders(s).status(200).send(backfillPage({
      title: 'Contestar los «100» anteriores',
      body: 'Esto busca comentarios «100»/«cien» de menos de 7 días en tus reels y les manda el mismo DM con botones del motor, sin repetir a quien ya recibió respuesta. Escribe tu frase de verificación de Render para dispararlo una vez. La corrida tarda unos minutos: al dispararla verás una página de estado para consultar el resumen cuando termine.',
      showForm: true,
    }));
  });

  app.post('/instagram/backfill',
    express.json({ limit: '256kb' }),
    express.urlencoded({ extended: false, limit: '4kb' }),
    async (q, s) => {
      const wantsJson = q.is('application/json');
      const fail = (status, title, body) => wantsJson
        ? s.status(status).set('Cache-Control', 'no-store').json({ ok: false, error: title })
        : backfillHeaders(s).status(status).send(backfillPage({ title, body, showForm: status === 403 }));
      if (!config.enabled) return fail(503, 'Motor inerte', 'Faltan variables en Render.');
      const nowMs = Date.now();
      pruneAttempts(backfillAttempts, nowMs);
      if (backfillAttempts.length >= 5) {
        return fail(429, 'Demasiados intentos', 'Espera unos minutos y vuelve a intentarlo.');
      }
      backfillAttempts.push(nowMs);
      // Una corrida a la vez: el 409 va ANTES de reclamar el token,
      // para no quemar el token de un solo uso en un disparo rechazado.
      if (backfillJob?.status === 'running') {
        return fail(409, 'Ya está corriendo', 'El backfill ya está en curso; espera a que termine y consulta su estado.');
      }
      const body = q.body || {};
      const oneTime = secretMatchesHash(body.token, backfillTokenHash);
      const founderPhrase = secretsEqual(body.verify_token, config.verifyToken);
      if (!oneTime && !founderPhrase) {
        return fail(403, 'Frase incorrecta', 'No se envió nada. Revisa tu frase de verificación e inténtalo otra vez.');
      }
      const openers = oneTime && body.openers && typeof body.openers === 'object'
        ? body.openers : {};
      // Registro local de ya-contestados: solo vía token de un solo uso
      // (la frase del fundador no inyecta lista; la red de replies
      // protege igual). Validado/topeado en normalizeSkipAuthorIds.
      const skipAuthorIds = oneTime ? normalizeSkipAuthorIds(body.skipAuthorIds) : [];
      const claimKey = 'backfill:one-time:' + String(backfillTokenHash).slice(0, 16);
      if (oneTime && !await gateStore.claim(claimKey)) {
        return fail(403, 'Token ya usado', 'Ese token de un solo uso ya fue consumido. No se envió nada.');
      }
      const job = startBackfillJob({
        openers,
        maxSends: normalizeBackfillMaxSends(body.maxSends),
        skipAuthorIds, oneTime, claimKey,
      });
      if (wantsJson) {
        return s.status(202).set('Cache-Control', 'no-store').json({
          ok: true,
          jobId: job.id,
          status: job.status,
          statusUrl: `/instagram/backfill/status?jobId=${job.id}`,
        });
      }
      return backfillHeaders(s).status(202).send(backfillPage({
        title: '⏳ Backfill en curso',
        body: 'Ya está contestando los «100» de menos de 7 días; tarda unos minutos. ' +
          'Vuelve a escribir tu frase aquí abajo para ver si terminó y leer el resumen. ' +
          'No lo dispares otra vez mientras corre.',
        statusJobId: job.id,
      }));
    });

  /**
   * Estado del último job de backfill. Auth sin secretos en la URL:
   * header x-kelo-backfill-token (token de un solo uso, verificado
   * contra su hash; funciona también ya consumido, es la llave para
   * recuperar los results del job que disparó) o header
   * x-kelo-verify-token (frase del fundador). El POST acepta además
   * {token|verify_token, jobId} en el body (formulario del fundador).
   * Sin jobId devuelve el último job si existe (así no se pierde el
   * folio si la respuesta 202 del POST llega cortada); con jobId,
   * debe ser el del último job y otro id → 404 (solo se guarda el
   * último en memoria); sin ningún job → 404. Fallos de auth
   * limitados por ventana.
   */
  const backfillStatus = (q, s) => {
    const wantsJson = q.method === 'GET' || q.is('application/json');
    const fail = (status, title, body) => wantsJson
      ? s.status(status).set('Cache-Control', 'no-store').json({ ok: false, error: title })
      : backfillHeaders(s).status(status).send(backfillPage({ title, body }));
    if (!config.enabled) return fail(503, 'Motor inerte', 'Faltan variables en Render.');
    const nowMs = Date.now();
    pruneAttempts(backfillStatusFailures, nowMs);
    if (backfillStatusFailures.length >= 20) {
      return fail(429, 'Demasiados intentos', 'Espera unos minutos y vuelve a intentarlo.');
    }
    const body = q.body || {};
    const tokenAuth = secretMatchesHash(
      q.get('x-kelo-backfill-token') || body.token, backfillTokenHash,
    );
    const phraseAuth = secretsEqual(
      q.get('x-kelo-verify-token') || body.verify_token, config.verifyToken,
    );
    if (!tokenAuth && !phraseAuth) {
      backfillStatusFailures.push(nowMs);
      return fail(403, 'Frase incorrecta', 'No se muestra nada. Revisa tu frase de verificación.');
    }
    const jobId = String(q.query?.jobId || body.jobId || '');
    if (!backfillJob || (jobId && jobId !== backfillJob.id)) {
      return fail(404, 'Job no encontrado',
        'Ese job no existe o el servidor se reinició y se perdió. El registro local y las respuestas públicas permiten reconstruir el estado en la siguiente corrida.');
    }
    if (wantsJson) {
      return s.status(200).set('Cache-Control', 'no-store').json({
        ok: true,
        jobId: backfillJob.id,
        status: backfillJob.status,
        startedAt: backfillJob.startedAt,
        finishedAt: backfillJob.finishedAt,
        ...(backfillJob.summary ? { summary: backfillJob.summary } : {}),
        ...(backfillJob.error ? { error: backfillJob.error } : {}),
      });
    }
    if (backfillJob.status === 'running') {
      const partial = backfillJob.summary;
      return backfillHeaders(s).status(200).send(backfillPage({
        title: '⏳ Backfill en curso',
        body: 'Todavía está corriendo.' + (partial
          ? ` Hasta ahora: enviados ${partial.sent}, ya contestados ${partial.duplicates}, fallos ${partial.failed}.`
          : '') + ' Espera un poco y vuelve a consultar con tu frase.',
        statusJobId: backfillJob.id,
      }));
    }
    if (backfillJob.status === 'error') {
      return backfillHeaders(s).status(200).send(backfillPage({
        title: 'Algo falló',
        body: 'El backfill no pudo completarse. Revisa los logs de Render e inténtalo otra vez.',
      }));
    }
    return backfillHeaders(s).status(200).send(backfillPage({
      title: '✅ Backfill terminado',
      body: backfillSummaryText(backfillJob.summary),
    }));
  };
  app.get('/instagram/backfill/status', backfillStatus);
  app.post('/instagram/backfill/status',
    express.json({ limit: '4kb' }),
    express.urlencoded({ extended: false, limit: '4kb' }),
    backfillStatus);

  // Modo prueba humanizado: simula respuestas sin enviar nada real.
  // Protegido con la frase del fundador igual que el backfill; la
  // frase nunca va en la URL ni en logs.
  const simulacionAttempts = [];
  const simulacionPage = (bodyHtml) => '<!doctype html><html lang="es"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>KELO · Modo prueba de mensajes</title></head>' +
    '<body style="font-family:system-ui,sans-serif;max-width:38rem;margin:3rem auto;padding:0 1rem;line-height:1.5">' +
    bodyHtml + '</body></html>';
  app.get('/instagram/simulacion', (_q, s) => {
    if (!config.enabled) {
      return backfillHeaders(s).status(503).send(simulacionPage('<h1>Motor inerte</h1><p>Faltan variables en Render.</p>'));
    }
    return backfillHeaders(s).status(200).send(simulacionPage(
      '<h1>Modo prueba de mensajes KELO</h1>' +
      '<p>Esto genera respuestas de ejemplo sin enviar nada a nadie. Escribe tu frase de verificación de Render para verlas.</p>' +
      '<form method="post" action="/instagram/simulacion">' +
      '<label>Tu frase de verificación de Render<br>' +
      '<input type="password" name="verify_token" autocomplete="off" required style="width:100%;padding:.6rem;margin:.4rem 0 1rem"></label>' +
      '<button type="submit" style="padding:.7rem 1.2rem">Ver ejemplos</button></form>'));
  });
  app.post('/instagram/simulacion',
    express.json({ limit: '4kb' }),
    express.urlencoded({ extended: false, limit: '4kb' }),
    async (q, s) => {
      if (!config.enabled) {
        return backfillHeaders(s).status(503).send(simulacionPage('<h1>Motor inerte</h1><p>Faltan variables en Render.</p>'));
      }
      const nowMs = Date.now();
      pruneAttempts(simulacionAttempts, nowMs);
      if (simulacionAttempts.length >= 5) {
        return backfillHeaders(s).status(429).send(simulacionPage('<h1>Demasiados intentos</h1><p>Espera unos minutos.</p>'));
      }
      simulacionAttempts.push(nowMs);
      if (!secretsEqual(q.body?.verify_token, config.verifyToken)) {
        return backfillHeaders(s).status(403).send(simulacionPage('<h1>Frase incorrecta</h1><p>No se mostró nada.</p>'));
      }
      const { simular } = await import('./mensajes.mjs');
      return backfillHeaders(s).status(200).send(simulacionPage(
        '<h1>Ejemplos de mensajes KELO</h1><pre style="white-space:pre-wrap;font-family:inherit">'
        + escapeHtml(simular()) + '</pre>'));
    });

  return { config, engine };
}
