import { createCipheriv, createDecipheriv, createHash, hkdfSync, randomBytes } from 'node:crypto';

function aesSeal(plain, key) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  return Buffer.concat([iv, cipher.update(plain, 'utf8'), cipher.final(), cipher.getAuthTag()]).toString('base64');
}

function aesOpen(payload, key) {
  const raw = Buffer.from(payload, 'base64');
  const cipher = createDecipheriv('aes-256-gcm', key, raw.subarray(0, 12));
  cipher.setAuthTag(raw.subarray(-16));
  return Buffer.concat([cipher.update(raw.subarray(12, -16)), cipher.final()]).toString();
}

export function legacyKey(adminKey) {
  return createHash('sha256').update(adminKey).digest();
}

function dataKey(secret) {
  return Buffer.from(hkdfSync('sha256', secret, Buffer.from('kelo-whatsapp'), Buffer.from('token-v2'), 32));
}

// v1 matches the existing seal: base64(iv + ciphertext + tag), key = sha256(ADMIN_KEY).
// v2 is used only when WHATSAPP_DATA_KEY is set. Old tokens stay readable.
export function sealSecret(plain, { adminKey, dataKey: extra } = {}) {
  if (extra) return 'v2.' + aesSeal(plain, dataKey(extra));
  return aesSeal(plain, legacyKey(adminKey));
}

export function openSecret(stored, { adminKey, dataKey: extra } = {}) {
  if (typeof stored !== 'string' || !stored) throw Error('Token vacío');
  if (stored.startsWith('v2.')) {
    if (!extra) throw Error('Falta la clave de cifrado');
    return aesOpen(stored.slice(3), dataKey(extra));
  }
  return aesOpen(stored, legacyKey(adminKey));
}
