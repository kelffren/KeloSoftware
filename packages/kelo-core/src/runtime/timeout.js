// Runs a task with a deadline and a combined AbortSignal (caller signal + timeout). The task gets the signal.
import { ERROR_CODES, KeloError } from '../errors.js';

export function runWithDeadline(task, { timeoutMs, signal }) {
  const controller = new AbortController();
  let timer = null;
  let onAbort = null;
  const stop = new Promise((_, reject) => {
    timer = setTimeout(() => { const e = new KeloError(ERROR_CODES.TIMEOUT, `timed out after ${timeoutMs} ms`); controller.abort(e); reject(e); }, timeoutMs);
    if (signal) {
      onAbort = () => { const e = new KeloError(ERROR_CODES.ABORTED, 'aborted by caller', { retryable: false }); controller.abort(e); reject(e); };
      if (signal.aborted) onAbort(); else signal.addEventListener('abort', onAbort, { once: true });
    }
  });
  stop.catch(() => {}); // avoid unhandled rejection if the task wins
  const work = Promise.resolve().then(() => task(controller.signal));
  return Promise.race([work, stop]).finally(() => {
    clearTimeout(timer);
    if (onAbort) signal.removeEventListener('abort', onAbort);
  });
}

export const sleep = (ms, signal) => new Promise((resolve, reject) => {
  if (signal?.aborted) { reject(new KeloError(ERROR_CODES.ABORTED, 'aborted')); return; }
  const t = setTimeout(resolve, ms);
  signal?.addEventListener('abort', () => { clearTimeout(t); reject(new KeloError(ERROR_CODES.ABORTED, 'aborted')); }, { once: true });
});
