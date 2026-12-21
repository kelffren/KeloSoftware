import { bindFightAudio, duckFight, fightAudio, paintDuel } from './duel.mjs';
// KELO Time Rush · PvP cliente (duelo 1 contra 1, sin registro)
// ============================================================================
// GUÍA RÁPIDA
// ----------------------------------------------------------------------------
// Archivo autocontenido: no importa módulos del juego individual, así el modo
// ético y el Dark siguen funcionando igual aunque esto falle. Al cargar:
//   · inyecta el botón «⚔️ Retar a un amigo» tras el botón JUGAR (#start);
//   · si la URL trae ?duel=TOKEN, abre directo la pantalla de aceptación.
//
// El servidor (backend Express en Render) es el árbitro: aquí solo se pinta
// lo que él dice y se le avisa de cada respuesta. Nunca se calculan puntos
// en el navegador. La sincronización es por polling cada 600 ms + la
// respuesta inmediata al contestar (que ya trae la siguiente pregunta).
//
// El reloj de la batalla usa el offset con el servidor (serverNow), así los
// dos teléfonos cuentan lo mismo aunque sus relojes difieran.
// ============================================================================

// Lectura activa al acierto (regla del fundador): la respuesta correcta se
// lee en voz alta en ese instante. reading.mjs resuelve el clip de la KELO
// Audio Library o, si no hay, el idioma correcto para el TTS del dispositivo.
import { resolveReading, loadManifest } from './reading.mjs';
// Experiencia alrededor de la batalla (historial local, series, hitos,
// resiliencia, textos): lógica pura y testeable en exp.mjs.
import * as EXP from './exp.mjs';
// «Pelea viva»: Kelffren 3D y el Retador pelean en pantalla según la
// batalla (director puro + escenario DOM). Solo presentación: si este
// módulo fallara, el PvP seguiría jugándose igual que antes.
import { createBattleDirector, mountBattleStage, warmBattle } from './pvp-kelffren.mjs';
// Combat Interaction Engine: tablero donde cada acierto es un golpe.
// Solo presentación + acciones; el daño lo calcula el servidor.
import { createCombatBoard, mountCombatLab } from './combat.mjs?v=combat9';

import { resolveApiBase } from './api-base.mjs?v=lote1';
const POLL_MS = 600;
const NAME_KEY = 'kelo-pvp-name';
const MUTE_KEY = 'kelo-pvp-muted';
const SETTINGS_KEY = 'kelo-pvp-settings';
const SESSION_KEY = 'kelo-pvp-session';
const RECORDED_KEY = 'kelo-pvp-recorded-fin';
/** Grupo de WhatsApp de la academia (el mismo del flujo de la Biblioteca). */
const ACADEMY_GROUP_URL = 'https://chat.whatsapp.com/INM7pFrjq0G5iOP7OYiIk7';
/** Versión visible en el pie del PvP: soporte sin adivinar qué build corre. */
const EXP_BUILD = 'combat9-2026.12.11 · v2.2-lab-dock';
/**
 * Niveles del rival PROGRAMADO (modo práctica): los perfiles de verdad
 * (precisión/velocidad) viven en el servidor (src/pvp/bot.mjs); aquí solo
 * se pinta la ficha honesta para elegir. Nada de IA de pago: es un
 * jugador virtual programado por KELO, y se dice tal cual.
 */
const BOT_LEVELS = [
  { id: 'tito', emoji: '🐢', name: 'Tito el Tranquilo', desc: 'Acierta ~55% y piensa 2,5–4 s por pregunta. Para calentar y aprender el juego.' },
  { id: 'vecina', emoji: '😤', name: 'La Vecina Competitiva', desc: 'Acierta ~70%, ritmo humano (1,5–3 s) y usa sus poderes. El examen justo.' },
  { id: 'leyenda', emoji: '👑', name: 'KELO-BOT Leyenda', desc: 'Acierta ~85% y responde en 0,9–1,8 s. Para cuando te creas mucho.' },
];
const FUN_CRY_KEY = 'kelo-pvp-cry';
/** Poderes (los valida el servidor): nombre e icono para botones y avisos. */
const POWER_META = {
  escudo: { icon: '🛡️', name: 'ESCUDO', hint: 'Ármalo: tu próximo fallo no romperá tu racha' },
  doble: { icon: '✖️2', name: '×2 SIGUIENTE', hint: 'Ármalo: tu próximo acierto vale doble' },
  cincuenta: { icon: '🎯', name: '50/50', hint: 'Elimina 2 opciones falsas de esta pregunta' },
  lupa: { icon: '🔍', name: 'LUPA', hint: 'La primera letra de la respuesta correcta' },
  segunda: { icon: '⏪', name: 'SEGUNDA OPORTUNIDAD', hint: 'Repite la pregunta que acabas de fallar (50 pts)' },
  comodin: { icon: '🃏', name: 'COMODÍN DE FRASE', hint: 'En escucha: lee la frase en vez de solo oírla' },
};
/** Eventos sorpresa del mazo (simétricos: mismo índice, mismo evento). */
const EVENT_META = {
  oro: { icon: '🪙', label: '¡PREGUNTA DE ORO! Vale ×3', cls: 'gold' },
  relampago: { icon: '⚡', label: '¡RONDA RELÁMPAGO! Acierta en <2 s y vale ×2', cls: 'zap' },
  espejo: { icon: '🪞', label: '¡ESPEJO! Elige la opción INCORRECTA', cls: 'mirror' },
  cadena: { icon: '⛓️', label: '¡CADENA! Aciertos seguidos: +10, +20, +30…', cls: 'chain' },
  gigante: { icon: '🐘', label: '¡PREGUNTA GIGANTE! +100 si aciertas', cls: 'giant' },
  niebla: { icon: '🌫️', label: '¡NIEBLA! Solo audio… y vale ×2', cls: 'fog' },
  choque: { icon: '⚡', label: '⚡ CHOQUE DE PODERES ⚡', cls: 'clash' },
};
/** Gritos de guerra elegibles (más el tuyo escrito, ≤40 letras). */
const CRY_PRESETS = ['¡A por todas!', '¡Sin miedo al éxito!', '¡El inglés es mío!', '¡Hoy no, rival!', '¡Modo bestia!', '¡A comer vocabulario!'];
/** Datos curiosos del inglés para el feed (cada 10 preguntas, sin interrumpir). */
const FUN_FACTS = [
  '«Set» es la palabra con más significados del inglés: ¡más de 400!',
  'El inglés suma una palabra nueva cada 2 horas, más o menos.',
  '«Dreamt» es de las pocas palabras que terminan en «mt».',
  'La frase «The quick brown fox…» usa las 27 letras del alfabeto.',
  '«Bookkeeper» tiene tres pares de letras dobles seguidas.',
  'El 80 % del inglés diario usa solo unas 1.000 palabras. ¡Vas por buen camino!',
  '«Almost» es la palabra más larga con las letras en orden alfabético.',
  'La palabra más usada del inglés es «the». La segunda, «be».',
  '«Uncopyrightable» tiene 15 letras y ninguna se repite.',
  'Shakespeare inventó más de 1.700 palabras que aún usas.',
  '«Goodbye» viene de «God be with ye»: que Dios te acompañe.',
  'En inglés hay más palabras para «borracho» que para casi todo lo demás. 🍻',
];
const MODE_LABELS = ['TRADUCE AL ESPAÑOL', 'TRADUCE AL INGLÉS', 'ESCUCHA Y ELIGE'];
/** Modalidades de sala (nombres oficiales): «Duelo Relámpago» ('battle', 60 s)
   y «Carrera Time Rush» ('race', 45 s). El individual queda «Time Rush». */
const ROOM_MODES = {
  battle: { icon: '⚔️', name: 'Duelo Relámpago', seconds: 60, tagline: 'duelo directo' },
  race: { icon: '🏁', name: 'Carrera Time Rush', seconds: 45, tagline: 'cada uno a su ritmo, mismo examen' },
  combat: { icon: '🥊', name: 'Combate Time Rush', seconds: 75, tagline: 'cada acierto es un golpe: parejas, frases, traducción y KO' },
  coliseo: { icon: '🏟️', name: 'Coliseo RPG', seconds: 75, tagline: 'combate con tu equipo y atributos activos (ventaja máxima +40%: manda tu inglés)' },
};
const roomMode = () => ROOM_MODES[S.view?.mode] ? S.view.mode : 'battle';
/** Multiplicadores y colores de fuego de la carrera (espejo de session.mjs). */
const RACE_MULT = [1, 1.5, 2, 3, 4, 5];
const FIRE_COLORS = ['#FFFFFF', '#FFD46A', '#FF9B36', '#FF5B25', '#FF3859', '#8CCFFF'];

/** Base de la API. Override con lista blanca: ?pvpapi= (Render, keloacademy.com o localhost). */
function apiBase() {
  return resolveApiBase(location.search, 'pvpapi');
}
const API = apiBase();
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

// --- Estado del cliente ------------------------------------------------------
const S = {
  overlay: null,        // elemento raíz del overlay
  roomId: null,
  playerToken: null,
  inviteToken: null,    // solo anfitrión (para compartir el enlace)
  role: null,           // 'host' | 'guest'
  view: null,           // último estado recibido del servidor
  offset: 0,            // serverNow − Date.now()
  pollTimer: null,
  tickTimer: null,
  screen: '',           // pantalla actual (evita repintar de más)
  questionKey: '',      // rematchCount:qIndex de la pregunta pintada
  feedbackUntil: 0,     // mientras dura el feedback no se cambia la pregunta
  lastCount: null,      // último número de la cuenta atrás (para el pitido)
  prevScores: null,     // para detectar «¡vas ganando!»
  resultsKey: '',       // finishedAt ya pintado
  convertDismissed: false,
  modeChoice: 'battle', // modalidad elegida en el formulario del anfitrión
  currentQ: null,       // pregunta pintada (prompt/mode/options) para la lectura al acierto
  war: null,            // «Batalla a muerte»: historial y eventos de la partida en curso
  fun: null,            // «Diversión»: tiempos propios, objetivos, jefe y reacciones de la partida
  funBadge: '',         // mi premio de papel de la última partida (para compartir)
  pose: '',             // pose de derrota elegida en resultados (solo local)
  lastPingMs: null,     // latencia aprox. del último poll (latido de conexión)
  drumsFor: -1,         // rematchCount para el que ya sonaron los tambores del lobby
  muted: localStorage.getItem(MUTE_KEY) === '1',
  busy: false,
  // --- Experiencia (alrededor de la batalla) ---
  settings: loadSettings(), // texto grande / calma / colores seguros / vibración
  failures: 0,          // fallos seguidos del poll (backoff + banner)
  polling: false,       // el bucle de poll está vivo
  feed: [],             // feed textual de eventos (accesibilidad sin sonido)
  errors: [],           // últimos errores, solo en memoria («¿Problemas?»)
  rivalWasPresent: false,
  rivalGoneAt: 0,       // cuándo vimos caer la señal del rival (reloj local)
  waitingSince: 0,      // desde cuándo espera el anfitrión (sugerencia a los 60 s)
  recordedFor: null,    // finishedAt ya guardado en el historial local
  rivalTarget: '',      // rival al que se quiere retar desde «Tus rivales»
  practice: false,      // la sala actual es práctica contra la IA programada
  botLevel: 'vecina',   // nivel elegido del rival programado
  confirmLeaveUntil: 0, // salida en dos toques: el primero avisa, el segundo sale
  audioHintShown: false,
  blinkTimer: null,
  // --- «Pelea viva»: director de batalla y escenario de los dos luchadores ---
  director: null,       // cerebro puro de pvp-kelffren.mjs (por partida)
  stage: null,          // escenario DOM montado en la pantalla actual
  stageKind: '',        // 'lobby' | 'vs' | 'battle' | 'results'
  combatBoard: null,    // tablero de combate montado (modo combat)
  combatSeq: 0,         // último evento de combate ya animado
  combatCapable: null,  // null=sin preguntar · true/false según servidor
};

/** Ajustes de experiencia guardados en el teléfono (con valores por defecto). */
function loadSettings() {
  const base = { bigText: false, calm: false, cb: false, vibrate: true, celeb: 'confetti' };
  try { return { ...base, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}') }; }
  catch { return base; }
}
function saveSettings() {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(S.settings)); } catch { /* sin storage se sigue */ }
}
/** Movimiento reducido efectivo: el del sistema O el toggle «Menos movimiento». */
const calmMode = () => reducedMotion || S.settings.calm;

const $ = (sel, root = S.overlay) => root?.querySelector(sel);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const serverNow = () => Date.now() + S.offset;
const inviteUrl = () => `${location.origin}${location.pathname}?duel=${S.inviteToken}`;
const randomKey = () => [...crypto.getRandomValues(new Uint8Array(18))]
  .map((b) => b.toString(16).padStart(2, '0')).join('');

// --- Sonido propio (WebAudio, sin archivos) y vibración ----------------------
let audioCtx = null;
function beep(freq, dur = 0.12, type = 'sine', gain = 0.16, delay = 0) {
  if (S.muted) return;
  try {
    audioCtx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    // Audio bloqueado por el navegador: aviso ÚNICO con botón para activarlo.
    if (audioCtx.state === 'suspended' && !S.audioHintShown) {
      S.audioHintShown = true;
      const hint = $('[data-audiohint]');
      if (hint) hint.hidden = false;
    }
    const t = audioCtx.currentTime + delay;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g).connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch { /* sin audio no pasa nada: el juego sigue */ }
}
// --- Sonidos KELO: archivos reales de la familia aprobada (orden fundador
// 2026-12-15). Misma fuente que KeloLingo (espejo: si la familia cambia, este
// juego cambia solo). Eventos principales sin oscilador; los atmosféricos
// (tambores/niebla/jefe) quedan en beep hasta el veredicto de oído sobre las
// candidatas generadas con la misma receta.
const SFX_BASE = '../../lingo/assets/sfx/', SFX_V = '?v=2';
const SFX_EXT = (() => { try { return new Audio().canPlayType('audio/ogg; codecs="opus"') ? 'ogg' : 'm4a'; } catch { return 'm4a'; } })();
const sfxBufs = {};
function sfxLoad(name) {
  if (!sfxBufs[name]) {
    const url = ['jab','impacto'].includes(name) ? './sfx/' + name + '.mp3' : SFX_BASE + name + '.' + SFX_EXT + SFX_V;
    sfxBufs[name] = fetch(url)
      .then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then((b) => { audioCtx ??= new (window.AudioContext || window.webkitAudioContext)(); return audioCtx.decodeAudioData(b); })
      .catch(() => null);
  }
  return sfxBufs[name];
}
function sfxFile(name, vol = 0.6) {
  if (S.muted) return;
  try {
    audioCtx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    sfxLoad(name).then((buf) => {
      if (!buf || S.muted) return;
      const src = audioCtx.createBufferSource(), g = audioCtx.createGain();
      src.buffer = buf; g.gain.value = vol;
      src.connect(g).connect(audioCtx.destination); src.start();
    });
  } catch { /* sin audio no pasa nada: el juego sigue */ }
}
// Precarga al primer toque: después cada efecto suena al instante.
addEventListener('pointerdown', () => {
  ['jab','impacto','tap','correct_0','correct_1','correct_2','correct_3','correct_4','wrong','streak','finish','heartLost','unlock','xp']
    .forEach(sfxLoad);
}, { once: true });
const sndCorrect = () => sfxFile('correct_0', 0.8);
const sndWrong = () => sfxFile('wrong', 0.7);
const sndCombo = () => sfxFile('streak', 0.85);
const sndCount = (go) => beep(go ? 1568 : 659, go ? 0.35 : 0.15, 'sine', 0.18);
const sndWin = () => sfxFile('finish', 0.9);
// --- «Batalla a muerte»: guerra sonora (todo WebAudio, sin archivos) --------
// Volumen maestro constante: los gains son los de siempre; lo que cambia es
// el timbre y el pitch, nunca un volumen que asuste ni tape la lección.
function drumHit(delay = 0, gain = 0.22) { beep(110, 0.2, 'sine', gain, delay); beep(58, 0.26, 'sine', gain * 0.9, delay); }
const sndDrums = () => { drumHit(0); drumHit(0.3); };                    // lobby: ambos listos
const sndHit = (combo = 0) => sfxFile('correct_' + Math.min(Math.max(combo || 0, 0), 4), 0.8); // acierto: sube con la racha
const sndThreat = () => beep(150, 0.28, 'sawtooth', 0.05);               // el rival acierta: grave, amenaza
const sndTickWar = () => sfxFile('xp', 0.3);                              // tick de los últimos 10 s
const sndHeart = () => sfxFile('heartLost', 0.45);                        // corazón últimos 5 s
const sndFanfare = () => sfxFile('finish', 0.9);
const sndLose = () => sfxFile('heartLost', 0.7);
const sndClickUi = () => sfxFile('tap', 0.35);
const sndFinalHit = () => { drumHit(0, 0.26); beep(1568, 0.42, 'sine', 0.17, 0.06); }; // el último golpe suena distinto

// --- «Diversión»: sonidos con barrido (glissando) y pack de eventos ---------
/** Barrido de frecuencia (sube o baja): para espejo, niebla y celebraciones. */
function gliss(f1, f2, dur = 0.25, type = 'sine', gain = 0.12, delay = 0) {
  if (S.muted) return;
  try {
    audioCtx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const t = audioCtx.currentTime + delay;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f1, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g).connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch { /* sin audio no pasa nada */ }
}
const sndBell = () => { beep(1568, 0.3, 'sine', 0.14); beep(2093, 0.4, 'sine', 0.12, 0.08); }; // 🪙 campana de oro
const sndHorn = () => { beep(220, 0.13, 'square', 0.1); beep(185, 0.2, 'square', 0.1, 0.13); }; // 📣 bocina de reacción
const sndMirror = () => gliss(880, 220, 0.3, 'sine', 0.11);              // 🪞 espejo: el sonido «al revés»
const sndFog = () => gliss(300, 720, 0.35, 'sine', 0.07);                // 🌫️ niebla que se abre
const sndGiant = () => { drumHit(0, 0.3); beep(65, 0.4, 'sine', 0.2, 0.02); }; // 🐘 pisada gigante
const sndChain = (n = 1) => beep(620 + Math.min(n, 8) * 70, 0.09, 'triangle', 0.11); // ⛓️ eslabón que sube
const sndBossDrums = () => { drumHit(0, 0.2); drumHit(0.16, 0.22); drumHit(0.3, 0.24); drumHit(0.42, 0.28); }; // 👹 redoble del jefe
const sndBossFall = () => [392, 523, 659, 784, 1046].forEach((f, i) => beep(f, 0.2, 'triangle', 0.13, i * 0.09)); // 👹 arpegio juguetón al caer
const sndMilestone = () => sfxFile('unlock', 0.85);                       // 🏁 hito de carrera (10/20/30)

// --- «Batalla a muerte»: efectos visuales ligeros (DOM, sin canvas) --------
function fxPoint(el) {
  const r = el?.getBoundingClientRect();
  return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: innerWidth / 2, y: innerHeight / 3 };
}
/** Explosión de partículas sobre un elemento (acierto; doradas si es crítico). */
function spawnParticles(el, colors = ['#16A34A', '#D97706', '#DB2777'], n = 12) {
  if (calmMode() || !el || !S.overlay) return;
  const { x, y } = fxPoint(el);
  for (let i = 0; i < n; i++) {
    const s = document.createElement('i');
    s.className = 'pvp-particle';
    const ang = Math.random() * Math.PI * 2;
    const d = 40 + Math.random() * 70;
    s.style.cssText = `left:${x}px;top:${y}px;background:${colors[i % colors.length]};--dx:${Math.cos(ang) * d}px;--dy:${Math.sin(ang) * d - 30}px`;
    S.overlay.append(s);
    setTimeout(() => s.remove(), 760);
  }
}
/** Número flotante (daño/puntos) sobre un elemento. */
function floatTextFx(el, text, cls = '') {
  if (!el || !S.overlay) return;
  const { x, y } = fxPoint(el);
  const s = document.createElement('b');
  s.className = `pvp-damage ${cls}`;
  s.textContent = text;
  s.style.cssText = `left:${x}px;top:${y - 16}px`;
  S.overlay.append(s);
  setTimeout(() => s.remove(), 1150);
}
/** Banner de evento de guerra («¡María te superó!», «¡REMONTADA!»…). */
function warEvent(text, cls = '') {
  const el = $('[data-overtake]');
  if (!el) return;
  el.textContent = text;
  el.className = `pvp-overtake show ${cls}`;
  // El toast ocupa la franja superior de la arena: las burbujas de los
  // luchadores se retiran mientras anuncia, para no montarse con él.
  const card = el.closest('.pvp-battlecard');
  card?.classList.add('toast-on');
  clearTimeout(S._warEventT);
  S._warEventT = setTimeout(() => { el.classList.remove('show'); card?.classList.remove('toast-on'); }, 2300);
}
function pulseAvatar(who) {
  const el = $(who === 'rival' ? '[data-rival-avatar]' : '[data-my-avatar]');
  if (!el) return;
  el.classList.remove('pulse'); void el.offsetWidth; el.classList.add('pulse');
}
function celebrateMine() {
  const el = $('[data-my-avatar]');
  if (!el) return;
  el.classList.remove('celebrate'); void el.offsetWidth; el.classList.add('celebrate');
}
function shakeMine() {
  const el = $('[data-my-avatar]');
  if (!el) return;
  el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake');
}
function shakeCard() {
  const el = $('.pvp-card');
  if (!el || calmMode()) return;
  el.classList.remove('hitshake'); void el.offsetWidth; el.classList.add('hitshake');
}
function flashRivalFrame() {
  const el = $('[data-rival-frame]');
  if (!el) return;
  el.classList.remove('missflash'); void el.offsetWidth; el.classList.add('missflash');
}
function flashVignette(cls) {
  const el = $('[data-vignette]');
  if (!el) return;
  el.classList.remove('goodflash'); void el.offsetWidth;
  if (cls === 'good') { el.classList.add('goodflash'); setTimeout(() => el.classList.remove('goodflash'), 700); }
}
/** Lluvia de confeti en resultados (más densa si la victoria fue aplastante). */
function confettiBurst(big) {
  if (calmMode() || !S.overlay) return;
  const n = big ? 42 : 22;
  for (let i = 0; i < n; i++) {
    const s = document.createElement('i');
    s.className = 'pvp-confetti';
    s.style.cssText = `left:${Math.random() * 100}%;background:${['#fbbf24', '#4ade80', '#f472b6', '#60a5fa'][i % 4]};animation-delay:${(Math.random() * 0.4).toFixed(2)}s`;
    S.overlay.append(s);
    setTimeout(() => s.remove(), 3400);
  }
}
/** Estado fresco de guerra para una partida nueva. */
function freshWar() {
  return {
    prevRival: { score: 0, hits: 0, answered: 0, qIndex: 0, fire: 0, energy: 0 },
    prevMyScore: 0,
    history: [],          // [{t, my, rival}] para el «momento decisivo»
    wasLosing: false,
    halfShown: false, closeShown: false,
    firstBlood: false,
    rivalBossShown: false, rivalSupernovaShown: false,
    lastSecond: null,
  };
}
/** Estado fresco de diversión para una partida nueva. */
function freshFun() {
  return {
    myTimes: [],            // [{ms, ok}] tiempos propios (medallas y mejor momento)
    qShownAt: 0,            // cuándo se pintó la pregunta actual (reloj local)
    perfectStreak: 0,       // perfectos seguidos
    bestPerfectStreak: 0,
    goals: { streak3: false, perfect: false, power: false }, // mini-objetivos de la partida
    myAnsweredCount: 0,     // para los hitos sonoros de Carrera (10/20/30)
    lastEventStart: -1,     // último evento anunciado (por su índice inicial)
    lastBossHp: null,       // vida del jefe en el poll anterior
    lastBossHurtAt: 0,      // último daño al jefe (reloj del servidor)
    bossSleepShown: false,  // «el jefe se durmió» ya dicho en este silencio
    bossSeen: false,        // el jefe ya entró en escena en esta partida
    rivalReactionAt: 0,     // última reacción del rival ya mostrada
    rivalPowerAt: 0,        // último poder del rival ya anunciado
    hintFor: null,          // {qIndex, letter} de la LUPA
    revealFor: null,        // {qIndex, text} del COMODÍN
    factAt: -1,             // último índice con dato curioso en el feed
    title: '',              // título de combate en vivo
    powersUsed: {},         // poderes usados por mí (para el título «Muralla»)
    clashSeen: false,       // el CHOQUE ya se anunció en esta partida
    clashDone: false,       // su ganador ya se anunció
    clashFront: 0,          // frente del poll anterior (para la onda de cambio)
  };
}
/**
 * «Pelea viva»: monta (o remonta) el escenario de los dos luchadores 3D en
 * el [data-stage] de la pantalla recién pintada y le pasa el guion inicial.
 * El director se crea UNA vez por partida (en la cuenta atrás) y sobrevive
 * a los cambios de pantalla: las poses no se reinician entre VS y batalla.
 * Todo es presentación: cualquier fallo aquí dentro se traga y el PvP sigue.
 */
function setupStage(kind, script) {
  try {
    const host = $('[data-stage]');
    if (!host) return;
    if (!S.director) S.director = createBattleDirector();
    if (S.stage) { S.stage.destroy(); S.stage = null; }
    S.stageKind = kind;
    S.stage = mountBattleStage(host, {
      kind, still: calmMode(), race: S.view?.mode === 'race',
      rivalName: esc(S.view?.rival?.name ?? 'Rival'), myName: esc(S.view?.you?.name ?? 'Tú'),
      rivalBadge: S.view?.practice ? esc(S.view?.rival?.avatar ?? '🤖') : '',
    });
    warmBattle(); // el pool de batalla se calienta al entrar en la sala, no antes
    if (script) S.stage.play(script);
  } catch { /* la pelea viva es cosmética: nunca rompe la partida */ }
}

/** Ejecuta un guion del director en el escenario actual, si lo hay. */
function stagePlay(script) {
  try { if (script && S.stage) S.stage.play(script); } catch { /* cosmético */ }
}

/** Atajo: guion del director actual (creándolo si la partida ya empezó). */
function directorDo(method, ...args) {
  try {
    if (!S.director) S.director = createBattleDirector();
    const script = S.director[method](...args);
    stagePlay(script);
    return script;
  } catch { return null; }
}

/**
 * Título de combate en vivo, calculado de TUS datos reales de la partida:
 * precisión, velocidad media (tiempos locales), escudos usados por el
 * servidor y remontadas. Cambia cuando cambian los hechos, no por azar.
 */
function computeTitle(view) {
  const F = S.fun;
  if (!F) return '';
  const you = view.you;
  if (S.war?.comebackDone) return '🔄 El Regreso';
  if ((F.powersUsed.escudo ?? 0) > 0) return '🧱 La Muralla';
  if (you.answered >= 5) {
    const hits = F.myTimes.filter((x) => x.ok);
    const acc = you.answered ? you.hits / you.answered : 0;
    if (acc >= 0.9) return '🎯 Francotirador';
    if (hits.length >= 3) {
      const avg = hits.reduce((a, x) => a + x.ms, 0) / hits.length;
      if (avg < 1200) return '⚡ Relámpago';
    }
  }
  if (you.bestCombo >= 8) return '👑 Rey del Combo';
  return '';
}
/** Marco de avatar según hitos locales (exp.mjs): más hitos, mejor marco. */
function frameClass() {
  try {
    const done = EXP.milestonesStatus(EXP.loadHistory(localStorage)).filter((m) => m.done).length;
    return done >= 4 ? 'frame-diamond' : done >= 3 ? 'frame-gold' : done >= 2 ? 'frame-silver' : done >= 1 ? 'frame-bronze' : '';
  } catch { return ''; }
}
/** Tu grito de guerra guardado (viaja al servidor al crear/unirse). */
const savedCry = () => { try { return localStorage.getItem(FUN_CRY_KEY) ?? ''; } catch { return ''; } };
const rememberCry = (cry) => { try { localStorage.setItem(FUN_CRY_KEY, cry.slice(0, 40)); } catch { /* sin storage */ } };
/** Selector de grito de guerra (chips + el tuyo escrito) para formularios. */
function cryPickerHtml() {
  return `<label class="pvp-label" for="pvpCry">Tu grito de guerra (opcional)</label>
    <input class="pvp-input" id="pvpCry" maxlength="40" placeholder="Ej.: ¡Hoy no, rival!"
      value="${esc(savedCry())}">
    <div class="pvp-chips">${CRY_PRESETS.map((c) => `<button type="button" class="pvp-chip" data-act="cry-chip" data-cry="${esc(c)}">${esc(c)}</button>`).join('')}</div>
    <p class="pvp-hint">Tu rival lo verá en la pantalla VS. Corto y con gracia: esto es una academia. 💛</p>`;
}
/** Emoji flotante sobre un avatar (reacciones propias y del rival). */
function floatEmoji(who, emoji) {
  const el = $(who === 'rival' ? '[data-rival-avatar]' : '[data-my-avatar]');
  if (!el || !S.overlay) return;
  const { x, y } = fxPoint(el);
  const s = document.createElement('b');
  s.className = 'pvp-reaction-float';
  s.textContent = emoji;
  s.style.cssText = `left:${x}px;top:${y - 20}px`;
  S.overlay.append(s);
  setTimeout(() => s.remove(), 2100);
}
/** Lluvia de palabras inglesas practicadas (celebración elegible). */
function wordRain(words) {
  if (calmMode() || !S.overlay || !words?.length) return;
  for (let i = 0; i < 18; i++) {
    const s = document.createElement('i');
    s.className = 'pvp-wordrain';
    s.textContent = words[i % words.length];
    s.style.cssText = `left:${Math.random() * 92}%;animation-delay:${(Math.random() * 0.5).toFixed(2)}s`;
    S.overlay.append(s);
    setTimeout(() => s.remove(), 3600);
  }
}

/** Mini-mapa de carrera: dos filas de casillas (tú / rival) que se pintan al avanzar. */
function updateMinimap(view) {
  const box = $('[data-minimap]');
  if (!box) return;
  const total = view.question?.total ?? S.currentQ?.total ?? 40;
  if (box.dataset.total !== String(total)) {
    box.dataset.total = total;
    box.innerHTML = ['me', 'rival'].map((who) =>
      `<div class="pvp-maprow" data-maprow="${who}">${Array.from({ length: total }, () => '<i></i>').join('')}</div>`).join('');
  }
  const paint = (who, idx) => {
    const row = box.querySelector(`[data-maprow="${who}"]`);
    if (!row) return;
    [...row.children].forEach((c, i) => { c.className = i < idx ? 'done' : i === idx ? 'now' : ''; });
  };
  paint('me', view.you.qIndex);
  paint('rival', view.rival?.qIndex ?? 0);
}
/**
 * Serie contra este rival: PERSISTENTE entre sesiones (localStorage, la
 * escribe EXP.recordMatch al terminar cada partida). Si aún no hay serie
 * persistente, se lee la antigua de la sesión («Batalla a muerte») como
 * respaldo para no perder el «vas 2-1 contra María» de hoy.
 */
function sessionRecord(rivalName) {
  const persistent = EXP.seriesFor(localStorage, rivalName);
  if (persistent.w + persistent.l + persistent.d > 0) return persistent;
  try { return { w: 0, l: 0, d: 0, ...JSON.parse(sessionStorage.getItem(`kelo-pvp-record:${rivalName}`) || '{}') }; }
  catch { return { w: 0, l: 0, d: 0 }; }
}

// --- Experiencia: feed de eventos, errores, conexión, título y sesión -------
/** Feed textual de eventos de la partida: subtítulos de lo que suena y pasa. */
function pushFeed(icon, text) {
  S.feed = EXP.pushFeed(S.feed, { icon, text });
  const box = $('[data-feed]');
  if (box) box.innerHTML = S.feed.map((e) => `<li>${esc(e.icon)} ${esc(e.text)}</li>`).join('');
  const live = $('[data-live]');
  if (live) live.textContent = text; // aria-live: lo oye el lector de pantalla
}
/** Registro local de errores (solo memoria): lo muestra «¿Problemas?». */
function logError(e, where = '') {
  S.errors = EXP.pushErrorLog(S.errors, {
    msg: `${where ? `${where}: ` : ''}${e?.message ?? 'Error desconocido'}`,
    code: e?.code ?? e?.status ?? null,
  });
  renderErrorLog();
}
function renderErrorLog() {
  const box = $('[data-errlog]');
  if (!box) return;
  box.innerHTML = S.errors.length
    ? S.errors.map((x) => `<li>${new Date(x.at).toLocaleTimeString()} · ${esc(x.msg)}${x.code != null ? ` <small>[${esc(x.code)}]</small>` : ''}</li>`).join('')
    : '<li>Sin errores recientes. 🎉</li>';
}
/** Punto «en vivo» de la barra superior: verde/ámbar/rojo según la señal. */
function updateConnDot() {
  const el = $('[data-conn]');
  if (!el) return;
  const cls = S.failures > 0 ? 'bad' : S.lastPingMs == null ? '' : S.lastPingMs < 600 ? 'ok' : S.lastPingMs < 2000 ? 'mid' : 'bad';
  el.className = `pvp-livedot ${cls}`;
  el.title = S.failures > 0 ? 'Reconectando…' : S.lastPingMs ? `En vivo · señal ≈${S.lastPingMs} ms` : 'Estado de tu conexión';
}
function showConnBanner(text) { const b = $('[data-connbanner]'); if (b) { b.textContent = text; b.hidden = false; } }
function hideConnBanner() { const b = $('[data-connbanner]'); if (b) b.hidden = true; }
/** Aplica las clases de ajustes (texto grande / calma / colores seguros). */
function applySettings() {
  if (!S.overlay) return;
  S.overlay.classList.toggle('exp-bigtext', S.settings.bigText);
  S.overlay.classList.toggle('exp-calm', S.settings.calm);
  S.overlay.classList.toggle('exp-cb', S.settings.cb);
}

// Título y favicon dinámicos por estado + parpadeo si el rival entra con la
// pestaña en segundo plano (que el anfitrión se entere sin mirar la pantalla).
const BASE_TITLE = document.title;
let faviconLink = null;
function setFavicon(emoji) {
  try {
    faviconLink ??= document.querySelector('link[rel="icon"]');
    if (!faviconLink) { faviconLink = document.createElement('link'); faviconLink.rel = 'icon'; document.head.append(faviconLink); }
    faviconLink.href = `data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>${emoji}</text></svg>`;
  } catch { /* sin favicon no pasa nada */ }
}
function setDocTitle(state) {
  document.title = EXP.titleForState(state);
  setFavicon(state === 'finished' || state === 'abandoned' ? '🏆' : state === 'waiting' ? '⏳' : '⚔️');
}
function blinkTitle() {
  if (!document.hidden || S.blinkTimer) return;
  let on = false;
  S.blinkTimer = setInterval(() => {
    on = !on;
    document.title = on ? '👋 ¡Tu rival entró!' : EXP.titleForState(S.view?.state);
  }, 900);
}
function stopBlink() {
  if (S.blinkTimer) { clearInterval(S.blinkTimer); S.blinkTimer = null; }
}

// Sesión recuperable: si la página se recarga a mitad de duelo, al volver se
// reengancha a la sala (el servidor la guarda en memoria mientras viva).
function saveSession() {
  try {
    if (S.roomId && S.playerToken) {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify({
        roomId: S.roomId, playerToken: S.playerToken, role: S.role,
        inviteToken: S.inviteToken, savedAt: Date.now(),
      }));
    }
  } catch { /* sin storage no hay recuperación: se sigue igual */ }
}
function clearSession() { try { sessionStorage.removeItem(SESSION_KEY); } catch { /* idem */ } }
function loadSession() {
  try { return JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null'); } catch { return null; }
}
/**
 * «Momento decisivo» desde el historial de puntajes del poll: el instante en
 * que el ganador tomó la ventaja y ya no la soltó. Sin datos suficientes,
 * cae a la mejor racha de cada uno (que sí trae el resumen del servidor).
 */
function decisiveText(view, r) {
  const me = S.role === 'host' ? r.host : r.guest;
  const rival = S.role === 'host' ? r.guest : r.host;
  const fallback = `Mejor racha: tú 🔥 ${me.bestCombo} · ${rival.name} 🔥 ${rival.bestCombo}`;
  const h = S.war?.history ?? [];
  if (r.winner === 'draw' || h.length < 2) return fallback;
  const iWon = r.winner === S.role;
  const wd = h.map((p) => (iWon ? p.my - p.rival : p.rival - p.my)); // ventaja del ganador
  let cross = -1;
  for (let i = wd.length - 1; i >= 0; i--) { if (wd[i] <= 0) { cross = i; break; } }
  const idx = cross + 1;
  if (idx >= h.length) return fallback;
  const start = view.startsAt ?? h[0].t;
  const sec = Math.max(0, Math.round((h[idx].t - start) / 1000));
  return iWon
    ? `⚡ Momento decisivo: tomaste la ventaja en el segundo ${sec} y no la soltaste.`
    : `⚡ Momento decisivo: ${rival.name} tomó la ventaja en el segundo ${sec}. Repasa tus errores y ve a por la revancha.`;
}
/** Vibración con su propio interruptor, separado del sonido (accesibilidad). */
const vibrate = (pattern) => { if (!calmMode() && S.settings.vibrate) navigator.vibrate?.(pattern); };

/** Pronuncia el inglés (modo escucha y botón 🔊). Nunca lo tapa el silencio de efectos: es la lección. */
// Voces del navegador: llegan ASÍNCRONAS (getVoices() vacío hasta 'voiceschanged').
// Se precargan y se elige voz en-US explícita; si había algo sonando, se cancela y
// se espera un instante antes de hablar (speak() en el mismo tick que cancel()
// pierde la frase en iOS). Mismo arreglo probado en el motor principal (PR #187).
let pvpVoices = [];
function pvpRefreshVoices() { try { const v = speechSynthesis.getVoices(); if (v.length) pvpVoices = v; } catch { /* sin voces: se sigue jugando */ } }
try { pvpRefreshVoices(); speechSynthesis.addEventListener?.('voiceschanged', pvpRefreshVoices); } catch { /* idem */ }
function speak(text, lang = 'en-US') {
  duckFight();
  try {
    pvpRefreshVoices();
    const say = () => {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang;
      u.rate = 0.95;
      const prefix = lang.slice(0, 2);
      const vs = pvpVoices.filter((x) => new RegExp(`^${prefix}[-_]`, 'i').test(x.lang));
      u.voice = vs.find((x) => /premium|enhanced|natural|samantha|paulina|mónica/i.test(x.name)) || vs[0] || null;
      speechSynthesis.speak(u);
    };
    if (speechSynthesis.speaking || speechSynthesis.pending) { speechSynthesis.cancel(); setTimeout(say, 60); }
    else say();
  } catch { /* algunos navegadores no traen voces: se puede seguir jugando */ }
}

/** Manifiesto de la KELO Audio Library, cargado perezosamente (una sola vez). */
let libraryManifest = null;
let manifestRequested = false;
function ensureManifest() {
  if (manifestRequested) return;
  manifestRequested = true;
  loadManifest().then((m) => { libraryManifest = m; }).catch(() => {});
}

/**
 * Lee en voz alta la respuesta correcta tras un acierto (batalla y carrera).
 * Reconstruye el ítem desde la pregunta pintada + la opción que el servidor
 * confirmó correcta: modo 1 → la correcta es el inglés y el prompt el español;
 * modos 0/2 → al revés. NUNCA bloquea el juego: todo va en try/catch y sin
 * await; si la biblioteca no tiene clip, cae al TTS en el idioma correcto.
 * El silencio de efectos NO la apaga: es la lección, no un efecto.
 */
function readCorrectAloud(correctIndex) {
  try {
    const q = S.currentQ;
    if (!q || !q.options?.length) return;
    const correctText = q.options[correctIndex];
    if (!correctText) return;
    const item = q.mode === 1
      ? { en: correctText, es: q.prompt }
      : { en: q.prompt, es: correctText };
    try{window.KeloArbolBus?.registrarAcierto(item.en,'Time Rush PvP',15)}catch(e){} // 🌳 acierto en batalla +15
    const r = resolveReading(item, q.mode, libraryManifest);
    if (r.url) {
      const clip = new Audio(r.url);
      duckFight();
      clip.play().catch(() => speak(r.text, r.lang === 'en' ? 'en-US' : 'es-US'));
    } else {
      speak(r.text, r.lang === 'en' ? 'en-US' : 'es-US');
    }
  } catch { /* sin voz se sigue jugando */ }
}

// --- Red ---------------------------------------------------------------------
/**
 * Llama a la API. Render (free tier) puede tardar en despertar: timeout
 * amplio, aviso visual a los 2,5 s y UN reintento. Crear/unirse llevan
 * clientKey idempotente, así el reintento jamás duplica la sala.
 */
async function api(path, { method = 'GET', body, token, onWake } = {}) {
  const attempt = async () => {
    const ctrl = new AbortController();
    const killer = setTimeout(() => ctrl.abort(), 65000);
    const wake = setTimeout(() => onWake?.(), 2500);
    try {
      const res = await fetch(API + path, {
        method,
        signal: ctrl.signal,
        headers: {
          ...(body ? { 'Content-Type': 'application/json' } : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const e = new Error(data.error || 'Algo salió mal. Inténtalo de nuevo.');
        e.status = res.status;
        e.code = data.code;
        throw e;
      }
      return data;
    } finally {
      clearTimeout(killer);
      clearTimeout(wake);
    }
  };
  try {
    return await attempt();
  } catch (e) {
    if (e.status) throw e; // error del servidor: no reintentar
    return attempt();      // red caída / servidor despertando: un reintento
  }
}

// --- Overlay y pantallas -----------------------------------------------------
function openOverlay() {
  if (!S.overlay) {
    S.overlay = document.createElement('div');
    S.overlay.className = 'pvp-overlay';
    S.overlay.setAttribute('role', 'dialog');
    S.overlay.setAttribute('aria-modal', 'true');
    S.overlay.setAttribute('aria-label', 'Duelo de inglés KELO Time Rush');
    document.body.append(S.overlay);
    S.overlay.addEventListener('click', onClick);
  }
  S.overlay.hidden = false;
  document.body.style.overflow = 'hidden';
}

function closeOverlay() {
  fightAudio(false, S.muted);
  if (S.berserkerHandle) { S.berserkerHandle.destroy(); S.berserkerHandle = null; }
  stopLoops();
  stopBlink();
  if (S.stage) { S.stage.destroy(); S.stage = null; } // la pelea viva se apaga con el overlay
  document.title = BASE_TITLE;
  clearSession();
  if (S.overlay) S.overlay.hidden = true;
  document.body.style.overflow = '';
  S.screen = '';
  // Limpia ?duel= de la URL para que recargar no reabra un desafío muerto.
  const url = new URL(location.href);
  if (url.searchParams.has('duel')) {
    url.searchParams.delete('duel');
    history.replaceState(null, '', url);
  }
}

/**
 * Marco común del overlay. Con { coliseo:true } (solo la pantalla
 * «Elige tu pelea») la barra superior es la del diseño del fundador
 * —placa K KELO RPG y botones redondos de mármol/oro con iconos
 * generados— y el pie/ayuda viven dentro del modal «Cómo jugar» para
 * que la pantalla quepa sin scroll. Los data-act son los mismos de
 * siempre (settings/mute/close): ningún handler cambia.
 */
function shell(inner, { coliseo = false } = {}) {
  const st = S.settings;
  const tgl = (act, on, label) => `<button type="button" class="pvp-setbtn" data-act="${act}" aria-pressed="${on}">${on ? '✅' : '⬜'} ${label}</button>`;
  const topbar = coliseo
    ? `<div class="col-topbar">
      <span class="col-brand"><img src="./coliseo/placa-k.png" alt="" aria-hidden="true"><b>KELO RPG</b><span class="pvp-livedot" data-conn></span></span>
      <span class="col-topbtns">
        <button type="button" class="col-iconbtn${S.muted ? ' is-muted' : ''}" data-act="mute" aria-label="${S.muted ? 'Activar sonidos' : 'Silenciar sonidos'}" aria-pressed="${S.muted}"><img src="./coliseo/iconos/icono-altavoz.png" alt="" aria-hidden="true"></button>
        <button type="button" class="col-iconbtn" data-act="settings" aria-label="Ajustes de experiencia" aria-expanded="false"><img src="./coliseo/iconos/icono-engranaje.png" alt="" aria-hidden="true"></button>
        <button type="button" class="col-iconbtn" data-act="close" aria-label="Cerrar"><img src="./coliseo/iconos/icono-x.png" alt="" aria-hidden="true"></button>
      </span>
    </div>`
    : `<div class="pvp-topbar">
      <span class="pvp-brand">KELO <b>TIME RUSH</b> · PvP <span class="pvp-livedot" data-conn></span></span>
      <span>
        <button type="button" class="pvp-iconbtn" data-act="settings" aria-label="Ajustes de experiencia">⚙️</button>
        <button type="button" class="pvp-iconbtn" data-act="mute" aria-label="${S.muted ? 'Activar sonidos' : 'Silenciar sonidos'}">${S.muted ? '🔇' : '🔊'}</button>
        <button type="button" class="pvp-iconbtn" data-act="close" aria-label="Cerrar">✕</button>
      </span>
    </div>`;
  return `<div class="pvp-shell${coliseo ? ' pvp-shell-coliseo' : ''}">
    ${topbar}
    <div class="pvp-settings" data-settings hidden>
      <p class="pvp-label">Ajustes (se guardan en tu teléfono)</p>
      ${tgl('set-bigtext', st.bigText, '🔤 Texto grande')}
      ${tgl('set-calm', st.calm, '🧘 Menos movimiento')}
      ${tgl('set-cb', st.cb, '🎨 Colores seguros (daltonismo)')}
      ${tgl('set-vibrate', st.vibrate, '📳 Vibración')}
      <button type="button" class="pvp-setbtn" data-act="set-celeb">🎉 Celebración al ganar: <b>${{ confetti: '🎊 Confeti', words: '🔤 Lluvia de palabras', drums: '🥁 Tambores' }[st.celeb] ?? '🎊 Confeti'}</b> (toca para cambiar)</button>
    </div>
    <p class="pvp-connbanner" data-connbanner hidden></p>
    <p class="pvp-audiohint" data-audiohint hidden>🔇 El navegador bloqueó el sonido. <button type="button" class="pvp-linkbtn" data-act="activate-sound">Activar sonido</button></p>
    <span class="pvp-sr" data-live aria-live="polite"></span>
    ${inner}
    ${coliseo ? '' : `<details class="pvp-help"><summary>¿Problemas?</summary>
      <ul data-errlog><li>Sin errores recientes. 🎉</li></ul>
      <p>Si algo falla, cuéntale al equipo KELO qué hacías y a qué hora: este registro (solo vive en tu teléfono) ayuda a encontrar el fallo.</p>
    </details>
    <p class="pvp-foot">KELO PvP · build ${EXP_BUILD} · Tu historial y tus ajustes viven solo en este teléfono.</p>`}
  </div>`;
}

function show(html, screen, focusSel, opts) {
  openOverlay();
  if (S.berserkerHandle && screen !== 'berserker') {
    S.berserkerHandle.destroy(); S.berserkerHandle = null;
  }
  S.overlay.classList.toggle('in-berserker', screen === 'berserker');
  S.screen = screen;
  delete S.overlay.dataset.edge;
  S.overlay.classList.remove('duel-critical');
  fightAudio(screen === 'battle' || screen === 'berserker', S.muted);
  // La batalla vive en una columna de 100dvh SIN scroll (ver pvp.css,
  // bloque «ARMONIZACIÓN»): el resto de pantallas sigue con scroll normal.
  // La fusión Berserker también es batalla a pantalla completa (orden
  // 09:44 ET: viewport completo, sin scroll, sin verse pegado).
  S.overlay.classList.toggle('in-battle',
    screen === 'battle' || screen === 'berserker');
  // Pantalla Coliseo «Elige tu pelea»: fondo de mármol a pantalla
  // completa y sin el padding del resto de pantallas (pvp.css).
  S.overlay.classList.toggle('in-coliseo', screen === 'host-form');
  S.overlay.innerHTML = shell(html, opts);
  S.overlay.scrollTop = 0;
  applySettings();
  renderErrorLog();
  updateConnDot();
  if (focusSel) $(focusSel)?.focus({ preventScroll: true });
}

function showMessage(title, text, { retry = false, code = null } = {}) {
  stopLoops();
  show(`<div class="pvp-card">
    <p class="pvp-kicker">KELO Time Rush PvP</p>
    <h2 class="pvp-title">${esc(title)}</h2>
    <p class="pvp-lede">${esc(text)}</p>
    ${code ? `<p class="pvp-expiry">Código de soporte: <b>${esc(code)}</b> (díselo al equipo KELO si pides ayuda)</p>` : ''}
    ${retry ? '<button type="button" class="pvp-btn" data-act="challenge">⚔️ Crear un desafío nuevo</button>' : ''}
    <button type="button" class="pvp-btn ${retry ? 'secondary' : ''}" data-act="close">Volver a Time Rush</button>
  </div>`, 'message', '.pvp-btn');
}

const wakeHtml = '<p class="pvp-wake" data-wake hidden>Despertando la arena… el servidor estaba dormido y puede tardar unos segundos ☕<span class="pvp-wakebar"><i></i></span></p>';
const showWake = () => { const w = $('[data-wake]'); if (w) w.hidden = false; };
/** Error claro en español + código interno pequeño entre corchetes (soporte). */
const showError = (msg, code) => {
  const e = $('[data-error]');
  if (e) { e.textContent = code != null && code !== '' ? `${msg} [${code}]` : msg; e.hidden = false; }
};
const savedName = () => localStorage.getItem(NAME_KEY) ?? '';
/** Token del personaje RPG (Coliseo): vive en localStorage, lo crea /rpg/. */
const rpgToken = () => localStorage.getItem('kelo-rpg-token') || undefined;
const rememberName = (name) => { if (name.trim()) localStorage.setItem(NAME_KEY, name.trim()); };

// --- Flujo anfitrión ---------------------------------------------------------
function screenHostForm() {
  // Serie abierta: si un rival frecuente te va ganando, se dice al abrir.
  const topRival = EXP.frequentRivals(localStorage)[0];
  const openSeries = topRival && topRival.l > topRival.w
    ? `<div class="pvp-notice">⚔️ <b>${esc(topRival.name)}</b> te va ganando ${topRival.l}–${topRival.w} en la serie… <button type="button" class="pvp-linkbtn" data-act="rival-notice" data-name="${esc(topRival.name)}">¿Revancha?</button></div>` : '';
  const targetLine = S.rivalTarget
    ? `<div class="pvp-notice">🎯 Vas a retar a <b>${esc(S.rivalTarget)}</b>: crea la sala y compártele el enlace.</div>` : '';
  // Pantalla Coliseo (diseño del fundador, 2026-12-11): hero generado,
  // banda Tú/VS/La Vecina, dos tarjetas de modo y accesos al clásico.
  // Los data-act de siempre: parejas/berserker entran directo; «Retar»
  // y «Modos clásicos» despliegan el formulario clásico de abajo (ids y
  // radios intactos, createRoom lee de ahí); «Cómo jugar» abre el modal
  // con la explicación larga que antes vivía en esta pantalla.
  show(`<div class="col-root">
    <div class="col-hero">
      <img class="col-hero-img" src="./coliseo/hero-coliseo-alto.jpg" alt="Kelffren y La Vecina frente a frente en la arena del Coliseo">
    </div>
    <div class="col-vs" aria-hidden="true">
      <span class="col-vs-band"><span class="col-vs-name">Tú</span><span class="col-vs-name">La Vecina</span></span>
      <span class="col-vs-shield"><img src="./coliseo/escudo-vs.png" alt=""><b>VS</b></span>
    </div>
    <div class="col-titlewrap">
      <h2 class="col-title" tabindex="-1"><img class="col-laurel" src="./coliseo/iconos/icono-laurel.png" alt="" aria-hidden="true">Elige tu pelea<img class="col-laurel col-laurel-r" src="./coliseo/iconos/icono-laurel.png" alt="" aria-hidden="true"></h2>
      <p class="col-subtitle">Cada acierto en inglés es un golpe.</p>
    </div>
    ${openSeries}${targetLine}
    <div class="col-modes" role="group" aria-label="Elige tu modo">
      <button type="button" class="col-card col-card-rush" data-act="parejas" aria-label="TIME RUSH, práctica contra IA, 60 segundos. Une parejas y activa poderes.">
        <img class="col-card-art" src="./coliseo/reloj-alado.png" alt="" aria-hidden="true">
        <span class="col-card-body"><b>TIME RUSH</b>
        <span class="col-card-time">60 s</span>
        <small>Práctica · Une parejas y activa poderes.</small></span>
        <img class="col-card-play" src="./coliseo/iconos/icono-play.png" alt="" aria-hidden="true">
      </button>
      <button type="button" class="col-card col-card-berserk" data-act="berserker" aria-label="BERSERKER, práctica contra IA, 90 segundos. 6 rondas, 6 retos distintos.">
        <img class="col-card-art" src="./coliseo/casco-berserker.png" alt="" aria-hidden="true">
        <span class="col-card-body"><b>BERSERKER</b>
        <span class="col-card-time">90 s</span>
        <small>Práctica · 6 rondas, 6 retos distintos.</small></span>
        <img class="col-card-play" src="./coliseo/iconos/icono-play.png" alt="" aria-hidden="true">
      </button>
    </div>
    <button type="button" class="col-retar" data-act="coliseo-retar" aria-expanded="false" aria-controls="pvpClassic">
      <img src="./coliseo/iconos/icono-personas.png" alt="" aria-hidden="true">
      <span>Retar a un amigo · PvP 1 vs. 1</span><span class="col-retar-chev" aria-hidden="true">›</span>
    </button>
    <div class="col-links">
      <button type="button" class="col-link" data-act="coliseo-clasicos" aria-expanded="false" aria-controls="pvpClassic">Modos clásicos</button>
      <span class="col-links-sep" aria-hidden="true"></span>
      <button type="button" class="col-link" data-act="coliseo-how" aria-haspopup="dialog">Cómo jugar</button>
    </div>
    <p class="col-gratis"><img src="./coliseo/iconos/icono-escudo-check.png" alt="" aria-hidden="true">Gratis · Sin registro · Sin apuestas</p>
    <details class="pvp-how pvp-classic col-classic" id="pvpClassic"><summary>Modos clásicos · duelo con un amigo y más</summary>
    <fieldset class="pvp-modepick">
      <legend class="pvp-label">Modalidad</legend>
      <label class="pvp-modecard">
        <input type="radio" name="pvpMode" value="battle" ${S.modeChoice === 'battle' ? 'checked' : ''}>
        <span class="pvp-modecard-body">
          <b>⚔️ Duelo Relámpago · 60s</b>
          <small>Duelo directo: las mismas preguntas a la vez, punto a punto.</small>
        </span>
      </label>
      <label class="pvp-modecard">
        <input type="radio" name="pvpMode" value="race" ${S.modeChoice === 'race' ? 'checked' : ''}>
        <span class="pvp-modecard-body">
          <b>🏁 Carrera Time Rush · 45s</b>
          <small>Cada uno a su ritmo, mismo examen: un Time Rush completo en paralelo, con fuego, energía y jefe.</small>
        </span>
      </label>
      <label class="pvp-modecard" data-combat-card>
        <input type="radio" name="pvpMode" value="combat" ${S.modeChoice === 'combat' ? 'checked' : ''}>
        <span class="pvp-modecard-body">
          <b>🥊 Combate Time Rush · 75s</b>
          <small>Cada acierto es un golpe: parejas, intruso, dominó, corrección, construcción, audio y Choque de Poderes. Baja la vida rival hasta el KO.</small>
          <small data-combat-note hidden>⏳ El servidor se está actualizando: por ahora jugarás el Duelo Relámpago clásico.</small>
        </span>
      </label>
      <label class="pvp-modecard" data-coliseo-card>
        <input type="radio" name="pvpMode" value="coliseo" ${S.modeChoice === 'coliseo' ? 'checked' : ''}>
        <span class="pvp-modecard-body">
          <b>🏟️ Coliseo RPG · 75s</b>
          <small>El combate de siempre con tu equipamiento, especial y maestría activos. Ventaja máxima +40%: el equipo acompaña, tu inglés decide. <a href="../../rpg/">Ver mi personaje</a></small>
          <small data-coliseo-note hidden>⏳ El Coliseo llega con la actualización del servidor: por ahora jugarás Combate en igualdad.</small>
        </span>
      </label>
    </fieldset>
    <fieldset class="pvp-modepick pvp-botpick">
      <legend class="pvp-label">🤖 Practicar contra la IA</legend>
      <label class="pvp-modecard pvp-botcard">
        <input type="radio" name="pvpBotLevel" value="tito" ${S.botLevel === 'tito' ? 'checked' : ''}>
        <span class="pvp-modecard-body">
          <b>🐢 Tito el Tranquilo</b>
          <small>Acierta ~55% y piensa 2,5–4 s por pregunta. Para calentar y aprender el juego.</small>
        </span>
      </label>
      <label class="pvp-modecard pvp-botcard">
        <input type="radio" name="pvpBotLevel" value="vecina" ${S.botLevel === 'vecina' ? 'checked' : ''}>
        <span class="pvp-modecard-body">
          <b>😤 La Vecina Competitiva</b>
          <small>Acierta ~70%, ritmo humano (1,5–3 s) y usa sus poderes. El examen justo.</small>
        </span>
      </label>
      <label class="pvp-modecard pvp-botcard">
        <input type="radio" name="pvpBotLevel" value="leyenda" ${S.botLevel === 'leyenda' ? 'checked' : ''}>
        <span class="pvp-modecard-body">
          <b>👑 KELO-BOT Leyenda</b>
          <small>Acierta ~85% y responde en 0,9–1,8 s. Para cuando te creas mucho.</small>
        </span>
      </label>
      <p class="pvp-hint">Rival <b>programado por KELO</b>: no es una IA de pago ni un modelo de lenguaje; es un jugador virtual con la precisión y la velocidad de su ficha. Juega al instante, sin esperar a nadie, y la práctica <b>no cuenta</b> para tus series contra humanos. Su único ajuste, declarado: si va perdiendo por más de 300 aprieta un poco (+5%) y si te va aplastando afloja (−5%).</p>
      <button type="button" class="pvp-btn secondary" data-act="practice-create">🤖 Practicar contra la IA (modo elegido arriba)</button>
    </fieldset>
    <label class="pvp-label" for="pvpName">Tu apodo (opcional)</label>
    <input class="pvp-input" id="pvpName" maxlength="24" autocomplete="nickname"
      placeholder="Ej.: Ana" value="${esc(savedName())}">
    <div class="pvp-chips">${EXP.NICK_SUGGESTIONS.map((n) => `<button type="button" class="pvp-chip" data-act="nick-chip" data-name="${esc(n)}">${esc(n)}</button>`).join('')}</div>
    <p class="pvp-hint" data-nickhint></p>
    <p class="pvp-hint">Sé amable: tu rival verá tu apodo. Nada de insultos, esto es una academia. 💛</p>
    ${cryPickerHtml()}
    <button type="button" class="pvp-btn" data-act="create">Crear sala y compartir</button>
    <button type="button" class="pvp-btn secondary" data-act="history">🏅 Mis batallas e historial</button>
    <button type="button" class="pvp-btn secondary" data-act="sound-test">🔊 Probar sonido</button>
    <p class="pvp-hint" data-soundhint></p>
    </details>
    ${wakeHtml}<p class="pvp-error" data-error hidden></p>
    <div class="col-how-backdrop" data-how data-act="coliseo-how-close" hidden>
      <div class="col-how" role="dialog" aria-modal="true" aria-labelledby="colHowTitle">
        <button type="button" class="col-iconbtn col-how-x" data-act="coliseo-how-close" aria-label="Cerrar cómo jugar"><img src="./coliseo/iconos/icono-x.png" alt="" aria-hidden="true"></button>
        <h3 id="colHowTitle">Cómo jugar</h3>
        <p>Contra La Vecina en el ring, a pantalla completa. Responder bien = golpear: 👊 Cobrar o ⚡ Cargar tu Impulso, ventana ⚡ ¡AHORA! y botón 🩸 ×2/×2 por 6 s. Rounds: ♾️ parejas → ❓ preguntando → 👂 escuchando → ✍️ escríbelo → ⚔️ elige tu golpe → 🩸 final.</p>
        <p>🎓 Gratis · sin apuestas · sin registro para tu amigo · solo inglés.</p>
        <h4>¿Cómo funciona?</h4>
        <ul>
          <li>El servidor reparte el <b>mismo mazo</b> a los dos y manda con <b>su reloj</b>: nadie puede hacer trampa.</li>
          <li>Tu amigo entra con el enlace, <b>sin cuenta ni contraseña</b>.</li>
          <li>Si cierras la página en el lobby, el enlace sigue vivo 15 minutos. Si la cierras a mitad de partida, la sala se cierra por abandono tras 45 s sin señal.</li>
        </ul>
        <details class="pvp-help"><summary>¿Problemas?</summary>
          <ul data-errlog><li>Sin errores recientes. 🎉</li></ul>
          <p>Si algo falla, cuéntale al equipo KELO qué hacías y a qué hora: este registro (solo vive en tu teléfono) ayuda a encontrar el fallo.</p>
        </details>
        <p class="pvp-foot">KELO PvP · build ${EXP_BUILD} · Tu historial y tus ajustes viven solo en este teléfono.</p>
        <button type="button" class="col-how-close" data-act="coliseo-how-close">A pelear</button>
      </div>
    </div>
  </div>`, 'host-form', '.col-title', { coliseo: true });
  checkCombatCapability(); // si Render aún no tiene combate, se avisa y se cae al clásico
}

/** ¿El servidor ya sabe combatir? Pages puede publicar antes que Render:
 * sin capacidad, la tarjeta se desactiva y nadie se queda sin jugar. */
async function checkCombatCapability() {
  if (!S.combatCapable || S.combatVersion < 3) { // re-pregunta: Render pudo desplegar V4.1
    try {
      const caps = await api('/pvp-api/capabilities');
      S.combatVersion = caps?.combat ?? 0;
      // v1/v2 siguen jugables con este cliente: sus tableros se pintan
      // igual; la rotación oficial V4.1 llega cuando Render despliegue v3.
      S.combatCapable = S.combatVersion >= 1;
      S.coliseoCapable = caps?.coliseo === true;
    } catch { S.combatCapable = false; }
  }
  const card = $('[data-combat-card]');
  if (!card) return;
  if (S.combatCapable) {
    if (S.combatVersion < 3) {
      const note = card.querySelector('[data-combat-note]');
      if (note) {
        note.textContent = S.combatVersion === 1
          ? '⏳ Servidor en fase 1: juegas el combate clásico de parejas; la rotación oficial (Infinite Pairs, Combo Constructor, Translation Strike) llega con la actualización del servidor.'
          : '⏳ Servidor en fase 2: juegas la rotación anterior; Infinite Pairs, Combo Constructor y Translation Strike llegan con la actualización del servidor.';
        note.hidden = false;
      }
    }
    return;
  }
  const input = card.querySelector('input');
  if (input) { input.disabled = true; if (input.checked) {
    const classic = S.overlay.querySelector('input[name="pvpMode"][value="battle"]');
    if (classic) classic.checked = true;
    S.modeChoice = 'battle';
  } }
  const note = card.querySelector('[data-combat-note]');
  if (note) note.hidden = false;
}

/** Antes de crear: si eligió combate pero el servidor aún no lo tiene,
 * se juega el duelo clásico (nunca un error modo_invalido). */
async function resolveModeChoice() {
  if (S.modeChoice !== 'combat' && S.modeChoice !== 'coliseo') return S.modeChoice;
  await checkCombatCapability();
  if (!S.combatCapable) S.modeChoice = 'battle';
  else if (S.modeChoice === 'coliseo' && !S.coliseoCapable) {
    // Servidor sin RPG todavía: Coliseo cae a Combate en igualdad, declarado.
    const note = $('[data-coliseo-note]'); if (note) note.hidden = false;
    S.modeChoice = 'combat';
  }
  return S.modeChoice;
}

async function createRoom() {
  if (S.busy) return;
  S.busy = true;
  const btn = $('[data-act="create"]');
  if (btn) { btn.disabled = true; btn.textContent = 'Creando tu sala…'; }
  const name = EXP.validateNickname($('#pvpName')?.value ?? '').name; // amable: nunca bloquea
  rememberName(name);
  const cry = ($('#pvpCry')?.value ?? savedCry()).trim().slice(0, 40);
  rememberCry(cry);
  S.modeChoice = ['race', 'combat', 'coliseo'].includes(S.overlay.querySelector('input[name="pvpMode"]:checked')?.value)
    ? S.overlay.querySelector('input[name="pvpMode"]:checked').value : 'battle';
  await resolveModeChoice();
  try {
    const data = await api('/pvp-api/rooms', {
      method: 'POST', body: { name, clientKey: randomKey(), mode: S.modeChoice, cry, rpgToken: rpgToken() }, onWake: showWake,
    });
    S.roomId = data.roomId;
    S.playerToken = data.playerToken;
    S.inviteToken = data.inviteToken;
    S.role = 'host';
    S.practice = false;
    S.rivalWasPresent = false;
    saveSession();
    startLoops();
    await poll();
  } catch (e) {
    logError(e, 'crear sala');
    showError(e.message, e.code ?? e.status);
    if (btn) { btn.disabled = false; btn.textContent = 'Crear sala y compartir'; }
  } finally { S.busy = false; }
}

/**
 * Crea una sala sin pasar por el formulario (revancha pública, retar a un
 * rival frecuente): mismo endpoint, apodo guardado y modo dado. Al terminar
 * el cliente queda en el lobby de la sala nueva, listo para compartir.
 */
async function createRoomQuick(mode) {
  if (mode === 'combat') { S.modeChoice = 'combat'; mode = await resolveModeChoice(); }
  const data = await api('/pvp-api/rooms', {
    method: 'POST', body: { name: savedName(), clientKey: randomKey(), mode, cry: savedCry(), rpgToken: rpgToken() }, onWake: showWake,
  });
  S.roomId = data.roomId;
  S.playerToken = data.playerToken;
  S.inviteToken = data.inviteToken;
  S.role = 'host';
  S.practice = false;
  S.modeChoice = mode;
  S.rivalWasPresent = false;
  saveSession();
  startLoops();
  await poll();
  return data;
}

/**
 * Crea una PRÁCTICA contra la IA programada: sin invitación ni espera.
 * El servidor crea la sala con el bot ya dentro y listo; aquí solo falta
 * que el humano pulse «¡Estoy listo!» en el lobby para que arranque la
 * cuenta atrás. Modo = el elegido en el formulario; nivel = la tarjeta.
 */
async function createPractice() {
  if (S.busy) return;
  S.busy = true;
  const btn = $('[data-act="practice-create"]');
  if (btn) { btn.disabled = true; btn.textContent = 'Despertando a tu rival programado…'; }
  const name = EXP.validateNickname($('#pvpName')?.value ?? '').name; // amable: nunca bloquea
  rememberName(name);
  const cry = ($('#pvpCry')?.value ?? savedCry()).trim().slice(0, 40);
  rememberCry(cry);
  S.modeChoice = ['race', 'combat', 'coliseo'].includes(S.overlay.querySelector('input[name="pvpMode"]:checked')?.value)
    ? S.overlay.querySelector('input[name="pvpMode"]:checked').value : 'battle';
  // Fusión: practicar el Duelo contra la IA ES el Modo Berserker dentro
  // de la pantalla del duelo (un solo juego, no dos paralelos).
  if (S.modeChoice === 'battle') { S.busy = false; screenBerserker(); return; }
  S.botLevel = S.overlay.querySelector('input[name="pvpBotLevel"]:checked')?.value ?? 'vecina';
  await resolveModeChoice();
  try {
    const data = await api('/pvp-api/practice', {
      method: 'POST', body: { name, mode: S.modeChoice, level: S.botLevel, cry, rpgToken: rpgToken() }, onWake: showWake,
    });
    S.roomId = data.roomId;
    S.playerToken = data.playerToken;
    S.inviteToken = null; // no hay enlace que compartir: el rival ya está dentro
    S.role = 'host';
    S.practice = true;
    S.rivalWasPresent = true; // el bot «ya estaba»: sin aviso de «acaba de entrar»
    saveSession();
    startLoops();
    await poll();
  } catch (e) {
    logError(e, 'crear práctica');
    showError(e.message, e.code ?? e.status);
    if (btn) { btn.disabled = false; btn.textContent = '🤖 Practicar contra la IA (modo elegido arriba)'; }
  } finally { S.busy = false; }
}

// --- Flujo invitado ----------------------------------------------------------
async function screenGuestAccept(inviteToken) {
  show(`<div class="pvp-card">
    <p class="pvp-kicker">KELO Time Rush · desafío 1 contra 1</p>
    <h2 class="pvp-title">¡Te han retado!</h2>
    <p class="pvp-lede" data-lede>Comprobando el desafío…</p>
    ${wakeHtml}<p class="pvp-error" data-error hidden></p>
  </div>`, 'guest-loading');
  try {
    const preview = await api(`/pvp-api/invite/${encodeURIComponent(inviteToken)}`, { onWake: showWake });
    const meta = ROOM_MODES[preview.mode] ?? ROOM_MODES.battle;
    if (preview.state !== 'waiting') {
      // El anfitrión no puede empezar sin rival: si la sala no espera, es que
      // otra persona aceptó antes o la sala ya se cerró. Claro y sin culpas.
      showMessage('Este desafío ya tiene rival',
        `${preview.hostName} ya está en la sala con otra persona (o la sala se cerró). Pídele que cree un desafío nuevo para ti: tarda 10 segundos.`,
        { retry: true, code: `sala-${preview.state}` });
      return;
    }
    const minsLeft = Math.max(1, Math.ceil((preview.expiresAt - preview.serverNow) / 60000));
    show(`<div class="pvp-card pvp-invite-card">
      <p class="pvp-kicker">${meta.icon} ${esc(meta.name)} · desafío personal para ti</p>
      <span class="pvp-avatar big" aria-hidden="true">${esc(preview.hostAvatar)}</span>
      <h2 class="pvp-title" style="text-align:center">${esc(preview.hostName)} te desafía</h2>
      <p class="pvp-lede" style="text-align:center">a ${preview.mode === 'race' ? 'una' : 'un'} <b>${esc(meta.name)}</b> de inglés. ¿Aceptas?</p>
      <ul class="pvp-infolist">
        <li>⏱️ Dura <b>${meta.seconds} segundos</b> · ${esc(meta.tagline)}</li>
        <li>🆓 <b>Sin registro</b>, sin descargar nada, sin apuestas: solo inglés</li>
        <li>🔊 Necesitas <b>sonido</b>: sube el volumen, parte del examen es escuchar</li>
        <li>⏳ Este enlace caduca en unos <b>${minsLeft} min</b></li>
      </ul>
      <label class="pvp-label" for="pvpName">Tu apodo (opcional)</label>
      <input class="pvp-input" id="pvpName" maxlength="24" autocomplete="nickname"
        placeholder="Si lo dejas vacío, te inventamos uno" value="${esc(savedName())}">
      <div class="pvp-chips">${EXP.NICK_SUGGESTIONS.map((n) => `<button type="button" class="pvp-chip" data-act="nick-chip" data-name="${esc(n)}">${esc(n)}</button>`).join('')}</div>
      <p class="pvp-hint" data-nickhint></p>
      <p class="pvp-hint">Sé amable: ${esc(preview.hostName)} verá tu apodo. 💛</p>
      ${cryPickerHtml()}
      <button type="button" class="pvp-btn" data-act="accept" data-token="${esc(inviteToken)}">Aceptar desafío</button>
      <button type="button" class="pvp-btn secondary" data-act="sound-test">🔊 Probar sonido antes de entrar</button>
      <p class="pvp-hint" data-soundhint></p>
      ${wakeHtml}<p class="pvp-error" data-error hidden></p>
    </div>`, 'guest-accept', '[data-act="accept"]');
  } catch (e) {
    logError(e, 'abrir invitación');
    if (e.status === 410) {
      // Enlace expirado: amable y con salida clara (pedir otro / crear el tuyo).
      showMessage('Este enlace expiró',
        `${e.message} Pídele a tu amigo que cree un desafío nuevo y te envíe el enlace otra vez: tarda 10 segundos. O crea tú el desafío y rétalo tú a él.`,
        { retry: true, code: e.code ?? 410 });
    } else {
      showMessage('Desafío no disponible', e.message, { retry: true, code: e.code ?? e.status });
    }
  }
}

async function acceptChallenge(inviteToken) {
  if (S.busy) return;
  S.busy = true;
  const btn = $('[data-act="accept"]');
  if (btn) { btn.disabled = true; btn.textContent = 'Entrando a la sala…'; }
  const name = EXP.validateNickname($('#pvpName')?.value ?? '').name; // amable: nunca bloquea
  rememberName(name);
  const cry = ($('#pvpCry')?.value ?? savedCry()).trim().slice(0, 40);
  rememberCry(cry);
  try {
    const data = await api(`/pvp-api/invite/${encodeURIComponent(inviteToken)}/join`, {
      method: 'POST', body: { name, clientKey: randomKey(), cry, rpgToken: rpgToken() }, onWake: showWake,
    });
    S.roomId = data.roomId;
    S.playerToken = data.playerToken;
    S.inviteToken = null;
    S.role = 'guest';
    S.practice = false;
    S.rivalWasPresent = true; // el anfitrión ya estaba: no es «acaba de entrar»
    saveSession();
    startLoops();
    await poll();
  } catch (e) {
    logError(e, 'unirse al desafío');
    if (e.status === 410 || e.status === 409) showMessage('Desafío no disponible', e.message, { retry: true, code: e.code ?? e.status });
    else {
      showError(e.message, e.code ?? e.status);
      if (btn) { btn.disabled = false; btn.textContent = 'Aceptar desafío'; }
    }
  } finally { S.busy = false; }
}

// --- Sala de espera ----------------------------------------------------------
function playerCard(p, fallbackName, fallbackState, isRival = false) {
  if (!p) {
    return `<div class="pvp-player waiting"><span class="pvp-avatar" aria-hidden="true">❓</span>
      <span class="pvp-pname">${esc(fallbackName)}</span>
      <span class="pvp-pstate">${esc(fallbackState)}</span></div>`;
  }
  const state = p.left ? 'Se fue 👋' : p.ready ? '¡Listo! ✅' : p.connected ? 'En la sala' : 'Sin conexión…';
  return `<div class="pvp-player"><span class="pvp-avatar" aria-hidden="true">${esc(p.avatar)}</span>
    <span class="pvp-pname">${esc(p.name)}${p.role === S.role ? ' (tú)' : ''}</span>
    <span class="pvp-pstate${p.ready ? ' ready' : ''}">${state}</span>
    ${isRival ? '<span class="pvp-pstate" data-lastseen></span>' : ''}</div>`;
}

/** Barra de progreso de la sala: creado → rival entró → listos → a luchar. */
function roomStepsHtml(view) {
  const steps = ['Enlace creado', 'Rival en la sala', 'Los dos listos', '¡A luchar!'];
  const active = view.state === 'waiting' ? 1
    : view.you?.ready && view.rival?.ready ? 3
    : 2;
  return `<ol class="pvp-roomsteps">${steps.map((label, i) =>
    `<li class="${i < active ? 'done' : i === active ? 'now' : ''}">${i < active ? '✓ ' : ''}${label}</li>`).join('')}</ol>`;
}

function screenLobby(view) {
  ensureManifest(); // precarga de la biblioteca de audio YA, no a mitad de batalla
  const waitingGuest = view.state === 'waiting';
  const meta = ROOM_MODES[view.mode] ?? ROOM_MODES.battle;
  const shareBlock = waitingGuest && S.role === 'host' ? `
    <button type="button" class="pvp-btn whatsapp" data-act="share-whatsapp">💬 Enviar por WhatsApp</button>
    <div class="pvp-row">
      <button type="button" class="pvp-btn secondary" data-act="share-native">Compartir…</button>
      <button type="button" class="pvp-btn secondary" data-act="share-copy">Copiar enlace</button>
    </div>
    <div class="pvp-linkrow">
      <input class="pvp-input" readonly value="${esc(inviteUrl())}" aria-label="Enlace de invitación" data-link>
    </div>
    <div class="pvp-ringwrap">
      <svg class="pvp-ring" viewBox="0 0 64 64" aria-hidden="true">
        <circle class="bg" cx="32" cy="32" r="26"></circle>
        <circle class="fg" data-ring cx="32" cy="32" r="26"></circle>
      </svg>
      <div>
        <p class="pvp-expiry" style="text-align:left;margin:0">La invitación caduca en <b data-expiry>15:00</b> si nadie la usa.</p>
        <p class="pvp-hint" data-reshare-hint hidden>⏰ Tu rival está tardando… vuelve a compartir el enlace para recordárselo.</p>
      </div>
    </div>
    <button type="button" class="pvp-btn secondary" data-act="preview">👀 Ver cómo lo verá tu amigo</button>
    <div class="pvp-preview" data-preview hidden>
      <p class="pvp-kicker">${meta.icon} ${esc(meta.name)} · desafío personal para ti</p>
      <span class="pvp-avatar" aria-hidden="true">${esc(view.you.avatar)}</span>
      <p class="pvp-pname" style="font-size:19px">${esc(view.you.name)} te desafía</p>
      <p class="pvp-hint">Así llega tu invitación: tu nombre, el modo y «sin registro» bien claro.</p>
    </div>` : '';
  const rivalReady = view.rival?.ready && !view.you.ready;
  const readyBlock = !waitingGuest ? `
    <button type="button" class="pvp-btn ${rivalReady ? 'pvp-ready-pulse' : ''}" data-act="ready" ${view.you.ready ? 'disabled' : ''}>
      ${view.you.ready ? 'Esperando a tu rival…' : rivalReady ? '¡Tu rival ya está listo! Toca: ¡Estoy listo!' : '¡Estoy listo!'}</button>
    <button type="button" class="pvp-btn secondary" data-act="sound-test">🔊 Probar sonido (sube el volumen)</button>
    <p class="pvp-hint" data-soundhint></p>
    <p class="pvp-expiry">${meta.icon} ${esc(meta.name)} · ${meta.seconds} segundos · ${view.mode === 'race' ? 'mismo examen, cada uno a su ritmo' : 'mismas preguntas para los dos'} · gana el conocimiento</p>` : '';

  const rivalRec = view.rival ? sessionRecord(view.rival.name) : null;
  const recLine = rivalRec && (rivalRec.w + rivalRec.l + rivalRec.d) > 0
    ? `<p class="pvp-expiry">🗡️ Contra ${esc(view.rival.name)} vas ${rivalRec.w}–${rivalRec.l}${rivalRec.d ? ` (${rivalRec.d} empates)` : ''} en total (este teléfono).</p>` : '';
  const rivalLeft = view.rival?.left
    ? '<p class="pvp-notice">👋 Tu rival se fue… si vuelve a entrar, el enlace sigue vivo hasta que caduque.</p>' : '';
  show(`<div class="pvp-card">
    <p class="pvp-kicker">${view.practice ? '🤖 PRÁCTICA · ' : ''}${waitingGuest ? 'Sala creada' : '¡Rival en la sala!'} · ${meta.icon} ${esc(meta.name)} ${meta.seconds}s</p>
    <h2 class="pvp-title" style="font-size:30px">${waitingGuest ? 'Esperando a tu amigo…' : view.practice ? 'El rival ya está aquí' : 'Prepárense…'}</h2>
    ${roomStepsHtml(view)}
    ${view.practice ? `<p class="pvp-notice">🤖 <b>${esc(view.rival?.name ?? 'Tu rival programado')}</b> ya está dentro y listo: es un rival <b>programado por KELO</b> (sin IA de pago). Pulsa «¡Estoy listo!» y empieza la cuenta atrás. Esta práctica no cuenta para tus series.</p>` : ''}
    ${recLine}${rivalLeft}
    <div class="pvp-stage" data-stage></div>
    <div class="pvp-versus${view.you.ready && view.rival?.ready ? ' clash' : ''}">
      ${playerCard(S.role === 'host' ? view.you : view.rival, 'Anfitrión', '…', S.role === 'guest')}
      <span class="pvp-vs">VS</span>
      ${playerCard(S.role === 'guest' ? view.you : view.rival, 'Tu amigo', 'Esperando que entre…', S.role === 'host')}
    </div>
    <p class="pvp-fair">⚖️ Mismo mazo para los dos · Reloj del servidor · Sin trampas</p>
    <ol class="pvp-steps3">
      ${view.practice
        ? '<li>🤖 El rival es un programa de KELO: precisión y velocidad según su nivel.</li>'
        : '<li>👋 Tu amigo entra con el enlace, sin registro.</li>'}
      <li>✅ ${view.practice ? 'Tú tocas «¡Estoy listo!» (él ya lo está).' : 'Los dos tocáis «¡Estoy listo!».'}</li>
      <li>${meta.icon} ${meta.seconds} s de ${view.mode === 'race' ? 'carrera' : 'preguntas'}: gana el conocimiento.</li>
    </ol>
    ${shareBlock}${readyBlock}
    <button type="button" class="pvp-btn ghost" data-act="leave">${waitingGuest ? 'Cancelar desafío' : 'Salir de la sala'}</button>
  </div>`, 'lobby');
  setupStage('lobby'); // Kelffren saluda; el Retador espera en guardia
  directorDo('lobby');
}

// --- Cuenta atrás y batalla --------------------------------------------------

function screenCountdown() {
  S.lastCount = null;
  S.director = createBattleDirector(); // partida nueva: director y rachas a cero
  const v = S.view;
  // VS limpio: la arena ya presenta a los dos luchadores con su placa;
  // las tarjetas emoji duplicaban la escena y empujaban la cuenta atrás
  // fuera del viewport embebido. Queda arena → grito → número.
  show(`<div class="pvp-countdown" aria-live="polite">
    <div class="pvp-stage" data-stage></div>
    ${v?.rival?.cry ? `<p class="pvp-cry pvp-cry-center">📣 «${esc(v.rival.cry)}»</p>` : ''}
    <div class="pvp-count-num" data-count>3</div>
    <p class="pvp-lede">${v?.mode === 'race' ? 'Mismo examen, cada uno a su ritmo. ¡Que gane el mejor inglés!' : 'Mismas preguntas para los dos. ¡Que gane el mejor inglés!'}</p>
  </div>`, 'countdown');
  setupStage('vs'); // pantalla VS: los dos luchadores frente a frente
  directorDo('start'); // ambos en fuego: grito de guerra visual
}


function screenBattle(view) {
  ensureManifest(); // la biblioteca de audio se pide una vez, sin bloquear
  S.questionKey = '';
  S.prevScores = null;
  S.war = freshWar(); // historial y eventos de guerra de esta partida
  S.fun = freshFun(); // diversión: tiempos, objetivos, jefe y reacciones
  S.pose = '';
  // Jerarquía limpia (ronda viewport del fundador, 2026-12-10): arena →
  // HP → pregunta → opciones. Todo dato secundario (asaltos, golpes,
  // ritmo, señal, feed, mini-objetivos) sale de la vista principal: el
  // feed queda para lectores de pantalla y las cifras completas viven en
  // la tabla de resultados. Los avisos de guerra son un toast flotante
  // sobre la arena y los poderes tienen su franja propia bajo las opciones.
  show(`<div class="pvp-card pvp-battlecard">
    ${view.practice ? '<p class="pvp-practicebadge">🤖 PRÁCTICA · rival programado</p>' : ''}
    <div class="pvp-vignette" data-vignette aria-hidden="true"></div>
    <div class="pvp-stage" data-stage></div>
    <p class="pvp-overtake" data-overtake aria-live="polite"></p>
    <div class="pvp-hud">
      <div class="pvp-scores">
        <div class="pvp-side me" data-my-frame>
          <div class="pvp-score" data-my-score>0</div>
        </div>
        <div class="pvp-clock" data-clock><b data-time>${Math.round((view.battleMs ?? 60000) / 1000)}</b><small>SEGUNDOS</small></div>
        <div class="pvp-side rival" data-rival-frame>
          <div class="pvp-score" data-rival-score>0</div>
        </div>
      </div>
      <div class="pvp-hp" aria-hidden="true">
        <span class="pvp-hp-num" data-my-hp>❤️ 1000</span>
        <div class="pvp-beam" data-beam>
          <i class="pvp-beam-flow me" data-beam-me></i>
          <i class="pvp-beam-flow rival" data-beam-rival></i>
          <i class="pvp-beam-sparks" aria-hidden="true"><b></b><b></b><b></b><b></b><b></b><b></b></i>
          <i class="pvp-beam-core" data-beam-core>✦</i>
        </div>
        <span class="pvp-hp-num" data-rival-hp>1000 ❤️</span>
      </div>
      <div class="pvp-timebar"><i data-timebar style="width:100%"></i></div>
      <div class="pvp-statusline">
        <span class="pvp-diff" data-diff>⚖️ Empate</span>
        <span class="pvp-combo" data-combo></span>
        <span class="pvp-conn"><span class="pvp-dot" data-rival-dot></span><span data-rival-conn></span></span>
      </div>
      <p class="pvp-ko" data-ko hidden></p>
      <div class="pvp-bossbar" data-bossbar hidden>
        <div class="pvp-bosshead"><span>👹 JEFE FINAL · entre los dos</span><span data-boss-hpnum>600 HP</span></div>
        <div class="pvp-bossbar-track"><i data-boss-hp style="width:100%"></i></div>
        <p class="pvp-bossdmg" data-boss-dmg>Tu daño: 0 · Rival: 0</p>
      </div>
      <div class="pvp-racehud" data-racehud hidden>
        <div class="pvp-qrow">
          <span data-my-q>Pregunta 1</span>
          <span class="pvp-fire" data-fire>×1</span>
          <span data-rival-q>Tu rival va en la pregunta 1</span>
        </div>
        <p class="pvp-energy" data-energy>⚡ SUPERNOVA 0/10</p>
      </div>
      <p class="pvp-sd" data-sd hidden></p>
      <ul class="pvp-feed pvp-sr" data-feed></ul>
      <ul class="pvp-goals" data-goals hidden>
        <li data-goal="streak3">⬜ Acierta 3 seguidas</li>
        <li data-goal="perfect">⬜ Haz un perfecto (&lt;1,4 s)</li>
        <li data-goal="power">⬜ Usa un poder</li>
      </ul>
    </div>
    <div data-question><div class="pvp-skel" aria-hidden="true"><i class="a"></i><i class="b"></i><i class="c"></i><i class="c"></i></div></div>
    <div data-combat-board hidden></div>
    <div class="pvp-powers" data-powers></div>
    <p class="pvp-feedback" data-feedback role="status" aria-live="polite"></p>
    <div class="pvp-battlefoot">
      <div class="pvp-reactions" role="group" aria-label="Reacciones rápidas">
        ${['😤', '🔥', '👏', '😅'].map((e) => `<button type="button" class="pvp-react" data-act="react" data-emoji="${e}" aria-label="Reaccionar ${e}">${e}</button>`).join('')}
      </div>
      <button type="button" class="duel-mute" data-act="mute" aria-label="${S.muted ? 'Activar sonidos' : 'Silenciar sonidos'}">${S.muted ? '🔇' : '🔊'}</button>
      <button type="button" class="pvp-btn ghost" data-act="leave" aria-label="Abandonar partida">Salir</button>
    </div>
  </div>`, 'battle');
  S.feed = [];
  pushFeed('⚔️', '¡Que comience la batalla!');
  setupStage('battle'); // el ring: Kelffren y el Retador, en guardia
  directorDo('start');
  S.combatSeq = 0;
  S.combatBoard = null;
  updateHud(view);
  if (view.mode === 'combat' || view.mode === 'coliseo') renderCombat(view);
}

/**
 * COMBATE: monta (una vez) el tablero y lo alimenta con la vista del
 * servidor. Cada acción viaja al servidor, que valida y devuelve daño,
 * eventos y el tablero nuevo; los personajes reaccionan a los eventos,
 * sin acoplarse a cada ejercicio. La lectura activa se conserva: al
 * acertar se lee la pareja/frase correcta en voz alta.
 */
function renderCombat(view) {
  const host = $('[data-combat-board]');
  if (!host || !view.combat) return;
  host.hidden = false;
  const q = $('[data-question]'); if (q) q.hidden = true;
  if (!S.combatBoard) {
    S.combatBoard = createCombatBoard(host, {
      // Audio con token opaco: el servidor resuelve la ruta real.
      resolveAudio: (token) => `${API}/pvp-api/combat-audio/${token}`,
      onAction: async (action) => {
        const r = await api(`/pvp-api/rooms/${S.roomId}/combat-action`, {
          method: 'POST', token: S.playerToken, body: action,
        });
        if (!r.deduplicated && r.correctText) {
          const english = r.correctText.split('=')[0].trim();
          if (r.correct) window.KeloArbolBus?.registrarAcierto(english, 'Time Rush PvP', 15);
          else window.KeloArbolBus?.registrarFallo(english, 'Time Rush PvP');
        }
        if (r.view && S.view) { S.view.combat = r.view; updateHud(S.view); }
        if (r.state && r.state !== 'playing') poll();
        return { ...r, view: r.view };
      },
      onEvent: (ev) => { S.combatSeq = Math.max(S.combatSeq, ev.seq); combatEventFx(ev, ev.role === S.role); },
      onCorrectText: (text) => {
        const en = String(text).split('=')[0].trim();
        if (en) speak(en, 'en-US');
      },
    });
  }
  // Eventos del rival (y propios ya vistos) desde el poll: golpe recibido,
  // combo rival y KO se ven en los personajes y en el HUD.
  for (const ev of view.combat.events ?? []) {
    if (ev.seq > S.combatSeq) {
      S.combatSeq = ev.seq;
      combatEventFx(ev, ev.role === S.role);
    }
  }
  S.combatBoard.render(view.combat);
}

/** Traduce un evento de combate a reacción de personajes + sonido. */
function combatEventFx(ev, mine) {
  try {
    if (ev.type === 'COMBAT_HIT' || ev.type === 'COMBAT_CRITICAL' || ev.type === 'COMBAT_FINISHER') {
      const heavy = ev.type !== 'COMBAT_HIT' || ev.damage >= 55;
      sfxFile(heavy ? 'impacto' : 'jab', heavy ? .85 : .62);
      if (mine) { directorDo('myCorrect', { combo: ev.combo, points: ev.damage }); sndHit(ev.combo); pulseAvatar('rival'); }
      else { directorDo('rivalCorrect', { points: ev.damage }); sndThreat(); shakeMine(); flashVignette('hit'); }
      if (ev.impactType === 'clash') warEvent(mine ? '⚡ ¡CHOQUE GANADO! Bonus de daño' : '⚡ El rival ganó el Choque', mine ? 'good' : 'warn');
      else if (ev.type === 'COMBAT_FINISHER') warEvent(mine ? '💥 ¡REMATE!' : '💥 ¡Te remataron el bloque!', mine ? 'good' : 'warn');
      if (ev.type === 'COMBAT_CRITICAL') warEvent(mine ? '⚡ ¡GOLPE CRÍTICO!' : '⚡ ¡Crítico en contra!', mine ? 'good' : 'warn');
    } else if (ev.type === 'COMBAT_MISS') {
      if (mine) { directorDo('myWrong'); sndWrong(); } else directorDo('rivalWrong');
    } else if (ev.type === 'COMBAT_COUNTER') {
      if (ev.impactType === 'counter-window') {
        warEvent(ev.role === S.role ? '↩️ ¡Guardia abierta! Tu próximo golpe pega más' : '↩️ ¡Fallaste: guardia abierta!', ev.role === S.role ? 'good' : 'warn');
      } else {
        warEvent(ev.role === S.role ? '↩️ ¡Contraataque a tu favor!' : '↩️ ¡Te contraatacaron!', ev.role === S.role ? 'good' : 'warn');
        if (ev.role === S.role) { directorDo('myCorrect', { combo: ev.combo, points: ev.damage }); pulseAvatar('rival'); }
      }
    } else if (ev.type === 'COMBAT_KO') {
      warEvent('💥 ¡K.O.!', ev.winner === S.role ? 'good' : 'warn');
      sndFinalHit();
    }
  } catch { /* cosmético: el combate sigue */ }
}


function updateHud(view) {
  const my = view.you.score;
  const rival = view.rival?.score ?? 0;
  const total = Math.max(my + rival, 1);
  const set = (sel, fn) => { const el = $(sel); if (el) fn(el); };
  set('[data-my-score]', (el) => { el.textContent = my; });
  set('[data-rival-score]', (el) => { el.textContent = rival; });
  set('[data-my-bar]', (el) => { el.style.width = `${Math.max(4, (my / total) * 100)}%`; });
  set('[data-rival-bar]', (el) => { el.style.width = `${Math.max(4, (rival / total) * 100)}%`; });
  set('[data-combo]', (el) => {
    el.textContent = view.you.combo >= 2 ? `🔥 Combo ×${view.you.combo}` : '';
    el.classList.toggle('ablaze', view.you.combo >= 3); // llamas al combo ≥3
  });
  set('[data-hits]', (el) => { el.textContent = `✅ ${view.you.hits} aciertos`; });
  // Carrera: pregunta de cada uno, barras de progreso, fuego y energía.
  const raceHud = $('[data-racehud]');
  if (raceHud) {
    const isRace = view.mode === 'race';
    raceHud.hidden = !isRace;
    if (isRace) {
      const total = S.currentQ?.total ?? view.question?.total ?? 40;
      const myQ = Math.min(view.you.qIndex + 1, total);
      const rivalQ = Math.min((view.rival?.qIndex ?? 0) + 1, total);
      set('[data-my-q]', (el) => { el.textContent = `Pregunta ${myQ} de ${total}`; });
      set('[data-rival-q]', (el) => { el.textContent = `Tu rival va en la pregunta ${rivalQ}`; });
      set('[data-my-qbar]', (el) => { el.style.width = `${(view.you.qIndex / total) * 100}%`; });
      set('[data-rival-qbar]', (el) => { el.style.width = `${((view.rival?.qIndex ?? 0) / total) * 100}%`; });
      const fire = view.you.fire ?? 0;
      set('[data-fire]', (el) => {
        el.textContent = `🔥 ×${RACE_MULT[fire] ?? 1}`;
        el.style.color = FIRE_COLORS[fire] ?? '#fff';
        el.style.transform = `scale(${(1 + fire * 0.09).toFixed(2)})`; // el multiplicador CRECE físicamente
      });
      set('[data-energy]', (el) => { el.textContent = `⚡ SUPERNOVA ${view.you.energy ?? 0}/10`; });
      set('[data-combo]', (el) => {
        el.textContent = view.you.combo >= 2 ? `Racha ${view.you.combo}` : el.textContent;
      });
      updateMinimap(view); // la marca del rival avanza casilla a casilla
      // Carrera como persecución: los PERSONAJES son los marcadores vivos.
      try {
        S.stage?.raceProgress(view.you.qIndex / total, (view.rival?.qIndex ?? 0) / total);
        directorDo('raceLead', view.you.qIndex > (view.rival?.qIndex ?? 0) ? 'me'
          : view.you.qIndex < (view.rival?.qIndex ?? 0) ? 'rival' : null);
      } catch { /* cosmético */ }
    }
  }

  const connected = view.rival?.connected;
  set('[data-rival-dot]', (el) => el.classList.toggle('off', !connected));
  // Limpieza: conectado no se anuncia (solo el punto verde); el aviso
  // aparece únicamente cuando el rival pierde la conexión.
  set('[data-rival-conn]', (el) => { el.textContent = connected ? '' : 'Rival sin conexión…'; });

  // ================= GUERRA: presencia, daño y eventos =================
  const W = S.war ?? (S.war = freshWar());
  const rv = view.rival ?? { name: 'Rival', score: 0, hits: 0, answered: 0, qIndex: 0, fire: 0, energy: 0 };
  const diff = my - rival;

  // Diferencia en vivo y flecha de quién manda.
  set('[data-diff]', (el) => {
    el.textContent = diff === 0 ? '⚖️ Empate' : diff > 0 ? `▲ +${diff} a tu favor` : `▼ ${diff} en contra`;
    el.className = `pvp-diff ${diff > 0 ? 'up' : diff < 0 ? 'down' : ''}`;
  });
  // VIDA «tug-of-war»: una sola diferencia mueve las dos barras.
  // HP = 1000 ± diferencia/2 (mínimo 0). Es escenografía honesta: el reloj
  // decide el final, nunca el HP; con |diferencia| ≥ 1000 se anuncia el
  // «K.O. técnico» como texto, sin cortar la partida.
  // En combate la vida es REAL (la manda el servidor); en clásico es
  // la escenografía tug-of-war de siempre.
  const myHp = view.combat ? view.combat.you.hp : Math.max(0, Math.round(1000 + diff / 2));
  const rivalHp = view.combat ? view.combat.rival.hp : Math.max(0, Math.round(1000 - diff / 2));
  if (view.mode !== 'race') paintDuel(S.overlay, myHp, rivalHp, calmMode());
  set('[data-my-hp]', (el) => { el.textContent = `❤️ ${myHp}`; });
  set('[data-rival-hp]', (el) => { el.textContent = `${rivalHp} ❤️`; });
  // LA BARRA ÉPICA (fundador: «eso representa la batalla»): un haz de
  // energía azul contra rojo con núcleo que late en el punto de choque.
  // El frente continuo sale de la diferencia (empuje de la batalla); en
  // el evento CHOQUE manda el frente de la secuencia que lleva el
  // servidor. Una sola barra lo dice todo: vida, dominio y momento.
  const clash = view.clash ?? null;
  const clashActive = !!(clash && clash.active);
  const frontFrac = clashActive
    ? 0.5 + Math.max(-0.42, Math.min(0.42, clash.front * 0.07))
    : 0.5 + Math.max(-0.38, Math.min(0.38, diff / 1400));
  set('[data-beam]', (el) => {
    el.style.setProperty('--front', `${Math.round(frontFrac * 1000) / 10}%`);
    el.dataset.mode = clashActive ? 'clash' : Math.abs(diff) < 50 ? 'close' : diff > 0 ? 'win' : 'lose';
    el.dataset.lead = frontFrac > 0.54 ? 'me' : frontFrac < 0.46 ? 'rival' : 'even';
  });
  // Empuje continuo de los luchadores + puntos de la secuencia.
  try {
    S.stage?.setFront(frontFrac, { clash: clashActive });
    S.stage?.setClashDots(clash?.myHits ?? 0, clash?.rivalHits ?? 0,
      { active: clashActive, need: clash?.need ?? 3 });
  } catch { /* cosmético */ }
  // Poderes armados persistentes en el ring: escudo visible y aura de ×2.
  try { S.stage?.setArmed({ shield: !!view.you.shieldArmed, double: !!view.you.doubleArmed }); } catch { /* cosmético */ }
  // HP de las placas del ring: la misma cuenta «tug-of-war» del HUD.
  try { const hpT = Math.max(1, myHp + rivalHp); S.stage?.setHp(myHp / hpT, rivalHp / hpT); } catch { /* cosmético */ }
  set('[data-ko]', (el) => {
    if (view.combat) {
      el.hidden = !(myHp <= 250 || rivalHp <= 250);
      el.textContent = rivalHp <= 250 ? '💥 ¡Rival a punto de caer: remátalo!' : '💥 ¡Estás a punto de caer: defiéndete acertando!';
      return;
    }
    el.hidden = Math.abs(diff) < 1000;
    el.textContent = diff >= 1000 ? '💥 ¡K.O. TÉCNICO! (el reloj manda: sigue sumando)' : '💥 ¡K.O. TÉCNICO EN CONTRA! (aún puedes remontar)';
  });
  // Asaltos (preguntas respondidas) y ritmo del rival.
  set('[data-rounds]', (el) => { el.textContent = `⚔️ Asaltos: tú ${view.you.answered} · ${rv.name} ${rv.answered} · Golpes ✅ tú ${view.you.hits} · ${rv.name} ${rv.hits}`; });
  const elapsedMin = Math.max((serverNow() - (view.startsAt ?? serverNow())) / 60000, 0.01);
  set('[data-rival-pace]', (el) => { el.textContent = `Ritmo de ${rv.name}: ${(rv.answered / elapsedMin).toFixed(1)} respuestas/min`; });
  set('[data-ping]', (el) => { el.textContent = S.lastPingMs ? `· señal ≈${S.lastPingMs} ms` : ''; });
  // El avatar del que va ganando se agranda un poco: la presión se VE.
  set('[data-my-frame]', (el) => el.classList.toggle('winning', diff > 0));
  set('[data-rival-frame]', (el) => el.classList.toggle('winning', diff < 0));

  // Eventos del rival, detectados comparando con el poll anterior.
  // En combate NO: allí cada golpe llega como evento (renderCombat).
  const P = W.prevRival;
  if (view.mode !== 'combat' && rv.hits > P.hits) {
    directorDo('rivalCorrect', { points: Math.max(0, rv.score - P.score) }); // el Retador ataca: tú recibes
    pulseAvatar('rival');
    sndThreat();
    pushFeed('🔔', `${rv.name} acertó (+${rv.score - P.score})`); // subtítulo del sonido de amenaza
    shakeCard(); // su acierto te «golpea» la pantalla (suave, respeta reduced-motion en CSS)
    floatTextFx($('[data-rival-avatar]'), `+${rv.score - P.score}`, 'hit');
    if (!W.firstBlood) { W.firstBlood = true; warEvent(`⚔️ ¡PRIMER GOLPE! Lo dio ${rv.name}`); }
    if (rv.score > my && P.score <= W.prevMyScore) warEvent(`⚠️ ¡${rv.name} te superó!`);
  } else if (view.mode !== 'combat' && rv.answered > P.answered) {
    directorDo('rivalWrong'); // su golpe se va al aire; tú lo esquivas
    flashRivalFrame(); // respondió sin acertar: su marco destella en rojo
    pushFeed('💨', `${rv.name} falló una`);
  }
  if (view.mode === 'race') {
    if (rv.answered >= 12 && !W.rivalBossShown) {
      W.rivalBossShown = true;
      warEvent(`👹 ¡${rv.name} se enfrenta al JEFE!`, 'warn');
      sndThreat();
    }
    if (rv.energy < P.energy && rv.hits > P.hits && !W.rivalSupernovaShown) {
      W.rivalSupernovaShown = true; // la energía solo vuelve a 0 con la SUPERNOVA
      warEvent(`🌟 ¡${rv.name} logró una SUPERNOVA!`, 'warn');
    }
  }
  // Remontada propia: de perder a ganar = fanfarria y flash verde.
  if (diff > 0 && W.wasLosing) {
    W.wasLosing = false;
    W.comebackDone = true; // título de combate «El Regreso» (Diversión)
    warEvent('🚀 ¡REMONTADA!', 'good');
    sndFanfare();
    flashVignette('good');
    directorDo('scoreSwing', diff, { comeback: true }); // Kelffren, orgulloso
  } else {
    directorDo('scoreSwing', diff); // bandas de HP: el que cae por >150 se cansa (solo al cambiar de banda)
  }
  if (diff < 0) W.wasLosing = true;
  // Viñeta roja persistente si vas perdiendo por más de 200.
  set('[data-vignette]', (el) => el.classList.toggle('danger', diff < -200));
  // Calor de la batalla por AMBIENTE, no por texto: la arena se calienta
  // (resplandor cálido) cuando pierdes y brilla dorada cuando dominas.
  set('[data-stage]', (el) => { el.dataset.heat = diff > 200 ? 'win' : diff < -200 ? 'lose' : ''; });

  // Historial (solo cuando cambian los puntos) para el momento decisivo.
  const lastH = W.history[W.history.length - 1];
  if (!lastH || lastH.my !== my || lastH.rival !== rival) {
    W.history.push({ t: serverNow(), my, rival });
  }
  W.prevRival = { score: rv.score, hits: rv.hits, answered: rv.answered, qIndex: rv.qIndex, fire: rv.fire ?? 0, energy: rv.energy ?? 0 };
  W.prevMyScore = my;
  updateFunHud(view);
}

/**
 * Capa de DIVERSIÓN del HUD: JEFE FINAL compartido (con sus frases),
 * reacción y último poder del rival, tu título de combate, el tema visual
 * que avanza con la partida (día → atardecer → noche de NYC) y tu banco
 * de poderes. Todo sale del estado del servidor: nada inventado.
 */
function updateFunHud(view) {
  const F = S.fun ?? (S.fun = freshFun());
  const set = (sel, fn) => { const el = $(sel); if (el) fn(el); };
  // Tema de la partida: cambia con TUS asaltos (día, atardecer, noche).
  if (S.overlay) {
    const theme = view.you.answered >= 20 ? 2 : view.you.answered >= 10 ? 1 : 0;
    S.overlay.classList.toggle('fun-theme-1', theme === 1);
    S.overlay.classList.toggle('fun-theme-2', theme === 2);
  }
  // Tu título de combate, bajo tu nombre.
  const title = computeTitle(view);
  if (title !== F.title) {
    F.title = title;
    set('[data-my-title]', (el) => { el.textContent = title; });
  }
  // El rival usa un poder: se anuncia con su nombre (presión sana).
  const lp = view.rival?.lastPower;
  if (lp && lp.at !== F.rivalPowerAt) {
    F.rivalPowerAt = lp.at;
    directorDo('rivalPower', lp.power); // el Retador hace su gesto; tú te sorprendes
    const meta = POWER_META[lp.power];
    if (meta) {
      warEvent(`¡${view.rival.name} usó ${meta.icon} ${meta.name}!`, 'warn');
      pushFeed('🎁', `${view.rival.name} usó un poder: ${meta.name}`);
    }
  }
  // La reacción del rival flota sobre su avatar unos 2 s.
  const reaction = view.rival?.reaction;
  if (reaction && reaction.at !== F.rivalReactionAt && serverNow() - reaction.at < 4000) {
    F.rivalReactionAt = reaction.at;
    floatEmoji('rival', reaction.emoji);
    pushFeed(reaction.emoji, `${view.rival.name} reaccionó ${reaction.emoji}`);
  }
  // JEFE FINAL compartido.
  const boss = view.boss;
  set('[data-bossbar]', (el) => { el.hidden = !boss; });
  if (boss) {
    if (!F.bossSeen) {
      F.bossSeen = true;
      directorDo('bossStart'); // el JEFE entra en el ring: tercer objetivo
      F.lastBossHurtAt = serverNow();
      warEvent('👹 ¡EL JEFE FINAL HA LLEGADO! ¡Entre los dos!', 'warn');
      pushFeed('👹', '¡El JEFE FINAL entró! Cada acierto le baja vida');
      sndBossDrums();
      vibrate([60, 40, 60]);
    }
    set('[data-boss-hp]', (el) => { el.style.width = `${(boss.hp / boss.maxHp) * 100}%`; });
    set('[data-boss-hpnum]', (el) => { el.textContent = `${boss.hp} HP`; });
    set('[data-boss-dmg]', (el) => {
      el.textContent = `Tu daño: ${boss.myDamage} · ${view.rival?.name ?? 'Rival'}: ${boss.rivalDamage}`;
    });
    // Golpes al jefe: quien suba su daño, ataca AL CENTRO (no al rival).
    const pd = F.prevBossDmg ?? (F.prevBossDmg = { me: 0, rival: 0 });
    if (boss.myDamage > pd.me) directorDo('bossHit', 'me', { points: boss.myDamage - pd.me });
    if (boss.rivalDamage > pd.rival) directorDo('bossHit', 'rival', { points: boss.rivalDamage - pd.rival });
    F.prevBossDmg = { me: boss.myDamage, rival: boss.rivalDamage };
    if (F.lastBossHp !== null && boss.hp < F.lastBossHp) {
      F.lastBossHurtAt = serverNow(); // hubo daño: el jefe está despierto
      F.bossSleepShown = false;
    }
    F.lastBossHp = boss.hp;
    // Si nadie le pega en 5 s, el jefe se aburre (una vez por silencio).
    if (!boss.defeated && !F.bossSleepShown && serverNow() - F.lastBossHurtAt > 5000) {
      F.bossSleepShown = true;
      warEvent('💤 El jefe se durmió… ¡despiértalo a golpes!');
      pushFeed('💤', 'El jefe se durmió de aburrimiento…');
    }
  }
  // CHOQUE DE PODERES: anuncio único al arrancar la secuencia y al
  // cerrarse con ganador (el servidor decide; aquí solo se celebra).
  const clash = view.clash ?? null;
  if (clash && !F.clashSeen) {
    F.clashSeen = true;
    warEvent('⚡ CHOQUE DE PODERES ⚡', 'warn');
    pushFeed('⚡', 'Choque de poderes: 3 ejercicios, empuja el frente');
    vibrate([50, 40, 50]);
  }
  if (clash && !clash.active && clash.winner && !F.clashDone) {
    F.clashDone = true;
    const beam = $('[data-beam]');
    if (beam) { beam.dataset.gold = '1'; setTimeout(() => { delete beam.dataset.gold; }, 2600); }
    if (clash.winner === 'me') {
      warEvent(`⚡ ¡GANASTE EL CHOQUE! +${clash.bonus}`, 'good');
      directorDo('scoreSwing', 999, { comeback: true }); // Kelffren, orgulloso
    } else if (clash.winner === 'rival') {
      warEvent(`⚡ ${view.rival?.name ?? 'Tu rival'} ganó el choque`, 'warn');
    } else {
      warEvent('⚡ Choque empatado: premio para ambos', 'good');
    }
    pushFeed('⚡', 'El choque de poderes terminó');
  }
  renderPowers(view);
}

/** Banco de poderes + doble o nada: botones grandes, estado siempre claro. */
function renderPowers(view) {
  const box = $('[data-powers]');
  if (!box) return;
  const you = view.you;
  const bank = you.powers ?? [];
  const bkLeft = Math.max(0, (you.berserkUntil ?? 0) - Date.now());
  const bkCd = Math.max(0, (you.berserkReadyAt ?? 0) - Date.now());
  const sig = `${bank.join(',')}|${you.shieldArmed}|${you.doubleArmed}|${you.gambleUsed}|${view.question?.qIndex}|${view.practice ? Math.ceil(bkLeft / 1000) + ':' + Math.ceil(bkCd / 1000) : ''}`;
  if (box.dataset.sig === sig) return;
  box.dataset.sig = sig;
  const SHORT = { segunda: 'SEGUNDA', comodin: 'COMODÍN', doble: '×2' };
  const btn = (power) => {
    const meta = POWER_META[power];
    const armed = (power === 'escudo' && you.shieldArmed) || (power === 'doble' && you.doubleArmed);
    return `<button type="button" class="pvp-power ${armed ? 'armed' : ''}" data-act="power" data-power="${power}"
      title="${esc(meta.hint)}">${meta.icon} ${SHORT[power] ?? meta.name}${armed ? ' · ARMADO' : ''}</button>`;
  };
  const armedChip = (power) => {
    const meta = POWER_META[power];
    return `<span class="pvp-power armed">${meta.icon} ${SHORT[power] ?? meta.name} · ARMADO</span>`;
  };
  box.innerHTML = `
    ${bank.length ? `<span class="pvp-powers-label">Tus poderes (ganados sabiendo):</span>${bank.map(btn).join('')}` : ''}
    ${you.shieldArmed ? armedChip('escudo') : ''}
    ${you.doubleArmed ? armedChip('doble') : ''}
    ${view.practice && view.state === 'playing'
      ? (bkLeft > 0
        ? `<span class="pvp-power armed">🩸 ¡MODO BERSERKER! Pegas ×2 · recibes ×2 — ${Math.ceil(bkLeft / 1000)}…</span>`
        : bkCd > 0
          ? `<button type="button" class="pvp-power gamble" data-act="gamble" disabled>🩸 MODO BERSERKER · vuelve en ${Math.ceil(bkCd / 1000)} s</button>`
          : '<button type="button" class="pvp-power gamble" data-act="gamble" title="6 segundos pegando el doble y recibiendo el doble. Cooldown 20 s.">🩸 MODO BERSERKER · ×2/×2 · 6 s</button>')
      : !you.gambleUsed && view.state === 'playing'
        ? '<button type="button" class="pvp-power gamble" data-act="gamble" title="Tu decisión: esta pregunta vale ×2 si aciertas y −50 si fallas. Una vez por partida.">🎲 DOBLE O NADA</button>'
        : ''}`;
}

function renderQuestion(view) {
  const q = view.question;
  const box = $('[data-question]');
  if (!box) return;
  if (!q) {
    S.currentQ = null;
    box.innerHTML = '<p class="pvp-prompt">🏁 ¡Terminaste todas las preguntas!<br><small style="font-size:16px;color:#5B6B7F">Esperando a que acabe el reloj…</small></p>';
    S.questionKey = `${view.rematchCount}:done`;
    return;
  }
  const key = `${view.rematchCount}:${q.qIndex}`;
  if (key === S.questionKey) return;
  S.questionKey = key;
  S.currentQ = q; // la lectura al acierto la reconstruye desde aquí
  const F = S.fun ?? (S.fun = freshFun());
  F.qShownAt = Date.now(); // para tus medallas de velocidad (solo cosmético)
  // --- Diversión: evento que EMPIEZA en esta pregunta se anuncia a lo grande.
  if (q.event && q.event.start === q.qIndex && F.lastEventStart !== q.qIndex) {
    F.lastEventStart = q.qIndex;
    const meta = EVENT_META[q.event.type];
    if (meta) {
      directorDo('questionEvent', q.event.type); // oro/niebla/espejo/relámpago: momento de pelea
      warEvent(`${meta.icon} ${meta.label}`, q.event.type === 'espejo' ? 'warn' : 'good');
      pushFeed(meta.icon, meta.label.replace(/^¡/, '').replace(/!$/, ''));
      if (q.event.type === 'oro') sndBell();
      else if (q.event.type === 'espejo') sndMirror();
      else if (q.event.type === 'niebla') sndFog();
      else if (q.event.type === 'gigante') sndGiant();
      else if (q.event.type === 'relampago') sndBell();
      else if (q.event.type === 'cadena') sndChain(1);
    }
  }
  // Dato curioso del inglés cada 10 preguntas: al feed, sin interrumpir.
  if (q.qIndex % 10 === 9 && F.factAt !== q.qIndex) {
    F.factAt = q.qIndex;
    pushFeed('💡', FUN_FACTS[Math.floor(q.qIndex / 10) % FUN_FACTS.length]);
  }
  const isListen = q.listen || q.fog; // la NIEBLA también es solo audio
  const revealed = F.revealFor?.qIndex === q.qIndex ? F.revealFor.text : null;
  const promptHtml = isListen
    ? `<button type="button" class="pvp-listen" data-act="hear" data-text="${esc(q.prompt)}">
         <span class="pvp-ear" aria-hidden="true">🔊</span> Escucha y elige<span aria-hidden="true">↻</span>
       </button>
       ${revealed ? `<p class="pvp-prompt fun-reveal">🃏 «${esc(revealed)}»</p>` : ''}`
    : `<p class="pvp-prompt${q.mirror ? ' fun-mirror' : ''}">${esc(q.prompt)}</p>
       ${q.mode === 0 ? `<button type="button" class="pvp-hear" data-act="hear" data-text="${esc(q.prompt)}">🔊 Escuchar en inglés</button>` : ''}`;
  const eventChip = q.event
    ? `<p class="pvp-eventchip ${EVENT_META[q.event.type]?.cls ?? ''}">${EVENT_META[q.event.type]?.icon ?? '🎉'} ${esc(EVENT_META[q.event.type]?.label ?? '')}</p>` : '';
  const isLast = q.qIndex === q.total - 1;
  const hintLine = F.hintFor?.qIndex === q.qIndex
    ? `<p class="pvp-hintline">🔍 La respuesta empieza por «${esc(F.hintFor.letter)}»</p>` : '';
  const eliminated = new Set(q.eliminated ?? []);
  box.innerHTML = `
    <p class="pvp-mode">${isLast ? '🏁 ASALTO FINAL' : `ASALTO ${q.qIndex + 1}`} · ${q.mirror ? '🪞 ELIGE LA INCORRECTA' : MODE_LABELS[q.mode]} · ${q.qIndex + 1}/${q.total}</p>
    ${eventChip}
    ${isLast ? '<p class="pvp-eventchip last">🏁 ¡LA ÚLTIMA PREGUNTA!</p>' : ''}
    ${promptHtml}
    ${hintLine}
    <div class="pvp-options">
      ${q.options.map((opt, i) => eliminated.has(i)
        ? `<button type="button" class="pvp-option eliminated" disabled aria-disabled="true">${esc(opt)}</button>`
        : `<button type="button" class="pvp-option" data-act="answer" data-index="${i}" data-q="${q.qIndex}">${esc(opt)}</button>`).join('')}
    </div>`;
  box.classList.remove('pvp-qenter'); void box.offsetWidth; box.classList.add('pvp-qenter');
  const fb = $('[data-feedback]');
  if (fb) { fb.textContent = ''; fb.className = 'pvp-feedback'; }
  if (isListen) speak(q.prompt);
}

async function answer(optionIndex, qIndex, btn) { try{if(S.currentQ&&S.currentQ.mode!==1)window.KeloArbolBus.registrarVista(S.currentQ.prompt,'Time Rush PvP')}catch(e){}
  if (Date.now() < S.feedbackUntil) return; // doble toque protegido: una sola respuesta por pregunta
  S.feedbackUntil = Date.now() + 5000; // bloqueo hasta que responda el servidor
  S.overlay.querySelectorAll('.pvp-option').forEach((b) => { b.disabled = true; });
  // Confirmación visual INSTANTÁNEA (optimista): tu toque se ve ya; el
  // servidor confirma enseguida y, si rechazara, se corrige con aviso.
  btn?.classList.add('picked');
  const fbEarly = $('[data-feedback]');
  if (fbEarly) { fbEarly.textContent = 'Registrando tu respuesta…'; fbEarly.className = 'pvp-feedback'; }
  try {
    const r = await api(`/pvp-api/rooms/${S.roomId}/answer`, {
      method: 'POST', token: S.playerToken, body: { qIndex, optionIndex },
    });
    S.offset = r.serverNow - Date.now();
    // Feedback inmediato con la respuesta correcta que confirma el servidor.
    S.overlay.querySelectorAll('.pvp-option').forEach((b, i) => {
      if (i === r.correctIndex) b.classList.add('correct');
      else if (i === optionIndex) { b.classList.add('wrong'); b.classList.add('crack'); }
      else b.classList.add('dim');
    });
    const fb = $('[data-feedback]');
    const correctText = S.currentQ?.options?.[r.correctIndex] ?? '';
    if (r.ok) {
      pushFeed('✅', `Acertaste: ${correctText}`);
      readCorrectAloud(r.correctIndex); // lectura activa: la correcta, en voz alta, ya (NO se toca)
      // Guerra visual del acierto: partículas, celebración y «daño» al rival.
      spawnParticles(btn, r.perfect ? ['#D97706', '#F59E0B', '#B45309'] : ['#16A34A', '#65A30D', '#22C55E'], r.perfect ? 18 : 12);
      celebrateMine();
      // Pelea viva: Kelffren ATACA con tus puntos reales (combo/crítico/final).
      directorDo('myCorrect', {
        combo: r.combo ?? 0, perfect: !!r.perfect, supernova: !!r.supernova,
        points: r.points ?? 0, event: r.event ?? null,
        final: r.state !== 'playing' && r.state !== 'suddendeath',
      });
      floatTextFx($('[data-rival-avatar]'), `⚔️ ${r.points}`, 'dmg');
      if (S.war && !S.war.firstBlood && (S.view?.rival?.hits ?? 0) === 0) {
        S.war.firstBlood = true;
        warEvent('⚔️ ¡PRIMER GOLPE! Lo diste tú');
      }
      if (r.perfect) warEvent('💥 ¡CRÍTICO! Respuesta perfecta', 'good');
      if (r.state !== 'playing' && r.state !== 'suddendeath') sndFinalHit(); // el golpe que cierra suena distinto
      let extra = '';
      if (r.comboBonus) extra += ' 🔥 bonus de combo';
      if (r.perfect) extra += ' ⚡ PERFECTO +25';
      if (r.fireUp) extra += ` 🔥 ¡Subió tu fuego! ×${RACE_MULT[r.fire] ?? ''}`;
      if (r.supernova) extra += ' 🌟 SUPERNOVA +500';
      if (r.supernova || r.event === 'oro') { // el núcleo se vuelve dorado
        const beam = $('[data-beam]');
        if (beam) { beam.dataset.gold = '1'; setTimeout(() => { delete beam.dataset.gold; }, 2200); }
      }
      if (r.bossDefeated) extra += ' 👹 ¡JEFE DERROTADO! +500';
      else if (r.bossHp === 100) extra += ' 👹 ¡APARECE EL JEFE!';
      if (fb) { fb.textContent = `¡Correcto! +${r.points}${extra}`; fb.className = 'pvp-feedback good'; }
      if (r.comboBonus || r.fireUp || r.supernova) sndCombo(); else sndHit(r.combo); // pitch por racha
      vibrate(30);
    } else {
      const english = S.currentQ?.mode === 1 ? correctText : S.currentQ?.prompt;
      if (english) window.KeloArbolBus?.registrarFallo(english, 'Time Rush PvP');
      pushFeed('❌', `Fallaste: la correcta era «${correctText}»`);
      if (fb) { fb.textContent = 'Casi… la correcta está en verde. ¡La próxima es tuya!'; fb.className = 'pvp-feedback bad'; }
      sndWrong();
      directorDo('myWrong', { shieldSaved: !!r.shieldSaved }); // tu golpe al aire; con escudo, te recompones
      shakeMine(); // tu avatar tiembla al fallar
      vibrate([40, 40, 40]);
    }
    // ================= DIVERSIÓN: tracking propio y feedback extra =====
    {
      const F = S.fun ?? (S.fun = freshFun());
      const myMs = F.qShownAt ? Date.now() - F.qShownAt : 0;
      F.myTimes.push({ ms: myMs, ok: r.ok });
      F.myAnsweredCount++;
      const fb2 = $('[data-feedback]');
      // Medalla de velocidad de TU último acierto (humor amable).
      if (r.ok && myMs > 0 && fb2) {
        if (myMs < 1000) fb2.textContent += ' ⚡ ¡En menos de 1 s!';
        else if (myMs > 4000) fb2.textContent += ' 🐢 Sin prisa, pero seguro.';
      }
      // Racha de perfectos con contador propio.
      if (r.perfect) {
        F.perfectStreak++;
        F.bestPerfectStreak = Math.max(F.bestPerfectStreak, F.perfectStreak);
        if (F.perfectStreak >= 2 && fb2) fb2.textContent += ` ⚡ Perfectos ×${F.perfectStreak}`;
      } else F.perfectStreak = 0;
      // Mini-objetivos de la partida (sin puntos: solo el check y el orgullo).
      const markGoal = (id) => {
        if (F.goals[id]) return;
        F.goals[id] = true;
        const li = $(`[data-goal="${id}"]`);
        if (li) { li.textContent = li.textContent.replace('⬜', '✅'); li.classList.add('done'); }
      };
      if (r.combo >= 3) markGoal('streak3');
      if (r.perfect) markGoal('perfect');
      // Tu grito de guerra suena (en tu pantalla) al llegar a racha de 5.
      if (r.combo === 5) {
        const cry = savedCry();
        if (cry) warEvent(`📣 «${cry}»`, 'good');
      }
      // Poderes ganados: se anuncian (y el banco se actualiza al momento).
      if (r.powersGained?.length) {
        for (const p of r.powersGained) {
          const meta = POWER_META[p];
          if (meta) pushFeed('🎁', `¡Poder ganado! ${meta.icon} ${meta.name} (ganado sabiendo)`);
        }
        warEvent(`🎁 ¡Poder ganado! ${POWER_META[r.powersGained[0]]?.name ?? ''}`, 'good');
      }
      if (S.view && r.powers) S.view.you.powers = r.powers;
      // Escudo, ×2 y doble o nada se cuentan en el feedback.
      if (fb2) {
        if (r.shieldSaved) fb2.textContent = '🛡️ ¡Tu ESCUDO te salvó la racha! Sin error y sin perder el combo.';
        if (r.doubled) fb2.textContent += ' ✖️2 ¡Tu poder ×2 se aplicó!';
        if (r.gambled && r.gambleWon) { fb2.textContent += ' 🎲 ¡DOBLE O NADA GANADO!'; sndBell(); }
        else if (r.gambled) { fb2.textContent = '🎲 Doble o nada perdido: −50. La valentía también se entrena.'; sndWrong(); }
        if (r.berserkMult > 1 && r.ok) fb2.textContent += ` 🩸 ¡BERSERKER ×${r.berserkMult}!`;
      }
      // Sonidos de evento al resolver.
      if (r.event === 'cadena' && r.ok) sndChain(r.chainCount ?? 1);
      if (r.event === 'oro' && r.ok) sndBell();
      if (r.event === 'espejo') sndMirror();
      // JEFE FINAL: tu golpe y su caída.
      if (r.sharedBossDefeated) {
        warEvent('👹💥 ¡JEFE DERROTADO! ¡Entre los dos!', 'good');
        pushFeed('👹', '¡El JEFE FINAL cayó! El bonus va al que más daño hizo');
        sndBossFall();
        vibrate([80, 60, 120]);
      }
      // Hitos sonoros de Carrera: 10, 20 y 30 respuestas.
      if (S.view?.mode === 'race' && [10, 20, 30].includes(F.myAnsweredCount)) {
        sndMilestone();
        pushFeed('🏁', `¡${F.myAnsweredCount} respuestas! Hito de carrera`);
      }
    }
    if (S.view) { // HUD al instante, sin esperar al poll
      S.view.you.score = r.score;
      S.view.you.combo = r.combo;
      S.view.you.hits = r.hits;
      if (r.fire !== undefined) { S.view.you.fire = r.fire; S.view.you.energy = r.energy; }
      S.view.you.qIndex = S.currentQ ? S.currentQ.qIndex + 1 : S.view.you.qIndex;
      updateHud(S.view);
    }
    const wait = r.ok ? 650 : 1300; // tiempo de ver el acierto/error
    S.feedbackUntil = Date.now() + wait;
    setTimeout(() => {
      S.feedbackUntil = 0;
      if (S.view?.state === 'playing') {
        // La siguiente pregunta ya vino en la respuesta: pintarla sin esperar.
        if (r.nextQuestion || r.state !== 'playing') {
          S.view.question = r.nextQuestion;
          renderQuestion(S.view);
        } else poll();
      }
    }, wait);
    if (r.state !== 'playing') poll(); // terminó el mazo: a resultados
  } catch (e) {
    // El servidor no registró la respuesta: se deshace la marca optimista,
    // se avisa con código y la pregunta queda otra vez en tu mano.
    logError(e, 'responder');
    S.feedbackUntil = 0;
    S.overlay.querySelectorAll('.pvp-option').forEach((b) => { b.disabled = false; b.classList.remove('dim', 'picked'); });
    const fb = $('[data-feedback]');
    if (fb) { fb.textContent = `No se registró tu respuesta [${e.code ?? e.status ?? 'red'}]. Toca de nuevo.`; fb.className = 'pvp-feedback bad'; }
    poll();
  }
}

// --- Resultados --------------------------------------------------------------
/**
 * «Premios de papel» de la partida: insignias calculadas de datos REALES
 * del resumen del servidor (precisión, combo, perfectos, daño al jefe,
 * poderes) y del historial de puntajes del poll (remontadas). AMBOS
 * jugadores se llevan las suyas: perder no significa irse con las manos
 * vacías. Devuelve [{icon, label, who:'me'|'rival'}].
 */
function matchAwards(r, me, rival) {
  const out = [];
  const give = (icon, label, who) => out.push({ icon, label, who });
  const acc = (p) => (p.answered >= 5 ? p.accuracy : -1);
  if (acc(me) >= 0.7 || acc(rival) >= 0.7) {
    if (acc(me) > acc(rival)) give('🎯', 'Francotirador', 'me');
    else if (acc(rival) > acc(me)) give('🎯', 'Francotirador', 'rival');
    else { give('🎯', 'Francotirador', 'me'); give('🎯', 'Francotirador', 'rival'); }
  }
  if (Math.max(me.bestCombo, rival.bestCombo) >= 5) {
    if (me.bestCombo > rival.bestCombo) give('👑', 'Rey del Combo', 'me');
    else if (rival.bestCombo > me.bestCombo) give('👑', 'Rey del Combo', 'rival');
    else { give('👑', 'Rey del Combo', 'me'); give('👑', 'Rey del Combo', 'rival'); }
  }
  if (me.avgResponseMs > 0 && rival.avgResponseMs > 0) {
    if (me.avgResponseMs < rival.avgResponseMs) give('⚡', 'Relámpago', 'me');
    else if (rival.avgResponseMs < me.avgResponseMs) give('⚡', 'Relámpago', 'rival');
  }
  if (r.boss && (me.bossDamage > 0 || rival.bossDamage > 0)) {
    if (me.bossDamage > rival.bossDamage) give('👹', 'Cazador del Jefe', 'me');
    else if (rival.bossDamage > me.bossDamage) give('👹', 'Cazador del Jefe', 'rival');
  }
  if (r.winnerReason === 'suddendeath' && r.winner !== 'draw') {
    give('💥', 'Corazón de Acero', r.winner === S.role ? 'me' : 'rival');
  }
  if ((me.powersUsed?.escudo ?? 0) > 0) give('🧱', 'La Muralla', 'me');
  if ((rival.powersUsed?.escudo ?? 0) > 0) give('🧱', 'La Muralla', 'rival');
  // «El Regreso»: el ganador llegó a ir perdiendo por 150+ según el poll.
  const h = S.war?.history ?? [];
  if (r.winner !== 'draw' && h.length >= 2) {
    const winnerIsMe = r.winner === S.role;
    const worst = Math.min(...h.map((p) => (winnerIsMe ? p.my - p.rival : p.rival - p.my)));
    if (worst <= -150) give('🔄', 'El Regreso', winnerIsMe ? 'me' : 'rival');
  }
  return out;
}

function screenResults(view) {
  const r = view.results;
  const me = S.role === 'host' ? r.host : r.guest;
  const rival = S.role === 'host' ? r.guest : r.host;
  const iWon = r.winner === S.role;
  const draw = r.winner === 'draw';
  const title = draw ? '¡Empate!' : iWon ? '🏆 ¡Ganaste!' : 'Buen duelo';
  const subtitle = r.reason === 'abandoned' || r.reason === 'left'
    ? (iWon ? 'Tu rival abandonó la partida. Tu puntuación queda registrada.' : 'La partida se cerró por abandono.')
    : draw ? 'Mismo conocimiento, misma velocidad. ¿Revancha?'
    : iWon ? 'Tu inglés fue más rápido y más preciso.' : 'Tu rival ganó esta vez. La revancha es gratis.';
  // «Batalla a muerte»: titular según el margen y frase de cierre rotando.
  // Tono deportivo siempre: se celebra y se aprende; jamás se humilla.
  const margin = Math.abs(me.score - rival.score);
  const warLine = r.winnerReason === 'suddendeath' && !draw
    ? (iWon ? '⚡ ¡Ganada en MUERTE SÚBITA!' : '⚡ Se decidió en MUERTE SÚBITA')
    : iWon && margin >= 500 ? '💪 ¡VICTORIA APLASTANTE!'
    : !iWon && !draw && margin < 50 ? '😱 ¡POR UN PELO! Casi la tienes'
    : draw ? '🤝 Nadie cedió ni un milímetro' : '';
  const PHRASES = {
    win: ['El inglés fue tu arma secreta. A por la siguiente víctima… de vocabulario.',
          'Victoria con conocimiento: cada acierto fue un golpe limpio.',
          'Así se gana: palabra a palabra, asalto a asalto.'],
    lose: ['Derrota de hoy, vocabulario de mañana: repasa tus errores y vuelve.',
           'Perdiste por puntos, no por nivel: la revancha está a un toque.',
           'Los campeones también pierden asaltos. Lo importante: sigues aprendiendo.'],
    draw: ['Empate técnico: mismo nivel, misma hambre. La revancha decide.',
           'Ni un paso atrás de ninguno de los dos. Otra ronda lo rompe.',
           'Empate con honor: el desempate os espera en la revancha.'],
  };
  const phraseList = draw ? PHRASES.draw : iWon ? PHRASES.win : PHRASES.lose;
  const phrase = phraseList[(r.finishedAt ?? 0) % phraseList.length];
  // Titulares según el GUION de la partida (Diversión): remontada, jefe
  // cazado o debut soñado tienen su propio titular sobre el genérico.
  const funLine = iWon && S.war?.comebackDone ? '🔄 ¡REMONTADA LEGENDARIA!'
    : r.boss?.defeated && me.bossDamage > rival.bossDamage ? '👹 ¡CAZASTE AL JEFE FINAL!'
    : iWon && EXP.loadHistory(localStorage).length === 0 ? '🌟 ¡DEBUT SOÑADO!'
    : '';
  const bossLine = r.boss ? (r.boss.defeated
    ? `👹 ¡El JEFE FINAL cayó entre los dos! Daño → tú: ${me.bossDamage} · ${rival.name}: ${rival.bossDamage}${r.boss.bonusTo ? ` · Bonus +${r.boss.bonus} para ${r.boss.bonusTo === 'both' ? '¡los dos!' : r.boss.bonusTo === S.role ? 'ti' : rival.name}` : ''}`
    : `👹 El jefe escapó con ${Math.max(0, r.boss.maxHp - me.bossDamage - rival.bossDamage)} HP… ¡la próxima vez cae! Daño → tú: ${me.bossDamage} · ${rival.name}: ${rival.bossDamage}`)
    : '';
  const awards = matchAwards(r, me, rival);
  const awardsHtml = awards.length ? `<div class="pvp-awards">${awards.map((a) =>
    `<span class="pvp-award ${a.who}">${a.icon} ${esc(a.label)} · ${a.who === 'me' ? 'tú' : esc(rival.name)}</span>`).join('')}</div>` : '';
  S.funBadge = awards.find((a) => a.who === 'me')?.label ?? ''; // viaja al compartir
  const myHitsTimes = (S.fun?.myTimes ?? []).filter((x) => x.ok).map((x) => x.ms);
  const bestMoment = myHitsTimes.length
    ? `⚡ Tu mejor momento: un acierto en ${(Math.min(...myHitsTimes) / 1000).toFixed(1)} s.` : '';
  const funCompare = me.avgResponseMs > 0
    ? (me.avgResponseMs < 1000 ? `Respondiste en ${(me.avgResponseMs / 1000).toFixed(1)} s de media: ¿eres humano? 🤖`
      : me.avgResponseMs < 2000 ? 'Velocidad de crucero: ni un café te hizo falta. ☕'
      : 'Con calma y buena letra: la precisión también gana partidas. 🐢')
    : '';
  const goalsBadge = S.fun && Object.values(S.fun.goals).every(Boolean)
    ? '🏅 ¡Partida completa! Cumpliste los 3 mini-objetivos.' : '';
  const perfectLine = (S.fun?.bestPerfectStreak ?? 0) >= 2
    ? `⚡ Tu mejor racha de perfectos: ×${S.fun.bestPerfectStreak}.` : '';
  const pct = (x) => `${Math.round(x * 100)}%`;
  const secs = (ms) => ms ? `${(ms / 1000).toFixed(1)} s` : '—';
  const mistakes = me.mistakes.length ? `
    <div data-mistakes hidden>
      <ul class="pvp-mistakes">
        ${me.mistakes.map((m) => `<li><b>${esc(m.en)}</b> = <span>${esc(m.es)}</span><br>
          <small>Elegiste: ${esc(m.chosen)}</small></li>`).join('')}
      </ul>
    </div>` : '<p class="pvp-lede" data-mistakes hidden>🎯 Sin errores. ¡Perfecto!</p>';
  const convert = S.role === 'guest' && !S.convertDismissed ? `
    <div class="pvp-convert" data-convert>
      <p>¿Te ha gustado aprender inglés jugando? Descubre todo lo que puedes aprender en KELO Academy.</p>
      <a class="pvp-btn" href="../">Crear mi cuenta gratis</a>
      <a class="pvp-btn whatsapp" href="${ACADEMY_GROUP_URL}" target="_blank" rel="noopener">💬 Grupo de WhatsApp de la academia</a>
      <div class="pvp-row">
        <button type="button" class="pvp-btn secondary" data-act="convert-play">Seguir jugando</button>
        <button type="button" class="pvp-btn secondary" data-act="convert-no">Ahora no</button>
      </div>
    </div>` : '';

  const isRace = r.mode === 'race' || view.mode === 'race';
  show(`<div class="pvp-card">
    <div class="pvp-stage" data-stage></div>
    <p class="pvp-kicker" style="text-align:center">${r.practice ? '🤖 PRÁCTICA contra la IA programada · ' : ''}${isRace ? '🏁 Carrera Time Rush terminada' : (r.mode === 'coliseo' || view.mode === 'coliseo') ? '🏟️ Coliseo RPG terminado' : (r.mode === 'combat' || view.mode === 'combat') ? '🥊 Combate Time Rush terminado' : '⚔️ Duelo Relámpago terminado'}</p>
    <span class="pvp-trophy" aria-hidden="true">${draw ? '🤝' : iWon ? '🏆' : '💪'}</span>
    <h2 class="pvp-title" style="text-align:center">${title}</h2>
    <p class="pvp-lede" style="text-align:center">${esc(subtitle)}</p>
    ${warLine ? `<p class="pvp-warline">${warLine}</p>` : ''}
    ${funLine ? `<p class="pvp-warline">${funLine}</p>` : ''}
    <p class="pvp-phrase" style="text-align:center">${esc(phrase)}</p>
    ${bossLine ? `<p class="pvp-phrase" style="text-align:center">${esc(bossLine)}</p>` : ''}
    ${awardsHtml}
    ${bestMoment ? `<p class="pvp-expiry">${esc(bestMoment)}</p>` : ''}
    ${perfectLine ? `<p class="pvp-expiry">${esc(perfectLine)}</p>` : ''}
    ${funCompare ? `<p class="pvp-expiry">${esc(funCompare)}</p>` : ''}
    ${goalsBadge ? `<p class="pvp-milestone">${goalsBadge}</p>` : ''}
    ${!iWon && !draw ? `<div data-posebox>
      <p class="pvp-expiry">Elige tu pose de derrota (la eliges tú: aquí nadie se burla de nadie):</p>
      <div class="pvp-row">
        <button type="button" class="pvp-btn secondary" data-act="pose" data-pose="drama">🎭 Dramática</button>
        <button type="button" class="pvp-btn secondary" data-act="pose" data-pose="fun">😂 Divertida</button>
      </div>
    </div>` : ''}
    <div class="pvp-final">
      <div class="pvp-player${iWon ? ' winner' : ''}"><span class="pvp-avatar" aria-hidden="true">${esc(me.avatar)}</span>
        <span class="pvp-pname">${esc(me.name)} (tú)</span><div class="pvp-score">${me.score}</div></div>
      <div class="pvp-player${!iWon && !draw ? ' winner' : ''}"><span class="pvp-avatar" aria-hidden="true">${esc(rival.avatar)}</span>
        <span class="pvp-pname">${esc(rival.name)}</span><div class="pvp-score">${rival.score}</div></div>
    </div>
    <table class="pvp-stats">
      <tr><th></th><th>Tú</th><th>${esc(rival.name)}</th></tr>
      <tr><th>Precisión</th><td>${pct(me.accuracy)}</td><td>${pct(rival.accuracy)}</td></tr>
      <tr><th>Aciertos</th><td>${me.hits}/${me.answered}</td><td>${rival.hits}/${rival.answered}</td></tr>
      <tr><th>Tiempo medio</th><td>${secs(me.avgResponseMs)}</td><td>${secs(rival.avgResponseMs)}</td></tr>
      <tr><th>Mejor combo</th><td>🔥 ${me.bestCombo}</td><td>🔥 ${rival.bestCombo}</td></tr>
      <tr><th>Perfectos</th><td>⚡ ${me.perfects ?? 0}</td><td>⚡ ${rival.perfects ?? 0}</td></tr>
      <tr><th>Poderes usados</th><td>${Object.values(me.powersUsed ?? {}).reduce((a, b) => a + b, 0)}</td><td>${Object.values(rival.powersUsed ?? {}).reduce((a, b) => a + b, 0)}</td></tr>
      ${r.boss ? `<tr><th>Daño al JEFE</th><td>👹 ${me.bossDamage}</td><td>👹 ${rival.bossDamage}</td></tr>` : ''}
      ${isRace ? `<tr><th>Fuego máximo</th><td>🔥 ×${RACE_MULT[me.bestFire ?? 0] ?? 1}</td><td>🔥 ×${RACE_MULT[rival.bestFire ?? 0] ?? 1}</td></tr>` : ''}
    </table>
    <p class="pvp-expiry">Practicaste ${me.practiced.length} palabras y oraciones en esta ${isRace ? 'carrera' : 'partida'}.</p>
    ${!iWon && !draw ? `<button type="button" class="pvp-btn" data-act="mistakes">📚 Repasar mis errores (${me.mistakes.length})</button>` : ''}
    ${r.practice ? '<button type="button" class="pvp-btn" data-act="challenge">⚔️ Ahora reta a un amigo de verdad</button>' : ''}
    <button type="button" class="pvp-btn" data-act="rematch" ${view.you.rematchVote ? 'disabled' : ''}>
      ${view.you.rematchVote ? (r.practice ? 'Preparando otra práctica…' : 'Esperando la revancha de tu rival…') : r.practice ? '🤖 Otra práctica' : iWon ? '🔁 ¡Otra, otra!' : '🔁 Revancha'}</button>
    <p class="pvp-expiry" data-rematch-status>${view.rival?.rematchVote && !view.you.rematchVote ? '¡Tu rival quiere revancha!' : ''}</p>
    ${iWon || draw ? `<button type="button" class="pvp-btn secondary" data-act="mistakes">📚 Repasar mis errores (${me.mistakes.length})</button>` : ''}
    ${mistakes}
    <p class="pvp-expiry" data-decisive>${esc(decisiveText(view, r))}</p>
    <p class="pvp-expiry" data-record></p>
    <p class="pvp-milestone" data-milestone hidden></p>
    <button type="button" class="pvp-btn secondary" data-act="share-result">📲 Compartir resultado por WhatsApp</button>
    <button type="button" class="pvp-btn secondary" data-act="copy-card">📋 Copiar tarjeta de resultado</button>
    <button type="button" class="pvp-btn secondary" data-act="share-back">🔁 Desafiar de vuelta (sala nueva)</button>
    ${r.practice ? '' : '<button type="button" class="pvp-btn secondary" data-act="challenge">⚔️ Invitar a otro amigo</button>'}
    <button type="button" class="pvp-btn ghost" data-act="history">🏅 Mis batallas</button>
    <button type="button" class="pvp-btn ghost" data-act="close">Volver a Time Rush</button>
    ${convert}
  </div>`, 'results', '[data-act="rematch"]');
  // Pelea viva en el veredicto: las figuras recortadas quedan en el
  // retrato final (ganador en pose win, perdedor en pose lose sentado);
  // si el perdedor eligió la pose divertida, manda su elección (risa).
  setupStage('results');
  directorDo('finish', { winner: draw ? 'draw' : iWon ? 'me' : 'rival', pose: S.pose });
  try {
    const wFinal = draw ? 'draw' : iWon ? 'me' : 'rival';
    if (wFinal === 'draw' || wFinal === 'me' || S.pose !== 'fun') S.stage?.finishPose(wFinal);
  } catch { /* cosmético */ }
  if (iWon) {
    sndFanfare();
    vibrate([60, 60, 120]);
    // Celebración ELEGIBLE (ajuste del jugador): confeti, lluvia de las
    // palabras que practicaste o tambores de victoria.
    if (S.settings.celeb === 'words') wordRain(me.practiced.map((p) => p.en));
    else if (S.settings.celeb === 'drums') { sndBossDrums(); sndFanfare(); }
    else confettiBurst(margin >= 500);
  }
  // El jefe escapó y nadie lo contó aún en resultados: su frase de despedida.
  if (r.boss && !r.boss.defeated) pushFeed('👹', 'El jefe escapó… ¡la próxima vez cae!');
}

// --- Mis batallas: historial y progreso personal (todo local) ----------------
function screenHistory() {
  stopLoops();
  const history = EXP.loadHistory(localStorage);
  const rec = EXP.personalRecords(history);
  const week = EXP.weekSummary(history);
  const streak = EXP.dayStreak(history);
  const rivals = EXP.frequentRivals(localStorage);
  const milestones = EXP.milestonesStatus(history);
  const modeName = (m) => (m === 'race' ? '🏁 Carrera' : m === 'combat' ? '🥊 Combate' : '⚔️ Duelo');
  const outcomeIcon = (o) => (o === 'win' ? '🏆' : o === 'draw' ? '🤝' : '💪');
  const lastMistakes = history.find((e) => e.mistakes?.length);
  const rows = history.length ? history.map((e) => `
    <li class="pvp-hrow">
      <span>${outcomeIcon(e.outcome)}</span>
      <span class="pvp-hmain"><b>${esc(e.rival)}</b> · ${modeName(e.mode)}${e.practice ? ' · 🤖 práctica' : ''}${e.suddenDeath ? ' · 💥 muerte súbita' : ''}
        <small>${new Date(e.at).toLocaleDateString()} ${new Date(e.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</small></span>
      <b>${e.myScore}–${e.rivalScore}</b>
    </li>`).join('') : '<li class="pvp-hrow"><span>🌱</span><span class="pvp-hmain">Aún no hay batallas guardadas. ¡La primera te espera!</span></li>';
  const rivalRows = rivals.length ? rivals.map((r) => `
    <li class="pvp-hrow">
      <span>🗡️</span>
      <span class="pvp-hmain"><b>${esc(r.name)}</b><small>Serie ${r.w}–${r.l}${r.d ? ` · ${r.d} empates` : ''} · ${r.games} partidas</small></span>
      <button type="button" class="pvp-chip" data-act="rival-notice" data-name="${esc(r.name)}">Retar</button>
    </li>`).join('') : '<li class="pvp-hrow"><span>👋</span><span class="pvp-hmain">Tus rivales frecuentes aparecerán aquí.</span></li>';
  show(`<div class="pvp-card">
    <p class="pvp-kicker">🏅 Tu progreso en el PvP</p>
    <h2 class="pvp-title" style="font-size:30px">Mis batallas</h2>
    <div class="pvp-hstats">
      <span><b>${rec.games}</b> partidas</span>
      <span><b>${rec.wins}</b> victorias</span>
      <span><b>${rec.bestScore}</b> mejor puntaje</span>
      <span><b>🔥 ${rec.bestCombo}</b> mejor combo</span>
      <span><b>${week.wins}/${week.games}</b> esta semana</span>
      <span><b>${streak}</b> días seguidos</span>
    </div>
    <p class="pvp-hint">⚔️ Duelo: ${rec.byMode.battle.games} partidas · mejor ${rec.byMode.battle.bestScore} — 🏁 Carrera: ${rec.byMode.race.games} partidas · mejor ${rec.byMode.race.bestScore}</p>
    ${rec.practice.games ? `<p class="pvp-hint">🤖 Prácticas contra la IA: ${rec.practice.games} partidas · ${rec.practice.wins} victorias · mejor ${rec.practice.bestScore} (aparte: no inflan tus récords contra humanos)</p>` : ''}
    <h3 class="pvp-h3">Hitos</h3>
    <ul class="pvp-hlist">${milestones.map((m) => `<li class="${m.done ? 'done' : ''}">${m.done ? '✅' : '⬜'} ${esc(m.label)}</li>`).join('')}</ul>
    <h3 class="pvp-h3">Tus rivales</h3>
    <ul class="pvp-hlist">${rivalRows}</ul>
    <h3 class="pvp-h3">Últimas partidas</h3>
    <ul class="pvp-hlist">${rows}</ul>
    ${lastMistakes ? `
    <button type="button" class="pvp-btn secondary" data-act="history-mistakes">📚 Repasar errores de mi última batalla con fallos</button>
    <div data-hmistakes hidden><ul class="pvp-mistakes">
      ${lastMistakes.mistakes.map((m) => `<li><b>${esc(m.en)}</b> = <span>${esc(m.es)}</span><br><small>Elegiste: ${esc(m.chosen)}</small></li>`).join('')}
    </ul></div>` : ''}
    <button type="button" class="pvp-btn" data-act="history-back">⚔️ Nuevo desafío</button>
    ${history.length ? '<button type="button" class="pvp-btn ghost" data-act="history-clear">🗑️ Borrar mi historial</button>' : ''}
    <p class="pvp-hint">🔒 Todo esto vive solo en este teléfono: sin cuentas, sin servidor, sin que nadie más lo vea.</p>
  </div>`, 'history', '[data-act="history-back"]');
}

// --- Sincronización ----------------------------------------------------------
function applyView(view) {
  const prevState = S.view?.state;
  S.view = view;
  if (typeof view.practice === 'boolean') S.practice = view.practice;
  if (view.botLevel) S.botLevel = view.botLevel;
  S.offset = view.serverNow - Date.now();
  // --- Experiencia: título, presencia y avisos de entrada/salida ---
  if (view.state !== prevState) setDocTitle(view.state);
  const rivalPresent = !!view.rival;
  if (rivalPresent && !S.rivalWasPresent && prevState) {
    // El rival ACABA de entrar: sonido suave y, si la pestaña está detrás,
    // el título parpadea «¡Tu rival entró!» hasta que vuelvas a mirar.
    sfxFile('unlock', 0.5); // rival entró
    blinkTitle();
    const live = $('[data-live]');
    if (live) live.textContent = `${view.rival.name} entró en la sala`;
  }
  S.rivalWasPresent = rivalPresent;
  if (view.rival) {
    if (view.rival.connected) S.rivalGoneAt = 0;
    else if (!S.rivalGoneAt) S.rivalGoneAt = Date.now(); // el «hace Xs» se mide desde aquí
  }
  if (view.state === 'waiting') { if (!S.waitingSince) S.waitingSince = Date.now(); }
  else S.waitingSince = 0;
  if ((view.state === 'ready' || view.state === 'countdown') && view.you?.ready && view.rival?.ready
      && S.drumsFor !== view.rematchCount) {
    S.drumsFor = view.rematchCount;
    sndDrums(); // 🥁 los dos listos: la guerra va a empezar
  }
  switch (view.state) {
    case 'waiting':
    case 'ready': {
      // Repinta el lobby solo si cambió algo visible (no en cada poll).
      const key = `lobby:${view.state}:${view.you.ready}:${view.rival?.name ?? ''}:${view.rival?.ready ?? ''}:${view.rival?.connected ?? ''}:${view.rematchCount}`;
      if (S.screen !== key) { screenLobby(view); S.screen = key; }
      break;
    }
    case 'countdown':
      if (S.screen !== 'countdown') screenCountdown();
      break;
    case 'playing':
    case 'suddendeath':
      if (S.screen !== 'battle') screenBattle(view);
      if (view.state === 'suddendeath' && prevState === 'playing' && S._sdAnnouncedFor !== view.suddenDeath?.endsAt) {
        // La entrada en muerte súbita se anuncia a lo grande, una sola vez.
        S._sdAnnouncedFor = view.suddenDeath?.endsAt;
        directorDo('suddenDeath'); // concentración extrema en el ring
        warEvent('💥 ¡MUERTE SÚBITA! El primer acierto gana', 'warn');
        sndDrums();
        vibrate([80, 60, 80]);
      }
      updateHud(view);
      if (view.mode === 'combat' || view.mode === 'coliseo') renderCombat(view);
      else if (Date.now() >= S.feedbackUntil) renderQuestion(view);
      break;
    case 'finished':
    case 'abandoned': {
      const key = `results:${view.results?.finishedAt}`;
      if (S.screen !== key) {
        if (S.screen === 'battle' && !calmMode()) {
          // Cámara lenta falsa: 650 ms de «¡TIEMPO!» congelado antes del veredicto.
          S.screen = 'freeze';
          show(`<div class="pvp-freeze"><div class="pvp-freeze-num">¡TIEMPO!</div>
            <p class="pvp-lede">Contando los golpes…</p></div>`, 'freeze');
          drumHit(0, 0.24);
          const frozen = view;
          setTimeout(() => {
            if (S.screen !== 'freeze') return;
            screenResults(frozen);
            S.screen = key;
            onResultsShown(frozen);
          }, 650);
        } else {
          screenResults(view);
          S.screen = key;
          onResultsShown(view);
        }
      }
      else { // actualiza solo el estado de la revancha sin repintar todo
        const status = $('[data-rematch-status]');
        if (status && view.rival?.rematchVote && !view.you.rematchVote) {
          status.textContent = '¡Tu rival quiere revancha!';
          status.classList.add('pvp-rematch-alert'); // pulsa: presión social sana
        }
        const btn = $('[data-act="rematch"]');
        if (btn && view.rival?.rematchVote && !view.you.rematchVote) btn.classList.add('pvp-rematch-alert');
      }
      break;
    }
    case 'expired':
      showMessage('Desafío caducado',
        'Este desafío ha terminado. Pide a tu amigo que te envíe uno nuevo.', { retry: true });
      break;
    case 'cancelled':
      showMessage('Sala cerrada', 'El desafío se canceló antes de empezar.', { retry: true });
      break;
  }
}

/**
 * Tras pintar los resultados: actualiza el registro de la sesión contra
 * este rival («vas 2-1 contra María») y suena el cierre que toque
 * (la fanfarria de victoria la dispara screenResults).
 */
function onResultsShown(view) {
  const r = view.results;
  if (!r) return;
  const me = S.role === 'host' ? r.host : r.guest;
  const rival = S.role === 'host' ? r.guest : r.host;
  const live = $('[data-live]');
  if (live) live.textContent = r.winner === 'draw' ? 'Resultado: empate' : r.winner === S.role ? 'Resultado: ganaste' : `Resultado: ganó ${rival.name}`;
  if (r.winner !== 'draw' && r.winner !== S.role) sndLose(); // derrota sobria, sin burla
  const recordEl = $('[data-record]');
  // Registro local persistente, UNA sola vez por partida: la marca vive en
  // localStorage para que ni una recarga (recuperación de sesión) la duplique.
  let already = false;
  try { already = localStorage.getItem(RECORDED_KEY) === String(r.finishedAt); } catch { /* sin storage: manda la marca en memoria */ }
  if (already || S.recordedFor === r.finishedAt) {
    if (recordEl) recordEl.textContent = r.practice
      ? '🤖 Práctica guardada en Mis batallas con su marca: no cuenta en series ni en récords contra humanos.'
      : `🗡️ Contra ${rival.name} vas ${sessionRecord(rival.name).w}–${sessionRecord(rival.name).l}${sessionRecord(rival.name).d ? ` (${sessionRecord(rival.name).d} empates)` : ''} en total (este teléfono).`;
    return;
  }
  S.recordedFor = r.finishedAt;
  try { localStorage.setItem(RECORDED_KEY, String(r.finishedAt)); } catch { /* idem */ }
  const { series, newMilestones } = EXP.recordMatch(localStorage, {
    at: r.finishedAt ?? Date.now(),
    mode: r.mode ?? view.mode,
    rival: rival.name,
    myScore: me.score,
    rivalScore: rival.score,
    outcome: EXP.outcomeOf(r.winner, S.role),
    bestCombo: me.bestCombo,
    suddenDeath: r.winnerReason === 'suddendeath',
    practice: !!r.practice, // contra la IA: historial sí, serie contra humanos no
    mistakes: me.mistakes,
  });
  if (recordEl) recordEl.textContent = r.practice
    ? '🤖 Práctica guardada en Mis batallas con su marca: no cuenta en series ni en récords contra humanos.'
    : `🗡️ Contra ${rival.name} vas ${series.w}–${series.l}${series.d ? ` (${series.d} empates)` : ''} en total (este teléfono).`;
  if (newMilestones.length) {
    const el = $('[data-milestone]');
    if (el) {
      el.hidden = false;
      el.textContent = `🎉 Hito desbloqueado: ${newMilestones.map((m) => m.label).join(' · ')}`;
    }
    pushFeed('🏅', `Hito: ${newMilestones.map((m) => m.label).join(' · ')}`);
  }
}

async function poll() {
  if (!S.roomId || !S.playerToken) return;
  const t0 = performance.now();
  try {
    const view = await api(`/pvp-api/rooms/${S.roomId}/state`, { token: S.playerToken });
    S.lastPingMs = Math.round(performance.now() - t0); // latido de conexión aproximado
    if (S.failures) { S.failures = 0; hideConnBanner(); }
    updateConnDot();
    applyView(view);
  } catch (e) {
    if (e.status === 404 || e.status === 401) {
      // Render se reinició y la sala en memoria se perdió: honesto y claro.
      clearSession();
      S.roomId = S.playerToken = null;
      showMessage('La sala se cerró',
        'El servidor se reinició y esta batalla ya no existe. Crea un desafío nuevo: tarda 10 segundos.',
        { retry: true, code: 'sala-404' });
    } else {
      // Red pasajera: backoff 1s/2s/4s y banner NO bloqueante con el intento.
      S.failures++;
      logError(e, 'poll');
      showConnBanner(`📡 Conexión perdida… reconectando (intento ${S.failures}). Tu partida sigue viva en el servidor.`);
      updateConnDot();
    }
  } finally {
    scheduleNextPoll();
  }
}

/** Programa el siguiente poll: ritmo según estado + backoff si hay fallos. */
function scheduleNextPoll() {
  if (!S.polling) return;
  clearTimeout(S.pollTimer);
  S.pollTimer = setTimeout(poll, EXP.pollIntervalFor(S.view?.state, S.failures));
}

/** Reloj local de 100 ms: caducidad, cuenta atrás y cronómetro de batalla. */

function tick() {
  const view = S.view;
  if (!view) return;
  const t = serverNow();
  // «Visto por última vez»: el servidor solo dice conectado sí/no (<10 s);
  // el «hace Xs» se mide en este teléfono desde que la señal cayó.
  const ls = $('[data-lastseen]');
  if (ls) {
    ls.textContent = view.rival && !view.rival.connected && S.rivalGoneAt
      ? `sin conexión desde hace ${Math.max(1, Math.round((Date.now() - S.rivalGoneAt) / 1000))} s` : '';
  }
  if (view.state === 'waiting') {
    const el = $('[data-expiry]');
    if (el) {
      const left = Math.max(0, view.inviteExpiresAt - t);
      el.textContent = `${Math.floor(left / 60000)}:${String(Math.floor(left / 1000) % 60).padStart(2, '0')}`;
      const ring = $('[data-ring]');
      if (ring) {
        const frac = Math.max(0, Math.min(1, left / 900000)); // anillo de los 15 min
        ring.style.strokeDashoffset = (163.36 * (1 - frac)).toFixed(1);
      }
    }
    // A los 60 s sin rival: sugerencia amable de compartir otra vez.
    const hint = $('[data-reshare-hint]');
    if (hint) hint.hidden = !(S.waitingSince && Date.now() - S.waitingSince > 60000);
  } else if (view.state === 'countdown') {
    const el = $('[data-count]');
    if (!el) return;
    const leftMs = view.startsAt - t;
    const n = Math.ceil(leftMs / 1000);
    const label = leftMs <= 0 ? '¡TIME RUSH!' : String(Math.min(3, Math.max(1, n)));
    if (label !== S.lastCount) {
      S.lastCount = label;
      el.textContent = label;
      el.classList.toggle('go', leftMs <= 0);
      el.style.animation = 'none';
      void el.offsetWidth;
      el.style.animation = '';
      drumHit(0, leftMs <= 0 ? 0.26 : 0.18); // tambor de guerra en cada número
      sndCount(leftMs <= 0);
      vibrate(leftMs <= 0 ? 120 : 40);
    }
  } else if (view.state === 'playing' || view.state === 'suddendeath') {
    const inSd = view.state === 'suddendeath';
    const totalMs = inSd ? 15000 : view.battleMs;
    const leftMs = Math.max(0, view.endsAt - t);
    const timeEl = $('[data-time]');
    if (timeEl) timeEl.textContent = Math.ceil(leftMs / 1000);
    $('[data-clock]')?.classList.toggle('low', leftMs <= 10000);
    const bar = $('[data-timebar]');
    if (bar) bar.style.width = `${(leftMs / totalMs) * 100}%`;
    // Banner de muerte súbita (con la cuenta del bloqueo, si lo hay).
    const sdEl = $('[data-sd]');
    if (sdEl) {
      sdEl.hidden = !inSd;
      if (inSd) {
        const lk = view.suddenDeath?.myLockedMs ?? 0;
        sdEl.textContent = lk > 0
          ? `💥 MUERTE SÚBITA · estás bloqueado: ${Math.ceil(lk / 1000)} s…`
          : '💥 MUERTE SÚBITA · ¡el primer acierto gana!';
      }
    }
    const W = S.war;
    if (!W) return;
    // Mitad de partida: aviso sonoro y visual una sola vez.
    if (!inSd && !W.halfShown && view.startsAt && t - view.startsAt >= view.battleMs / 2) {
      W.halfShown = true;
      warEvent('⏱️ ¡MITAD DE PARTIDA!');
      drumHit(0, 0.2);
    }
    // Últimos 10 s: tick por segundo, borde que respira; últimos 5: latido.
    const sec = Math.ceil(leftMs / 1000);
    if (leftMs <= 10000 && leftMs > 0 && sec !== W.lastSecond) {
      W.lastSecond = sec;
      directorDo('lowTime'); // los dos luchadores apuran (el director lo hace una sola vez)
      sndTickWar();
      if (leftMs <= 5000) { sndHeart(); vibrate(35); }
      // Cuerpo a cuerpo: final apretado (<50) en los últimos 10 s.
      const diffNow = Math.abs((view.you?.score ?? 0) - (view.rival?.score ?? 0));
      if (!W.closeShown && diffNow < 50) {
        W.closeShown = true;
        directorDo('closeCombat'); // concentrados y pegados al centro del ring
        warEvent('🔥 ¡CUERPO A CUERPO!', 'warn');
        $('[data-vignette]')?.classList.add('gold');
      }
    }
    $('[data-vignette]')?.classList.toggle('breathing', leftMs <= 10000 && leftMs > 0);
  }
}

function startLoops() {
  stopLoops();
  S.polling = true;
  S.failures = 0;
  S.tickTimer = setInterval(tick, 100);
}
function stopLoops() {
  S.polling = false;
  clearTimeout(S.pollTimer);
  clearInterval(S.tickTimer);
  S.pollTimer = S.tickTimer = null;
}

// --- Acciones (delegación de clics) ------------------------------------------
async function leaveAndClose() {
  const { roomId, playerToken } = S;
  closeOverlay();
  if (roomId && playerToken) {
    api(`/pvp-api/rooms/${roomId}/leave`, { method: 'POST', token: playerToken, body: {} }).catch(() => {});
  }
  S.roomId = S.playerToken = S.inviteToken = S.role = S.view = null;
}

function shareText() {
  const mode = S.view?.mode ?? S.modeChoice;
  return EXP.shareInviteText(mode, inviteUrl()); // texto distinto por modalidad (exp.mjs)
}

// --- Diversión: poderes, doble o nada y reacciones (el servidor valida) ----
/** Marca un mini-objetivo como cumplido (check visual + memoria local). */
function markGoalDone(id) {
  const F = S.fun ?? (S.fun = freshFun());
  if (F.goals[id]) return;
  F.goals[id] = true;
  const li = $(`[data-goal="${id}"]`);
  if (li) { li.textContent = li.textContent.replace('⬜', '✅'); li.classList.add('done'); }
}

async function usePowerAction(power, btn) {
  const meta = POWER_META[power];
  if (!meta || !S.roomId) return;
  btn.disabled = true;
  try {
    const r = await api(`/pvp-api/rooms/${S.roomId}/power`, {
      method: 'POST', token: S.playerToken, body: { power },
    });
    const F = S.fun ?? (S.fun = freshFun());
    F.powersUsed[power] = (F.powersUsed[power] ?? 0) + 1;
    directorDo('myPower', power); // tu gesto y el efecto del poder en el ring
    markGoalDone('power');
    if (S.view) {
      S.view.you.powers = r.powers;
      if (r.question) S.view.question = r.question;
    }
    const fb = $('[data-feedback]');
    if (power === 'escudo') { if (fb) { fb.textContent = '🛡️ Escudo ARMADO: tu próximo fallo no romperá tu racha.'; fb.className = 'pvp-feedback good'; } sndClickUi(); }
    if (power === 'doble') { if (fb) { fb.textContent = '✖️2 ARMADO: tu próximo acierto vale DOBLE.'; fb.className = 'pvp-feedback good'; } sndClickUi(); }
    if (power === 'lupa') {
      F.hintFor = { qIndex: S.view?.question?.qIndex ?? -1, letter: r.hint };
      S.questionKey = ''; renderQuestion(S.view); // repinta con la pista
      if (fb) { fb.textContent = `🔍 La respuesta empieza por «${r.hint}»`; fb.className = 'pvp-feedback good'; }
    }
    if (power === 'cincuenta') {
      S.questionKey = ''; renderQuestion(S.view); // repinta con las eliminadas
      if (fb) { fb.textContent = '🎯 ¡50/50! Dos opciones falsas fuera. Ahora es entre dos.'; fb.className = 'pvp-feedback good'; }
      sndClickUi();
    }
    if (power === 'comodin') {
      F.revealFor = { qIndex: S.view?.question?.qIndex ?? -1, text: r.reveal };
      S.questionKey = ''; renderQuestion(S.view);
      if (fb) { fb.textContent = '🃏 Comodín: la frase, también por escrito.'; fb.className = 'pvp-feedback good'; }
    }
    if (power === 'segunda') {
      S.questionKey = '';
      S.feedbackUntil = 0;
      renderQuestion(S.view); // la pregunta fallada, otra vez delante
      if (fb) { fb.textContent = '⏪ Segunda oportunidad: la misma pregunta. 50 puntos si aciertas.'; fb.className = 'pvp-feedback good'; }
      sndMirror();
    }
    if (S.view) updateHud(S.view);
  } catch (e) {
    logError(e, 'usar poder');
    const fb = $('[data-feedback]');
    if (fb) { fb.textContent = `${meta.icon} ${e.message}`; fb.className = 'pvp-feedback bad'; }
  } finally {
    if (btn.isConnected) btn.disabled = false;
  }
}

async function gambleAction(btn) {
  const qIndex = S.view?.question?.qIndex;
  if (!S.roomId || qIndex == null) return;
  btn.disabled = true;
  try {
    const r = await api(`/pvp-api/rooms/${S.roomId}/gamble`, {
      method: 'POST', token: S.playerToken, body: { qIndex },
    });
    const fb = $('[data-feedback]');
    if (r.berserker) {
      // 🩸 Práctica: estado Modo Berserker 6 s ×2/×2 (servidor manda).
      if (S.view?.you) {
        S.view.you.berserkUntil = r.berserker.endsAt;
        S.view.you.berserkReadyAt = r.berserker.readyAt;
      }
      directorDo('myPower', 'gamble');
      btn.outerHTML = '<span class="pvp-power armed">🩸 ¡MODO BERSERKER! Pegas ×2 · recibes ×2 — 6…</span>';
      if (fb) { fb.textContent = '🩸 ¡MODO BERSERKER! Pegas el doble y recibes el doble durante 6 segundos.'; fb.className = 'pvp-feedback good'; }
      sndBell(); vibrate(50); return;
    }
    if (S.view?.you) S.view.you.gambleUsed = true;
    directorDo('myPower', 'gamble'); // aura dorada de riesgo sobre tu luchador
    btn.outerHTML = '<span class="pvp-power armed">🎲 DOBLE O NADA · ACTIVADO</span>';
    if (fb) { fb.textContent = '🎲 ¡Doble o nada ACTIVADO en esta pregunta! Acierto ×2 · fallo −50.'; fb.className = 'pvp-feedback good'; }
    sndBell();
    vibrate(50);
  } catch (e) {
    logError(e, 'doble o nada / modo berserker');
    const fb = $('[data-feedback]');
    if (fb) { fb.textContent = `🩸 ${e.message}`; fb.className = 'pvp-feedback bad'; }
    if (btn.isConnected) btn.disabled = false;
  }
}

async function reactAction(emoji, btn) {
  if (!S.roomId) return;
  btn.disabled = true;
  setTimeout(() => { if (btn.isConnected) btn.disabled = false; }, 3000); // enfriamiento local espejo
  try {
    await api(`/pvp-api/rooms/${S.roomId}/react`, {
      method: 'POST', token: S.playerToken, body: { emoji },
    });
    floatEmoji('me', emoji);
    sndHorn();
  } catch (e) {
    // Cooldown del servidor o sala cerrada: la reacción es adorno, no se llora por ella.
    if (e.code !== 'reaccion_cooldown') logError(e, 'reacción');
  }
}

/**
 * 🩸 Modo Berserker contra la IA (gran juego único por asaltos). Práctica
 * por ahora: la rotación PvP oficial no cambia hasta la confirmación de
 * emoción y el servidor autoritativo (ver blueprint TIMERUSH-MODO-BERSERKER).
 */
function screenBerserker(mode = 'rounds') {
  stopLoops();
  S.director = createBattleDirector();
  const myName = savedName() || 'Tú';
  const rivalName = 'La Vecina Competitiva';
  // FUSIÓN (fundador 09:02): el Modo Berserker vive DENTRO de la pantalla
  // del duelo que ya le gusta — ring con personajes, nombres, vida,
  // reloj y reacciones — y los asaltos rotan donde iban las opciones.
  show(`<div class="pvp-card pvp-battlecard arena-griega" data-fusion-card>
    <div class="pvp-stage pvp-fusion-stage" data-stage></div>
    <div class="pvp-fusion-names"><span class="ag-plate">${esc(myName).toUpperCase()}</span>
      <span class="ag-center"><b data-fusion-clock class="pvp-fusion-clock">${mode === 'pairs' ? '60' : '20'}</b><span class="ag-round" data-fusion-round>${mode === 'pairs' ? 'PAREJAS INFINITAS' : 'PAREJAS'}</span></span>
      <span class="ag-plate rival" title="La Vecina · práctica contra IA">IA · VECINA</span></div>
    <div class="pvp-fusion-hud">
      <div class="pvp-hp" aria-hidden="true">
        <span class="pvp-hp-num"><img class="ag-heart" src="./arena/heart.jpg" alt="" aria-hidden="true"><b data-fusion-myhp>1000</b></span>
        <div class="pvp-beam" data-fusion-beam><i class="pvp-beam-flow me" data-fusion-mybeam></i>
          <i class="pvp-beam-flow rival" data-fusion-rivalbeam></i>
          <i class="pvp-beam-core" data-fusion-core>✦</i></div>
        <span class="pvp-hp-num"><b data-fusion-rivalhp>1000</b><img class="ag-heart" src="./arena/heart.jpg" alt="" aria-hidden="true"></span>
      </div>
      <div class="pvp-fusion-charge" data-fusion-charge>
        <img class="ag-cubierto-ico" src="./arena/sym-breaker.jpg" alt="" aria-hidden="true">
        <div class="track"><i data-fusion-chargebar></i></div>
        <b data-fusion-charge-state></b>
      </div>
    </div>
    <div data-berserker>Cargando la arena…</div>
    <div class="pvp-battlefoot">
      <div class="pvp-reactions" role="group" aria-label="Reacciones rápidas">
        ${['😤', '🔥', '👏', '😅'].map((e) => `<button type="button" class="pvp-react" data-act="fusion-react" data-emoji="${e}" aria-label="Reaccionar ${e}">${e}</button>`).join('')}
      </div>
      <button type="button" class="duel-mute" data-act="mute" aria-label="${S.muted ? 'Activar sonidos' : 'Silenciar sonidos'}">${S.muted ? '🔇' : '🔊'}</button>
      <button type="button" class="pvp-btn ghost" data-act="fusion-exit">Salir</button>
    </div>
  </div>`, 'berserker');
  setupStage('battle');
  directorDo('start');
  const speed = Number(new URLSearchParams(location.search).get('speed')) || 1;
  let lastMyHp = 1000; let lastRivalHp = 1000; let lastReactAt = 0;
  const paintFusion = (st) => {
    const set = (sel, txt) => { const el = $(sel); if (el) el.textContent = txt; };
    const width = (sel, pct) => { const el = $(sel);
      if (el) el.style.width = `${Math.max(0, Math.min(100, pct))}%`; };
    fightAudio(!st.finished, S.muted);
    if (st.finished) {
      const label = $('.duel-lead');
      if (label) label.textContent = st.winner === 'player' ? 'Victoria' : 'Fin';
      S.overlay.classList.remove('duel-critical');
    } else paintDuel(S.overlay, st.playerHp, st.rivalHp, calmMode());
    $('[data-fusion-charge]')?.classList.toggle('counter', st.ahora && !st.finished);
    set('[data-fusion-myhp]', String(st.playerHp));
    set('[data-fusion-rivalhp]', String(st.rivalHp));
    const total = Math.max(1, st.playerHp + st.rivalHp);
    // Barra de quién va ganando: cada color ocupa su parte proporcional
    // de la vida total y la estrella marca la frontera exacta (a
    // 1000/1000, centro exacto). La muesca central fija deja ver el
    // desplazamiento de un vistazo.
    const share = st.playerHp / total * 100;
    width('[data-fusion-mybeam]', share);
    width('[data-fusion-rivalbeam]', 100 - share);
    const beam = $('[data-fusion-beam]'); const core = $('[data-fusion-core]');
    if (core) core.style.left = `${share}%`;
    if (beam) beam.dataset.lead = st.playerHp > st.rivalHp ? 'me'
      : st.rivalHp > st.playerHp ? 'rival' : 'tie';
    set('[data-fusion-clock]', String(Math.ceil(st.clockLeftMs / 1000)));
    set('[data-fusion-round]', st.roundName.replace(/^[\S]+\s/, '').toUpperCase());
    const charging = st.rivalState === 'charging' && !st.finished;
    width('[data-fusion-chargebar]', (charging ? st.chargeProgress : 0) * 100);
    const bar = $('[data-fusion-chargebar]');
    if (bar) bar.style.background =
      `hsl(${Math.round(48 - st.chargeProgress * 48)} 95% 48%)`;
    set('[data-fusion-charge-state]', st.finished ? ''
      : st.ahora ? 'CONTRA ×1,4' : charging ? '¡CARGANDO!' : st.rivalState === 'exposed' ? 'EXPUESTO'
        : st.berserk.rivalActive ? '🩸 ¡BERSERKER!' : st.rivalGuard > 0 ? 'CUBIERTO' : '');
    const card = $('[data-fusion-card]');
    if (card) {
      card.classList.toggle('pvp-fusion-burning',
        (st.berserk.playerActive || st.round === 'berserker') && !st.finished);
      card.classList.toggle('pvp-fusion-shield', st.invulnerable && !st.finished);
    }
    // Los personajes reaccionan a los golpes reales (director del duelo).
    const now = Date.now();
    if (now - lastReactAt > 700 && !st.finished) {
      if (st.rivalHp < lastRivalHp) {
        directorDo('myCorrect', { combo: 1, points: lastRivalHp - st.rivalHp });
        lastReactAt = now;
      } else if (st.playerHp < lastMyHp) {
        sfxFile('impacto', .52);
        directorDo('rivalCorrect', { points: lastMyHp - st.playerHp });
        lastReactAt = now;
      }
    }
    if (st.playerHp !== lastMyHp && !st.finished) {
      const stage = $('[data-stage]');
      const plate = document.querySelector('.arena-griega .ag-plate');
      if (stage) {
        const num = document.createElement('b');
        const delta = st.playerHp - lastMyHp;
        num.className = `bk-float-dmg ag-float-mine ${delta > 0 ? 'ag-heal' : ''}`;
        num.textContent = delta > 0 ? `+${delta}` : `−${-delta}`;
        stage.appendChild(num); setTimeout(() => num.remove(), 900);
      }
      if (plate && st.playerHp < lastMyHp) {
        plate.classList.remove('ag-plate-shake'); void plate.offsetWidth;
        plate.classList.add('ag-plate-shake');
      }
    }
    lastMyHp = st.playerHp; lastRivalHp = st.rivalHp;
    // ⚡ Puñetazo en el ring: sacudida del escenario + daño flotante.
    if (st.impact && st.impact.seq !== paintFusion.lastImpactSeq) {
      paintFusion.lastImpactSeq = st.impact.seq;
      const stage = $('[data-stage]');
      if (stage) {
        stage.classList.remove('bk-stage-hit1', 'bk-stage-hit2', 'bk-stage-hit3');
        void stage.offsetWidth;
        stage.classList.add(`bk-stage-hit${Math.max(1, st.impact.tier)}`);
        const num = document.createElement('b');
        num.className = `bk-float-dmg bk-tier${st.impact.tier}`;
        num.textContent = `${st.impact.ahora ? '⚡' : ''}−${st.impact.damage}`;
        stage.appendChild(num);
        setTimeout(() => num.remove(), 820);
      }
    }
  };
  Promise.all([
    fetch('./combat-content.json?v=combat21').then((r) => r.json()),
    import('./berserker.mjs?v=duel1'),
  ]).then(([data, mod]) => {
    const host = $('[data-berserker]');
    if (!host) return;
    S.berserkerHandle = mod.mountBerserker(host, {
      corpus: data,
      isSoundEnabled: () => !S.muted,
      timeScale: Math.min(20, Math.max(0.25, speed)),
      startRound: new URLSearchParams(location.search).get('round'),
      mode,
      fusion: true,
      onState: paintFusion,
      onVoice: duckFight,
      onExit: () => screenHostForm(),
    });
  }).catch(() => {
    const host = $('[data-berserker]');
    if (host) host.textContent = 'No se pudo cargar la pelea. Recarga la página.';
  });
}

async function onClick(event) {
  const btn = event.target.closest('[data-act]');
  if (!btn) return;
  // El fondo del modal «Cómo jugar» cierra; su interior, no.
  if (btn.hasAttribute('data-how') && event.target !== btn) return;
  const act = btn.dataset.act;
  if (btn.classList.contains('pvp-btn') && act !== 'mute') sndClickUi(); // click UI de guerra
  try {
    if (act === 'mute') {
      S.muted = !S.muted;
      fightAudio(S.screen === 'battle' || (S.screen === 'berserker' && !S.berserkerHandle?.view().finished), S.muted);
      for (const toggle of S.overlay.querySelectorAll('[data-act="mute"]')) {
        if (!toggle.querySelector('img')) toggle.textContent = S.muted ? '🔇' : '🔊';
        toggle.setAttribute('aria-label', S.muted ? 'Activar sonidos' : 'Silenciar sonidos');
      }
      localStorage.setItem(MUTE_KEY, S.muted ? '1' : '0');
      // En la barra Coliseo el botón lleva un icono generado: se marca
      // el estado con clase/aria sin destruir la imagen.
      if (btn.querySelector('img')) {
        btn.classList.toggle('is-muted', S.muted);
        btn.setAttribute('aria-pressed', String(S.muted));
      }
      btn.setAttribute('aria-label', S.muted ? 'Activar sonidos' : 'Silenciar sonidos');
    } else if (act === 'settings') {
      const panel = $('[data-settings]');
      if (panel) {
        panel.hidden = !panel.hidden;
        btn.setAttribute('aria-expanded', String(!panel.hidden));
      }
    } else if (act === 'duel-friend') {
      S.modeChoice = 'combat';
      screenHostForm();
      $('[data-act="coliseo-retar"]')?.click();
    } else if (act === 'coliseo-retar' || act === 'coliseo-clasicos') {
      // Ambos despliegan el MISMO formulario clásico (sin duplicar
      // handlers ni ids); se diferencian en destino y foco: «Retar»
      // lleva directo a tu apodo para crear la sala y compartirla,
      // «Modos clásicos» a la elección de modalidad.
      const classic = $('#pvpClassic');
      if (classic) {
        const open = !classic.open;
        classic.open = open;
        S.overlay.querySelectorAll('[data-act="coliseo-retar"],[data-act="coliseo-clasicos"]')
          .forEach((b) => b.setAttribute('aria-expanded', String(open)));
        if (open) {
          if (act === 'coliseo-retar' && S.modeChoice === 'battle') {
            const combat = classic.querySelector('input[value="combat"]');
            if (combat && !combat.disabled) { combat.checked = true; S.modeChoice = 'combat'; }
          }
          const dest = act === 'coliseo-retar' ? $('#pvpName') : classic.querySelector('summary');
          dest?.scrollIntoView({ behavior: 'smooth', block: act === 'coliseo-retar' ? 'center' : 'start' });
          if (act === 'coliseo-retar') setTimeout(() => $('#pvpName')?.focus({ preventScroll: true }), 350);
        }
      }
    } else if (act === 'coliseo-how') {
      const modal = $('[data-how]');
      if (modal) { modal.hidden = false; modal.querySelector('.col-how-x')?.focus(); }
    } else if (act === 'coliseo-how-close') {
      const modal = $('[data-how]');
      if (modal) { modal.hidden = true; $('[data-act="coliseo-how"]')?.focus(); }
    } else if (act === 'set-celeb') {
      const order = ['confetti', 'words', 'drums'];
      const next = order[(order.indexOf(S.settings.celeb) + 1) % order.length];
      S.settings.celeb = next;
      saveSettings();
      btn.innerHTML = `🎉 Celebración al ganar: <b>${{ confetti: '🎊 Confeti', words: '🔤 Lluvia de palabras', drums: '🥁 Tambores' }[next]}</b> (toca para cambiar)`;
      sndClickUi();
    } else if (act === 'cry-chip') {
      const input = $('#pvpCry');
      if (input) { input.value = btn.dataset.cry; input.focus(); }
    } else if (act === 'power') {
      usePowerAction(btn.dataset.power, btn);
    } else if (act === 'gamble') {
      gambleAction(btn);
    } else if (act === 'react') {
      reactAction(btn.dataset.emoji, btn);
    } else if (act === 'pose') {
      S.pose = btn.dataset.pose;
      directorDo('pose', S.pose); // tu luchador adopta la pose que TÚ elegiste
      const box = $('[data-posebox]');
      if (box) {
        box.innerHTML = S.pose === 'drama'
          ? '<p class="pvp-warline">🎭 Pose dramática: caíste como un héroe de telenovela. La revancha te vengará.</p>'
          : '<p class="pvp-warline">😂 Pose divertida: te ríes, repasas y vuelves. Así se aprende.</p>';
      }
    } else if (act.startsWith('set-')) {
      const key = { 'set-bigtext': 'bigText', 'set-calm': 'calm', 'set-cb': 'cb', 'set-vibrate': 'vibrate' }[act];
      if (key) {
        S.settings[key] = !S.settings[key];
        saveSettings();
        applySettings();
        btn.setAttribute('aria-pressed', String(S.settings[key]));
        btn.textContent = `${S.settings[key] ? '✅' : '⬜'} ${btn.textContent.replace(/^[✅⬜]\s*/, '')}`;
      }
    } else if (act === 'activate-sound') {
      try { audioCtx ??= new (window.AudioContext || window.webkitAudioContext)(); await audioCtx.resume(); } catch { /* sin audio */ }
      const hint = $('[data-audiohint]');
      if (hint) hint.hidden = true;
      sndClickUi();
    } else if (act === 'sound-test') {
      sfxFile('correct_0', 0.8);
      const hint = $('[data-soundhint]');
      if (hint) hint.textContent = '🔊 Si escuchaste tres tonos, tu sonido está listo.';
    } else if (act === 'nick-chip') {
      const input = $('#pvpName');
      if (input) {
        input.value = btn.dataset.name;
        input.focus();
        const hint = $('[data-nickhint]');
        if (hint) hint.textContent = EXP.validateNickname(input.value).warning ?? '';
      }
    } else if (act === 'rival-notice') {
      S.rivalTarget = btn.dataset.name ?? '';
      S.modeChoice = btn.dataset.mode === 'race' ? 'race' : S.modeChoice;
      screenHostForm();
    } else if (act === 'preview') {
      const box = $('[data-preview]');
      if (box) box.hidden = !box.hidden;
    } else if (act === 'history') {
      screenHistory();
    } else if (act === 'history-back') {
      screenHostForm();
    } else if (act === 'history-mistakes') {
      const box = $('[data-hmistakes]');
      if (box) box.hidden = !box.hidden;
    } else if (act === 'history-clear') {
      if (btn.dataset.armed) {
        EXP.clearHistory(localStorage);
        try { localStorage.removeItem(RECORDED_KEY); } catch { /* idem */ }
        screenHistory();
      } else {
        btn.dataset.armed = '1';
        btn.textContent = '⚠️ Toca otra vez para BORRAR todo tu historial';
      }
    } else if (act === 'close') {
      // En plena batalla, cerrar = abandonar: se deriva al botón de abandonar
      // para pasar por su confirmación en dos toques (sin salidas accidentales).
      if (['playing', 'suddendeath'].includes(S.view?.state) && Date.now() > S.confirmLeaveUntil) {
        const lb = $('[data-act="leave"]');
        if (lb) { lb.click(); lb.scrollIntoView({ block: 'center' }); return; }
      }
      if (S.roomId) leaveAndClose(); else closeOverlay();
    } else if (act === 'challenge') {
      stopLoops();
      S.roomId = S.playerToken = S.inviteToken = S.role = S.view = null;
      screenHostForm();
    } else if (act === 'create') {
      createRoom();
    } else if (act === 'fusion-react') {
      floatEmoji('me', btn.dataset.emoji); sndHorn();
      directorDo('myPower', 'gamble');
    } else if (act === 'fusion-exit') {
      screenHostForm();
    } else if (act === 'berserker') {
      screenBerserker('rounds');
    } else if (act === 'parejas') {
      screenBerserker('pairs');
    } else if (act === 'practice-create') {
      createPractice();
    } else if (act === 'accept') {
      acceptChallenge(btn.dataset.token);
    } else if (act === 'ready') {
      btn.disabled = true;
      btn.textContent = 'Esperando a tu rival…';
      sfxFile('tap', 0.5);
      const view = await api(`/pvp-api/rooms/${S.roomId}/ready`, { method: 'POST', token: S.playerToken, body: {} });
      applyView(view);
    } else if (act === 'answer') {
      answer(Number(btn.dataset.index), Number(btn.dataset.q), btn);
    } else if (act === 'hear') {
      directorDo('hear'); // Repetir Audio: Kelffren escucha contigo, con ondas
      speak(btn.dataset.text);
    } else if (act === 'leave') {
      // Salida en DOS toques: el primero avisa (tu rival lo verá), el segundo
      // sale de verdad vía /leave. Nada de abandonos accidentales.
      if (S.view && Date.now() > S.confirmLeaveUntil) {
        S.confirmLeaveUntil = Date.now() + 3500;
        const inBattle = ['playing', 'suddendeath', 'countdown'].includes(S.view.state);
        btn.dataset.orig = btn.textContent;
        btn.textContent = inBattle
          ? '⚠️ Toca otra vez para ABANDONAR (tu rival lo verá)'
          : '⚠️ Toca otra vez para salir (tu rival lo verá)';
        btn.classList.add('pvp-confirming');
        setTimeout(() => {
          if (btn.isConnected) { btn.classList.remove('pvp-confirming'); if (btn.dataset.orig) btn.textContent = btn.dataset.orig; }
        }, 3500);
        return;
      }
      S.confirmLeaveUntil = 0;
      leaveAndClose();
    } else if (act === 'rematch') {
      btn.disabled = true;
      btn.textContent = 'Esperando la revancha de tu rival…';
      const view = await api(`/pvp-api/rooms/${S.roomId}/rematch`, { method: 'POST', token: S.playerToken, body: {} });
      applyView(view);
    } else if (act === 'mistakes') {
      const box = $('[data-mistakes]');
      if (box) box.hidden = !box.hidden;
    } else if (act === 'convert-no' || act === 'convert-play') {
      S.convertDismissed = true;
      $('[data-convert]')?.remove();
      if (act === 'convert-play') $('[data-act="rematch"]')?.focus();
    } else if (act === 'share-result') {
      const r = S.view?.results;
      if (r) {
        const meR = S.role === 'host' ? r.host : r.guest;
        const rvR = S.role === 'host' ? r.guest : r.host;
        // Texto con la SERIE incluida (persistente): presumir récord vende la revancha.
        const text = EXP.shareResultText({
          mode: r.mode, outcome: EXP.outcomeOf(r.winner, S.role),
          myScore: meR.score, rivalScore: rvR.score, rivalName: rvR.name,
          series: r.practice ? undefined : sessionRecord(rvR.name), // la práctica no presume serie
          badge: S.funBadge || undefined, // tu premio de papel viaja en el texto
          url: `${location.origin}${location.pathname}`,
        });
        window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
      }
    } else if (act === 'copy-card') {
      const r = S.view?.results;
      if (r) {
        const meR = S.role === 'host' ? r.host : r.guest;
        const rvR = S.role === 'host' ? r.guest : r.host;
        await navigator.clipboard.writeText(EXP.resultCardText({
          mode: r.mode, outcome: EXP.outcomeOf(r.winner, S.role),
          myName: meR.name, rivalName: rvR.name,
          myScore: meR.score, rivalScore: rvR.score,
          accuracyPct: Math.round((meR.accuracy ?? 0) * 100),
          series: r.practice ? undefined : sessionRecord(rvR.name),
          suddenDeath: r.winnerReason === 'suddendeath',
        }));
        btn.textContent = '✅ Tarjeta copiada';
        setTimeout(() => { if (btn.isConnected) btn.textContent = '📋 Copiar tarjeta de resultado'; }, 2000);
      }
    } else if (act === 'share-back') {
      // «Revancha pública»: sala NUEVA en el mismo modo y su enlace por
      // WhatsApp — desafiar de vuelta sin salir de resultados.
      const mode = S.view?.results?.mode ?? S.view?.mode ?? 'battle';
      btn.disabled = true;
      btn.textContent = 'Creando la sala de la revancha…';
      await createRoomQuick(mode);
      const meta = ROOM_MODES[mode] ?? ROOM_MODES.battle;
      const text = `🔁 ¡REVANCHA! Lo de antes no cuenta. Te espero en una sala nueva de ${meta.name} (${meta.seconds} s), sin registrarte: ${inviteUrl()}`;
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
    } else if (act === 'share-whatsapp') {
      window.open(`https://wa.me/?text=${encodeURIComponent(shareText())}`, '_blank', 'noopener');
    } else if (act === 'share-native') {
      if (navigator.share) await navigator.share({ title: 'KELO Time Rush PvP', text: shareText(), url: inviteUrl() });
      else await navigator.clipboard.writeText(inviteUrl());
    } else if (act === 'share-copy') {
      await navigator.clipboard.writeText(inviteUrl());
      btn.textContent = '✅ Copiado';
      setTimeout(() => { btn.textContent = 'Copiar enlace'; }, 2000);
    }
  } catch (e) {
    if (e?.name !== 'AbortError') { // compartir cancelado no es error
      logError(e, 'acción');
      showError(e.message, e.code ?? e.status);
    }
  }
}

// --- Arranque ----------------------------------------------------------------
/** Teclado: 1–4 / A–D responden; Enter confirma listo/revancha/aceptar. */
function onKeydown(e) {
  if (!S.overlay || S.overlay.hidden) return;
  if (e.key === 'Escape') {
    const modal = $('[data-how]');
    if (modal && !modal.hidden) { modal.hidden = true; $('[data-act="coliseo-how"]')?.focus(); return; }
  }
  if (e.target?.matches?.('input, textarea, select')) return;
  if (S.screen === 'battle') {
    const map = { 1: 0, 2: 1, 3: 2, 4: 3, a: 0, b: 1, c: 2, d: 3, A: 0, B: 1, C: 2, D: 3 };
    if (e.key in map) {
      const b = S.overlay.querySelectorAll('.pvp-option')[map[e.key]];
      if (b && !b.disabled) { b.click(); e.preventDefault(); }
    }
  } else if (e.key === 'Enter') {
    const b = $('[data-act="ready"]:not([disabled])')
      ?? $('[data-act="rematch"]:not([disabled])')
      ?? $('[data-act="accept"]');
    if (b) { b.click(); e.preventDefault(); }
  }
}

function init() {
  bindFightAudio();
  // Portada: la tarjeta «Retar a un amigo» abre el Coliseo; sin botón suelto.
  const retarCard = document.querySelector('#portadaRetar');
  if (retarCard) retarCard.addEventListener('click', () => {
    S.modeChoice = 'combat';
    screenHostForm();
    $('[data-act="coliseo-retar"]')?.click();
  });
  const batallaBtn = document.querySelector('#portadaBatalla');
  if (batallaBtn) batallaBtn.addEventListener('click', screenHostForm);
  const startBtn = document.querySelector('#start');
  if (!retarCard && !batallaBtn && startBtn && !document.querySelector('.pvp-challenge-btn')) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pvp-challenge-btn';
    btn.textContent = '⚔️ Retar a un amigo';
    btn.addEventListener('click', screenHostForm);
    startBtn.after(btn);
  }
  // Listeners globales de la experiencia (una sola vez).
  document.addEventListener('keydown', onKeydown);
  document.addEventListener('input', (e) => {
    // Validación amable del apodo MIENTRAS escribes: avisa, nunca bloquea.
    if (e.target?.id === 'pvpName') {
      const hint = document.querySelector('[data-nickhint]');
      if (hint) hint.textContent = EXP.validateNickname(e.target.value).warning ?? '';
    }
  });
  document.addEventListener('visibilitychange', () => {
    // Pestaña oculta: animaciones en pausa (rendimiento) y fin del parpadeo.
    S.overlay?.classList.toggle('exp-paused', document.hidden);
    if (!document.hidden) {
      stopBlink();
      if (S.view) document.title = EXP.titleForState(S.view.state);
    }
  });
  addEventListener('offline', () => showConnBanner('📡 Estás sin conexión. En cuanto vuelva, seguimos solos.'));
  addEventListener('online', () => { hideConnBanner(); poll(); });
  addEventListener('beforeunload', (e) => {
    // Solo en plena partida: fuera de ella, cerrar es libre y sin sustos.
    if (['playing', 'suddendeath'].includes(S.view?.state)) { e.preventDefault(); e.returnValue = ''; }
  });

  if (new URLSearchParams(location.search).get('berserker') === '1') {
    screenBerserker('rounds');
    return;
  }
  if (new URLSearchParams(location.search).get('parejas') === '1') {
    screenBerserker('pairs');
    return;
  }
  if (new URLSearchParams(location.search).get('combat-lab') === '1') {
    openOverlay();
    show('<div class="pvp-card"><div data-combat-lab></div></div>', 'combat-lab');
    fetch('./combat-content.json?v=combat9').then((r) => r.json())
      .then((data) => mountCombatLab($('[data-combat-lab]'), {
        corpus: data,
        initialMechanic: new URLSearchParams(location.search).get('mechanic'),
      }))
      .catch(() => { const el = $('[data-combat-lab]'); if (el) el.textContent = 'No se pudo cargar el contenido del Lab.'; });
    return;
  }
  const launch = new URLSearchParams(location.search);
  const mode = launch.get('coliseo') === '1' ? 'coliseo' : launch.get('modo');
  if (['battle', 'race', 'combat', 'coliseo'].includes(mode)) {
    S.modeChoice = mode;
    screenHostForm();
    const classic = $('#pvpClassic');
    classic.open = true;
    S.overlay.querySelectorAll('[aria-controls="pvpClassic"]').forEach(button => button.setAttribute('aria-expanded', 'true'));
    requestAnimationFrame(() => classic.querySelector('input:checked')?.closest('label')?.scrollIntoView({ block: 'center' }));
    return;
  }
  const duel = new URLSearchParams(location.search).get('duel');
  if (duel) { screenGuestAccept(duel); return; }
  // Recuperación tras recargar: si había una sala viva guardada, se vuelve a
  // ella (en curso → batalla; terminada → resultados; muerta → aviso claro).
  const saved = loadSession();
  if (saved?.roomId && saved?.playerToken) {
    S.roomId = saved.roomId;
    S.playerToken = saved.playerToken;
    S.role = saved.role;
    S.inviteToken = saved.inviteToken ?? null;
    S.rivalWasPresent = saved.role === 'guest';
    show(`<div class="pvp-card">
      <p class="pvp-kicker">KELO Time Rush PvP</p>
      <h2 class="pvp-title" style="font-size:30px">Volviendo a tu batalla…</h2>
      <p class="pvp-lede">Reconectando con tu sala: si la partida sigue, vuelves a ella; si terminó, verás el resultado.</p>
      ${wakeHtml}
    </div>`, 'recovering');
    showWake();
    startLoops();
    poll();
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
