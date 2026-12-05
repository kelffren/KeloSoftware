import {retryAfterMs} from './vendor/opencode/retry.mjs'

// Adapted from packages/core/src/model-retry.ts at the revision in vendor/opencode/retry.mjs.
// Keep KELO's minimum pauses. Never replay a generation or charge another quota slot.
export function providerPause(error, now) {
  const status = error.statusCode ?? error.status
  const minimum = status === 429 ? 120000 : 30000
  if (status !== 429 && !(status >= 500 && status < 600)) return minimum
  const headers = error.responseHeaders || {}
  const get = key => (headers.get?.(key) ?? headers[key]) || undefined
  const wait = retryAfterMs({'retry-after':get('retry-after'),'retry-after-ms':get('retry-after-ms')},now)
  return Math.min(900000, Math.max(minimum, wait ?? 0))
}
