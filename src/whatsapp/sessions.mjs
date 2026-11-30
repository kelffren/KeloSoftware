import { randomBytes } from 'node:crypto';
import { createSignupSession } from './signup-machine.mjs';

function snapshot(session) {
  const copy = {
    ...session,
    phones: (session.phones || []).map(phone => ({ ...phone })),
    transitions: (session.transitions || []).map(item => ({ ...item }))
  };
  delete copy.plainToken;
  delete copy.advanceLock;
  return copy;
}

export function createSessionStore({ now = Date.now, load, save } = {}) {
  const memory = new Map();
  return {
    async create(owner) {
      const session = createSignupSession({ id: randomBytes(18).toString('base64url'), owner, now: now() });
      memory.set(session.id, session);
      await save?.(snapshot(session));
      return session;
    },
    async get(id, owner) {
      let session = memory.get(id);
      if (!session && load) session = await load(id);
      if (!session || session.owner !== owner) return null;
      memory.set(session.id, session);
      return session;
    },
    async put(session) {
      memory.set(session.id, session);
      await save?.(snapshot(session));
      return session;
    },
    snapshot
  };
}
