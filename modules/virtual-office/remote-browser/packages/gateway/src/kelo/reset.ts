/**
 * Copyright 2026 KELO. Licensed under the Apache License, Version 2.0 (see ../../../../LICENSE).
 * KELO addition: wipe the shared Chromium between uses.
 */
import type { CdpSend } from "../types";

export interface ResetBrowser {
  send: CdpSend;
  sendBrowser?: (method: string, params?: Record<string, unknown>) => Promise<unknown>;
}

export interface ResetTargets {
  /** Page targets currently attached: [targetId, sessionId]. */
  pages(): { targetId: string; sessionId: string }[];
}

/**
 * Keep one tab, send it to about:blank, close the rest, then clear cookies, HTTP cache and all
 * origin storage. Every step is best effort: a failed step is reported, the others still run.
 */
export async function resetSharedBrowser(
  browser: ResetBrowser,
  targets: ResetTargets,
  onError?: (step: string, error: unknown) => void,
): Promise<void> {
  const step = async (name: string, fn: () => Promise<unknown>): Promise<void> => {
    try {
      await fn();
    } catch (error) {
      onError?.(name, error);
    }
  };
  const pages = targets.pages();
  const keep = pages[0];
  for (const page of pages.slice(1)) {
    await step("close-tab", () => browser.sendBrowser?.("Target.closeTarget", { targetId: page.targetId }) ?? Promise.resolve());
  }
  if (keep === undefined) return;
  await step("clear-cookies", () => browser.send(keep.sessionId, "Network.clearBrowserCookies"));
  await step("clear-cache", () => browser.send(keep.sessionId, "Network.clearBrowserCache"));
  // "*" clears every origin's local/session storage, IndexedDB, caches and service workers.
  await step("clear-storage", () =>
    browser.send(keep.sessionId, "Storage.clearDataForOrigin", { origin: "*", storageTypes: "all" }),
  );
  await step("blank", () => browser.send(keep.sessionId, "Page.navigate", { url: "about:blank" }));
}
