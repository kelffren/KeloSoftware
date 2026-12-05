// OpenCode MIT © 2025 opencode. See adjacent LICENSE or LICENSE.txt.
// https://github.com/anomalyco/opencode/blob/5b2875caf8c39163786e06fdcbad434b052fed55/packages/app/src/providers/models/search.ts
const normalizeModelSearch = (value) =>
  value
    .toLowerCase()
    .replace(/[^\p{Letter}\p{Number}]+/gu, " ")
    .trim()
    .replace(/\s+/g, " ")

const compactModelSearch = (value) => normalizeModelSearch(value).replaceAll(" ", "")

export const matchesModelSearch = (query, values) => {
  const search = normalizeModelSearch(query)

  if (!search) return true

  const compactSearch = compactModelSearch(query)

  return values.some(
    (value) => normalizeModelSearch(value).includes(search) || compactModelSearch(value).includes(compactSearch),
  )
}
