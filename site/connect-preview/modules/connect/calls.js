// KELO Connect calls: WhatsApp-style 1:1 and group voice/video calls.
// The invitation travels as a normal Connect message so every member of the
// room sees it with the app open; the media itself runs on the existing
// KELO Meet mesh (Render), which caps a room at 5 participants.
export const CALL_PREFIX = 'KELO_CALL::';
export const CALL_TTL_MS = 55 * 60 * 1000; // Meet rooms live 1 hour.

export function callMessageBody({ kind, room, guest, host, title }) {
  return CALL_PREFIX + JSON.stringify({
    v: 1,
    kind: kind === 'voice' ? 'voice' : 'video',
    room: String(room || ''),
    guest: String(guest || ''),
    host: String(host || 'KELO').slice(0, 60),
    title: String(title || '').slice(0, 80),
  });
}

export function parseCallMessage(body) {
  if (typeof body !== 'string' || !body.startsWith(CALL_PREFIX)) return null;
  try {
    const data = JSON.parse(body.slice(CALL_PREFIX.length));
    if (!data || data.v !== 1 || !/^[a-f0-9]{32,}$/i.test(data.room || '') || !/^[a-f0-9]{32,}$/i.test(data.guest || '')) return null;
    return {
      kind: data.kind === 'voice' ? 'voice' : 'video',
      room: data.room,
      guest: data.guest,
      host: String(data.host || 'KELO'),
      title: String(data.title || ''),
    };
  } catch {
    return null;
  }
}

export function callLabel(call, roomKind) {
  const group = roomKind !== 'dm';
  if (call.kind === 'voice') return group ? 'Llamada de voz grupal' : 'Llamada de voz';
  return group ? 'Videollamada grupal' : 'Videollamada';
}

export function meetCallUrl(origin, { id, key, role, kind, name, title, guest }) {
  const params = new URLSearchParams({
    id, key, role, call: '1',
    audio: kind === 'voice' ? '1' : '0',
    name: String(name || 'KELO').slice(0, 60),
    title: String(title || '').slice(0, 80),
    parent: typeof window !== 'undefined' ? window.location.origin : 'https://kelffren.github.io',
  });
  if (guest) params.set('guest', guest);
  return origin + '/meet-mesh.html#' + params;
}

// Full-screen incoming call, WhatsApp style. Returns a dismiss function.
export function showIncomingCall({ call, roomKind, roomName, onAccept, onReject }) {
  const overlay = document.createElement('div');
  overlay.className = 'kc-call-incoming';
  overlay.setAttribute('role', 'alertdialog');
  overlay.setAttribute('aria-label', 'Llamada entrante de ' + call.host);
  const initials = call.host.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'K';
  overlay.innerHTML =
    '<div class="kc-call-avatar" aria-hidden="true"></div>' +
    '<p class="kc-call-kicker"></p><h2></h2><p class="kc-call-sub"></p>' +
    '<div class="kc-call-actions">' +
    '<button type="button" class="kc-call-reject" aria-label="Rechazar llamada"><span aria-hidden="true">✕</span><small>Rechazar</small></button>' +
    '<button type="button" class="kc-call-accept" aria-label="Aceptar llamada"><span aria-hidden="true"></span><small>Aceptar</small></button>' +
    '</div>';
  overlay.querySelector('.kc-call-avatar').textContent = initials;
  overlay.querySelector('.kc-call-kicker').textContent = 'KELO Connect';
  overlay.querySelector('h2').textContent = call.host;
  overlay.querySelector('.kc-call-sub').textContent =
    callLabel(call, roomKind) + (roomName && roomKind !== 'dm' ? ' · ' + roomName : '') + ' entrante…';
  overlay.querySelector('.kc-call-accept span').textContent = call.kind === 'voice' ? '📞' : '📹';
  document.body.append(overlay);

  let ringTimer = null;
  let audio = null;
  try {
    navigator.vibrate?.([400, 200, 400, 200, 400]);
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) {
      audio = new Ctx();
      const ring = () => {
        if (!audio || audio.state === 'closed') return;
        const osc = audio.createOscillator();
        const gain = audio.createGain();
        osc.frequency.value = 880;
        gain.gain.setValueAtTime(0.0001, audio.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.08, audio.currentTime + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.9);
        osc.connect(gain).connect(audio.destination);
        osc.start();
        osc.stop(audio.currentTime + 0.95);
      };
      ring();
      ringTimer = setInterval(ring, 2200);
    }
  } catch { /* ringing is best-effort; the screen still shows */ }

  let done = false;
  const dismiss = () => {
    if (done) return;
    done = true;
    clearInterval(ringTimer);
    clearTimeout(timeout);
    try { navigator.vibrate?.(0); } catch { /* noop */ }
    audio?.close?.().catch(() => {});
    overlay.remove();
  };
  const timeout = setTimeout(() => { dismiss(); onReject?.(true); }, 45000);
  overlay.querySelector('.kc-call-accept').onclick = () => { dismiss(); onAccept?.(); };
  overlay.querySelector('.kc-call-reject').onclick = () => { dismiss(); onReject?.(false); };
  overlay.querySelector('.kc-call-accept').focus();
  return dismiss;
}
