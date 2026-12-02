/**
 * Copyright 2026 KELO. Licensed under the Apache License, Version 2.0 (see ../../../../LICENSE).
 * KELO addition: short inactivity timeouts for the single shared browser.
 *
 * Two clocks:
 *  - no viewer connected for `noViewersMs`  -> reset the browser (wipe tabs, cookies, storage);
 *  - viewers connected but no driver input for `noInputMs` -> drop the viewers, then reset.
 * A "reset" is what keeps a shared Chromium from leaking one person's session to the next.
 */
export interface IdleReaperOptions {
  noViewersMs: number;
  noInputMs: number;
  /** Drop every viewer connection (idle kick). */
  dropViewers(): void;
  /** Wipe the shared browser. */
  reset(): Promise<void>;
  onError?(error: unknown): void;
  setTimer?: (fn: () => void, ms: number) => unknown;
  clearTimer?: (handle: unknown) => void;
}

export interface IdleReaper {
  viewerConnected(): void;
  viewerDisconnected(remaining: number): void;
  /** Driver input, navigation or a new session token: anything that proves somebody is using it. */
  noteActivity(): void;
  dispose(): void;
}

export function createIdleReaper(options: IdleReaperOptions): IdleReaper {
  const setTimer = options.setTimer ?? ((fn, ms) => {
    const handle = setTimeout(fn, ms);
    handle.unref?.();
    return handle;
  });
  const clearTimer = options.clearTimer ?? ((h) => clearTimeout(h as NodeJS.Timeout));
  let emptyTimer: unknown;
  let inputTimer: unknown;
  let viewers = 0;
  let disposed = false;

  const runReset = (): void => {
    void options.reset().catch((error: unknown) => options.onError?.(error));
  };
  const stopEmpty = (): void => {
    if (emptyTimer !== undefined) clearTimer(emptyTimer);
    emptyTimer = undefined;
  };
  const stopInput = (): void => {
    if (inputTimer !== undefined) clearTimer(inputTimer);
    inputTimer = undefined;
  };
  const armInput = (): void => {
    stopInput();
    if (disposed || viewers === 0) return;
    inputTimer = setTimer(() => {
      inputTimer = undefined;
      options.dropViewers();
    }, options.noInputMs);
  };
  const armEmpty = (): void => {
    stopEmpty();
    if (disposed) return;
    emptyTimer = setTimer(() => {
      emptyTimer = undefined;
      if (viewers === 0) runReset();
    }, options.noViewersMs);
  };

  // A freshly started gateway has nobody: wipe after the first quiet period too.
  armEmpty();

  return {
    viewerConnected() {
      viewers += 1;
      stopEmpty();
      armInput();
    },
    viewerDisconnected(remaining) {
      viewers = Math.max(0, remaining);
      if (viewers === 0) {
        stopInput();
        armEmpty();
      }
    },
    noteActivity() {
      armInput();
    },
    dispose() {
      disposed = true;
      stopEmpty();
      stopInput();
    },
  };
}
