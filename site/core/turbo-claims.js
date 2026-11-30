// Only the existing conflict-safe claim RPC can enter this outbox. Store IDs, never message text.
export function claimOutbox({actor, send, storage, status}) {
  const prefix = owner => 'kelo.claim.' + owner + '.';
  const pending = new Set();
  async function deliver(owner,id) {
    const key = prefix(owner)+id;
    if (actor() !== owner || pending.has(key)) return;
    pending.add(key);
    try {
      await send(owner,id);
      storage.removeItem(key);
    } catch (err) {
      // Keep transport failures for reconnect. Explicit database denials are definitive.
      if (err.httpStatus >= 400 && err.httpStatus < 500 && ![401,408,429].includes(err.httpStatus)) storage.removeItem(key);
      throw err;
    } finally { pending.delete(key); }
  }
  return {
    async claim(id) {
      const owner = actor();
      if (!owner) throw Error('Inicia sesión nuevamente');
      storage.setItem(prefix(owner)+id,'1');
      if (navigator.onLine) await deliver(owner,id);
      else status('Solicitud guardada. Se sincronizará cuando vuelva la conexión.');
    },
    async flush() {
      const owner = actor();
      if (!owner || !navigator.onLine) return;
      const start = prefix(owner);
      for (const key of Object.keys(storage).filter(k => k.startsWith(start))) {
        try { await deliver(owner,key.slice(start.length)); }
        catch (err) { if(actor()===owner) status(err.message); break; }
      }
    }
  };
}
