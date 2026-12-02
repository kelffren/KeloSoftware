/**
 * Copyright 2026 KELO. Licensed under the Apache License, Version 2.0 (see ../../../../LICENSE).
 * KELO addition: validation of the init message the office sends to the embedded viewer.
 */
export interface InitMessage {
  type: "kelo-rb:init";
  socketUrl: string;
  protocols: string[];
  assetBase: string;
}

/** Strict validation: this runs on a message from the parent, but nothing is trusted blindly. */
export function parseInit(data: unknown): InitMessage | null {
  if (typeof data !== "object" || data === null) return null;
  const m = data as Record<string, unknown>;
  if (m.type !== "kelo-rb:init") return null;
  if (typeof m.socketUrl !== "string" || !/^wss?:\/\//.test(m.socketUrl)) return null;
  if (typeof m.assetBase !== "string" || !/^https?:\/\/[^\s]+$/.test(m.assetBase) || m.assetBase.endsWith("/")) return null;
  if (!Array.isArray(m.protocols) || m.protocols.length < 1 || m.protocols.length > 4) return null;
  if (!m.protocols.every((p) => typeof p === "string" && /^[A-Za-z0-9._-]{1,2048}$/.test(p))) return null;
  return { type: "kelo-rb:init", socketUrl: m.socketUrl, protocols: m.protocols as string[], assetBase: m.assetBase };
}
