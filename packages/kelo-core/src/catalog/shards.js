// Sharded catalogs for huge tool counts: a compact index (always in memory) + full manifests split into JSON shards
// that are fetched on demand and kept in a small LRU. Works in browsers (fetch) and Node (fs) via injected readers.
import { toIndexEntry } from '../manifest.js';
import { createLru } from '../runtime/lru.js';

/** Serializable manifest data: everything except the `load` function (rebuilt from `entry` by resolveLoader). */
export function toManifestData(m) { const { load, ...rest } = m; return rest; }

/** Splits manifests into { index: [{...indexEntry, shard}], shards: manifestData[][] }. */
export function buildShards(manifests, { shardSize = 1000 } = {}) {
  const index = [];
  const shards = [];
  let i = 0;
  for (const m of manifests) {
    const shard = Math.floor(i / shardSize);
    (shards[shard] ??= []).push(toManifestData(m));
    index.push({ ...toIndexEntry(m), shard });
    i++;
  }
  return { index, shards };
}

/**
 * @param {{ readShard: (n:number) => Promise<object[]>, resolveLoader: (data: object) => (() => Promise<unknown>), maxShards?: number }} opts
 */
export function createShardedCatalog({ readShard, resolveLoader, maxShards = 8 }) {
  const shards = createLru({ max: maxShards });
  let reads = 0;
  const getShard = (n) => {
    let p = shards.get(n);
    if (!p) { reads++; p = Promise.resolve().then(() => readShard(n)); p.catch(() => shards.delete(n)); shards.set(n, p); }
    return p;
  };
  return {
    /** Registers every index entry; manifests stay on disk/network until needed. */
    attach(registry, index) {
      let ok = 0;
      for (const entry of index) {
        const { shard, ...record } = entry;
        const res = registry.registerIndexEntry(record, async () => {
          const list = await getShard(shard);
          const data = list.find(m => m.id === record.id && m.version === record.version);
          if (!data) throw new Error(`manifest ${record.id}@${record.version} missing from shard ${shard}`);
          return { ...data, load: resolveLoader(data) };
        });
        if (res.ok) ok++;
      }
      return ok;
    },
    stats: () => ({ shardsInMemory: shards.size, shardReads: reads }),
  };
}
