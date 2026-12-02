/**
 * Copyright 2026 KELO. Licensed under the Apache License, Version 2.0 (see ../../../../LICENSE).
 * KELO addition: session broker for the embed mode.
 *
 * The office server (never the browser) calls POST /kelo/v1/session with the broker secret.
 * The gateway answers with a short-lived signed token (upstream's HMAC invite format). The viewer
 * presents it on the WebSocket upgrade as a `Sec-WebSocket-Protocol` entry, which keeps it out of
 * URLs, access logs and Referer headers. Tokens and the secret are never logged.
 */
import type { FastifyInstance } from "fastify";
import { createHash, timingSafeEqual } from "node:crypto";
import type { IncomingMessage } from "node:http";

import { mintInvite, verifyInvite, type Invite } from "../auth/invite";
import type { EmbedConfig } from "./config";

export const WS_SUBPROTOCOL = "kelo-rb.v1";
export const WS_TOKEN_PREFIX = "kelo-rb.token.";

export interface IssuedSession {
  token: string;
  role: "driver" | "viewer";
  sessionId: string;
  expiresAt: number;
  subprotocol: typeof WS_SUBPROTOCOL;
}

export type IssueResult =
  | { status: 200; body: IssuedSession }
  | { status: 401 | 429 | 503; body: { error: "unauthorized" | "rate_limited" | "full" | "unavailable" } };

export interface BrokerDeps {
  config: EmbedConfig;
  key: Buffer;
  sessionId: string;
  viewerCount(): number;
  /** Make sure the shared browser has a tab ("raise the session"). */
  ensureReady(): Promise<void>;
  /** A token request counts as use: it postpones idle cleanup. */
  noteActivity(): void;
  now?: () => number;
}

export interface Broker {
  issue(authorization: string | undefined): Promise<IssueResult>;
  /** The invite carried by the upgrade request, or null when absent, forged or expired. */
  inviteFor(request: IncomingMessage): Invite | null;
  /** Upgrade gate: valid token AND room for one more viewer. */
  authorizeUpgrade(request: IncomingMessage): boolean;
  registerRoutes(app: FastifyInstance): void;
}

/** Extract the token from a Sec-WebSocket-Protocol header value; undefined when not offered. */
export function tokenFromProtocolHeader(header: string | string[] | undefined): string | undefined {
  const raw = Array.isArray(header) ? header.join(",") : header;
  if (raw === undefined) return undefined;
  for (const piece of raw.split(",")) {
    const value = piece.trim();
    if (value.startsWith(WS_TOKEN_PREFIX) && value.length > WS_TOKEN_PREFIX.length) {
      return value.slice(WS_TOKEN_PREFIX.length);
    }
  }
  return undefined;
}

function sameSecret(candidate: string, secret: string): boolean {
  const a = createHash("sha256").update(candidate).digest();
  const b = createHash("sha256").update(secret).digest();
  return timingSafeEqual(a, b);
}

export function createBroker(deps: BrokerDeps): Broker {
  const now = deps.now ?? Date.now;
  const bucket = { tokens: 20, at: now() };
  const takeToken = (): boolean => {
    const t = now();
    bucket.tokens = Math.min(20, bucket.tokens + ((t - bucket.at) / 1000) * 0.5);
    bucket.at = t;
    if (bucket.tokens < 1) return false;
    bucket.tokens -= 1;
    return true;
  };

  const inviteFor = (request: IncomingMessage): Invite | null => {
    const token = tokenFromProtocolHeader(request.headers["sec-websocket-protocol"]);
    if (token === undefined) return null;
    const invite = verifyInvite(token, deps.key, Math.floor(now() / 1000));
    return invite !== null && invite.sid === deps.sessionId ? invite : null;
  };

  const issue: Broker["issue"] = async (authorization) => {
    const presented = authorization?.startsWith("Bearer ") ? authorization.slice(7) : "";
    // Compare first so a wrong secret costs the same as a right one and never reaches the limiter.
    if (presented === "" || !sameSecret(presented, deps.config.brokerSecret)) {
      return { status: 401, body: { error: "unauthorized" } };
    }
    if (!takeToken()) return { status: 429, body: { error: "rate_limited" } };
    if (deps.viewerCount() >= deps.config.maxViewers) return { status: 429, body: { error: "full" } };
    try {
      await deps.ensureReady();
    } catch {
      return { status: 503, body: { error: "unavailable" } };
    }
    deps.noteActivity();
    const expiresAt = Math.floor(now() / 1000) + deps.config.tokenTtlSeconds;
    // Everybody gets the driver role: the first connection drives, the rest follow and can ask
    // for control through upstream's driver transfer. Role enforcement stays server-side.
    const token = mintInvite({ sid: deps.sessionId, role: "driver", exp: expiresAt }, deps.key);
    return {
      status: 200,
      body: { token, role: "driver", sessionId: deps.sessionId, expiresAt, subprotocol: WS_SUBPROTOCOL },
    };
  };

  return {
    issue,
    inviteFor,
    authorizeUpgrade: (request) => inviteFor(request) !== null && deps.viewerCount() < deps.config.maxViewers,
    registerRoutes(app) {
      app.post("/kelo/v1/session", async (request, reply) => {
        const result = await issue(request.headers.authorization);
        reply.header("cache-control", "no-store");
        return reply.code(result.status).send(result.body);
      });
    },
  };
}
