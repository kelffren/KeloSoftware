// Uncertain commercial mutations are recorded for reconciliation. They are never resent automatically.
const STORAGE_KEY = 'kelo-reconcile-v1';

function memory() {
  const box = { rows: [] };
  return {
    read: () => box.rows.map(row => ({ ...row })),
    write: rows => { box.rows = rows.map(row => ({ ...row })); }
  };
}

let fallback = memory();

export function redact(value) {
  return String(value || '')
    .replace(/bearer\s+\S+/gi, '[redacted]')
    .replace(/(apikey|token|password|authorization|refresh_token)["']?\s*[:=]\s*["']?[^"',\s}]+/gi, '$1=[redacted]')
    .slice(0, 180);
}

export function redactDocument(value) {
  return JSON.parse(JSON.stringify(value, (key, item) => {
    if (/token|password|authorization|apikey|secret|refresh/i.test(key)) return '[redacted]';
    if (typeof item === 'string') return item.replace(/bearer\s+\S+/gi, '[redacted]');
    return item;
  }));
}

export function isUncertain(error, online = typeof navigator === 'undefined' ? true : navigator.onLine) {
  const message = String(error?.message || error || '');
  if (/ya registrado|no autorizado|inválid|acceso denegado|mensaje inválido/i.test(message)) return false;
  if (online === false) return true;
  return /incierto|failed to fetch|network|timeout|502|503|504/i.test(message);
}

function store() {
  try {
    if (typeof localStorage === 'undefined') return fallback;
    return {
      read() {
        const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
        return Array.isArray(parsed) ? parsed : [];
      },
      write(rows) { localStorage.setItem(STORAGE_KEY, JSON.stringify(rows)); }
    };
  } catch {
    return fallback;
  }
}

export function listUncertain() {
  return store().read().filter(row => row && row.state === 'needs_reconcile' && !/bearer|password|apikey/i.test(JSON.stringify(row)));
}

export function clearUncertain() {
  store().write([]);
}

export async function noteUncertain({ scope, key, reason } = {}) {
  if (!scope || !key) return null;
  const rows = store().read();
  const existing = rows.find(row => row.id === String(key) && row.scope === String(scope));
  if (existing) return existing;
  const row = { id: String(key), scope: String(scope), reason: redact(reason), at: Date.now(), state: 'needs_reconcile' };
  rows.push(row);
  store().write(rows.slice(-50));
  return row;
}

export function resolveUncertain(key) {
  store().write(store().read().map(row => row.id === String(key) ? { ...row, state: 'cancelled' } : row));
}

// In-memory idempotent queue for operations whose executor is proven safe to retry.
// Non-idempotent jobs that were already running become needs_reconcile instead of running again.
export function createOperationQueue({ now = Date.now, random = Math.random } = {}) {
  let rows = [];
  let running = false;
  return {
    enqueue(job) {
      if (!job?.id || !job.scope) throw Error('Operación incompleta');
      const existing = rows.find(row => row.id === String(job.id) && row.scope === String(job.scope));
      if (existing) return existing;
      const row = {
        id: String(job.id),
        scope: String(job.scope),
        idempotent: job.idempotent === true,
        priority: Number.isInteger(job.priority) ? job.priority : 2,
        state: 'pending',
        attempts: 0,
        payload: job.payload && typeof job.payload === 'object' ? { ...job.payload } : {},
        expiresAt: job.expiresAt || 0
      };
      rows.push(row);
      return row;
    },
    recover() {
      for (const row of rows) {
        if (row.state === 'running') row.state = row.idempotent ? 'pending' : 'needs_reconcile';
      }
    },
    async pump(run, { online = true } = {}) {
      if (running) return;
      const time = now();
      for (const row of rows) {
        if (row.state === 'pending' && row.expiresAt && row.expiresAt <= time) {
          row.state = row.attempts ? 'needs_reconcile' : 'cancelled';
        }
      }
      if (!online) return;
      running = true;
      try {
        const next = rows
          .filter(row => row.state === 'pending' && row.idempotent && (!row.expiresAt || row.expiresAt > now()) && (!row.notBefore || row.notBefore <= now()))
          .sort((a, b) => a.priority - b.priority || a.id.localeCompare(b.id))[0];
        if (!next) return;
        next.state = 'running';
        next.attempts += 1;
        try {
          await run(next);
          if (next.state === 'running') next.state = 'confirmed';
        } catch (error) {
          if (next.attempts < 3 && error?.retryable) {
            next.state = 'pending';
            next.notBefore = now() + Math.min(8000, 250 * 2 ** next.attempts) + Math.floor(random() * 100);
          } else next.state = 'failed';
        }
      } finally {
        running = false;
      }
    },
    snapshot: () => rows.map(row => ({ ...row }))
  };
}
