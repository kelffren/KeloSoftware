// Secondary work yields while the seller is active or the connection is constrained.
export function resourceBudget({ saveData = false, effectiveType = '4g', hidden = false, busy = false } = {}) {
  if (busy || saveData || effectiveType === 'slow-2g' || effectiveType === '2g') {
    return { prefetch: 0, images: 4, updates: 0 };
  }
  if (hidden || effectiveType === '3g') return { prefetch: 0, images: 8, updates: 0 };
  return { prefetch: 1, images: 30, updates: 1 };
}
