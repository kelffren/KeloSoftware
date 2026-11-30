import { createHmac, timingSafeEqual } from 'node:crypto';

export function signMetaBody(raw, secret) {
  return 'sha256=' + createHmac('sha256', secret).update(raw).digest('hex');
}

export function verifyMetaSignature(raw, header, secret) {
  if (!secret || typeof header !== 'string' || !Buffer.isBuffer(raw)) return false;
  const expected = Buffer.from(signMetaBody(raw, secret));
  const actual = Buffer.from(header);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
