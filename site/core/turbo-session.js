import { clearUncertain, isUncertain, listUncertain, noteUncertain } from './turbo-queue.js';
import { createLeader } from './turbo-leader.js';

// Drafts follow the authenticated account and recipient within this tab.
export function scopedDraft(field, storage) {
  const prefix='kelo.reply.';
  let key='';
  field.addEventListener('input',()=>{
    if (!key) return;
    try { if (field.value) storage.setItem(key,field.value.slice(0,4096)); else storage.removeItem(key); } catch {}
  });
  return {
    select(owner,account,peer) {
      const next=owner && account && peer ? prefix+JSON.stringify([owner,account,peer]) : '';
      if (next===key) return;
      key=next;field.value='';
      try { if (key) field.value=storage.getItem(key)||''; } catch {}
    },
    sent(submittedKey,text) {
      try { if (submittedKey && storage.getItem(submittedKey)===text) storage.removeItem(submittedKey); } catch {}
      if(key===submittedKey && field.value===text) field.value='';
    },
    current:()=>key,
    clear() {
      try { for(const k of Object.keys(storage)) if(k.startsWith(prefix))storage.removeItem(k); } catch {}
      key='';field.value='';
    }
  };
}

export function installSessionGuard() {
  window.keloNoteUncertain = noteUncertain;
  window.keloIsUncertain = isUncertain;
  const reply = document.querySelector('#reply');
  const field = document.querySelector('#reply #body');
  const status = document.querySelector('#status');
  const logout = document.querySelector('#logout');
  if (!reply || !field || !logout) return;
  try { localStorage.removeItem('kelo-draft-reply'); } catch {}
  reply.addEventListener('submit', event => {
    if (navigator.onLine) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (status) status.textContent = 'Sin conexión. El texto sigue como borrador y no se envió.';
  }, true);
  const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel('kelo-session') : null;
  let remote = false;
  channel?.addEventListener('message', event => {
    if (event.data?.type !== 'session-end' || remote) return;
    remote = true;
    clearUncertain();
    try { logout.click(); } finally { remote=false; }
  });
  logout.addEventListener('click', () => {
    clearUncertain();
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
