/**
 * Copyright 2026 KELO. Licensed under the Apache License, Version 2.0 (see ../../../../LICENSE).
 * KELO addition: per-request SSRF guard for the shared Chromium.
 *
 * Every attached page/iframe session enables CDP `Fetch` interception BEFORE the target is
 * resumed (this callback is registered ahead of the injector), and each request, redirect hop
 * included, is checked with url-policy.ts. Blocked requests fail with `AccessDenied`.
 */
import { lookup as dnsLookup } from "node:dns/promises";
import type { Protocol } from "puppeteer-core";

import type { CdpSend, TargetRef } from "../types";
import { assertAllowedUrl, BlockedUrlError, type HostLookup, type ResolvedAddress } from "./url-policy";

export interface EgressGuardBrowser {
  send: CdpSend;
  onAttached(cb: (target: TargetRef) => void): void;
  onSessionEvent(
    method: "Fetch.requestPaused",
    cb: (sessionId: string, event: Protocol.Fetch.RequestPausedEvent) => void,
  ): () => void;
}

export interface EgressGuardOptions {
  allowPrivateNetwork?: boolean;
  lookup?: HostLookup;
  /** Never receives the path or query: only scheme, host and reason. */
  onBlocked?: (info: { host: string; reason: string; resourceType: string }) => void;
  now?: () => number;
  /** How long a hostname verdict is reused (ms). */
  verdictTtlMs?: number;
}

export interface EgressGuard {
  readonly blockedCount: number;
  dispose(): void;
}

const MAX_VERDICTS = 512;

export function installEgressGuard(browser: EgressGuardBrowser, options: EgressGuardOptions = {}): EgressGuard {
  const now = options.now ?? Date.now;
  const ttl = options.verdictTtlMs ?? 30_000;
  const verdicts = new Map<string, { addresses: readonly ResolvedAddress[]; until: number }>();
  let blocked = 0;
  let disposed = false;

  // Cache DNS answers (not decisions) so repeated sub-requests to the same host cost one lookup.
  const cachingLookup: HostLookup = async (hostname) => {
    const hit = verdicts.get(hostname);
    if (hit !== undefined && hit.until > now()) return hit.addresses;
    const addresses = await (options.lookup ?? ((h) => dnsLookup(h, { all: true, verbatim: true })))(hostname);
    if (verdicts.size >= MAX_VERDICTS) verdicts.delete(verdicts.keys().next().value as string);
    verdicts.set(hostname, { addresses, until: now() + ttl });
    return addresses;
  };

  const check = async (sessionId: string, event: Protocol.Fetch.RequestPausedEvent): Promise<void> => {
    const kind = event.resourceType === "Document" ? "navigation" : "subrequest";
    try {
      await assertAllowedUrl(event.request.url, kind, {
        lookup: cachingLookup,
        allowPrivateNetwork: options.allowPrivateNetwork === true,
      });
      await browser.send(sessionId, "Fetch.continueRequest", { requestId: event.requestId });
    } catch (error) {
      blocked += 1;
      let host = "";
      try {
        host = new URL(event.request.url).hostname;
      } catch {
        host = "(invalid)";
      }
      options.onBlocked?.({
        host,
        reason: error instanceof BlockedUrlError ? error.reason : "error",
        resourceType: event.resourceType,
      });
      // The target may already be gone; failing the request is best-effort.
      await browser
        .send(sessionId, "Fetch.failRequest", { requestId: event.requestId, errorReason: "AccessDenied" })
        .catch(() => undefined);
    }
  };

  // Registered before the injector so Fetch.enable precedes Runtime.runIfWaitingForDebugger.
  browser.onAttached((target) => {
    if (disposed) return;
    void browser
      .send(target.sessionId, "Fetch.enable", { patterns: [{ urlPattern: "*", requestStage: "Request" }] })
      .catch(() => undefined);
  });
  const off = browser.onSessionEvent("Fetch.requestPaused", (sessionId, event) => {
    if (!disposed) void check(sessionId, event);
  });

  return {
    get blockedCount() {
      return blocked;
    },
    dispose() {
      disposed = true;
      off();
      verdicts.clear();
    },
  };
}
