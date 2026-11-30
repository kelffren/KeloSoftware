import { clearUncertain, isUncertain, listUncertain, noteUncertain } from './turbo-queue.js';
import { createLeader } from './turbo-leader.js';

const DRAFT_KEY = 'kelo-draft-reply';

export function readDraft(storage) {
  try { return storage.getItem(DRAFT_KEY) || ''; } catch { return ''; }
}

export function writeDraft(storage, value) {
  try {
    if (!value) storage.removeItem(DRAFT_KEY);
    else storage.setItem(DRAFT_KEY, String(value).slice(0, 4096));
  } catch { /* private mode */ }
}

export function installSessionGuard() {
  window.keloNoteUncertain = noteUncertain;
  window.keloIsUncertain = isUncertain;
  const reply = document.querySelector('#reply');
  const field = document.querySelector('#reply #body');
  const status = document.querySelector('#status');
  const logout = document.querySelector('#logout');
  if (!reply || !field || !logout) return;
  const box = window.localStorage;
  if (!field.value) {
    const saved = readDraft(box);
    if (saved) field.value = saved;
  }
  field.addEventListener('input', () => writeDraft(box, field.value));
  reply.addEventListener('submit', event => {
    if (navigator.onLine) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    writeDraft(box, field.value);
    if (status) status.textContent = 'Sin conexión. El texto sigue como borrador y no se envió.';
  }, true);
  const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel('kelo-session') : null;
  let remote = false;
  channel?.addEventListener('message', event => {
    if (event.data?.type !== 'session-end' || remote) return;
    remote = true;
    clearUncertain();
    writeDraft(box, '');
    logout.click();
  });
  logout.addEventListener('click', () => {
    clearUncertain();
    writeDraft(box, '');
    if (!remote) channel?.postMessage({ type: 'session-end' });
  }, true);
  const leader = createLeader({
    id: crypto.randomUUID(),
    locks: navigator.locks,
    storage: {
      get: () => JSON.parse(localStorage.getItem('kelo-leader') || 'null'),
      set: value => localStorage.setItem('kelo-leader', JSON.stringify(value))
    }
  });
  leader.claim();
  setInterval(() => leader.tick(), 2000);
  window.keloTurboLeader = () => leader.isLeader();
  window.addEventListener('online', () => {
    const pending = listUncertain();
    if (pending.length && status) status.textContent = 'Hay ' + pending.length + ' envío(s) sin confirmar. Revisa el historial antes de reenviar.';
  });
}
