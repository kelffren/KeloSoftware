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

const DEFAULT_API = 'https://kelo-software-inbox.onrender.com';
const POLL_MS = 600;
const NAME_KEY = 'kelo-pvp-name';
const MUTE_KEY = 'kelo-pvp-muted';
const MODE_LABELS = ['TRADUCE AL ESPAÑOL', 'TRADUCE AL INGLÉS', 'ESCUCHA Y ELIGE'];
/** Modalidades de sala (nombres oficiales): «Duelo Relámpago» ('battle', 60 s)
   y «Carrera Time Rush» ('race', 45 s). El individual queda «Time Rush». */
const ROOM_MODES = {
  battle: { icon: '⚔️', name: 'Duelo Relámpago', seconds: 60, tagline: 'duelo directo' },
  race: { icon: '🏁', name: 'Carrera Time Rush', seconds: 45, tagline: 'cada uno a su ritmo, mismo examen' },
};
const roomMode = () => ROOM_MODES[S.view?.mode] ? S.view.mode : 'battle';
/** Multiplicadores y colores de fuego de la carrera (espejo de session.mjs). */
const RACE_MULT = [1, 1.5, 2, 3, 4, 5];
const FIRE_COLORS = ['#FFFFFF', '#FFD46A', '#FF9B36', '#FF5B25', '#FF3859', '#8CCFFF'];

/** Base de la API. Override solo para desarrollo: ?pvpapi=https://… o localhost. */
function apiBase() {
  const override = new URLSearchParams(location.search).get('pvpapi');
  if (override && (/^https:\/\//.test(override) || /^http:\/\/localhost(:\d+)?$/.test(override))) {
    return override.replace(/\/$/, '');
  }
  return DEFAULT_API;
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
  lastPingMs: null,     // latencia aprox. del último poll (latido de conexión)
  drumsFor: -1,         // rematchCount para el que ya sonaron los tambores del lobby
  muted: localStorage.getItem(MUTE_KEY) === '1',
  busy: false,
};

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
const sndCorrect = () => { beep(880, 0.1); beep(1318, 0.16, 'sine', 0.16, 0.07); };
const sndWrong = () => beep(196, 0.22, 'triangle', 0.14);
const sndCombo = () => [1046, 1318, 1568].forEach((f, i) => beep(f, 0.14, 'sine', 0.16, i * 0.07));
const sndCount = (go) => beep(go ? 1568 : 659, go ? 0.35 : 0.15, 'sine', 0.18);
const sndWin = () => [784, 988, 1175, 1568].forEach((f, i) => beep(f, 0.22, 'sine', 0.16, i * 0.13));
// --- «Batalla a muerte»: guerra sonora (todo WebAudio, sin archivos) --------
// Volumen maestro constante: los gains son los de siempre; lo que cambia es
// el timbre y el pitch, nunca un volumen que asuste ni tape la lección.
function drumHit(delay = 0, gain = 0.22) { beep(110, 0.2, 'sine', gain, delay); beep(58, 0.26, 'sine', gain * 0.9, delay); }
const sndDrums = () => { drumHit(0); drumHit(0.3); };                    // lobby: ambos listos
const sndHit = (combo = 0) => {                                          // golpe por acierto: el pitch sube con la racha
  const f = 480 + Math.min(combo, 12) * 55;
  beep(f, 0.07, 'square', 0.09); beep(f * 1.5, 0.1, 'sine', 0.12, 0.03);
};
const sndThreat = () => beep(150, 0.28, 'sawtooth', 0.05);               // el rival acierta: grave, amenaza
const sndTickWar = () => beep(990, 0.05, 'sine', 0.07);                  // tick de los últimos 10 s
const sndHeart = () => { beep(68, 0.1, 'sine', 0.2); beep(68, 0.09, 'sine', 0.15, 0.17); }; // latido últimos 5 s
const sndFanfare = () => [523, 659, 784, 1046, 1318].forEach((f, i) => beep(f, 0.24, 'triangle', 0.15, i * 0.11));
const sndLose = () => [392, 330, 262].forEach((f, i) => beep(f, 0.26, 'triangle', 0.09, i * 0.17));
const sndClickUi = () => beep(720, 0.04, 'sine', 0.05);
const sndFinalHit = () => { drumHit(0, 0.26); beep(1568, 0.42, 'sine', 0.17, 0.06); }; // el último golpe suena distinto

// --- «Batalla a muerte»: efectos visuales ligeros (DOM, sin canvas) --------
function fxPoint(el) {
  const r = el?.getBoundingClientRect();
  return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: innerWidth / 2, y: innerHeight / 3 };
}
/** Explosión de partículas sobre un elemento (acierto; doradas si es crítico). */
function spawnParticles(el, colors = ['#4ade80', '#fbbf24', '#ffffff'], n = 12) {
  if (reducedMotion || !el || !S.overlay) return;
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
  clearTimeout(S._warEventT);
  S._warEventT = setTimeout(() => el.classList.remove('show'), 2300);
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
  if (!el || reducedMotion) return;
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
  if (reducedMotion || !S.overlay) return;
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
/** Registro de la sesión contra este rival (sessionStorage): «vas 2-1 contra María». */
function sessionRecord(rivalName) {
  try { return { w: 0, l: 0, d: 0, ...JSON.parse(sessionStorage.getItem(`kelo-pvp-record:${rivalName}`) || '{}') }; }
  catch { return { w: 0, l: 0, d: 0 }; }
}
function saveSessionRecord(rivalName, rec) {
  try { sessionStorage.setItem(`kelo-pvp-record:${rivalName}`, JSON.stringify(rec)); } catch { /* sin storage se sigue */ }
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
const vibrate = (pattern) => { if (!reducedMotion) navigator.vibrate?.(pattern); };

/** Pronuncia el inglés (modo escucha y botón 🔊). Nunca lo tapa el silencio de efectos: es la lección. */
// Voces del navegador: llegan ASÍNCRONAS (getVoices() vacío hasta 'voiceschanged').
// Se precargan y se elige voz en-US explícita; si había algo sonando, se cancela y
// se espera un instante antes de hablar (speak() en el mismo tick que cancel()
// pierde la frase en iOS). Mismo arreglo probado en el motor principal (PR #187).
let pvpVoices = [];
function pvpRefreshVoices() { try { const v = speechSynthesis.getVoices(); if (v.length) pvpVoices = v; } catch { /* sin voces: se sigue jugando */ } }
try { pvpRefreshVoices(); speechSynthesis.addEventListener?.('voiceschanged', pvpRefreshVoices); } catch { /* idem */ }
function speak(text, lang = 'en-US') {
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
    const r = resolveReading(item, q.mode, libraryManifest);
    if (r.url) {
      const clip = new Audio(r.url);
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
  stopLoops();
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

function shell(inner) {
  return `<div class="pvp-shell">
    <div class="pvp-topbar">
      <span class="pvp-brand">KELO <b>TIME RUSH</b> · PvP</span>
      <span>
        <button type="button" class="pvp-iconbtn" data-act="mute" aria-label="${S.muted ? 'Activar sonidos' : 'Silenciar efectos'}">${S.muted ? '🔇' : '🔊'}</button>
        <button type="button" class="pvp-iconbtn" data-act="close" aria-label="Cerrar">✕</button>
      </span>
    </div>${inner}</div>`;
}

function show(html, screen, focusSel) {
  openOverlay();
  S.screen = screen;
  S.overlay.innerHTML = shell(html);
  S.overlay.scrollTop = 0;
  if (focusSel) $(focusSel)?.focus({ preventScroll: true });
}

function showMessage(title, text, { retry = false } = {}) {
  stopLoops();
  show(`<div class="pvp-card">
    <p class="pvp-kicker">KELO Time Rush PvP</p>
    <h2 class="pvp-title">${esc(title)}</h2>
    <p class="pvp-lede">${esc(text)}</p>
    ${retry ? '<button type="button" class="pvp-btn" data-act="challenge">⚔️ Retar a un amigo</button>' : ''}
    <button type="button" class="pvp-btn ${retry ? 'secondary' : ''}" data-act="close">Volver a Time Rush</button>
  </div>`, 'message', '.pvp-btn');
}

const wakeHtml = '<p class="pvp-wake" data-wake hidden>Despertando el servidor… puede tardar unos segundos ☕</p>';
const showWake = () => { const w = $('[data-wake]'); if (w) w.hidden = false; };
const showError = (msg) => { const e = $('[data-error]'); if (e) { e.textContent = msg; e.hidden = false; } };
const savedName = () => localStorage.getItem(NAME_KEY) ?? '';
const rememberName = (name) => { if (name.trim()) localStorage.setItem(NAME_KEY, name.trim()); };

// --- Flujo anfitrión ---------------------------------------------------------
function screenHostForm() {
  show(`<div class="pvp-card">
    <p class="pvp-kicker">⚔️ Duelo 1 contra 1 · tú eliges cómo</p>
    <h2 class="pvp-title">Reta a un amigo</h2>
    <p class="pvp-lede">Crea una sala privada y comparte el enlace. Tu amigo entra y juega <b>sin registrarse</b>, sin descargar nada. Mismo examen para los dos: gana quien más inglés sepa.</p>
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
    </fieldset>
    <label class="pvp-label" for="pvpName">Tu apodo (opcional)</label>
    <input class="pvp-input" id="pvpName" maxlength="24" autocomplete="nickname"
      placeholder="Ej.: Ana" value="${esc(savedName())}">
    <button type="button" class="pvp-btn" data-act="create">Crear sala y compartir</button>
    ${wakeHtml}<p class="pvp-error" data-error hidden></p>
  </div>`, 'host-form', '#pvpName');
}

async function createRoom() {
  if (S.busy) return;
  S.busy = true;
  const btn = $('[data-act="create"]');
  if (btn) { btn.disabled = true; btn.textContent = 'Creando tu sala…'; }
  const name = $('#pvpName')?.value ?? '';
  rememberName(name);
  S.modeChoice = S.overlay.querySelector('input[name="pvpMode"]:checked')?.value === 'race' ? 'race' : 'battle';
  try {
    const data = await api('/pvp-api/rooms', {
      method: 'POST', body: { name, clientKey: randomKey(), mode: S.modeChoice }, onWake: showWake,
    });
    S.roomId = data.roomId;
    S.playerToken = data.playerToken;
    S.inviteToken = data.inviteToken;
    S.role = 'host';
    startLoops();
    await poll();
  } catch (e) {
    showError(e.message);
    if (btn) { btn.disabled = false; btn.textContent = 'Crear sala y compartir'; }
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
    show(`<div class="pvp-card">
      <p class="pvp-kicker">${meta.icon} ${esc(meta.name)} · ${meta.seconds} segundos · ${esc(meta.tagline)}</p>
      <h2 class="pvp-title">¡Te han retado a ${preview.mode === 'race' ? 'una Carrera Time Rush' : 'un Duelo Relámpago'} de inglés!</h2>
      <p class="pvp-lede"><span aria-hidden="true">${esc(preview.hostAvatar)}</span>
        <b>${esc(preview.hostName)}</b> te espera. Sin registro, sin descargar nada:
        elige un apodo si quieres y a jugar.</p>
      <label class="pvp-label" for="pvpName">Tu apodo (opcional)</label>
      <input class="pvp-input" id="pvpName" maxlength="24" autocomplete="nickname"
        placeholder="Si lo dejas vacío, te inventamos uno" value="${esc(savedName())}">
      <button type="button" class="pvp-btn" data-act="accept" data-token="${esc(inviteToken)}">Aceptar desafío</button>
      ${wakeHtml}<p class="pvp-error" data-error hidden></p>
    </div>`, 'guest-accept', '[data-act="accept"]');
  } catch (e) {
    // 410: mensaje exacto del servidor («Este desafío ha terminado…»)
    showMessage('Desafío no disponible', e.message, { retry: true });
  }
}

async function acceptChallenge(inviteToken) {
  if (S.busy) return;
  S.busy = true;
  const btn = $('[data-act="accept"]');
  if (btn) { btn.disabled = true; btn.textContent = 'Entrando a la sala…'; }
  const name = $('#pvpName')?.value ?? '';
  rememberName(name);
  try {
    const data = await api(`/pvp-api/invite/${encodeURIComponent(inviteToken)}/join`, {
      method: 'POST', body: { name, clientKey: randomKey() }, onWake: showWake,
    });
    S.roomId = data.roomId;
    S.playerToken = data.playerToken;
    S.inviteToken = null;
    S.role = 'guest';
    startLoops();
    await poll();
  } catch (e) {
    if (e.status === 410 || e.status === 409) showMessage('Desafío no disponible', e.message, { retry: true });
    else {
      showError(e.message);
      if (btn) { btn.disabled = false; btn.textContent = 'Aceptar desafío'; }
    }
  } finally { S.busy = false; }
}

// --- Sala de espera ----------------------------------------------------------
function playerCard(p, fallbackName, fallbackState) {
  if (!p) {
    return `<div class="pvp-player waiting"><span class="pvp-avatar" aria-hidden="true">❓</span>
      <span class="pvp-pname">${esc(fallbackName)}</span>
      <span class="pvp-pstate">${esc(fallbackState)}</span></div>`;
  }
  const state = p.ready ? '¡Listo! ✅' : p.connected ? 'En la sala' : 'Sin conexión…';
  return `<div class="pvp-player"><span class="pvp-avatar" aria-hidden="true">${esc(p.avatar)}</span>
    <span class="pvp-pname">${esc(p.name)}${p.role === S.role ? ' (tú)' : ''}</span>
    <span class="pvp-pstate${p.ready ? ' ready' : ''}">${state}</span></div>`;
}

function screenLobby(view) {
  const waitingGuest = view.state === 'waiting';
  const shareBlock = waitingGuest && S.role === 'host' ? `
    <button type="button" class="pvp-btn whatsapp" data-act="share-whatsapp">💬 Enviar por WhatsApp</button>
    <div class="pvp-row">
      <button type="button" class="pvp-btn secondary" data-act="share-native">Compartir…</button>
      <button type="button" class="pvp-btn secondary" data-act="share-copy">Copiar enlace</button>
    </div>
    <div class="pvp-linkrow">
      <input class="pvp-input" readonly value="${esc(inviteUrl())}" aria-label="Enlace de invitación" data-link>
    </div>
    <p class="pvp-expiry">La invitación caduca en <b data-expiry>15:00</b> si nadie la usa.</p>` : '';
  const meta = ROOM_MODES[view.mode] ?? ROOM_MODES.battle;
  const readyBlock = !waitingGuest ? `
    <button type="button" class="pvp-btn" data-act="ready" ${view.you.ready ? 'disabled' : ''}>
      ${view.you.ready ? 'Esperando a tu rival…' : '¡Estoy listo!'}</button>
    <p class="pvp-expiry">${meta.icon} ${esc(meta.name)} · ${meta.seconds} segundos · ${view.mode === 'race' ? 'mismo examen, cada uno a su ritmo' : 'mismas preguntas para los dos'} · gana el conocimiento</p>` : '';

  const rivalRec = view.rival ? sessionRecord(view.rival.name) : null;
  const recLine = rivalRec && (rivalRec.w + rivalRec.l + rivalRec.d) > 0
    ? `<p class="pvp-expiry">🗡️ Contra ${esc(view.rival.name)} vas ${rivalRec.w}-${rivalRec.l}${rivalRec.d ? ` (${rivalRec.d} empates)` : ''} en esta sesión.</p>` : '';
  show(`<div class="pvp-card">
    <p class="pvp-kicker">${waitingGuest ? 'Sala creada' : '¡Rival en la sala!'} · ${meta.icon} ${esc(meta.name)} ${meta.seconds}s</p>
    <h2 class="pvp-title" style="font-size:30px">${waitingGuest ? 'Esperando a tu amigo…' : 'Prepárense…'}</h2>
    ${recLine}
    <div class="pvp-versus${view.you.ready && view.rival?.ready ? ' clash' : ''}">
      ${playerCard(S.role === 'host' ? view.you : view.rival, 'Anfitrión', '…')}
      <span class="pvp-vs">VS</span>
      ${playerCard(S.role === 'guest' ? view.you : view.rival, 'Tu amigo', 'Esperando que entre…')}
    </div>
    ${shareBlock}${readyBlock}
    <button type="button" class="pvp-btn ghost" data-act="leave">${waitingGuest ? 'Cancelar desafío' : 'Salir de la sala'}</button>
  </div>`, 'lobby');
}

// --- Cuenta atrás y batalla --------------------------------------------------

function screenCountdown() {
  S.lastCount = null;
  const v = S.view;
  show(`<div class="pvp-countdown" aria-live="polite">
    <div class="pvp-versus clash">
      <div class="pvp-player"><span class="pvp-avatar" aria-hidden="true">${esc(v?.you?.avatar ?? '🦁')}</span>
        <span class="pvp-pname">${esc(v?.you?.name ?? 'Tú')}</span></div>
      <span class="pvp-vs">VS</span>
      <div class="pvp-player"><span class="pvp-avatar" aria-hidden="true">${esc(v?.rival?.avatar ?? '❓')}</span>
        <span class="pvp-pname">${esc(v?.rival?.name ?? 'Rival')}</span></div>
    </div>
    <div class="pvp-count-num" data-count>3</div>
    <p class="pvp-lede">${v?.mode === 'race' ? 'Mismo examen, cada uno a su ritmo. ¡Que gane el mejor inglés!' : 'Mismas preguntas para los dos. ¡Que gane el mejor inglés!'}</p>
  </div>`, 'countdown');
}


function screenBattle(view) {
  ensureManifest(); // la biblioteca de audio se pide una vez, sin bloquear
  S.questionKey = '';
  S.prevScores = null;
  S.war = freshWar(); // historial y eventos de guerra de esta partida
  show(`<div class="pvp-card pvp-battlecard" style="padding-top:18px">
    <div class="pvp-vignette" data-vignette aria-hidden="true"></div>
    <div class="pvp-hud">
      <div class="pvp-scores">
        <div class="pvp-side me" data-my-frame>
          <div class="pvp-who"><span class="pvp-hudavatar" data-my-avatar>${esc(view.you.avatar)}</span> ${esc(view.you.name)} (tú)</div>
          <div class="pvp-score" data-my-score>0</div>
          <div class="pvp-bar"><i data-my-bar style="width:4%"></i></div>
        </div>
        <div class="pvp-clock" data-clock><b data-time>${Math.round((view.battleMs ?? 60000) / 1000)}</b><small>SEGUNDOS</small></div>
        <div class="pvp-side rival" data-rival-frame>
          <div class="pvp-who"><span class="pvp-hudavatar" data-rival-avatar>${esc(view.rival?.avatar ?? '')}</span> ${esc(view.rival?.name ?? 'Rival')}</div>
          <div class="pvp-score" data-rival-score>0</div>
          <div class="pvp-bar"><i data-rival-bar style="width:4%"></i></div>
        </div>
      </div>
      <div class="pvp-hp" aria-hidden="true">
        <span class="pvp-hp-num" data-my-hp>❤️ 1000</span>
        <div class="pvp-hpbar"><i class="me" data-my-hpbar style="width:50%"></i><i class="rival" data-rival-hpbar style="width:50%"></i></div>
        <span class="pvp-hp-num" data-rival-hp>1000 ❤️</span>
      </div>
      <p class="pvp-ko" data-ko hidden></p>
      <div class="pvp-diffrow">
        <span class="pvp-diff" data-diff>⚖️ Empate</span>
        <span data-rounds>⚔️ Asaltos: tú 0 · rival 0</span>
      </div>
      <div class="pvp-timebar"><i data-timebar style="width:100%"></i></div>
      <div class="pvp-meta">
        <span class="pvp-combo" data-combo></span>
        <span data-hits>✅ 0 aciertos</span>
        <span><span class="pvp-dot" data-rival-dot></span><span data-rival-conn>Rival conectado</span> <span class="pvp-ping" data-ping></span></span>
      </div>
      <p class="pvp-pace" data-rival-pace></p>
      <div class="pvp-racehud" data-racehud hidden>
        <div class="pvp-qrow">
          <span data-my-q>Pregunta 1</span>
          <span class="pvp-fire" data-fire>×1</span>
          <span data-rival-q>Tu rival va en la pregunta 1</span>
        </div>
        <div class="pvp-qbars">
          <div class="pvp-qbar me"><i data-my-qbar style="width:0%"></i></div>
          <div class="pvp-qbar rival"><i data-rival-qbar style="width:0%"></i></div>
        </div>
        <p class="pvp-energy" data-energy>⚡ SUPERNOVA 0/10</p>
        <div class="pvp-minimap" data-minimap aria-hidden="true"></div>
      </div>
      <p class="pvp-sd" data-sd hidden></p>
      <p class="pvp-overtake" data-overtake aria-live="polite"></p>
    </div>
    <div data-question></div>
    <p class="pvp-feedback" data-feedback role="status" aria-live="polite"></p>
    <button type="button" class="pvp-btn ghost" data-act="leave">Abandonar partida</button>
  </div>`, 'battle');
  updateHud(view);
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
      updateMinimap(view); // la «sombra» del rival avanza casilla a casilla
    }
  }

  const connected = view.rival?.connected;
  set('[data-rival-dot]', (el) => el.classList.toggle('off', !connected));
  set('[data-rival-conn]', (el) => { el.textContent = connected ? 'Rival conectado' : 'Rival sin conexión…'; });

  // ================= GUERRA: presencia, daño y eventos =================
  const W = S.war ?? (S.war = freshWar());
  const rv = view.rival ?? { name: 'Rival', score: 0, hits: 0, answered: 0, qIndex: 0, fire: 0, energy: 0 };
  const diff = my - rival;

  // Diferencia en vivo y flecha de quién manda.
  set('[data-diff]', (el) => {
    el.textContent = diff === 0 ? '⚖️ Empate' : diff > 0 ? `▲ +${diff} a tu favor` : `▼ ${diff} · ${rv.name} manda`;
    el.className = `pvp-diff ${diff > 0 ? 'up' : diff < 0 ? 'down' : ''}`;
  });
  // VIDA «tug-of-war»: una sola diferencia mueve las dos barras.
  // HP = 1000 ± diferencia/2 (mínimo 0). Es escenografía honesta: el reloj
  // decide el final, nunca el HP; con |diferencia| ≥ 1000 se anuncia el
  // «K.O. técnico» como texto, sin cortar la partida.
  const myHp = Math.max(0, Math.round(1000 + diff / 2));
  const rivalHp = Math.max(0, Math.round(1000 - diff / 2));
  set('[data-my-hp]', (el) => { el.textContent = `❤️ ${myHp}`; });
  set('[data-rival-hp]', (el) => { el.textContent = `${rivalHp} ❤️`; });
  set('[data-my-hpbar]', (el) => { el.style.width = `${(myHp / Math.max(1, myHp + rivalHp)) * 100}%`; });
  set('[data-rival-hpbar]', (el) => { el.style.width = `${(rivalHp / Math.max(1, myHp + rivalHp)) * 100}%`; });
  set('[data-ko]', (el) => {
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
  const P = W.prevRival;
  if (rv.hits > P.hits) {
    pulseAvatar('rival');
    sndThreat();
    shakeCard(); // su acierto te «golpea» la pantalla (suave, respeta reduced-motion en CSS)
    floatTextFx($('[data-rival-avatar]'), `+${rv.score - P.score}`, 'hit');
    if (!W.firstBlood) { W.firstBlood = true; warEvent(`⚔️ ¡PRIMER GOLPE! Lo dio ${rv.name}`); }
    if (rv.score > my && P.score <= W.prevMyScore) warEvent(`⚠️ ¡${rv.name} te superó!`);
  } else if (rv.answered > P.answered) {
    flashRivalFrame(); // respondió sin acertar: su marco destella en rojo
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
    warEvent('🚀 ¡REMONTADA!', 'good');
    sndFanfare();
    flashVignette('good');
  }
  if (diff < 0) W.wasLosing = true;
  // Viñeta roja persistente si vas perdiendo por más de 200.
  set('[data-vignette]', (el) => el.classList.toggle('danger', diff < -200));

  // Historial (solo cuando cambian los puntos) para el momento decisivo.
  const lastH = W.history[W.history.length - 1];
  if (!lastH || lastH.my !== my || lastH.rival !== rival) {
    W.history.push({ t: serverNow(), my, rival });
  }
  W.prevRival = { score: rv.score, hits: rv.hits, answered: rv.answered, qIndex: rv.qIndex, fire: rv.fire ?? 0, energy: rv.energy ?? 0 };
  W.prevMyScore = my;
}

function renderQuestion(view) {
  const q = view.question;
  const box = $('[data-question]');
  if (!box) return;
  if (!q) {
    S.currentQ = null;
    box.innerHTML = '<p class="pvp-prompt">🏁 ¡Terminaste todas las preguntas!<br><small style="font-size:16px;color:#cbd5e1">Esperando a que acabe el reloj…</small></p>';
    S.questionKey = `${view.rematchCount}:done`;
    return;
  }
  const key = `${view.rematchCount}:${q.qIndex}`;
  if (key === S.questionKey) return;
  S.questionKey = key;
  S.currentQ = q; // la lectura al acierto la reconstruye desde aquí
  const promptHtml = q.listen
    ? `<button type="button" class="pvp-listen" data-act="hear" data-text="${esc(q.prompt)}">
         <span class="pvp-ear" aria-hidden="true">🔊</span> Escucha y elige<span aria-hidden="true">↻</span>
       </button>`
    : `<p class="pvp-prompt">${esc(q.prompt)}</p>
       ${q.mode === 0 ? `<button type="button" class="pvp-hear" data-act="hear" data-text="${esc(q.prompt)}">🔊 Escuchar en inglés</button>` : ''}`;
  box.innerHTML = `
    <p class="pvp-mode">ASALTO ${q.qIndex + 1} · ${MODE_LABELS[q.mode]} · ${q.qIndex + 1}/${q.total}</p>
    ${promptHtml}
    <div class="pvp-options">
      ${q.options.map((opt, i) => `<button type="button" class="pvp-option" data-act="answer" data-index="${i}" data-q="${q.qIndex}">${esc(opt)}</button>`).join('')}
    </div>`;
  box.classList.remove('pvp-qenter'); void box.offsetWidth; box.classList.add('pvp-qenter');
  const fb = $('[data-feedback]');
  if (fb) { fb.textContent = ''; fb.className = 'pvp-feedback'; }
  if (q.listen) speak(q.prompt);
}

async function answer(optionIndex, qIndex, btn) {
  if (Date.now() < S.feedbackUntil) return;
  S.feedbackUntil = Date.now() + 5000; // bloqueo hasta que responda el servidor
  S.overlay.querySelectorAll('.pvp-option').forEach((b) => { b.disabled = true; });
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
    if (r.ok) {
      readCorrectAloud(r.correctIndex); // lectura activa: la correcta, en voz alta, ya (NO se toca)
      // Guerra visual del acierto: partículas, celebración y «daño» al rival.
      spawnParticles(btn, r.perfect ? ['#fbbf24', '#ffffff', '#f59e0b'] : ['#4ade80', '#a3e635', '#ffffff'], r.perfect ? 18 : 12);
      celebrateMine();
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
      if (r.bossDefeated) extra += ' 👹 ¡JEFE DERROTADO! +500';
      else if (r.bossHp === 100) extra += ' 👹 ¡APARECE EL JEFE!';
      if (fb) { fb.textContent = `¡Correcto! +${r.points}${extra}`; fb.className = 'pvp-feedback good'; }
      if (r.comboBonus || r.fireUp || r.supernova) sndCombo(); else sndHit(r.combo); // pitch por racha
      vibrate(30);
    } else {
      if (fb) { fb.textContent = 'Casi… la correcta está en verde. ¡La próxima es tuya!'; fb.className = 'pvp-feedback bad'; }
      sndWrong();
      shakeMine(); // tu avatar tiembla al fallar
      vibrate([40, 40, 40]);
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
    S.feedbackUntil = 0;
    S.overlay.querySelectorAll('.pvp-option').forEach((b) => { b.disabled = false; b.classList.remove('dim'); });
    const fb = $('[data-feedback]');
    if (fb) { fb.textContent = e.message; fb.className = 'pvp-feedback bad'; }
    poll();
  }
}

// --- Resultados --------------------------------------------------------------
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
      <div class="pvp-row">
        <button type="button" class="pvp-btn secondary" data-act="convert-play">Seguir jugando</button>
        <button type="button" class="pvp-btn secondary" data-act="convert-no">Ahora no</button>
      </div>
    </div>` : '';

  const isRace = r.mode === 'race' || view.mode === 'race';
  show(`<div class="pvp-card">
    <p class="pvp-kicker" style="text-align:center">${isRace ? '🏁 Carrera Time Rush terminada' : '⚔️ Duelo Relámpago terminado'}</p>
    <span class="pvp-trophy" aria-hidden="true">${draw ? '🤝' : iWon ? '🏆' : '💪'}</span>
    <h2 class="pvp-title" style="text-align:center">${title}</h2>
    <p class="pvp-lede" style="text-align:center">${esc(subtitle)}</p>
    ${warLine ? `<p class="pvp-warline">${warLine}</p>` : ''}
    <p class="pvp-phrase" style="text-align:center">${esc(phrase)}</p>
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
      ${isRace ? `<tr><th>Fuego máximo</th><td>🔥 ×${RACE_MULT[me.bestFire ?? 0] ?? 1}</td><td>🔥 ×${RACE_MULT[rival.bestFire ?? 0] ?? 1}</td></tr>` : ''}
    </table>
    <p class="pvp-expiry">Practicaste ${me.practiced.length} palabras y oraciones en esta ${isRace ? 'carrera' : 'partida'}.</p>
    ${!iWon && !draw ? `<button type="button" class="pvp-btn" data-act="mistakes">📚 Repasar mis errores (${me.mistakes.length})</button>` : ''}
    <button type="button" class="pvp-btn" data-act="rematch" ${view.you.rematchVote ? 'disabled' : ''}>
      ${view.you.rematchVote ? 'Esperando la revancha de tu rival…' : '🔁 Revancha'}</button>
    <p class="pvp-expiry" data-rematch-status>${view.rival?.rematchVote && !view.you.rematchVote ? '¡Tu rival quiere revancha!' : ''}</p>
    ${iWon || draw ? `<button type="button" class="pvp-btn secondary" data-act="mistakes">📚 Repasar mis errores (${me.mistakes.length})</button>` : ''}
    ${mistakes}
    <p class="pvp-expiry" data-decisive>${esc(decisiveText(view, r))}</p>
    <p class="pvp-expiry" data-record></p>
    <button type="button" class="pvp-btn secondary" data-act="share-result">📲 Compartir resultado por WhatsApp</button>
    <button type="button" class="pvp-btn secondary" data-act="challenge">⚔️ Invitar a otro amigo</button>
    <button type="button" class="pvp-btn ghost" data-act="close">Volver a Time Rush</button>
    ${convert}
  </div>`, 'results', '[data-act="rematch"]');
  if (iWon) { sndFanfare(); vibrate([60, 60, 120]); confettiBurst(margin >= 500); }
}

// --- Sincronización ----------------------------------------------------------
function applyView(view) {
  const prevState = S.view?.state;
  S.view = view;
  S.offset = view.serverNow - Date.now();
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
        warEvent('💥 ¡MUERTE SÚBITA! El primer acierto gana', 'warn');
        sndDrums();
        vibrate([80, 60, 80]);
      }
      updateHud(view);
      if (Date.now() >= S.feedbackUntil) renderQuestion(view);
      break;
    case 'finished':
    case 'abandoned': {
      const key = `results:${view.results?.finishedAt}`;
      if (S.screen !== key) {
        if (S.screen === 'battle' && !reducedMotion) {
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
  const rival = S.role === 'host' ? r.guest : r.host;
  const rec = sessionRecord(rival.name);
  if (r.winner === 'draw') rec.d++;
  else if (r.winner === S.role) rec.w++;
  else rec.l++;
  saveSessionRecord(rival.name, rec);
  const el = $('[data-record]');
  if (el) el.textContent = `🗡️ Contra ${rival.name} vas ${rec.w}-${rec.l}${rec.d ? ` (${rec.d} empates)` : ''} en esta sesión.`;
  if (r.winner !== 'draw' && r.winner !== S.role) sndLose(); // derrota sobria, sin burla
}

async function poll() {
  if (!S.roomId || !S.playerToken) return;
  const t0 = performance.now();
  try {
    const view = await api(`/pvp-api/rooms/${S.roomId}/state`, { token: S.playerToken });
    S.lastPingMs = Math.round(performance.now() - t0); // latido de conexión aproximado
    applyView(view);
  } catch (e) {
    if (e.status === 404 || e.status === 401) {
      // Render se reinició y la sala en memoria se perdió: honesto y claro.
      showMessage('La sala se cerró',
        'El servidor se reinició y esta batalla ya no existe. Crea un desafío nuevo: tarda 10 segundos.',
        { retry: true });
    }
    // Errores de red pasajeros: el siguiente poll lo reintenta solo.
  }
}

/** Reloj local de 100 ms: caducidad, cuenta atrás y cronómetro de batalla. */

function tick() {
  const view = S.view;
  if (!view) return;
  const t = serverNow();
  if (view.state === 'waiting') {
    const el = $('[data-expiry]');
    if (el) {
      const left = Math.max(0, view.inviteExpiresAt - t);
      el.textContent = `${Math.floor(left / 60000)}:${String(Math.floor(left / 1000) % 60).padStart(2, '0')}`;
    }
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
      sndTickWar();
      if (leftMs <= 5000) { sndHeart(); vibrate(35); }
      // Cuerpo a cuerpo: final apretado (<50) en los últimos 10 s.
      const diffNow = Math.abs((view.you?.score ?? 0) - (view.rival?.score ?? 0));
      if (!W.closeShown && diffNow < 50) {
        W.closeShown = true;
        warEvent('🔥 ¡CUERPO A CUERPO!', 'warn');
        $('[data-vignette]')?.classList.add('gold');
      }
    }
    $('[data-vignette]')?.classList.toggle('breathing', leftMs <= 10000 && leftMs > 0);
  }
}

function startLoops() {
  stopLoops();
  S.pollTimer = setInterval(poll, POLL_MS);
  S.tickTimer = setInterval(tick, 100);
}
function stopLoops() {
  clearInterval(S.pollTimer);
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
  const meta = ROOM_MODES[mode] ?? ROOM_MODES.battle;
  return mode === 'race'
    ? `🏁 Te reto a una CARRERA TIME RUSH de inglés: 45 segundos, el mismo examen para los dos, cada uno a su ritmo y sin registrarte. ¿Te atreves? ${inviteUrl()}`
    : `⚔️ Te reto a un DUELO RELÁMPAGO de inglés en KELO Time Rush: 60 segundos, mismas preguntas para los dos y sin registrarte. ¿Te atreves? ${inviteUrl()}`;
}

async function onClick(event) {
  const btn = event.target.closest('[data-act]');
  if (!btn) return;
  const act = btn.dataset.act;
  if (btn.classList.contains('pvp-btn') && act !== 'mute') sndClickUi(); // click UI de guerra
  try {
    if (act === 'mute') {
      S.muted = !S.muted;
      localStorage.setItem(MUTE_KEY, S.muted ? '1' : '0');
      btn.textContent = S.muted ? '🔇' : '🔊';
      btn.setAttribute('aria-label', S.muted ? 'Activar sonidos' : 'Silenciar efectos');
    } else if (act === 'close') {
      // Cerrar en resultados/lobby = salir de la sala; en batalla = abandonar.
      if (S.roomId) leaveAndClose(); else closeOverlay();
    } else if (act === 'challenge') {
      stopLoops();
      S.roomId = S.playerToken = S.inviteToken = S.role = S.view = null;
      screenHostForm();
    } else if (act === 'create') {
      createRoom();
    } else if (act === 'accept') {
      acceptChallenge(btn.dataset.token);
    } else if (act === 'ready') {
      btn.disabled = true;
      btn.textContent = 'Esperando a tu rival…';
      beep(988, 0.12);
      const view = await api(`/pvp-api/rooms/${S.roomId}/ready`, { method: 'POST', token: S.playerToken, body: {} });
      applyView(view);
    } else if (act === 'answer') {
      answer(Number(btn.dataset.index), Number(btn.dataset.q), btn);
    } else if (act === 'hear') {
      speak(btn.dataset.text);
    } else if (act === 'leave') {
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
        const modeName = r.mode === 'race' ? 'Carrera Time Rush' : 'Duelo Relámpago';
        const text = r.winner === 'draw'
          ? `⚔️ Empate ${meR.score}–${rvR.score} contra ${rvR.name} en el ${modeName} de KELO Time Rush. ¿Te atreves a desempatarnos? ${location.origin}${location.pathname}`
          : r.winner === S.role
            ? `⚔️ Te gané ${meR.score}–${rvR.score} en el ${modeName} de KELO Time Rush… ¿te atreves? Juega gratis sin registrarte: ${location.origin}${location.pathname}`
            : `⚔️ Caí ${meR.score}–${rvR.score} contra ${rvR.name} en el ${modeName} de KELO Time Rush… y la revancha será mía. ¿Te atreves tú? ${location.origin}${location.pathname}`;
        window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
      }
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
    if (e?.name !== 'AbortError') showError(e.message); // compartir cancelado no es error
  }
}

// --- Arranque ----------------------------------------------------------------
function init() {
  const startBtn = document.querySelector('#start');
  if (startBtn && !document.querySelector('.pvp-challenge-btn')) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pvp-challenge-btn';
    btn.textContent = '⚔️ Retar a un amigo';
    btn.addEventListener('click', screenHostForm);
    startBtn.after(btn);
  }
  const duel = new URLSearchParams(location.search).get('duel');
  if (duel) screenGuestAccept(duel);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
