import { createDeltaSync } from './turbo-delta.js';

// WhatsApp adapter. fetchRows still receives the raw timestamp (or null) so existing
// PostgREST `ts=gte` calls keep working. Equal timestamps stay because the boundary row is inclusive.
export function createMessageSync(options) {
  const sync = createDeltaSync(options);
  return {
    reset() { sync.reset(); },
    read(scope, fetchRows) { return sync.read(scope, cursor => fetchRows(cursor ? cursor.ts : null)); }
  };
}
