import { randomBytes, createHash, randomUUID } from 'node:crypto';

const digest = token => createHash('sha256').update(token).digest('hex');
export function createGuestInvites({ now = Date.now, limit = 1000 } = {}) {
  const invites = new Map();
  function sweep() {
    for (const [key, value] of invites) if (value.expiresAt <= now()) invites.delete(key);
  }
  function issue({ issuerId, room, minutes = 60 }) {
    sweep();
    if (!issuerId || !room || ![30, 60, 1440].includes(minutes)) throw new Error('invalid_invite');
    if (invites.size >= limit) throw new Error('invite_limit');
    const token = randomBytes(32).toString('base64url');
    const record = { id: randomUUID(), issuerId, room, expiresAt: now() + minutes * 60000, used: false };
    invites.set(digest(token), record);
    return { token, id: record.id, expiresAt: record.expiresAt };
  }
  function redeem(token, room) {
    sweep();
    if (typeof token !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
    const record = invites.get(digest(token));
    if (!record || record.used || record.room !== room) return null;
    record.used = true;
    return { id: record.id, room, expiresAt: record.expiresAt, role: 'guest' };
  }
  function revoke(id, issuerId) {
    for (const [key, record] of invites) if (record.id === id && record.issuerId === issuerId) { invites.delete(key); return true; }
    return false;
  }
  function active(id) {
    sweep();
    return [...invites.values()].some(record => record.id === id && record.used);
  }
  return { issue, redeem, revoke, active, sweep };
}
