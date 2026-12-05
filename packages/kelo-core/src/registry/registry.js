// Capability Registry: metadata only. Implementations are never imported here (manifest.load is called by the engine on demand).
// Two registration modes:
//  - register(manifest): full manifest in memory (normal app catalogs, thousands of tools).
//  - registerIndexEntry(entry, loadManifest): compact record only; the full manifest is fetched lazily (sharded JSON, huge catalogs).
import { ERROR_CODES } from '../errors.js';
import { toIndexEntry, validateManifest, ID_PATTERN } from '../manifest.js';
import { compareVersions, isValidVersion, maxSatisfying, parseRef, compileRange } from '../semver.js';
import { createSearchIndex } from './search-index.js';
import { createLru } from '../runtime/lru.js';

const keyOf = (id, version) => `${id}@${version}`;

export function createRegistry({ manifestCacheSize = 512 } = {}) {
  const index = createSearchIndex();
  /** id -> { versions: Map<version, ordinal>, latest: string|null } */
  const ids = new Map();
  const manifests = new Map(); // key -> full manifest (memory mode)
  const loaders = new Map(); // key -> async loader (index mode)
  const lazyCache = createLru({ max: manifestCacheSize });
  let versionsCount = 0;

  const latestOf = (versions) => {
    let best = null;
    for (const v of versions.keys()) {
      const rec = index.record(versions.get(v));
      if (!rec || rec.status === 'disabled') continue;
      const pre = v.includes('-');
      if (best === null || (best.includes('-') && !pre) || (best.includes('-') === pre && compareVersions(v, best) > 0)) best = v;
    }
    return best;
  };

  function addRecord(entry) {
    let slot = ids.get(entry.id);
    if (!slot) { slot = { versions: new Map(), latest: null }; ids.set(entry.id, slot); }
    if (slot.versions.has(entry.version)) return { ok: false, error: { code: 'DUPLICATE', message: `${keyOf(entry.id, entry.version)} already registered` } };
    slot.versions.set(entry.version, index.add(entry));
    slot.latest = latestOf(slot.versions);
    versionsCount++;
    return { ok: true, key: keyOf(entry.id, entry.version) };
  }

  return {
    /** @returns {{ ok: true, key: string } | { ok: false, error: { code: string, message: string, details?: string[] } }} */
    register(manifest) {
      const problems = validateManifest(manifest);
      if (problems.length) return { ok: false, error: { code: 'INVALID_MANIFEST', message: `invalid manifest ${manifest?.id ?? '?'}`, details: problems } };
      const res = addRecord(toIndexEntry(manifest));
      if (res.ok) manifests.set(res.key, manifest);
      return res;
    },

    /** Index-only registration for very large catalogs. The manifest is validated when it is loaded. */
    registerIndexEntry(entry, loadManifest) {
      if (!entry || !ID_PATTERN.test(entry.id) || !isValidVersion(entry.version) || typeof loadManifest !== 'function') return { ok: false, error: { code: 'INVALID_MANIFEST', message: 'invalid index entry' } };
      const res = addRecord({ tags: [], permissions: [], status: 'stable', cost: 'free', effects: 'none', ...entry });
      if (res.ok) loaders.set(res.key, loadManifest);
      return res;
    },

    unregister(id, version) {
      const slot = ids.get(id);
      if (!slot || !slot.versions.has(version)) return false;
      index.remove(slot.versions.get(version));
      slot.versions.delete(version);
      const key = keyOf(id, version);
      manifests.delete(key); loaders.delete(key); lazyCache.delete(key);
      versionsCount--;
      if (slot.versions.size === 0) ids.delete(id); else slot.latest = latestOf(slot.versions);
      return true;
    },

    /** Resolves "id", "id@^1", "id@1.2.3". Disabled versions never resolve. */
    resolve(ref) {
      const { id, range } = parseRef(ref);
      if (!ID_PATTERN.test(id) || !compileRange(range)) return { ok: false, error: { code: ERROR_CODES.INVALID_REF, message: `invalid capability ref "${ref}"` } };
      const slot = ids.get(id);
      if (!slot) return { ok: false, error: { code: ERROR_CODES.NOT_FOUND, message: `capability ${id} not found` } };
      let version;
      if (range === '*') version = slot.latest;
      else {
        const usable = [...slot.versions.keys()].filter(v => index.record(slot.versions.get(v))?.status !== 'disabled');
        version = maxSatisfying(usable, range);
      }
      if (!version) return { ok: false, error: { code: ERROR_CODES.NO_MATCHING_VERSION, message: `no enabled version of ${id} matches ${range}` } };
      return { ok: true, id, version, key: keyOf(id, version), entry: index.record(slot.versions.get(version)) };
    },

    /** Full manifest (memory mode) or lazily loaded one (index mode). Never imports the implementation. */
    async getManifest(key) {
      if (manifests.has(key)) return manifests.get(key);
      const cached = lazyCache.get(key);
      if (cached) return cached;
      const loader = loaders.get(key);
      if (!loader) return null;
      const manifest = await loader(key);
      const problems = validateManifest(manifest);
      if (problems.length) throw Object.assign(new Error(`invalid manifest for ${key}: ${problems.join('; ')}`), { code: 'INVALID_MANIFEST' });
      lazyCache.set(key, manifest);
      return manifest;
    },

    /** Paginated search: { text?, category?, idPrefix?, status?, allVersions?, limit?, cursor? }. Latest enabled version per id by default. */
    search(query = {}) {
      const allVersions = query.allVersions === true;
      const accept = (r) => {
        if (!query.status && (r.status === 'disabled')) return false;
        if (allVersions) return true;
        return ids.get(r.id)?.latest === r.version;
      };
      return index.search({ ...query, accept });
    },

    versions(id) { const slot = ids.get(id); return slot ? [...slot.versions.keys()].sort(compareVersions) : []; },
    has(id) { return ids.has(id); },
    categories: () => index.categories(),
    stats: () => ({ capabilities: ids.size, versions: versionsCount, manifestsInMemory: manifests.size, lazyManifestsCached: lazyCache.size, indexTokens: index.stats().tokens }),
    /** Iterates full in-memory manifests (for CI checks/docs). */
    *manifests() { yield* manifests.values(); },
  };
}
