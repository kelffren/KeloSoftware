/**
 * Copyright 2026 KELO. Licensed under the Apache License, Version 2.0 (see ../../../../LICENSE).
 * KELO addition (not part of upstream remote-browser): embed-mode configuration.
 *
 * Embed mode is the way the KELO virtual office uses the gateway: one shared Chromium, no
 * password gate, short-lived signed session tokens minted by an authenticated broker call from
 * the office server. It is OFF unless KELO_EMBED_BROKER_SECRET is set.
 */

export interface EmbedConfig {
  /** Shared secret the office server presents (Bearer) to mint a session token. */
  brokerSecret: string;
  /** Concurrent viewer WebSockets on the single shared browser. */
  maxViewers: number;
  /** Concurrent page targets (tabs, popups included). */
  maxTabs: number;
  /** No viewer connected for this long: the shared browser is wiped. */
  idleNoViewersMs: number;
  /** Viewers connected but nobody drove the page for this long: viewers are dropped and the browser wiped. */
  idleNoInputMs: number;
  /** Lifetime of a minted session token. It only authorizes opening the WebSocket. */
  tokenTtlSeconds: number;
  /** TEST ONLY: allow loopback/private destinations. Refused when NODE_ENV=production. */
  allowPrivateNetwork: boolean;
}

export const DEFAULT_EMBED_LIMITS = {
  maxViewers: 5,
  maxTabs: 4,
  idleNoViewersMs: 45_000,
  idleNoInputMs: 180_000,
  tokenTtlSeconds: 600,
} as const;

function intEnv(env: NodeJS.ProcessEnv, name: string, fallback: number, min: number, max: number): number {
  const raw = env[name];
  if (raw === undefined || raw === "") return fallback;
  const value = Number(raw);
  if (!Number.isSafeInteger(value) || value < min || value > max) {
    throw new Error(`${name} must be an integer between ${min} and ${max}`);
  }
  return value;
}

/** Returns null when embed mode is not requested. Throws on a weak secret or invalid limits. */
export function readEmbedConfig(env: NodeJS.ProcessEnv = process.env): EmbedConfig | null {
  const secret = env.KELO_EMBED_BROKER_SECRET;
  if (secret === undefined || secret === "") return null;
  if (secret.length < 32) {
    throw new Error("KELO_EMBED_BROKER_SECRET must be at least 32 characters (openssl rand -hex 32)");
  }
  const allowPrivateNetwork = env.KELO_UNSAFE_ALLOW_PRIVATE_NETWORK === "1";
  if (allowPrivateNetwork && env.NODE_ENV === "production") {
    throw new Error("KELO_UNSAFE_ALLOW_PRIVATE_NETWORK is a test switch and is refused in production");
  }
  return {
    brokerSecret: secret,
    maxViewers: intEnv(env, "KELO_MAX_VIEWERS", DEFAULT_EMBED_LIMITS.maxViewers, 1, 50),
    maxTabs: intEnv(env, "KELO_MAX_TABS", DEFAULT_EMBED_LIMITS.maxTabs, 1, 20),
    idleNoViewersMs: intEnv(env, "KELO_IDLE_NO_VIEWERS_MS", DEFAULT_EMBED_LIMITS.idleNoViewersMs, 1_000, 3_600_000),
    idleNoInputMs: intEnv(env, "KELO_IDLE_NO_INPUT_MS", DEFAULT_EMBED_LIMITS.idleNoInputMs, 5_000, 7_200_000),
    tokenTtlSeconds: intEnv(env, "KELO_TOKEN_TTL_SECONDS", DEFAULT_EMBED_LIMITS.tokenTtlSeconds, 30, 3_600),
    allowPrivateNetwork,
  };
}
