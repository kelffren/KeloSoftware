import test from 'node:test';
import assert from 'node:assert/strict';
import { createKelo, validateWorkflow } from '../src/index.js';
import { manifest, delay } from './helpers.mjs';

function kelo() {
  const k = createKelo();
  k.register(
    manifest({ id: 'text.upper', load: async () => ({ run: async (p) => { await delay(10); return { text: p.text.toUpperCase() }; } }) }),
    manifest({ id: 'text.fail', load: async () => ({ run: () => { throw new Error('nope'); } }) }),
    manifest({ id: 'test.echo' }),
  );
  return k;
}

test('validation: cycles, unknown deps, unresolved refs, undeclared reads', () => {
  const k = kelo();
  assert.match(validateWorkflow({ steps: [{ id: 'a', uses: 'test.echo', needs: ['b'] }, { id: 'b', uses: 'test.echo', needs: ['a'] }] }).join(), /cycle among: a, b/);
  assert.match(validateWorkflow({ steps: [{ id: 'a', uses: 'test.echo', needs: ['zzz'] }] }).join(), /unknown step zzz/);
  assert.match(k.validateWorkflow({ steps: [{ id: 'a', uses: 'missing.cap' }] }).join(), /not found/);
  assert.match(validateWorkflow({ steps: [{ id: 'a', uses: 'test.echo' }, { id: 'b', uses: 'test.echo', with: { text: '${steps.a.data.text}' } }] }).join(), /without depending/);
  assert.deepEqual(validateWorkflow({ steps: [{ id: 'a', uses: 'x.y' }, { id: 'b', uses: 'x.y', needs: ['a'] }, { id: 'c', uses: 'x.y', needs: ['b'], with: { t: '${steps.a.data}' } }] }), []);
});

test('DAG runs in parallel levels, passes data and isolates failures', async () => {
  const k = kelo();
  const t0 = Date.now();
  const r = await k.runWorkflow({ steps: [
    { id: 'a', uses: 'text.upper', with: { text: '${input.name}' } },
    { id: 'b', uses: 'text.upper', with: { text: 'b' } },
    { id: 'c', uses: 'test.echo@^1', needs: ['a', 'b'], with: { text: '${steps.a.data.text}+${steps.b.data.text}' } },
    { id: 'bad', uses: 'text.fail', with: { text: 'x' } },
    { id: 'after-bad', uses: 'test.echo', needs: ['bad'], with: { text: 'never' } },
    { id: 'soft', uses: 'text.fail', with: { text: 'x' }, continueOnError: true },
    { id: 'after-soft', uses: 'test.echo', needs: ['soft'], with: { text: 'runs' } },
  ] }, { name: 'kelo' });
  assert.ok(Date.now() - t0 < 200);
  assert.equal(r.steps.c.result.data.text, 'KELO+B');
  assert.equal(r.steps.bad.status, 'failed');
  assert.equal(r.steps['after-bad'].status, 'skipped');
  assert.equal(r.steps.soft.status, 'failed-continued');
  assert.equal(r.steps['after-soft'].status, 'ok');
  assert.equal(r.ok, false);
});

test('invalid workflow returns WORKFLOW_INVALID without running', async () => {
  const r = await kelo().runWorkflow({ steps: [{ id: 'a', uses: 'test.echo', needs: ['a'] }] });
  assert.equal(r.error.code, 'WORKFLOW_INVALID');
});
