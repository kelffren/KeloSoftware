import {digest} from './p2p-transfer.js';
const bytes = text => new TextEncoder().encode(text);
const hex = buffer => Array.from(new Uint8Array(buffer), b => b.toString(16).padStart(2, '0')).join('');
const unhex = text => Uint8Array.from(text.match(/../g), part => parseInt(part, 16));

// Private keys are non-exportable CryptoKeys in origin-local IndexedDB, never tokens/URLs.
export function deviceStore(owner) {
  const scope = String(owner || 'local-owner');
  let database;
  const db = () => database ||= new Promise((resolve, reject) => {
    const request = indexedDB.open('kelo-p2p-identities-v1', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('records');
    request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error);
  });
  async function operation(mode, action) {
    const database = await db();
    return new Promise((resolve, reject) => {
      const transaction = database.transaction('records', mode), store = transaction.objectStore('records');
      const request = action(store);
      transaction.oncomplete = () => resolve(request.result);
      transaction.onerror = () => reject(transaction.error || request.error);
      transaction.onabort = () => reject(transaction.error || request.error || Error('identity-storage-aborted'));
    });
  }
  const ownKey = scope + ':identity';
  return {
    async identity() {
      let keys = await operation('readonly', store => store.get(ownKey));
      if (!keys) {
        keys = await crypto.subtle.generateKey({name: 'ECDSA', namedCurve: 'P-256'}, false, ['sign', 'verify']);
        try { await operation('readwrite', store => store.add(keys, ownKey)); }
        catch (error) { keys = await operation('readonly', store => store.get(ownKey)); if (!keys) throw error; }
      }
      return keys;
    },
    async list() {
      const rows = await operation('readonly', store => store.getAll());
      return rows.filter(row => row?.owner === scope && row?.id && row?.trusted === true);
    },
    async trust(id, name) {
      if (!/^[a-f0-9]{64}$/.test(id)) throw Error('invalid-device-identity');
      await operation('readwrite', store => store.put({owner: scope, id, name: String(name).slice(0, 80), trusted: true, verifiedAt: new Date().toISOString()}, scope + ':peer:' + id));
    },
    async revoke(id) { await operation('readwrite', store => store.delete(scope + ':peer:' + id)); }
  };
}

function signedText(description, context, counter) {
  return bytes(JSON.stringify(['kelo-p2p-identity-v1', context, counter, description.type, description.sdp]));
}
export async function signDescription(keys, description, context, counter) {
  const publicKey = await crypto.subtle.exportKey('jwk', keys.publicKey);
  const signature = await crypto.subtle.sign({name: 'ECDSA', hash: 'SHA-256'}, keys.privateKey, signedText(description, context, counter));
  return {...description, identity: {publicKey, context, counter, signature: hex(signature)}};
}
export async function verifyDescription(payload, context, previousCounter = -1) {
  const identity = payload.identity;
  if (!identity || identity.context !== context || !Number.isSafeInteger(identity.counter) || identity.counter <= previousCounter ||
      typeof identity.signature !== 'string' || !/^[a-f0-9]{128}$/.test(identity.signature)) throw Error('device-signature-or-replay');
  const key = await crypto.subtle.importKey('jwk', identity.publicKey, {name: 'ECDSA', namedCurve: 'P-256'}, true, ['verify']);
  if (!await crypto.subtle.verify({name: 'ECDSA', hash: 'SHA-256'}, key, unhex(identity.signature), signedText(payload, context, identity.counter))) throw Error('device-signature-invalid');
  return {id: await digest(await crypto.subtle.exportKey('spki', key)), counter: identity.counter};
}
