// Bounded concurrency limiter with a bounded waiting queue (backpressure) and AbortSignal support. O(1) per operation.
import { ERROR_CODES, KeloError } from '../errors.js';

export function createLimiter({ concurrency = 16, maxQueue = 1000 } = {}) {
  let running = 0;
  let queued = 0; // live (not aborted) waiters
  let waiting = [];
  let head = 0;
  const next = () => {
    while (running < concurrency && head < waiting.length) {
      const item = waiting[head];
      waiting[head++] = undefined;
      if (head > 1024 && head * 2 > waiting.length) { waiting = waiting.slice(head); head = 0; }
      if (item.done) continue;
      item.done = true;
      queued--;
      item.cleanup();
      running++;
      item.resolve(release());
    }
  };
  const release = () => { let released = false; return () => { if (released) return; released = true; running--; next(); }; };
  return {
    /** Resolves with a release() function once a slot is free. Rejects QUEUE_FULL or ABORTED. */
    acquire(signal) {
      if (signal?.aborted) return Promise.reject(new KeloError(ERROR_CODES.ABORTED, 'aborted before start'));
      if (running < concurrency) { running++; return Promise.resolve(release()); }
      if (queued >= maxQueue) return Promise.reject(new KeloError(ERROR_CODES.QUEUE_FULL, `queue full (${maxQueue})`, { retryable: false }));
      return new Promise((resolve, reject) => {
        const item = { resolve, done: false, cleanup: () => signal?.removeEventListener('abort', onAbort) };
        const onAbort = () => { if (item.done) return; item.done = true; queued--; item.cleanup(); reject(new KeloError(ERROR_CODES.ABORTED, 'aborted while queued')); };
        signal?.addEventListener('abort', onAbort, { once: true });
        waiting.push(item);
        queued++;
      });
    },
    stats: () => ({ running, queued, concurrency, maxQueue }),
  };
}
