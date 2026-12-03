const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generatePairCode(): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  let out = "";
  for (const value of bytes) out += ALPHABET[value % ALPHABET.length];
  return out;
}

export function normalizePairCode(value: string): string {
  return value.replace(/[\s-]/g, "").toUpperCase();
}

export function isPairCodeShape(value: string): boolean {
  return /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$/.test(normalizePairCode(value));
}

export function formatPairCode(value: string): string {
  const code = normalizePairCode(value);
  return `${code.slice(0, 4)}-${code.slice(4)}`;
}

export function pairPayload(sessionId: string, code: string): string {
  return `krc:v1:${sessionId}:${normalizePairCode(code)}`;
}
