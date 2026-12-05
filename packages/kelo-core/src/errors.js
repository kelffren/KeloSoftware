// Error codes of the engine. Every failure is returned as data ({ ok:false, error }) and never thrown to the host.
export const ERROR_CODES = Object.freeze({
  NOT_FOUND: 'NOT_FOUND',
  NO_MATCHING_VERSION: 'NO_MATCHING_VERSION',
  INVALID_REF: 'INVALID_REF',
  INVALID_INPUT: 'INVALID_INPUT',
  INVALID_OUTPUT: 'INVALID_OUTPUT',
  PERMISSION_DENIED: 'PERMISSION_DENIED',
  DISABLED: 'DISABLED',
  LOAD_FAILED: 'LOAD_FAILED',
  TIMEOUT: 'TIMEOUT',
  ABORTED: 'ABORTED',
  QUEUE_FULL: 'QUEUE_FULL',
  CIRCUIT_OPEN: 'CIRCUIT_OPEN',
  IDEMPOTENCY_KEY_REQUIRED: 'IDEMPOTENCY_KEY_REQUIRED',
  EXECUTION_FAILED: 'EXECUTION_FAILED',
  NO_PROVIDER: 'NO_PROVIDER',
  WORKFLOW_INVALID: 'WORKFLOW_INVALID',
  UPSTREAM_FAILED: 'UPSTREAM_FAILED',
});

/** Errors that a retry can fix (only applied to idempotent capabilities). */
const RETRYABLE = new Set([ERROR_CODES.TIMEOUT, ERROR_CODES.EXECUTION_FAILED, ERROR_CODES.LOAD_FAILED]);

export class KeloError extends Error {
  /** @param {string} code @param {string} message @param {{ retryable?: boolean, details?: unknown, cause?: unknown }} [extra] */
  constructor(code, message, extra = {}) {
    super(message, extra.cause === undefined ? undefined : { cause: extra.cause });
    this.name = 'KeloError';
    this.code = code;
    this.retryable = extra.retryable ?? RETRYABLE.has(code);
    if (extra.details !== undefined) this.details = extra.details;
  }
}

/** Plain, serializable error object for results and logs. */
export function toErrorInfo(err) {
  if (err instanceof KeloError) return { code: err.code, message: err.message, retryable: err.retryable, ...(err.details !== undefined ? { details: err.details } : {}) };
  const message = err && typeof err === 'object' && 'message' in err ? String(err.message) : String(err);
  const retryable = Boolean(err && typeof err === 'object' && err.retryable === true);
  return { code: ERROR_CODES.EXECUTION_FAILED, message: message.slice(0, 2000), retryable };
}
