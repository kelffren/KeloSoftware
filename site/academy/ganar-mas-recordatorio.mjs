import { renderPushControl } from './ganar-mas-push.mjs?v=push-2';
// «Inglés para Ganar Más» — RECORDATORIO DIARIO GRATUITO (.ics + Notification local).
// Sin servicios pagos ni APIs externas: genera un archivo .ics con RRULE:FREQ=DAILY
// que enlaza de vuelta al curso, y si el navegador lo permite programa aviso local.

export const REMINDER_KEY = 'kelo-ganar-mas-recordatorio-v1';
export const COURSE_URL = 'https://keloacademy.com/academy/?view=ganar-mas';

export function readReminder(storage) {
  try {
    const v = JSON.parse(storage?.getItem?.(REMINDER_KEY) || 'null');
    if (v && typeof v === 'object' && /^\d{2}:\d{2}$/.test(v.time || '')) {
      return { time: v.time, enabled: Boolean(v.enabled) };
    }
  } catch {}
  return { time: '20:00', enabled: false };
}

export function writeReminder(storage, { time = '20:00', enabled = true } = {}) {
  const cleanTime = /^\d{2}:\d{2}$/.test(String(time)) ? String(time) : '20:00';
  const payload = { time: cleanTime, enabled: Boolean(enabled) };
  try { storage?.setItem?.(REMINDER_KEY, JSON.stringify(payload)); } catch {}
  return payload;
}

function pad2(n) { return String(n).padStart(2, '0'); }

/**
 * Genera un archivo .ics (RFC 5545) con evento diario recurrente (RRULE:FREQ=DAILY)
 * a la hora local elegida y enlace directo a Inglés para Ganar Más.
 */
export function buildReminderIcs({
  time = '20:00',
  title = 'Practicar Inglés para Ganar Más (KELO Academy)',
  url = COURSE_URL,
  startDate = new Date(),
} = {}) {
  const cleanTime = /^\d{2}:\d{2}$/.test(String(time)) ? String(time) : '20:00';
  const [hh, mm] = cleanTime.split(':').map(Number);
  const d = startDate instanceof Date ? startDate : new Date(startDate);
  const y = d.getFullYear(), m = pad2(d.getMonth() + 1), day = pad2(d.getDate());
  const dtStart = '' + y + m + day + 'T' + pad2(hh) + pad2(mm) + '00';
  const endDate = new Date(y, d.getMonth(), d.getDate(), hh, mm + 10, 0);
  const dtEnd = '' + endDate.getFullYear() + pad2(endDate.getMonth() + 1) + pad2(endDate.getDate())
    + 'T' + pad2(endDate.getHours()) + pad2(endDate.getMinutes()) + '00';
  const stamp = '' + y + m + day + 'T' + pad2(d.getUTCHours()) + pad2(d.getUTCMinutes()) + pad2(d.getUTCSeconds()) + 'Z';
  const uid = 'kelo-ganar-mas-daily-' + pad2(hh) + pad2(mm) + '@keloacademy.com';
  const esc = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  const desc = '5 minutos hoy para tu siguiente episodio de Inglés para Ganar Más: ' + url;

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//KELO Academy//Ingles para Ganar Mas//ES',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    'UID:' + uid,
    'DTSTAMP:' + stamp,
    'DTSTART:' + dtStart,
    'DTEND:' + dtEnd,
    'RRULE:FREQ=DAILY',
    'SUMMARY:' + esc(title),
    'DESCRIPTION:' + esc(desc),
    'URL:' + url,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'DESCRIPTION:' + esc('Tu episodio diario de Inglés para Ganar Más te espera.'),
    'TRIGGER:-PT0M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ];
  return lines.join('\r\n');
}

export function downloadReminderIcs(opts = {}) {
  const ics = buildReminderIcs(opts);
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const href = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = href;
  a.download = 'kelo-ingles-recordatorio.ics';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => { try { URL.revokeObjectURL(href); } catch {} }, 4000);
  return ics;
}

let activeTimer = null;

/** Programa un aviso local mientras la app o PWA está abierta (sin servidor ni push de pago). */
export function scheduleLocalReminder(storage) {
  if (activeTimer) { clearTimeout(activeTimer); activeTimer = null; }
  const pref = readReminder(storage);
  if (!pref.enabled) return false;
  const Notif = globalThis.Notification;
  if (!Notif || Notif.permission !== 'granted') return false;

  const [hh, mm] = pref.time.split(':').map(Number);
  const now = new Date();
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hh, mm, 0, 0);
  if (next.getTime() <= now.getTime()) next.setDate(next.getDate() + 1);
  const delay = Math.min(next.getTime() - now.getTime(), 24 * 60 * 60 * 1000);

  activeTimer = setTimeout(async () => {
    activeTimer = null;
    const title = 'Tu inglés de hoy · KELO Academy';
    const opts = {
      body: '5 minutos para avanzar tu episodio de Inglés para Ganar Más.',
      icon: './icons/avatar-192.png',
      data: { url: COURSE_URL },
    };
    try {
      const reg = await globalThis.navigator?.serviceWorker?.ready;
      if (reg?.showNotification) { await reg.showNotification(title, opts); }
      else new Notif(title, opts);
    } catch {
      try { new Notif(title, opts); } catch {}
    }
    scheduleLocalReminder(storage);
  }, delay);
  return true;
}

/** Construye el bloque abierto «Recordarme cada día» para portada o cierre de episodio. */
export function renderCalendarReminderFallback(storage, { compact = false } = {}) {
  const pref = readReminder(storage);
  const sec = document.createElement('section');
  sec.className = 'gm-reminder' + (compact ? ' is-compact' : '');
  sec.setAttribute('aria-label', 'Recordarme cada día');

  const head = document.createElement('div');
  head.className = 'gm-reminder-head';
  const title = document.createElement('strong');
  title.textContent = '⏰ Recordarme cada día';
  const sub = document.createElement('p');
  sub.className = 'gm-reminder-sub';
  sub.textContent = 'Elige tu hora y guárdalo en tu calendario para no romper tu racha.';
  head.append(title, sub);

  const row = document.createElement('div');
  row.className = 'gm-reminder-row';
  const label = document.createElement('label');
  label.className = 'gm-reminder-time-label';
  label.textContent = 'Hora: ';
  const timeInput = document.createElement('input');
  timeInput.type = 'time';
  timeInput.className = 'gm-reminder-time';
  timeInput.value = pref.time;
  timeInput.setAttribute('aria-label', 'Hora del recordatorio diario');
  label.append(timeInput);

  const status = document.createElement('p');
  status.className = 'gm-reminder-status';
  status.setAttribute('role', 'status');
  status.textContent = pref.enabled ? 'Recordatorio guardado para las ' + pref.time + '.' : '';

  const calBtn = document.createElement('button');
  calBtn.type = 'button';
  calBtn.className = 'gm-reminder-btn is-primary';
  calBtn.textContent = '📅 Añadir a mi calendario';
  calBtn.addEventListener('click', () => {
    const saved = writeReminder(storage, { time: timeInput.value, enabled: true });
    downloadReminderIcs({ time: saved.time });
    status.textContent = 'Listo: descarga tu archivo .ics (' + saved.time + ' todos los días) y ábrelo para añadirlo.';
    scheduleLocalReminder(storage);
  });

  row.append(label, calBtn);

  const Notif = globalThis.Notification;
  if (Notif && typeof Notif.requestPermission === 'function') {
    const notifBtn = document.createElement('button');
    notifBtn.type = 'button';
    notifBtn.className = 'gm-reminder-btn';
    const paintNotif = () => {
      const granted = Notif.permission === 'granted' && readReminder(storage).enabled;
      notifBtn.textContent = granted ? '🔔 Aviso activo (' + timeInput.value + ')' : '🔔 Avisarme aquí';
    };
    paintNotif();
    notifBtn.addEventListener('click', async () => {
      const saved = writeReminder(storage, { time: timeInput.value, enabled: true });
      try {
        const perm = Notif.permission === 'granted' ? 'granted' : await Notif.requestPermission();
        if (perm === 'granted') {
          scheduleLocalReminder(storage);
          status.textContent = 'Aviso local activado para las ' + saved.time + ' mientras tengas KELO abierto.';
        } else {
          status.textContent = 'Sin permiso de aviso en el navegador. Usa «Añadir a mi calendario» para que nunca falle.';
        }
      } catch {
        status.textContent = 'Usa «Añadir a mi calendario» para recibir el aviso directo en tu teléfono.';
      }
      paintNotif();
    });
    row.append(notifBtn);
  }

  timeInput.addEventListener('change', () => {
    const saved = writeReminder(storage, { time: timeInput.value, enabled: readReminder(storage).enabled });
    if (saved.enabled) {
      scheduleLocalReminder(storage);
      status.textContent = 'Hora actualizada a las ' + saved.time + '.';
    }
  });

  sec.append(head, row, status);
  return sec;
}

/** Construye el bloque abierto de avisos inteligentes (Web Push + respaldo .ics/local). */
export function renderReminderControl(storage, { compact = false } = {}) {
  const fallback = renderCalendarReminderFallback(storage, { compact });
  try {
    return renderPushControl(storage, { compact, fallbackNode: fallback });
  } catch {
    return fallback;
  }
}
