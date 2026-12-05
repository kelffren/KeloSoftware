// createKelo(): one isolated instance (registry + engine + providers). No module-level state: create as many as needed.
import { createRegistry } from './registry/registry.js';
import { createEngine } from './engine.js';
import { createProviderRouter } from './providers.js';
import { runWorkflow, validateWorkflow } from './workflow.js';
import { discover, toolDefinitions } from './discovery.js';

export function createKelo(options = {}) {
  const registry = options.registry ?? createRegistry(options.registryOptions);
  const providers = options.providers ?? createProviderRouter(options.providerOptions);
  const engine = createEngine({ ...options, registry, providers });
  return Object.freeze({
    registry,
    providers,
    engine,
    /** Registers manifests; returns { registered, rejected: [{ id, error }] }. Never throws. */
    register(...manifests) {
      const rejected = [];
      let registered = 0;
      for (const m of manifests.flat()) { const r = registry.register(m); if (r.ok) registered++; else rejected.push({ id: m?.id, error: r.error }); }
      return { registered, rejected };
    },
    execute: (ref, params, ctx) => engine.execute(ref, params, ctx),
    search: (query) => registry.search(query),
    discover: (goal, opts) => discover(registry, goal, opts),
    toolDefinitions: (goal, opts) => toolDefinitions(registry, goal, opts),
    validateWorkflow: (wf) => validateWorkflow(wf, registry),
    runWorkflow: (wf, input, ctx) => runWorkflow(engine, registry, wf, input, ctx),
    stats: () => engine.stats(),
  });
}
