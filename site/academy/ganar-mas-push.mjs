// «Inglés para Ganar Más» — Sistema de notificaciones Web Push y seguimiento (estilo Duolingo).
// Conecta con london (academy-api.85-155-181-64.sslip.io), respeta horas de silencio y
// ofrece guía animada de «Añadir a inicio» para iPhone (iOS 16.4+ PWA) y fallback .ics.

import { readPlan, readActivity, routeStreak } from './ganar-mas-model.mjs';
import { readMeta, goalById } from './ganar-mas-significado.mjs';
import { computeStreakStatus } from './ganar-mas-retencion.mjs';
import { readHabit } from './ganar-mas-habito.mjs';

export const PUSH_API_BASE = 'https://academy-api.85-155-181-64.sslip.io';
export const PUSH_PREFS_KEY = 'kelo-gm-push-prefs-v1';
export const PUSH_SUB_ID_KEY = 'kelo-gm-push-sub-id-v1';
const SYNC_CODE_KEY = 'kelo-gm-london-sync-code-v1';
const PUSH_DISMISSED_KEY = 'kelo-gm-push-preprompt-dismissed-v1';

const DEFAULT_TYPES = {
  daily: true,
  streak_risk: true,
  reengage: true,
  weekly: true,
  milestones: true,
  shield: true,
};

function randomId() {
  const bytes = new Uint8Array(12);
  try {
    globalThis.crypto.getRandomValues(bytes);
  } catch {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  return 'sub_' + Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function getOrCreateSubId(storage) {
  try {
    const syncCode = (storage?.getItem?.(SYNC_CODE_KEY) || '').trim();
    if (/^KELO-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(syncCode)) return syncCode;
    const saved = (storage?.getItem?.(PUSH_SUB_ID_KEY) || '').trim();
    if (/^[A-Za-z0-9_-]{8,64}$/.test(saved)) return saved;
    const fresh = randomId();
    storage?.setItem?.(PUSH_SUB_ID_KEY, fresh);
    return fresh;
  } catch {
    return randomId();
  }
}

export function readPushPrefs(storage) {
  const fallback = {
    enabled: false,
    autoTime: true,
    prefHour: '20:00',
    learnedHour: null,
    quietStart: '21:30',
    quietEnd: '08:00',
    types: { ...DEFAULT_TYPES },
  };
  try {
    const raw = JSON.parse(storage?.getItem?.(PUSH_PREFS_KEY) || 'null');
    if (!raw || typeof raw !== 'object') return fallback;
    return {
      enabled: Boolean(raw.enabled),
      autoTime: raw.autoTime !== false,
      prefHour: /^\d{2}:\d{2}$/.test(raw.prefHour || '') ? raw.prefHour : '20:00',
      learnedHour: Number.isInteger(raw.learnedHour) ? raw.learnedHour : null,
      quietStart: /^\d{2}:\d{2}$/.test(raw.quietStart || '') ? raw.quietStart : '21:30',
      quietEnd: /^\d{2}:\d{2}$/.test(raw.quietEnd || '') ? raw.quietEnd : '08:00',
      types: { ...DEFAULT_TYPES, ...(raw.types && typeof raw.types === 'object' ? raw.types : {}) },
    };
  } catch {
    return fallback;
  }
}

export function writePushPrefs(storage, next) {
  const merged = { ...readPushPrefs(storage), ...next };
  if (next?.types) merged.types = { ...DEFAULT_TYPES, ...merged.types, ...next.types };
  try { storage?.setItem?.(PUSH_PREFS_KEY, JSON.stringify(merged)); } catch {}
  return merged;
}

export function isStandaloneMode() {
  if (typeof window === 'undefined') return false;
  try {
    if (window.navigator?.standalone === true) return true;
    if (window.matchMedia?.('(display-mode: standalone)')?.matches) return true;
  } catch {}
  return false;
}

export function isIosDevice() {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  if (/iPhone|iPad|iPod/i.test(ua)) return true;
  return navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1;
}

export function isIosSafariNotStandalone() {
  return isIosDevice() && !isStandaloneMode();
}

export function isPushSupported() {
  if (typeof window === 'undefined') return false;
  return (
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window &&
    typeof Notification.requestPermission === 'function'
  );
}

function getTimezone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/New_York';
  } catch {
    return 'America/New_York';
  }
}

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

async function pushApi(path, { method = 'GET', body = null, timeoutMs = 10000 } = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(PUSH_API_BASE + path, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: ctrl.signal,
    });
    const data = await res.json().catch(() => ({ ok: false, error: 'Respuesta inválida' }));
    return { status: res.status, ...data };
  } finally {
    clearTimeout(timer);
  }
}

export async function registerPushSw() {
  if (!('serviceWorker' in navigator)) throw new Error('Sin soporte de Service Worker');
  const swUrl = new URL('./push/sw.js', import.meta.url);
  const scopeUrl = new URL('./push/', import.meta.url);
  const reg = await navigator.serviceWorker.register(swUrl.href, {
    scope: scopeUrl.pathname,
    updateViaCache: 'none',
  });
  return reg;
}

function collectCourseTelemetry(storage) {
  const plan = readPlan(storage);
  const act = readActivity(storage);
  const meta = readMeta(storage);
  const goal = meta?.goalId ? goalById(meta.goalId) : null;
  const status = computeStreakStatus(storage, act);
  const habit = readHabit(storage);

  let doneDays = 0;
  let curDay = 1;
  for (let d = 1; d <= 30; d++) {
    if (plan?.days?.[d]?.done) doneDays++;
    else if (curDay === d) curDay = d;
  }
  for (let d = 1; d <= 30; d++) {
    if (!plan?.days?.[d]?.done) { curDay = d; break; }
    if (d === 30) curDay = 30;
  }

  // Activity days in last 7 days
  const weekCutoff = Date.now() - 7 * 86400000;
  const daysWeek = (Array.isArray(act) ? act : []).filter((k) => {
    const t = Date.parse(k + 'T12:00:00');
    return Number.isFinite(t) && t >= weekCutoff;
  }).length;

  const phrasesWeek = Number(habit?.spokenCount || 0);
  const shieldedDate = status?.shieldedYesterday
    ? new Date(Date.now() - 86400000).toISOString().slice(0, 10)
    : '';

  return {
    timezone: getTimezone(),
    oficioId: meta?.oficioId || 'otro',
    goalId: meta?.goalId || 'ganar_mas',
    goalLabel: goal?.short || goal?.label || '',
    streak: status?.streak || routeStreak(storage) || 0,
    doneDays,
    curDay,
    phrasesWeek,
    daysWeek,
    shieldedDate,
  };
}

export async function subscribePush(storage) {
  if (!isPushSupported()) {
    return { ok: false, reason: 'unsupported', error: 'Tu navegador no soporta avisos Web Push.' };
  }
  const perm = Notification.permission === 'granted'
    ? 'granted'
    : await Notification.requestPermission();
  if (perm !== 'granted') {
    return { ok: false, reason: 'denied', error: 'Sin permiso de notificaciones. Puedes usar el recordatorio de calendario.' };
  }

  const keyRes = await pushApi('/api/push/vapid-public-key');
  if (!keyRes.ok || !keyRes.publicKey) {
    return { ok: false, reason: 'api', error: 'No se pudo conectar con el servidor de avisos ahora mismo.' };
  }

  const reg = await registerPushSw();
  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(keyRes.publicKey),
    });
  }

  const prefs = readPushPrefs(storage);
  const tel = collectCourseTelemetry(storage);
  const subId = getOrCreateSubId(storage);

  const res = await pushApi('/api/push/subscribe', {
    method: 'POST',
    body: {
      subId,
      subscription: sub.toJSON(),
      timezone: tel.timezone,
      prefHour: prefs.autoTime ? null : prefs.prefHour,
      quietStart: prefs.quietStart,
      quietEnd: prefs.quietEnd,
      types: prefs.types,
      oficioId: tel.oficioId,
      goalId: tel.goalId,
      goalLabel: tel.goalLabel,
    },
  });

  if (!res.ok) {
    return { ok: false, reason: 'api', error: res.error || 'No se pudo guardar tu suscripción.' };
  }

  writePushPrefs(storage, { enabled: true });
  sendPushHeartbeat(storage, { studiedNow: false }).catch(() => {});
  return { ok: true, subId };
}

export async function unsubscribePush(storage) {
  const subId = getOrCreateSubId(storage);
  let endpoint = '';
  try {
    const reg = await registerPushSw();
    const sub = await reg.pushManager.getSubscription();
    if (sub) {
      endpoint = sub.endpoint || '';
      await sub.unsubscribe();
    }
  } catch {}
  try {
    await pushApi('/api/push/unsubscribe', { method: 'POST', body: { subId, endpoint } });
  } catch {}
  writePushPrefs(storage, { enabled: false });
  return { ok: true };
}

export async function syncPushPreferences(storage, patch) {
  const prefs = writePushPrefs(storage, patch);
  if (!prefs.enabled) return { ok: true, prefs };
  const subId = getOrCreateSubId(storage);
  try {
    const res = await pushApi('/api/push/preferences', {
      method: 'POST',
      body: {
        subId,
        prefHour: prefs.autoTime ? null : prefs.prefHour,
        quietStart: prefs.quietStart,
        quietEnd: prefs.quietEnd,
        timezone: getTimezone(),
        types: prefs.types,
      },
    });
    if (res.ok && Number.isInteger(res.learnedHour)) {
      writePushPrefs(storage, { learnedHour: res.learnedHour });
    }
    return res;
  } catch {
    return { ok: false, error: 'Guardado en tu teléfono; se sincronizará al volver la conexión.' };
  }
}

export async function sendTestPush(storage) {
  const subId = getOrCreateSubId(storage);
  try {
    return await pushApi('/api/push/test', { method: 'POST', body: { subId } });
  } catch {
    return { ok: false, error: 'No se pudo conectar con el servidor.' };
  }
}

let lastSessionHeartbeatAt = 0;

export async function sendPushHeartbeat(storage, { studiedNow = false, certEarned = false } = {}) {
  const prefs = readPushPrefs(storage);
  if (!prefs.enabled && !studiedNow) return;
  const now = Date.now();
  if (!studiedNow && !certEarned && now - lastSessionHeartbeatAt < 60000) return;
  lastSessionHeartbeatAt = now;

  const subId = getOrCreateSubId(storage);
  const tel = collectCourseTelemetry(storage);
  try {
    const res = await pushApi('/api/push/heartbeat', {
      method: 'POST',
      body: {
        subId,
        ...tel,
        studiedNow: Boolean(studiedNow),
        sessionHour: new Date().getHours(),
        certEarned: Boolean(certEarned),
      },
    });
    if (res.ok && Number.isInteger(res.learnedHour)) {
      writePushPrefs(storage, { learnedHour: res.learnedHour });
    }
  } catch {}
}

export function handlePushDeepLink(storage, onOpenDay) {
  if (typeof window === 'undefined') return false;
  try {
    const url = new URL(window.location.href);
    const isPush = url.searchParams.get('push_open') === '1';
    const eventId = (url.searchParams.get('push_event') || '').trim();
    const dayParam = Number(url.searchParams.get('day') || '0');
    if (!isPush && !eventId) return false;

    if (eventId) {
      pushApi('/api/push/track-open', { method: 'POST', body: { eventId } }).catch(() => {});
    }
    url.searchParams.delete('push_open');
    url.searchParams.delete('push_event');
    url.searchParams.delete('day');
    window.history.replaceState({}, '', url.toString());

    if (isPush && typeof onOpenDay === 'function') {
      const targetDay = dayParam >= 1 && dayParam <= 30 ? dayParam : 1;
      setTimeout(() => onOpenDay(targetDay, 'day'), 120);
      return true;
    }
  } catch {}
  return false;
}

function el(tag, text, cls) {
  const n = document.createElement(tag);
  if (text !== undefined) n.textContent = text;
  if (cls) n.className = cls;
  return n;
}

/** Guía animada para iPhone (Safari sin modo standalone): Añadir a pantalla de inicio. */
export function renderIosInstallGuide() {
  const box = el('div', undefined, 'gmp-ios-guide');
  box.setAttribute('aria-label', 'Cómo activar avisos en iPhone');

  const head = el('div', undefined, 'gmp-ios-head');
  head.append(
    el('span', 'iPhone', 'gmp-badge'),
    el('strong', 'Instala la academia para recibir avisos', 'gmp-ios-title')
  );
  const sub = el('p', 'En iPhone, Apple solo permite notificaciones cuando añades KELO Academy a tu pantalla de inicio (toma 10 segundos):', 'gmp-sub');

  const steps = el('ol', undefined, 'gmp-ios-steps');
  const items = [
    ['1', 'Toca el botón Compartir', 'El ícono de cuadrado con flecha arriba en la barra de Safari.', 'gmp-ios-anim-share'],
    ['2', 'Elige «Añadir a pantalla de inicio»', 'Baja un poco en el menú y toca «Añadir».', 'gmp-ios-anim-add'],
    ['3', 'Abre KELO Academy desde el ícono', 'Luego vuelve aquí en «Yo» y activa tus avisos.', 'gmp-ios-anim-open'],
  ];
  for (const [num, title, desc, animCls] of items) {
    const li = el('li', undefined, 'gmp-ios-step ' + animCls);
    li.append(el('span', num, 'gmp-ios-num'));
    const txt = el('div', undefined, 'gmp-ios-step-txt');
    txt.append(el('strong', title), el('span', desc));
    li.append(txt);
    steps.append(li);
  }

  // Indicador visual animado del gesto Compartir
  const visual = el('div', undefined, 'gmp-ios-visual');
  visual.setAttribute('aria-hidden', 'true');
  visual.innerHTML =
    '<span class="gmp-ios-pill">Safari</span>' +
    '<span class="gmp-ios-arrow">→</span>' +
    '<span class="gmp-ios-share-icon" title="Compartir">' +
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M12 3v12"/><path d="m7 8 5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>' +
      '</svg>' +
    '</span>' +
    '<span class="gmp-ios-arrow">→</span>' +
    '<span class="gmp-ios-pill is-accent">+ Inicio</span>';

  box.append(head, sub, visual, steps);
  return box;
}

/**
 * Bloque abierto de notificaciones inteligentes estilo Duolingo.
 * - En cierre de episodio (compact: false): muestra pre-prompt propio tras completar lección.
 * - En pestaña «Yo» (compact: true): muestra controles completos (activar, hora auto/fija, tipos, probar).
 * - Si el push no está disponible o falla: muestra el fallback .ics / calendario sin fricción.
 */
export function renderPushControl(storage, { compact = false, fallbackNode = null } = {}) {
  const root = el('section', undefined, 'gmp-root' + (compact ? ' is-compact' : ' is-postlesson'));
  root.setAttribute('aria-label', 'Avisos inteligentes de estudio');

  const statusLine = el('p', '', 'gmp-status');
  statusLine.setAttribute('role', 'status');

  const fallbackWrap = el('div', undefined, 'gmp-fallback');
  if (fallbackNode) fallbackWrap.append(fallbackNode);

  function paint() {
    root.replaceChildren();
    const prefs = readPushPrefs(storage);
    const iosNotInstalled = isIosSafariNotStandalone();
    const supported = isPushSupported();
    const denied = typeof Notification !== 'undefined' && Notification.permission === 'denied';

    // Caso 1: iPhone Safari sin modo standalone -> guía animada + fallback calendario
    if (iosNotInstalled) {
      root.append(renderIosInstallGuide());
      if (fallbackNode) {
        const fbNote = el('p', 'Mientras tanto, puedes guardar un recordatorio directo en tu calendario:', 'gmp-sub');
        root.append(fbNote, fallbackWrap);
      }
      return;
    }

    // Caso 2: Navegador sin Web Push o permiso bloqueado -> fallback .ics limpio
    if (!supported || denied) {
      const head = el('div', undefined, 'gmp-head');
      head.append(
        el('strong', '🔔 Avisos de estudio', 'gmp-title'),
        el(
          'p',
          denied
            ? 'Los avisos del navegador están bloqueados. Usa el recordatorio de calendario para no perder tu racha:'
            : 'Tu navegador no soporta notificaciones push. Usa el recordatorio de calendario:',
          'gmp-sub'
        )
      );
      root.append(head);
      if (fallbackNode) root.append(fallbackWrap);
      return;
    }

    // Caso 3: Pre-prompt tras completar la lección (si aún no está activo)
    if (!compact && !prefs.enabled) {
      let dismissed = false;
      try { dismissed = storage?.getItem?.(PUSH_DISMISSED_KEY) === '1'; } catch {}
      if (dismissed) {
        if (fallbackNode) root.append(fallbackWrap);
        return;
      }

      const pre = el('div', undefined, 'gmp-preprompt');
      const kicker = el('span', 'Mrs. Johnson · Seguimiento diario', 'gmp-badge');
      const title = el('strong', '¿Te aviso mañana a tu hora?', 'gmp-title');
      const desc = el(
        'p',
        'Máximo 1 aviso al día, cero spam y sin regaños. Aprende tu hora habitual, te avisa si tu racha corre riesgo y te manda tu resumen del domingo.',
        'gmp-sub'
      );
      const actions = el('div', undefined, 'gmp-actions');
      const goBtn = el('button', '🔔 Activar avisos', 'gmp-btn is-primary');
      goBtn.type = 'button';
      const laterBtn = el('button', 'Ahora no', 'gmp-btn is-ghost');
      laterBtn.type = 'button';

      goBtn.addEventListener('click', async () => {
        goBtn.disabled = true;
        statusLine.textContent = 'Activando avisos…';
        const res = await subscribePush(storage);
        goBtn.disabled = false;
        if (res.ok) {
          statusLine.textContent = '¡Listo! Mrs. Johnson te avisará a tu hora (máx. 1 aviso al día).';
          paint();
        } else {
          statusLine.textContent = res.error || 'No se pudo activar. Usa el recordatorio de calendario abajo.';
          if (fallbackNode && !root.contains(fallbackWrap)) root.append(fallbackWrap);
        }
      });

      laterBtn.addEventListener('click', () => {
        try { storage?.setItem?.(PUSH_DISMISSED_KEY, '1'); } catch {}
        pre.hidden = true;
        if (fallbackNode && !root.contains(fallbackWrap)) root.append(fallbackWrap);
      });

      actions.append(goBtn, laterBtn);
      pre.append(kicker, title, desc, actions, statusLine);
      root.append(pre);
      return;
    }

    // Caso 4: Controles completos en «Yo» (o ya suscrito)
    const head = el('div', undefined, 'gmp-head');
    head.append(
      el('strong', '🔔 Avisos inteligentes', 'gmp-title'),
      el(
        'p',
        prefs.enabled
          ? 'Activos · Máximo 1 aviso al día · Silencio de ' + prefs.quietStart + ' a ' + prefs.quietEnd + '.'
          : 'Actívalos para recibir tu recordatorio a tu hora, aviso de racha en riesgo y resumen semanal.',
        'gmp-sub'
      )
    );
    root.append(head);

    const toggleRow = el('div', undefined, 'gmp-actions');
    if (!prefs.enabled) {
      const enableBtn = el('button', '🔔 Activar avisos', 'gmp-btn is-primary');
      enableBtn.type = 'button';
      enableBtn.addEventListener('click', async () => {
        enableBtn.disabled = true;
        statusLine.textContent = 'Activando avisos…';
        const res = await subscribePush(storage);
        enableBtn.disabled = false;
        if (res.ok) {
          statusLine.textContent = 'Avisos activados. Aprenderemos tu hora habitual de estudio.';
          paint();
        } else {
          statusLine.textContent = res.error || 'No se pudo activar push; puedes usar el calendario.';
        }
      });
      toggleRow.append(enableBtn);
      root.append(toggleRow, statusLine);
      if (fallbackNode) {
        const det = document.createElement('details');
        det.className = 'gmp-cal-details';
        const sum = el('summary', 'O usar recordatorio de calendario (.ics)', 'gmp-cal-summary');
        det.append(sum, fallbackWrap);
        root.append(det);
      }
      return;
    }

    // Suscrito: controles de hora, tipos, prueba y desactivar
    const testBtn = el('button', 'Probar aviso', 'gmp-btn');
    testBtn.type = 'button';
    testBtn.addEventListener('click', async () => {
      testBtn.disabled = true;
      statusLine.textContent = 'Enviando aviso de prueba…';
      const res = await sendTestPush(storage);
      testBtn.disabled = false;
      statusLine.textContent = res.ok
        ? '¡Enviado! Deberías ver la notificación en unos segundos.'
        : (res.error || 'No se pudo enviar el aviso de prueba.');
    });

    const offBtn = el('button', 'Desactivar', 'gmp-btn is-ghost');
    offBtn.type = 'button';
    offBtn.addEventListener('click', async () => {
      offBtn.disabled = true;
      await unsubscribePush(storage);
      statusLine.textContent = 'Avisos desactivados.';
      paint();
    });

    toggleRow.append(testBtn, offBtn);
    root.append(toggleRow);

    // Selector de hora: Aprender mi hora (auto) vs hora fija
    const timeWrap = el('div', undefined, 'gmp-time-row');
    const autoLabel = document.createElement('label');
    autoLabel.className = 'gmp-check';
    const autoChk = document.createElement('input');
    autoChk.type = 'checkbox';
    autoChk.checked = prefs.autoTime;
    const learnedTxt = prefs.learnedHour !== null
      ? 'Aprender mi hora (actual: ' + String(prefs.learnedHour).padStart(2, '0') + ':00)'
      : 'Aprender mi hora habitual automáticamente';
    autoLabel.append(autoChk, el('span', learnedTxt));

    const fixedWrap = document.createElement('label');
    fixedWrap.className = 'gmp-time-fixed';
    fixedWrap.hidden = prefs.autoTime;
    fixedWrap.append(el('span', 'Hora fija: '));
    const timeInput = document.createElement('input');
    timeInput.type = 'time';
    timeInput.className = 'gm-reminder-time';
    timeInput.value = prefs.prefHour;
    timeInput.setAttribute('aria-label', 'Hora fija del aviso');
    fixedWrap.append(timeInput);

    autoChk.addEventListener('change', async () => {
      fixedWrap.hidden = autoChk.checked;
      statusLine.textContent = 'Guardando…';
      const r = await syncPushPreferences(storage, { autoTime: autoChk.checked });
      statusLine.textContent = r.ok
        ? (autoChk.checked ? 'Listo: aprenderemos tu hora habitual.' : 'Hora fija guardada (' + timeInput.value + ').')
        : (r.error || 'Guardado.');
    });

    timeInput.addEventListener('change', async () => {
      statusLine.textContent = 'Guardando hora…';
      const r = await syncPushPreferences(storage, { autoTime: false, prefHour: timeInput.value });
      statusLine.textContent = r.ok ? 'Hora actualizada a las ' + timeInput.value + '.' : (r.error || 'Guardado.');
    });

    timeWrap.append(autoLabel, fixedWrap);
    root.append(timeWrap);

    // Tipos de aviso
    const typesWrap = el('div', undefined, 'gmp-types');
    const typeDefs = [
      ['daily', 'Recordatorio diario'],
      ['streak_risk', 'Racha en riesgo (~3 h antes de medianoche)'],
      ['weekly', 'Resumen semanal (domingo)'],
      ['milestones', 'Hitos (7, 14, 30 días y certificado)'],
      ['shield', 'Aviso cuando tu escudo salva tu racha'],
      ['reengage', 'Mensajes suaves si faltas unos días'],
    ];
    for (const [key, labelTxt] of typeDefs) {
      const lbl = document.createElement('label');
      lbl.className = 'gmp-check';
      const chk = document.createElement('input');
      chk.type = 'checkbox';
      chk.checked = prefs.types[key] !== false;
      chk.addEventListener('change', async () => {
        const curTypes = { ...readPushPrefs(storage).types, [key]: chk.checked };
        const r = await syncPushPreferences(storage, { types: curTypes });
        statusLine.textContent = r.ok ? 'Preferencias actualizadas.' : (r.error || 'Guardado.');
      });
      lbl.append(chk, el('span', labelTxt));
      typesWrap.append(lbl);
    }
    root.append(typesWrap, statusLine);

    if (fallbackNode) {
      const det = document.createElement('details');
      det.className = 'gmp-cal-details';
      const sum = el('summary', 'Respaldo en calendario (.ics)', 'gmp-cal-summary');
      det.append(sum, fallbackWrap);
      root.append(det);
    }
  }

  paint();
  return root;
}
