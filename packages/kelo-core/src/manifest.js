// Capability manifest: the contract every tool must declare. Validated at registration; implementation stays unloaded.
import { isValidVersion, parseRef } from './semver.js';
import { checkSchemaShape } from './schema.js';

export const ID_PATTERN = /^[a-z][a-z0-9-]*(\.[a-z0-9-]+)+$/;
export const STATUSES = Object.freeze(['experimental', 'beta', 'stable', 'deprecated', 'disabled']);
export const EFFECTS = Object.freeze(['none', 'local', 'external']);
export const COST_TIERS = Object.freeze(['free', 'metered', 'paid']);
export const PLATFORMS = Object.freeze(['browser', 'node', 'worker']);
const DESCRIPTION_MAX = 500;

/**
 * Fields (all required unless marked optional):
 * id, name, description, category, version (semver), input / output (JSON schema),
 * dependencies (["id@range"]), permissions (string[]), cost { tier, estimateUsd? },
 * resources { timeoutMs, memoryMb?, network? }, status, load (() => import(...)) and entry (source path, for docs),
 * providers (string[], optional), tests (string[]), compat { platforms, core },
 * effects ('none'|'local'|'external'), idempotent (boolean), retry { attempts, backoffMs } (optional), tags (optional).
 */
export function validateManifest(m) {
  const p = [];
  if (!m || typeof m !== 'object') return ['manifest must be an object'];
  if (typeof m.id !== 'string' || !ID_PATTERN.test(m.id)) p.push('id must look like "domain.action" (lowercase, dots)');
  for (const key of ['name', 'category']) if (typeof m[key] !== 'string' || !m[key].trim() || m[key].length > 80) p.push(`${key} must be a non-empty string (max 80)`);
  if (typeof m.description !== 'string' || m.description.trim().length < 10 || m.description.length > DESCRIPTION_MAX) p.push(`description must be 10..${DESCRIPTION_MAX} chars`);
  if (!isValidVersion(m.version)) p.push('version must be semver x.y.z');
  for (const key of ['input', 'output']) {
    if (!m[key] || typeof m[key] !== 'object') p.push(`${key} must be a JSON schema object`);
    else p.push(...checkSchemaShape(m[key], key));
  }
  if (!Array.isArray(m.dependencies)) p.push('dependencies must be an array of "id@range"');
  else for (const d of m.dependencies) { const r = parseRef(d); if (!ID_PATTERN.test(r.id)) p.push(`dependency ${d} is not a valid ref`); }
  if (!Array.isArray(m.permissions) || m.permissions.some(x => typeof x !== 'string' || !x)) p.push('permissions must be a string array');
  if (!m.cost || !COST_TIERS.includes(m.cost.tier)) p.push(`cost.tier must be one of ${COST_TIERS.join('|')}`);
  if (!m.resources || !Number.isFinite(m.resources.timeoutMs) || m.resources.timeoutMs <= 0 || m.resources.timeoutMs > 600000) p.push('resources.timeoutMs must be 1..600000');
  if (!STATUSES.includes(m.status)) p.push(`status must be one of ${STATUSES.join('|')}`);
  if (typeof m.load !== 'function') p.push('load must be a function returning import(...) (lazy implementation)');
  if (typeof m.entry !== 'string' || !m.entry) p.push('entry must name the implementation source path');
  if (m.providers !== undefined && (!Array.isArray(m.providers) || m.providers.some(x => typeof x !== 'string'))) p.push('providers must be a string array');
  if (!Array.isArray(m.tests) || m.tests.length === 0) p.push('tests must list at least one test file');
  if (!m.compat || !Array.isArray(m.compat.platforms) || m.compat.platforms.some(x => !PLATFORMS.includes(x)) || typeof m.compat.core !== 'string') p.push('compat must be { platforms: (browser|node|worker)[], core: range }');
  if (!EFFECTS.includes(m.effects)) p.push(`effects must be one of ${EFFECTS.join('|')}`);
  if (typeof m.idempotent !== 'boolean') p.push('idempotent must be boolean');
  if (m.retry !== undefined) {
    if (!Number.isInteger(m.retry.attempts) || m.retry.attempts < 0 || m.retry.attempts > 5) p.push('retry.attempts must be 0..5');
    if (m.retry.attempts > 0 && m.idempotent !== true) p.push('retries are only allowed for idempotent capabilities');
  }
  if (m.tags !== undefined && (!Array.isArray(m.tags) || m.tags.some(x => typeof x !== 'string'))) p.push('tags must be a string array');
  return p;
}

/** Validates and freezes a manifest. Throws on programmer error (definition time, never at execution time). */
export function defineCapability(manifest) {
  const problems = validateManifest(manifest);
  if (problems.length) throw new TypeError(`Invalid capability ${manifest?.id ?? '?'}: ${problems.join('; ')}`);
  return Object.freeze({ ...manifest, dependencies: Object.freeze([...manifest.dependencies]), permissions: Object.freeze([...manifest.permissions]) });
}

/** Compact, serializable record kept in the search index (no schemas, no loader). */
export function toIndexEntry(m) {
  return {
    id: m.id,
    version: m.version,
    name: m.name,
    category: m.category,
    description: m.description.length > 200 ? m.description.slice(0, 197) + '...' : m.description,
    tags: m.tags ?? [],
    status: m.status,
    permissions: m.permissions,
    cost: m.cost.tier,
    effects: m.effects,
  };
}

/** Serializable contract (what other code depends on) used by the compatibility check. */
export function toContract(m) {
  return { id: m.id, version: m.version, status: m.status, input: m.input, output: m.output, permissions: [...m.permissions], effects: m.effects };
}
