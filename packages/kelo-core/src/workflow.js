// Workflow composition: steps with explicit dependencies (DAG). Validation, cycle detection, parallel levels, failure isolation.
// Step: { id, uses: "cap@range", with?: params (may reference "${input.x}" or "${steps.a.data.y}"), needs?: [stepIds], continueOnError?: boolean }
import { ERROR_CODES } from './errors.js';

const STEP_ID = /^[a-zA-Z][a-zA-Z0-9_-]{0,63}$/;
const REF = /\$\{([^}]+)\}/g;
const WHOLE_REF = /^\$\{([^}]+)\}$/;
export const MAX_STEPS = 500;

function refsIn(value, out = new Set()) {
  if (typeof value === 'string') for (const m of value.matchAll(REF)) { const parts = m[1].trim().split('.'); if (parts[0] === 'steps' && parts[1]) out.add(parts[1]); }
  else if (Array.isArray(value)) value.forEach(v => refsIn(v, out));
  else if (value && typeof value === 'object') Object.values(value).forEach(v => refsIn(v, out));
  return out;
}

/** Kahn's algorithm. Returns { order, cycle } where cycle lists the step ids left unresolved. */
export function topoOrder(steps) {
  const indeg = new Map(steps.map(s => [s.id, 0]));
  const out = new Map(steps.map(s => [s.id, []]));
  for (const s of steps) for (const d of s.needs ?? []) if (out.has(d)) { out.get(d).push(s.id); indeg.set(s.id, indeg.get(s.id) + 1); }
  const queue = [...indeg].filter(([, n]) => n === 0).map(([id]) => id);
  const order = [];
  while (queue.length) { const id = queue.shift(); order.push(id); for (const n of out.get(id)) { indeg.set(n, indeg.get(n) - 1); if (indeg.get(n) === 0) queue.push(n); } }
  return { order, cycle: order.length === steps.length ? [] : steps.map(s => s.id).filter(id => !order.includes(id)) };
}

/** @returns {string[]} problems (empty = valid). Optionally checks that every `uses` resolves in the registry. */
export function validateWorkflow(wf, registry = null) {
  const p = [];
  if (!wf || !Array.isArray(wf.steps) || wf.steps.length === 0) return ['workflow needs a non-empty steps array'];
  if (wf.steps.length > MAX_STEPS) return [`workflow has more than ${MAX_STEPS} steps`];
  const ids = new Set();
  for (const s of wf.steps) {
    if (!s || !STEP_ID.test(s.id ?? '')) { p.push(`invalid step id ${JSON.stringify(s?.id)}`); continue; }
    if (ids.has(s.id)) p.push(`duplicate step id ${s.id}`);
    ids.add(s.id);
    if (typeof s.uses !== 'string' || !s.uses) p.push(`${s.id}: missing uses`);
    else if (registry) { const r = registry.resolve(s.uses); if (!r.ok) p.push(`${s.id}: ${r.error.message}`); }
    if (s.needs !== undefined && !Array.isArray(s.needs)) p.push(`${s.id}: needs must be an array`);
  }
  const byId = new Map(wf.steps.map(s => [s.id, s]));
  for (const s of wf.steps) {
    for (const d of s.needs ?? []) { if (!byId.has(d)) p.push(`${s.id}: needs unknown step ${d}`); if (d === s.id) p.push(`${s.id}: depends on itself`); }
  }
  const { cycle } = topoOrder(wf.steps.filter(s => s && STEP_ID.test(s.id ?? '')));
  if (cycle.length) p.push(`dependency cycle among: ${cycle.join(', ')}`);
  if (!cycle.length) {
    // a step may only read results of steps it (transitively) depends on
    const ancestors = new Map();
    const anc = (id, seen = new Set()) => {
      if (ancestors.has(id)) return ancestors.get(id);
      const set = new Set();
      for (const d of byId.get(id)?.needs ?? []) { if (seen.has(d)) continue; seen.add(d); set.add(d); for (const x of anc(d, seen)) set.add(x); }
      ancestors.set(id, set);
      return set;
    };
    for (const s of wf.steps) for (const r of refsIn(s.with)) if (!anc(s.id).has(r)) p.push(`${s.id}: references steps.${r} without depending on it`);
  }
  return p;
}

function lookup(path, scope) {
  let cur = scope;
  for (const part of path.trim().split('.')) { if (cur == null) return undefined; cur = cur[part]; }
  return cur;
}

export function resolveParams(value, scope) {
  if (typeof value === 'string') {
    const whole = WHOLE_REF.exec(value);
    if (whole) return lookup(whole[1], scope);
    return value.replace(REF, (_, path) => { const v = lookup(path, scope); return v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v); });
  }
  if (Array.isArray(value)) return value.map(v => resolveParams(v, scope));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, resolveParams(v, scope)]));
  return value;
}

/** Runs a workflow on an engine. Independent steps run in parallel (engine queue bounds concurrency). Never throws. */
export async function runWorkflow(engine, registry, wf, input = {}, ctx = {}) {
  const t0 = Date.now();
  const problems = validateWorkflow(wf, registry);
  if (problems.length) return { ok: false, error: { code: ERROR_CODES.WORKFLOW_INVALID, message: 'invalid workflow', details: problems }, steps: {}, timings: { totalMs: Date.now() - t0 } };
  const results = {};
  const status = new Map(wf.steps.map(s => [s.id, 'pending']));
  const byId = new Map(wf.steps.map(s => [s.id, s]));
  const running = new Map();
  const ready = (s) => (s.needs ?? []).every(d => ['ok', 'failed-continued'].includes(status.get(d)));
  const blocked = (s) => (s.needs ?? []).some(d => ['failed', 'skipped'].includes(status.get(d)));
  const startStep = (s) => {
    status.set(s.id, 'running');
    const scope = { input, steps: Object.fromEntries(Object.entries(results).map(([k, r]) => [k, r])) };
    const p = engine.execute(s.uses, resolveParams(s.with ?? {}, scope), { ...ctx, parentTraceId: ctx.traceId }).then(r => {
      results[s.id] = r;
      status.set(s.id, r.ok ? 'ok' : s.continueOnError ? 'failed-continued' : 'failed');
      running.delete(s.id);
    });
    running.set(s.id, p);
  };
  for (;;) {
    if (ctx.signal?.aborted) break;
    let progressed = false;
    for (const s of wf.steps) {
      if (status.get(s.id) !== 'pending') continue;
      if (blocked(s)) { status.set(s.id, 'skipped'); progressed = true; }
      else if (ready(s)) { startStep(s); progressed = true; }
    }
    if (running.size === 0 && !progressed) break;
    if (running.size) await Promise.race(running.values());
  }
  await Promise.all(running.values());
  for (const [id, st] of status) if (st === 'pending') status.set(id, 'skipped');
  const steps = Object.fromEntries([...status].map(([id, st]) => [id, { status: st, uses: byId.get(id).uses, result: results[id] ?? null }]));
  const ok = [...status.values()].every(st => st === 'ok' || st === 'failed-continued');
  return { ok, steps, aborted: Boolean(ctx.signal?.aborted), timings: { totalMs: Date.now() - t0 } };
}
