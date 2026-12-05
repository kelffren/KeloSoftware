import { randomHex, sha256Hex, timingSafeEqualHex } from "../protocol/crypto.ts";
import { generatePairCode, isPairCodeShape, normalizePairCode } from "../protocol/pairing.ts";

export type SessionState =
  | "waiting"
  | "authorized"
  | "connecting"
  | "live"
  | "reconnecting"
  | "ended"
  | "revoked"
  | "expired";

export type SignalType = "offer" | "answer" | "ice" | "bye" | "quality" | "hello";

export interface SignalMessage {
  seq: number;
  type: SignalType;
  payload: unknown;
  at: number;
}

export interface CreatedSession {
  sessionId: string;
  code: string;
  hostToken: string;
  expiresAt: number;
  mode: "demo" | "real";
  state: "waiting";
}

export interface AuthorizedViewer {
  viewerToken: string;
  sessionId: string;
  state: "authorized";
}

export interface BrokerOptions {
  now?: () => number;
  ttlMs?: number;
  maxSessions?: number;
  assertRealOwner?: (ownerKey: string) => boolean | Promise<boolean>;
}

interface SessionRecord {
  id: string;
  mode: "demo" | "real";
  ownerKey: string;
  createdAt: number;
  expiresAt: number;
  state: SessionState;
  codeHash: string;
  codeUsed: boolean;
  failCodes: number;
  hostToken: string;
  viewerToken: string | null;
  hostSeen: number;
  viewerSeen: number;
  seq: number;
  hostInbox: SignalMessage[];
  viewerInbox: SignalMessage[];
  hostSignals: number[];
  viewerSignals: number[];
  audit: Array<{ at: number; event: string }>;
}

const DEAD = new Set<SessionState>(["ended", "revoked", "expired"]);

function payloadAllowed(type: SignalType, payload: unknown): boolean {
  if (type === "bye") return payload == null || (typeof payload === "object" && !Array.isArray(payload));
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return false;
  const record = payload as Record<string, unknown>;
  if (type === "offer" || type === "answer") {
    return record.type === type && typeof record.sdp === "string" && record.sdp.length > 0 && record.sdp.length < 60_000;
  }
  if (type === "ice") {
    return record.candidate == null || (typeof record.candidate === "string" && record.candidate.length < 2000);
  }
  if (type === "quality") return record.profile === "mvp" || record.profile === "hd" || record.profile === "full";
  if (type === "hello") return JSON.stringify(record).length < 1000;
  return false;
}

export function createBroker(options: BrokerOptions = {}) {
  const now = options.now ?? (() => Date.now());
  const ttlMs = options.ttlMs ?? 10 * 60 * 1000;
  const maxSessions = options.maxSessions ?? 40;
  const sessions = new Map<string, SessionRecord>();
  const tokens = new Map<string, { id: string; role: "host" | "viewer" }>();
  const issues = new Map<string, number[]>();
  let pendingCreates = 0;

  function sweep() {
    const time = now();
    for (const [owner, stamps] of issues) if (!stamps.some(stamp => time - stamp < 60_000)) issues.delete(owner);
    for (const session of sessions.values()) {
      if (DEAD.has(session.state)) {
        if (time > session.expiresAt + 60_000) {
          sessions.delete(session.id);
          tokens.delete(session.hostToken);
          if (session.viewerToken) tokens.delete(session.viewerToken);
        }
        continue;
      }
      if (time > session.expiresAt) {
        session.state = "expired";
        session.audit.push({ at: time, event: "expired" });
      }
    }
  }

  function activeCount() {
    let count = 0;
    for (const session of sessions.values()) if (!DEAD.has(session.state)) count += 1;
    return count;
  }

  async function lookup(token: string) {
    if (typeof token !== "string") return null;
    const found = tokens.get(await sha256Hex(token));
    if (!found) return null;
    const session = sessions.get(found.id);
    if (!session) return null;
    return { session, role: found.role };
  }

  function pushInbox(session: SessionRecord, role: "host" | "viewer", message: SignalMessage) {
    const inbox = role === "host" ? session.viewerInbox : session.hostInbox;
    inbox.push(message);
    if (inbox.length > 200) inbox.splice(0, inbox.length - 200);
    // Keep the free signaling process bounded even if a peer stops polling.
    while (inbox.length > 1 && JSON.stringify(inbox).length > 256_000) inbox.shift();
  }

  return {
    async createSession(input: { mode: "demo" | "real"; ownerKey?: string }): Promise<CreatedSession | { error: string }> {
      sweep();
      const ownerKey = input.ownerKey?.trim() || "anonymous";
      if (input.mode === "real") {
        if (!options.assertRealOwner) return { error: "real-gate" };
        const allowed = await options.assertRealOwner(ownerKey);
        if (!allowed) return { error: "real-gate" };
      } else if (input.mode !== "demo") {
        return { error: "mode" };
      }
      const time = now();
      const recent = (issues.get(ownerKey) ?? []).filter((stamp) => time - stamp < 60_000);
      if (recent.length >= 8) return { error: "rate" };
      if (activeCount() + pendingCreates >= maxSessions) return { error: "capacity" };
      pendingCreates += 1;
      recent.push(time);
      issues.set(ownerKey, recent);
      const code = generatePairCode();
      const session: SessionRecord = {
        id: randomHex(8),
        mode: input.mode,
        ownerKey,
        createdAt: time,
        expiresAt: time + ttlMs,
        state: "waiting",
        codeHash: await sha256Hex(code),
        codeUsed: false,
        failCodes: 0,
        hostToken: randomHex(32),
        viewerToken: null,
        hostSeen: time,
        viewerSeen: 0,
        seq: 0,
        hostInbox: [],
        viewerInbox: [],
        hostSignals: [],
        viewerSignals: [],
        audit: [{ at: time, event: "created" }],
      };
      const hostToken = session.hostToken;
      sessions.set(session.id, session);
      pendingCreates -= 1;
      tokens.set(await sha256Hex(session.hostToken), { id: session.id, role: "host" });
      session.hostToken = await sha256Hex(hostToken);
      return {
        sessionId: session.id,
        code,
        hostToken,
        expiresAt: session.expiresAt,
        mode: session.mode,
        state: "waiting",
      };
    },

    async authorizeViewer(input: { sessionId: string; code: string }): Promise<AuthorizedViewer | null> {
      sweep();
      const session = sessions.get(input.sessionId);
      if (!session || DEAD.has(session.state) || session.codeUsed || session.state !== "waiting") return null;
      const reject = () => {
        session.failCodes += 1;
        session.audit.push({ at: now(), event: session.failCodes >= 6 ? "revoked" : "rejected-code" });
        if (session.failCodes >= 6) session.state = "revoked";
        return null;
      };
      if (!isPairCodeShape(input.code)) return reject();
      const hash = await sha256Hex(normalizePairCode(input.code));
      if (!timingSafeEqualHex(hash, session.codeHash)) return reject();
      // Recheck after asynchronous digest: only one concurrent redemption may win.
      if (session.codeUsed || session.state !== "waiting") return null;
      session.codeUsed = true;
      session.viewerToken = randomHex(32);
      session.state = "authorized";
      session.viewerSeen = now();
      tokens.set(await sha256Hex(session.viewerToken), { id: session.id, role: "viewer" });
      session.audit.push({ at: now(), event: "authorized" });
      const viewerToken = session.viewerToken;
      session.viewerToken = await sha256Hex(viewerToken);
      return { viewerToken, sessionId: session.id, state: "authorized" };
    },

    async postSignal(input: {
      token: string;
      type: SignalType;
      payload: unknown;
    }): Promise<{ ok: true; seq: number } | { ok: false; error: string }> {
      sweep();
      const found = await lookup(input.token);
      if (!found) return { ok: false, error: "unauthorized" };
      const { session, role } = found;
      if (DEAD.has(session.state)) return { ok: false, error: session.state };
      if (!payloadAllowed(input.type, input.payload)) return { ok: false, error: "payload" };
      const time = now();
      const bucket = role === "host" ? session.hostSignals : session.viewerSignals;
      const fresh = bucket.filter((stamp) => time - stamp < 10_000);
      if (fresh.length >= 80) return { ok: false, error: "rate" };
      fresh.push(time);
      if (role === "host") session.hostSignals = fresh;
      else session.viewerSignals = fresh;

      const allowed =
        (input.type === "offer" && role === "host" && ["authorized", "connecting", "live", "reconnecting"].includes(session.state)) ||
        (input.type === "answer" && role === "viewer" && ["connecting", "live", "reconnecting"].includes(session.state)) ||
        (input.type === "ice" && ["authorized", "connecting", "live", "reconnecting"].includes(session.state)) ||
        ((input.type === "quality" || input.type === "hello" || input.type === "bye") && session.state !== "waiting");
      if (!allowed) return { ok: false, error: "state" };

      if (input.type === "offer" && session.state !== "live") session.state = "connecting";
      if (input.type === "answer" && (session.state === "connecting" || session.state === "reconnecting")) session.state = "live";
      if (input.type === "hello") {
        const phase = (input.payload as { phase?: string } | null)?.phase;
        if (phase === "reconnecting" && (session.state === "live" || session.state === "connecting")) session.state = "reconnecting";
        if (phase === "live" && session.state === "reconnecting") session.state = "live";
      }
      if (input.type === "bye") session.state = "ended";

      session.seq += 1;
      const message: SignalMessage = { seq: session.seq, type: input.type, payload: input.payload, at: time };
      pushInbox(session, role, message);
      if (role === "host") session.hostSeen = time;
      else session.viewerSeen = time;
      if (input.type !== "ice") session.audit.push({ at: time, event: input.type });
      return { ok: true, seq: message.seq };
    },

    async pull(input: { token: string; since: number }): Promise<
      { ok: true; state: SessionState; mode: "demo" | "real"; messages: SignalMessage[] } | { ok: false; error: string }
    > {
      sweep();
      const found = await lookup(input.token);
      if (!found) return { ok: false, error: "unauthorized" };
      const { session, role } = found;
      const time = now();
      if (role === "host") session.hostSeen = time;
      else session.viewerSeen = time;
      if (!DEAD.has(session.state) && time + 120_000 > session.expiresAt && time - session.createdAt < 2 * 60 * 60 * 1000) {
        session.expiresAt = Math.min(session.createdAt + 2 * 60 * 60 * 1000, time + 120_000);
      }
      const inbox = role === "host" ? session.hostInbox : session.viewerInbox;
      return {
        ok: true,
        state: session.state,
        mode: session.mode,
        messages: inbox.filter((message) => message.seq > input.since),
      };
    },

    async revoke(input: { hostToken: string }): Promise<boolean> {
      sweep();
      const found = await lookup(input.hostToken);
      if (!found || found.role !== "host" || DEAD.has(found.session.state)) return false;
      found.session.state = "revoked";
      found.session.audit.push({ at: now(), event: "revoked" });
      return true;
    },

    async end(input: { token: string }): Promise<boolean> {
      sweep();
      const found = await lookup(input.token);
      if (!found || DEAD.has(found.session.state)) return false;
      found.session.state = "ended";
      found.session.audit.push({ at: now(), event: "ended" });
      return true;
    },

    async availability(sessionId: string): Promise<{
      state: SessionState;
      mode: "demo" | "real";
      hostOnline: boolean;
      viewerOnline: boolean;
    } | null> {
      sweep();
      const session = sessions.get(sessionId);
      if (!session) return null;
      const time = now();
      return {
        state: session.state,
        mode: session.mode,
        hostOnline: session.hostSeen > 0 && time - session.hostSeen < 25_000,
        viewerOnline: session.viewerSeen > 0 && time - session.viewerSeen < 25_000,
      };
    },

    async audit(sessionId: string): Promise<Array<{ at: number; event: string }>> {
      const session = sessions.get(sessionId);
      return session ? session.audit.map((entry) => ({ ...entry })) : [];
    },
  };
}

export type Broker = ReturnType<typeof createBroker>;
