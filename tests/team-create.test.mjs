import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createSellerWithRole, promoteSellerToAdmin } from '../site/core/team-create.js';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

function mockEndpoints({ promoteFails = false, roleAfter = 'admin' } = {}) {
  const calls = [];
  let rows = [{ user_id: 'u1', display_name: 'Ana', active: true }];
  return {
    calls,
    create: async (payload) => {
      calls.push(['create', payload]);
      rows = [...rows, { user_id: 'u2', display_name: payload.name, active: true }];
    },
    list: async () => { calls.push(['list']); return rows; },
    promote: async (id) => {
      calls.push(['promote', id]);
      if (promoteFails) throw Error('promoción rechazada');
    },
    getSeller: async (id) => { calls.push(['get', id]); return { role: roleAfter }; },
  };
}

test('crear como vendedor no lista ni promueve: flujo de siempre', async () => {
  const ep = mockEndpoints();
  const result = await createSellerWithRole({
    role: 'seller', payload: { name: 'Luis', email: 'L1', password: 'x'.repeat(12) }, ...ep,
  });
  assert.deepEqual(result, { created: true, admin: false, id: null });
  assert.deepEqual(ep.calls.map((c) => c[0]), ['create']);
});

test('crear como administrador promueve al ID nuevo y verifica el rol', async () => {
  const ep = mockEndpoints();
  const result = await createSellerWithRole({
    role: 'admin', payload: { name: 'Luis', email: 'L1', password: 'x'.repeat(12) }, ...ep,
  });
  assert.deepEqual(result, { created: true, admin: true, id: 'u2' });
  assert.deepEqual(ep.calls.map((c) => c[0]), ['list', 'create', 'list', 'promote', 'get']);
  assert.equal(ep.calls[3][1], 'u2');
  // A kelo-team-create nunca se le envía un rol que no acepta.
  assert.equal('role' in ep.calls[1][1], false);
  assert.equal('permission' in ep.calls[1][1], false);
});

test('si la promoción falla, reporta creado como vendedor y deja ID para reintentar', async () => {
  const ep = mockEndpoints({ promoteFails: true });
  const result = await createSellerWithRole({
    role: 'admin', payload: { name: 'Luis', email: 'L1', password: 'x'.repeat(12) }, ...ep,
  });
  assert.equal(result.created, true);
  assert.equal(result.admin, false);
  assert.equal(result.id, 'u2');
  assert.match(result.error, /promoción rechazada/);
});

test('si la verificación no confirma admin, no declara éxito', async () => {
  const ep = mockEndpoints({ roleAfter: 'seller' });
  const result = await createSellerWithRole({
    role: 'admin', payload: { name: 'Luis', email: 'L1', password: 'x'.repeat(12) }, ...ep,
  });
  assert.equal(result.admin, false);
  assert.match(result.error, /verificación/);
});

test('el reintento promueve sin recrear la cuenta', async () => {
  const ep = mockEndpoints();
  const data = await promoteSellerToAdmin({ id: 'u2', promote: ep.promote, getSeller: ep.getSeller });
  assert.equal(data.role, 'admin');
  assert.deepEqual(ep.calls.map((c) => c[0]), ['promote', 'get']);
});

test('el formulario ofrece el selector de permiso y el botón de reintento', () => {
  const app = read('site/app.js');
  assert.match(app, /id="teamPermission"/);
  assert.match(app, /<option value="seller" selected>Vendedor<\/option>/);
  assert.match(app, /<option value="admin">Administrador<\/option>/);
  assert.match(app, /id="teamRetryAdmin"/);
  assert.match(app, /createSellerWithRole/);
  assert.match(app, /Vendedor creado como administrador/);
  assert.match(app, /quedó como vendedor/);
  assert.match(read('site/index.html'), /app\.js\?v=vendedor-admin-1/);
});
