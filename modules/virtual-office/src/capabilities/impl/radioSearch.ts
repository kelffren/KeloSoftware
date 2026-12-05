// office.radio.search implementation (loaded on demand). Reuses the radio window's Radio Browser client.
import { searchStations } from '../../radio/radioApi.js';

type Params = { name?: string; country?: string; language?: string; tag?: string; limit?: number };

export async function run(params: Params, ctx: { signal: AbortSignal }) {
  const { limit, ...filters } = params;
  const storage = typeof localStorage === 'undefined' ? null : localStorage;
  const res = await searchStations(filters, { signal: ctx.signal, storage, limit: limit ?? 30 });
  return { stations: res.stations.map(s => ({ id: s.id, name: s.name, url: s.url, country: s.countrycode, codec: s.codec, bitrate: s.bitrate, tags: s.tags.slice(0, 5) })), cached: res.cached, stale: res.stale };
}
