// OpenCode MIT © 2025 opencode. See adjacent LICENSE or LICENSE.txt.
// https://github.com/anomalyco/opencode/blob/5b2875caf8c39163786e06fdcbad434b052fed55/packages/ai/src/route/executor.ts
const clampRetryAfterMs = (millis) => Math.min(Number.MAX_SAFE_INTEGER, Math.max(0, Math.ceil(millis)))

export const retryAfterMs = (headers, now = Date.now()) => {
  const millis = Number(headers["retry-after-ms"])
  if (Number.isFinite(millis)) return clampRetryAfterMs(millis)

  const value = headers["retry-after"]
  if (!value) return undefined

  const seconds = Number(value)
  if (Number.isFinite(seconds)) return clampRetryAfterMs(seconds * 1000)

  const date = Date.parse(value)
  if (!Number.isNaN(date)) return clampRetryAfterMs(date - now)
  return undefined
}
