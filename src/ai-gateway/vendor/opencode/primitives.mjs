// Adapted from OpenCode (MIT, copyright 2025 opencode), commit
// 5b2875caf8c39163786e06fdcbad434b052fed55.
// Sources: packages/core/src/util/{canonical-json,token}.ts and
// packages/core/src/session/recent-text.ts. TypeScript annotations removed.
export function canonicalJson(value) {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`
  if (value !== null && typeof value === "object")
    return `{${Object.entries(value)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([key, entry]) => `${JSON.stringify(key)}:${canonicalJson(entry)}`)
      .join(",")}}`
  return JSON.stringify(value)
}
const CHARS_PER_TOKEN = 4
export const estimate = (input) => Math.max(0, Math.round(input.length / CHARS_PER_TOKEN))
const TOOL_OUTPUT_MAX_CHARS = 1_250
export const truncateToolOutput = (value) => {
  if (value.length <= TOOL_OUTPUT_MAX_CHARS) return value
  let end = 0
  let kept = 0
  for (const char of value) {
    if (kept === TOOL_OUTPUT_MAX_CHARS) break
    end += char.length
    kept++
  }
  if (end === value.length) return value
  return `${value.slice(0, end)}\n[truncated]`
}
