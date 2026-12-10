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

  show(`<div class="pvp-card">
    <p class="pvp-kicker">${waitingGuest ? 'Sala creada' : '¡Rival en la sala!'} · ${meta.icon} ${esc(meta.name)} ${meta.seconds}s</p>
    <h2 class="pvp-title" style="font-size:30px">${waitingGuest ? 'Esperando a tu amigo…' : 'Prepárense…'}</h2>
    <div class="pvp-versus">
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
  show(`<div class="pvp-countdown" aria-live="polite">
    <div class="pvp-count-num" data-count>3</div>
    <p class="pvp-lede">${S.view?.mode === 'race' ? 'Mismo examen, cada uno a su ritmo. ¡Que gane el mejor inglés!' : 'Mismas preguntas para los dos. ¡Que gane el mejor inglés!'}</p>
  </div>`, 'countdown');
}

function screenBattle(view) {
  ensureManifest(); // la biblioteca de audio se pide una vez, sin bloquear
  S.questionKey = '';
  S.prevScores = null;
  show(`<div class="pvp-card" style="padding-top:18px">
    <div class="pvp-hud">
      <div class="pvp-scores">
        <div class="pvp-side me">
          <div class="pvp-who">${esc(view.you.avatar)} ${esc(view.you.name)} (tú)</div>
          <div class="pvp-score" data-my-score>0</div>
          <div class="pvp-bar"><i data-my-bar style="width:4%"></i></div>
        </div>
        <div class="pvp-clock" data-clock><b data-time>${Math.round((view.battleMs ?? 60000) / 1000)}</b><small>SEGUNDOS</small></div>
        <div class="pvp-side rival">
          <div class="pvp-who">${esc(view.rival?.avatar ?? '')} ${esc(view.rival?.name ?? 'Rival')}</div>
          <div class="pvp-score" data-rival-score>0</div>
          <div class="pvp-bar"><i data-rival-bar style="width:4%"></i></div>
        </div>
      </div>
      <div class="pvp-timebar"><i data-timebar style="width:100%"></i></div>
      <div class="pvp-meta">
        <span class="pvp-combo" data-combo></span>
        <span data-hits>✅ 0 aciertos</span>
        <span><span class="pvp-dot" data-rival-dot></span><span data-rival-conn>Rival conectado</span></span>
      </div>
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
      </div>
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
  set('[data-combo]', (el) => { el.textContent = view.you.combo >= 2 ? `🔥 Combo ×${view.you.combo}` : ''; });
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
      });
      set('[data-energy]', (el) => { el.textContent = `⚡ SUPERNOVA ${view.you.energy ?? 0}/10`; });
      set('[data-combo]', (el) => {
        el.textContent = view.you.combo >= 2 ? `Racha ${view.you.combo}` : el.textContent;
      });
    }
  }

  const connected = view.rival?.connected;
  set('[data-rival-dot]', (el) => el.classList.toggle('off', !connected));
  set('[data-rival-conn]', (el) => { el.textContent = connected ? 'Rival conectado' : 'Rival sin conexión…'; });

  // Efecto al superar al rival (solo en el cruce, no en cada poll).
  if (S.prevScores && S.prevScores.my <= S.prevScores.rival && my > rival) {
    set('[data-overtake]', (el) => {
      el.textContent = '🚀 ¡Vas ganando!';
      el.classList.remove('show');
      void el.offsetWidth; // reinicia la animación
      el.classList.add('show');
    });
    beep(1175, 0.15);
    vibrate(40);
  }
  S.prevScores = { my, rival };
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
    <p class="pvp-mode">${MODE_LABELS[q.mode]} · ${q.qIndex + 1}/${q.total}</p>
    ${promptHtml}
    <div class="pvp-options">
      ${q.options.map((opt, i) => `<button type="button" class="pvp-option" data-act="answer" data-index="${i}" data-q="${q.qIndex}">${esc(opt)}</button>`).join('')}
    </div>`;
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
      else if (i === optionIndex) b.classList.add('wrong');
      else b.classList.add('dim');
    });
    const fb = $('[data-feedback]');
    if (r.ok) {
      readCorrectAloud(r.correctIndex); // lectura activa: la correcta, en voz alta, ya
      let extra = '';
      if (r.comboBonus) extra += ' 🔥 bonus de combo';
      if (r.perfect) extra += ' ⚡ PERFECTO +25';
      if (r.fireUp) extra += ` 🔥 ¡Subió tu fuego! ×${RACE_MULT[r.fire] ?? ''}`;
      if (r.supernova) extra += ' 🌟 SUPERNOVA +500';
      if (r.bossDefeated) extra += ' 👹 ¡JEFE DERROTADO! +500';
      else if (r.bossHp === 100) extra += ' 👹 ¡APARECE EL JEFE!';
      if (fb) { fb.textContent = `¡Correcto! +${r.points}${extra}`; fb.className = 'pvp-feedback good'; }
      if (r.comboBonus || r.fireUp || r.supernova) sndCombo(); else sndCorrect();
      vibrate(30);
    } else {
      if (fb) { fb.textContent = 'Casi… la correcta está en verde. ¡La próxima es tuya!'; fb.className = 'pvp-feedback bad'; }
      sndWrong();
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
    <button type="button" class="pvp-btn" data-act="rematch" ${view.you.rematchVote ? 'disabled' : ''}>
      ${view.you.rematchVote ? 'Esperando la revancha de tu rival…' : '🔁 Revancha'}</button>
    <p class="pvp-expiry" data-rematch-status>${view.rival?.rematchVote && !view.you.rematchVote ? '¡Tu rival quiere revancha!' : ''}</p>
    <button type="button" class="pvp-btn secondary" data-act="mistakes">📚 Repasar mis errores (${me.mistakes.length})</button>
    ${mistakes}
    <button type="button" class="pvp-btn secondary" data-act="challenge">⚔️ Invitar a otro amigo</button>
    <button type="button" class="pvp-btn ghost" data-act="close">Volver a Time Rush</button>
    ${convert}
  </div>`, 'results', '[data-act="rematch"]');
  if (iWon) { sndWin(); vibrate([60, 60, 120]); }
}

// --- Sincronización ----------------------------------------------------------
function applyView(view) {
  S.view = view;
  S.offset = view.serverNow - Date.now();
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
      if (S.screen !== 'battle') screenBattle(view);
      updateHud(view);
      if (Date.now() >= S.feedbackUntil) renderQuestion(view);
      break;
    case 'finished':
    case 'abandoned': {
      const key = `results:${view.results?.finishedAt}`;
      if (S.screen !== key) { screenResults(view); S.screen = key; }
      else { // actualiza solo el estado de la revancha sin repintar todo
        const status = $('[data-rematch-status]');
        if (status && view.rival?.rematchVote && !view.you.rematchVote) {
          status.textContent = '¡Tu rival quiere revancha!';
        }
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

async function poll() {
  if (!S.roomId || !S.playerToken) return;
  try {
    const view = await api(`/pvp-api/rooms/${S.roomId}/state`, { token: S.playerToken });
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
      sndCount(leftMs <= 0);
      vibrate(leftMs <= 0 ? 120 : 40);
    }
  } else if (view.state === 'playing') {
    const leftMs = Math.max(0, view.endsAt - t);
    const timeEl = $('[data-time]');
    if (timeEl) timeEl.textContent = Math.ceil(leftMs / 1000);
    $('[data-clock]')?.classList.toggle('low', leftMs <= 10000);
    const bar = $('[data-timebar]');
    if (bar) bar.style.width = `${(leftMs / view.battleMs) * 100}%`;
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
