// AI discovery: top-k compact tool descriptors for a goal. Never returns the full catalog.
import { summarizeSchema } from './schema.js';
import { missingPermissions } from './engine.js';

/**
 * @param registry  createRegistry() instance
 * @param {string} goal  natural-language objective ("buscar emisoras de salsa")
 * @param {{ k?: number, category?: string, permissions?: string[]|'*', includeSchema?: boolean, maxDescription?: number }} [opts]
 */
export async function discover(registry, goal, opts = {}) {
  const k = Math.max(1, Math.min(20, opts.k ?? 5));
  const maxDescription = opts.maxDescription ?? 160;
  const page = registry.search({ text: goal, category: opts.category, limit: k * 2 });
  const tools = [];
  for (const item of page.items) {
    if (tools.length >= k) break;
    if (item.status === 'deprecated' && page.items.length > k) continue;
    let manifest = null;
    try { manifest = await registry.getManifest(`${item.id}@${item.version}`); } catch { continue; }
    if (!manifest) continue;
    const missing = opts.permissions === undefined ? [] : missingPermissions(manifest.permissions, opts.permissions);
    tools.push({
      ref: `${item.id}@^${item.version.split('.')[0]}`,
      name: item.name,
      description: item.description.length > maxDescription ? item.description.slice(0, maxDescription - 1) + '…' : item.description,
      category: item.category,
      input: summarizeSchema(manifest.input),
      ...(opts.includeSchema ? { inputSchema: manifest.input } : {}),
      effects: manifest.effects,
      cost: manifest.cost.tier,
      allowed: missing.length === 0,
      score: item.score,
    });
  }
  const json = JSON.stringify(tools);
  return { goal, tools, matched: page.total, approxTokens: Math.ceil(json.length / 4) };
}

/** Function-calling definitions (name/description/parameters) for the discovered top-k only. */
export async function toolDefinitions(registry, goal, opts = {}) {
  const { tools } = await discover(registry, goal, { ...opts, includeSchema: true });
  return tools.filter(t => t.allowed).map(t => ({ name: t.ref.split('@')[0].replace(/\./g, '_'), ref: t.ref, description: t.description, parameters: t.inputSchema }));
}
