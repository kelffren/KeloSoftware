/**
 * Lógica pura de la sala Zoom-like de KELO Global Rooms (testeable en Node, sin DOM).
 */
export const MAX_TILES = 16;

/** Columnas/filas de la galería según nº de participantes y orientación del contenedor. */
export function gridFor(n, portrait = false) {
  n = Math.max(1, Math.min(MAX_TILES, Math.floor(n) || 1));
  if (n === 1) return { cols: 1, rows: 1 };
  if (n === 2) return portrait ? { cols: 1, rows: 2 } : { cols: 2, rows: 1 };
  if (n <= 4) return { cols: 2, rows: 2 };
  if (n <= 6) return portrait ? { cols: 2, rows: 3 } : { cols: 3, rows: 2 };
  if (n <= 9) return { cols: 3, rows: 3 };
  if (n <= 12) return portrait ? { cols: 3, rows: 4 } : { cols: 4, rows: 3 };
  return { cols: 4, rows: 4 };
}

/** Iniciales para el avatar (máx. 2 letras); «?» si no hay nombre. */
export function initials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  const first = [...parts[0]][0] || '?';
  const second = parts.length > 1 ? ([...parts[parts.length - 1]][0] || '') : '';
  return (first + second).toUpperCase();
}

/** mm:ss o h:mm:ss */
export function formatDuration(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  const p = (x) => String(x).padStart(2, '0');
  return h ? h + ':' + p(m) + ':' + p(sec) : p(m) + ':' + p(sec);
}

/**
 * Hablante activo con histéresis: el más fuerte por encima del umbral; si nadie habla se
 * conserva el anterior durante holdMs y después se cae al primer par remoto (o a «me»).
 * levels: {id: 0..1}. state: {id, since} (se devuelve uno nuevo, sin mutar).
 */
export function pickActive(levels, state, now, { threshold = 0.02, holdMs = 1500, fallback = 'me', peers = [] } = {}) {
  let best = null, bestLevel = threshold;
  for (const [id, lv] of Object.entries(levels || {})) if (lv > bestLevel) { best = id; bestLevel = lv; }
  if (best) return { id: best, since: best === state?.id ? state.since : now, lastVoice: now };
  if (state?.id && now - (state.lastVoice ?? 0) < holdMs) return state;
  return { id: peers[0] || fallback, since: now, lastVoice: state?.lastVoice ?? 0 };
}

/** Valida y normaliza un mensaje de control del DataChannel (chat, estado, reacción). */
export function sanitizeControl(msg) {
  if (!msg || typeof msg !== 'object') return null;
  const clip = (s, n) => String(s ?? '').slice(0, n);
  switch (msg.type) {
    case 'chat': return clip(msg.text, 1000).trim() ? { type: 'chat', name: clip(msg.name, 40), text: clip(msg.text, 1000) } : null;
    case 'state': return { type: 'state', name: clip(msg.name, 40), mic: msg.mic !== false, cam: msg.cam !== false, share: !!msg.share,
      audioMode: msg.audioMode === 'translated' ? 'translated' : msg.audioMode === 'natural' ? 'natural' : null };
    case 'hand': return { type: 'hand', up: msg.up === true };
    case 'react': return ['👍', '👏', '❤️', '😂', '😮', '🎉'].includes(msg.emoji) ? { type: 'react', emoji: msg.emoji } : null;
    default: return null;
  }
}
