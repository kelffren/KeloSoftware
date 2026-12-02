/**
 * Copyright 2026 KELO. Licensed under the Apache License, Version 2.0 (see ../../../../LICENSE).
 * KELO addition: tab cap for the shared Chromium (popups and window.open included).
 */
import type { TargetRef } from "../types";

export interface TabLimiterBrowser {
  sendBrowser?: (method: string, params?: Record<string, unknown>) => Promise<unknown>;
  onAttached(cb: (target: TargetRef) => void): void;
  onDetached(cb: (target: TargetRef) => void): void;
}

export interface TabLimiter {
  readonly count: number;
  /** True when one more tab fits. Used to reject an explicit "new tab" before it is created. */
  canOpen(): boolean;
  dispose(): void;
}

/** Closes any page target beyond `max` (the newest one), whatever opened it. */
export function createTabLimiter(browser: TabLimiterBrowser, max: number, onError?: (e: unknown) => void): TabLimiter {
  if (!Number.isSafeInteger(max) || max < 1) throw new RangeError("max tabs must be a positive integer");
  const pages = new Set<string>();
  let disposed = false;
  browser.onAttached((target) => {
    if (disposed || target.type !== "page") return;
    pages.add(target.targetId);
    if (pages.size > max) {
      pages.delete(target.targetId);
      void Promise.resolve(browser.sendBrowser?.("Target.closeTarget", { targetId: target.targetId })).catch(
        (error: unknown) => onError?.(error),
      );
    }
  });
  browser.onDetached((target) => {
    if (target.type === "page") pages.delete(target.targetId);
  });
  return {
    get count() {
      return pages.size;
    },
    canOpen: () => pages.size < max,
    dispose() {
      disposed = true;
      pages.clear();
    },
  };
}
