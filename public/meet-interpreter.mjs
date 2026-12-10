/**
 * KELO Meet × Global Rooms — lógica pura de la interfaz del intérprete.
 *
 * Qué es: el cerebro sin DOM de la integración de KELO Global Rooms dentro de
 * la pantalla de videollamada de KELO Meet. Las páginas de llamada
 * (site/meet.html, public/meet.html, public/meet-mesh.html) importan este
 * módulo y le conectan sus RTCPeerConnection reales; aquí solo viven la
 * máquina de estados de modo, la cola de subtítulos, las insignias, la tarjeta
 * de Assisted English y el protocolo de mensajes del DataChannel.
 *
 * Por qué existe separado: para poder probarlo en Node sin navegador
 * (tests/meet-interpreter.test.mjs) y para que las tres superficies de Meet
 * compartan exactamente las mismas reglas. La copia de public/ debe ser
 * byte-idéntica a la de site/ (Render sirve public/ y Pages sirve site/);
 * el test lo verifica.
 *
 * Reglas que este módulo garantiza:
 * - VOZ NATURAL y VOZ TRADUCIDA son mutuamente excluyentes: el estado solo
 *   puede tener un modo de audio activo, y `micPathLive` deriva de él.
 * - Una insignia de participante SOLO nace de un evento real (mensaje `mode`
 *   o `intervention` recibido por el DataChannel). Sin evento no hay insignia:
 *   nunca se finge el estado de un par.
 * - Los modelos pesados (~178 MB) nunca se descargan al entrar a una llamada:
 *   la descarga solo la dispara la activación explícita del intérprete y el
 *   texto de aviso (`modelDownloadNotice`) es el que se muestra antes.
 */

/** Nombre del DataChannel de intervenciones creado sobre las PCs de Meet. */
export const INTERVENTIONS_CHANNEL = 'kelo-interventions';
/** Espacio de nombres de todos los mensajes de este protocolo. */
export const MESSAGE_NAMESPACE = 'kelo-interventions';
/** Versión del protocolo de mensajes. */
export const MESSAGE_VERSION = 1;
/** Tamaño aproximado de la primera descarga de modelos (Whisper ~65 MB + OPUS-MT ES→EN ~113 MB). */
export const MODEL_DOWNLOAD_MB = 178;
/** Estados reales que puede mostrar el chip del motor. Ningún otro texto es válido. */
export const ENGINE_STATES = Object.freeze([
  'Preparando motor',
  'Descargando modelo',
  'Escuchando',
  'Traduciendo',
  'Generando voz',
  'Transmitiendo',
  'Modo no disponible',
]);
/** Modos de sala expuestos en la interfaz de la llamada. */
export const ROOM_MODES = Object.freeze(['natural', 'english-only', 'universal', 'assisted']);
/** Etiquetas visibles de cada modo de sala. */
export const ROOM_MODE_LABELS = Object.freeze({
  natural: 'Natural',
  'english-only': 'English Only',
  universal: 'Universal',
  assisted: 'Assisted English',
});
/** Clave de localStorage de las frases guardadas para practicar (misma que la página de salas). */
export const PHRASES_KEY = 'kelo-phrases';

/** Texto exacto que se muestra al usuario ANTES de descargar modelos por primera vez. */
export function modelDownloadNotice(mb = MODEL_DOWNLOAD_MB) {
  return `La primera vez, el intérprete descarga sus modelos de voz y traducción (~${mb} MB) a tu dispositivo. ` +
    'Después funcionan sin conexión y sin coste por minuto. ¿Descargar ahora?';
}

/**
 * Resuelve un modo de sala a su comportamiento de audio.
 * - natural:      audio natural siempre; el motor no se usa.
 * - english-only: audio traducido; el destino es siempre inglés.
 * - universal:    audio traducido; el destino lo anuncia cada par (su idioma de escucha).
 * - assisted:     audio natural (inglés del alumno) + botón de intérprete puntual ES→EN.
 */
export function resolveRoomMode(roomMode) {
  switch (roomMode) {
    case 'english-only': return { audioMode: 'translated', target: 'fixed', fixedTarget: 'en', assisted: false };
    case 'universal': return { audioMode: 'translated', target: 'peer', fixedTarget: null, assisted: false };
    case 'assisted': return { audioMode: 'natural', target: 'fixed', fixedTarget: 'en', assisted: true };
    case 'natural':
    default: return { audioMode: 'natural', target: 'none', fixedTarget: null, assisted: false };
  }
}

/**
 * Máquina de estados del modo del usuario local.
 * Invariante de exclusividad: `audioMode` es 'natural' O 'translated', nunca
 * ambos; cuando es 'translated', la ruta del micrófono hacia los pares está
 * cortada (`micPathLive === false`) y el motor procesa la voz en local.
 */
export class ModeStateMachine {
  constructor({ roomMode = 'natural', speakLang = 'es', listenLang = 'en', name = '' } = {}) {
    this.roomMode = ROOM_MODES.includes(roomMode) ? roomMode : 'natural';
    this.audioMode = resolveRoomMode(this.roomMode).audioMode;
    this.speakLang = speakLang;
    this.listenLang = listenLang;
    this.name = name;
  }
  /** Cambia el modo de sala y deriva el modo de audio (única fuente de verdad). */
  setRoomMode(roomMode) {
    if (!ROOM_MODES.includes(roomMode)) throw new Error('Modo de sala no válido: ' + roomMode);
    this.roomMode = roomMode;
    this.audioMode = resolveRoomMode(roomMode).audioMode;
    return this.snapshot();
  }
  /**
   * Botón central: alterna VOZ NATURAL <-> VOZ TRADUCIDA.
   * En modos con comportamiento fijo (assisted/natural) el botón sigue
   * funcionando: pasa a 'translated' con destino inglés si estaba en natural,
   * y vuelve al modo de sala derivado si estaba en traducida.
   */
  toggleAudio() {
    this.audioMode = this.audioMode === 'translated' ? resolveRoomMode(this.roomMode).audioMode : 'translated';
    return this.snapshot();
  }
  /** Fuerza un modo de audio concreto ('natural' | 'translated'). */
  setAudioMode(audioMode) {
    if (audioMode !== 'natural' && audioMode !== 'translated') throw new Error('Modo de audio no válido: ' + audioMode);
    this.audioMode = audioMode;
    return this.snapshot();
  }
  setSpeakLang(lang) { this.speakLang = lang; return this.snapshot(); }
  setListenLang(lang) { this.listenLang = lang; return this.snapshot(); }
  /** ¿La voz original del micrófono viaja a los pares? Solo en modo natural. */
  get micPathLive() { return this.audioMode === 'natural'; }
  /** ¿El botón de intérprete de Assisted English está disponible? */
  get assistedAvailable() { return resolveRoomMode(this.roomMode).assisted; }
  /** ¿Hace falta el motor local (modelos) con la configuración actual? */
  get engineNeeded() { return this.audioMode === 'translated' || this.assistedAvailable; }
  /**
   * Idioma destino de una intervención propia.
   * @param {string|null} peerListenLang idioma de escucha anunciado por el par (Universal).
   */
  targetFor(peerListenLang) {
    const r = resolveRoomMode(this.roomMode);
    if (this.audioMode !== 'translated') return this.speakLang;
    if (r.target === 'fixed') return r.fixedTarget;
    if (r.target === 'peer') return peerListenLang || 'en';
    return this.listenLang;
  }
  snapshot() {
    return {
      roomMode: this.roomMode,
      audioMode: this.audioMode,
      speakLang: this.speakLang,
      listenLang: this.listenLang,
      micPathLive: this.micPathLive,
      assistedAvailable: this.assistedAvailable,
      engineNeeded: this.engineNeeded,
    };
  }
}

/**
 * Cola de subtítulos de la llamada: como máximo un parcial (en curso) y
 * `maxFinal` finales recientes; los finales caducan a los `ttlMs` para que la
 * pantalla no se llene. Todo con marcas de tiempo inyectables para tests.
 */
export class SubtitleQueue {
  constructor({ maxFinal = 3, ttlMs = 12000 } = {}) {
    this.maxFinal = maxFinal;
    this.ttlMs = ttlMs;
    this.partial = null;
    this.finals = [];
  }
  /** Muestra/actualiza el subtítulo parcial de un hablante. */
  setPartial({ speaker, text, at = Date.now() }) {
    this.partial = text ? { speaker, text, at } : null;
    return this.partial;
  }
  /** Cierra un subtítulo final: sustituye al parcial y entra en la cola acotada. */
  addFinal({ id = null, speaker, text, sourceText = null, mode = null, at = Date.now() }) {
    if (!text) return null;
    this.partial = null;
    const entry = { id, speaker, text, sourceText, mode, at };
    this.finals.push(entry);
    while (this.finals.length > this.maxFinal) this.finals.shift();
    return entry;
  }
  /** Descarta finales caducados. */
  prune(now = Date.now()) {
    this.finals = this.finals.filter(f => now - f.at <= this.ttlMs);
    if (this.partial && now - this.partial.at > this.ttlMs) this.partial = null;
    return this.finals.length;
  }
  /** Estado listo para pintar: { partial, finals } ya podado. */
  list(now = Date.now()) {
    this.prune(now);
    return { partial: this.partial, finals: [...this.finals] };
  }
  clear() { this.partial = null; this.finals = []; }
}

/**
 * Insignias VOZ NATURAL / VOZ TRADUCIDA por participante.
 * Solo se alimentan de eventos reales recibidos (mode/intervention); un
 * participante sin eventos devuelve null y la UI no pinta insignia.
 */
export class BadgeStore {
  constructor() { this.modes = new Map(); }
  /** Registra el modo anunciado por un participante ('natural'|'translated'). */
  setMode(id, audioMode) {
    if (id == null) return null;
    if (audioMode !== 'natural' && audioMode !== 'translated') return null;
    this.modes.set(id, audioMode);
    return this.badgeFor(id);
  }
  /** Una intervención recibida también prueba el modo de su autor. */
  fromIntervention(id, msg) {
    if (msg && (msg.mode === 'natural' || msg.mode === 'translated')) return this.setMode(id, msg.mode);
    return this.badgeFor(id);
  }
  /** Texto de insignia o null si el modo de ese participante no se conoce. */
  badgeFor(id) {
    const m = this.modes.get(id);
    if (m === 'natural') return 'VOZ NATURAL';
    if (m === 'translated') return 'VOZ TRADUCIDA';
    return null;
  }
  clear(id) { if (id == null) this.modes.clear(); else this.modes.delete(id); }
}

/**
 * Tarjeta de Assisted English: el alumno pulsa el intérprete, habla en
 * español y la tarjeta acaba mostrando «Tu frase: …» en inglés, lista para
 * guardar y practicarla después. Estados: idle → listening → processing →
 * ready | error.
 */
export class AssistedCard {
  constructor() { this.state = 'idle'; this.sentence = null; this.error = null; this.saved = false; }
  /** Empieza a escuchar (pulsación del botón de intérprete). */
  begin() { this.state = 'listening'; this.error = null; this.saved = false; return this.state; }
  /** La pulsación terminó y el motor está reconociendo/traduciendo. */
  processing() { if (this.state === 'listening') this.state = 'processing'; return this.state; }
  /** Llega la frase traducida: la tarjeta la muestra y habilita guardarla. */
  setSentence({ source, target }) {
    if (!target) return this.fail('El intérprete no devolvió ninguna frase.');
    this.sentence = { source: source || '', target };
    this.state = 'ready';
    this.saved = false;
    return this.sentence;
  }
  fail(message) { this.state = 'error'; this.error = message || 'Modo no disponible'; return this.state; }
  get canSave() { return this.state === 'ready' && !!this.sentence && !this.saved; }
  /** Devuelve la frase en el formato de guardado de la página de salas. */
  save(at = Date.now()) {
    if (!this.canSave) return null;
    this.saved = true;
    return { source: this.sentence.source, target: this.sentence.target, at };
  }
  reset() { this.state = 'idle'; this.sentence = null; this.error = null; this.saved = false; }
}

/** Contador de secuencia de intervenciones (orden y descarte de obsoletas). */
export class SeqCounter {
  constructor() { this.next = 1; }
  issue() { return this.next++; }
}

/** Construye el mensaje `mode` que anuncia el estado real del usuario local. */
export function buildModeMessage(machine, { name = '' } = {}) {
  const s = machine.snapshot();
  return {
    ns: MESSAGE_NAMESPACE, v: MESSAGE_VERSION, kind: 'mode',
    name: name || machine.name || '',
    audioMode: s.audioMode, roomMode: s.roomMode,
    speakLang: s.speakLang, listenLang: s.listenLang,
  };
}

/** Construye el mensaje `intervention` (texto ya reconocido/traducido en el emisor). */
export function buildInterventionMessage({ seq, mode, sourceText, translatedText, sourceLang, targetLang, name = '' }) {
  return {
    ns: MESSAGE_NAMESPACE, v: MESSAGE_VERSION, kind: 'intervention',
    seq, mode, name,
    sourceText: sourceText || '', translatedText: translatedText || '',
    sourceLang: sourceLang || '', targetLang: targetLang || '',
  };
}

/**
 * Codifica un mensaje del protocolo a texto para el DataChannel.
 * Todos los mensajes llevan el espacio de nombres para poder multiplexar el
 * canal con otros usos futuros sin colisiones.
 */
export function encodeMessage(msg) {
  return JSON.stringify({ ns: MESSAGE_NAMESPACE, v: MESSAGE_VERSION, ...msg });
}

/**
 * Decodifica y valida un mensaje recibido. Devuelve null ante cualquier
 * contenido que no sea de este protocolo (JSON roto, otro namespace, versión
 * distinta o tipo desconocido): un mensaje ajeno nunca rompe la llamada.
 */
export function decodeMessage(raw) {
  let msg = raw;
  if (typeof raw === 'string') { try { msg = JSON.parse(raw); } catch { return null; } }
  if (!msg || typeof msg !== 'object') return null;
  if (msg.ns !== MESSAGE_NAMESPACE || msg.v !== MESSAGE_VERSION) return null;
  if (msg.kind === 'mode') {
    if (msg.audioMode !== 'natural' && msg.audioMode !== 'translated') return null;
    return msg;
  }
  if (msg.kind === 'intervention') {
    if (typeof msg.translatedText !== 'string' && typeof msg.sourceText !== 'string') return null;
    return msg;
  }
  return null;
}

/** Lee las frases guardadas para practicar (formato de la página de salas). */
export function loadPhrases(storage) {
  try { return JSON.parse(storage.getItem(PHRASES_KEY) || '[]'); } catch { return []; }
}

/** Guarda una frase para practicarla después; devuelve la lista completa. */
export function savePhrase(phrase, storage) {
  if (!phrase || !phrase.target) return loadPhrases(storage);
  const saved = loadPhrases(storage);
  saved.push({ source: phrase.source || '', target: phrase.target, at: phrase.at || Date.now() });
  try { storage.setItem(PHRASES_KEY, JSON.stringify(saved)); } catch { /* almacenamiento lleno/bloqueado: la frase sigue visible en la tarjeta */ }
  return saved;
}
