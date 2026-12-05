// office.tv.channels implementation (loaded on demand). Reads the static IPTV catalog of the office TV.
import { TV_CHANNELS } from '../../keloTv/catalog.ts';

const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function run(params: { country?: string; category?: string; text?: string; limit?: number }) {
  const text = params.text ? norm(params.text) : '';
  const list = TV_CHANNELS.filter(c =>
    (!params.country || c.country === params.country.toUpperCase()) &&
    (!params.category || norm(c.category) === norm(params.category)) &&
    (!text || norm(`${c.name} ${c.countryName} ${c.category}`).includes(text)));
  return { channels: list.slice(0, params.limit ?? 50).map(c => ({ id: c.id, name: c.name, country: c.country, category: c.category, source: c.source })), total: list.length };
}
