import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

class Element {
  children = [];
  textContent = '';
  value = '';
  append(node) { this.children.push(node); }
  replaceChildren() { this.children = []; this.textContent = ''; }
}

test('a pending poll for the previous number does not block or overwrite the selected number', async () => {
  const html = await readFile(new URL('../public/index.html', import.meta.url), 'utf8');
  const [, script] = html.match(/<script type="module">([\s\S]*?)<\/script>/);
  const elements = new Map([...html.matchAll(/id="(\w+)"/g)].map(([, id]) => [id, new Element()]));
  const byId = id => elements.get(id);
  const document = { getElementById: byId, createElement: () => new Element() };
  const accounts = [{ id: '1', label: 'Ventas' }, { id: '2', label: 'Soporte' }];
  const pending = Promise.withResolvers();
  let oldFetches = 0;
  let poll;
  const fetch = async path => {
    let data;
    switch (path) {
      case '/api/accounts': data = accounts; break;
      case '/api/accounts/1/messages':
        if (++oldFetches > 1) await pending.promise;
        data = [{ peer: '111111', body: 'Venta A', direction: 'in' }];
        break;
      case '/api/accounts/2/messages':
        data = [{ peer: '222222', body: 'Consulta B', direction: 'in' }];
        break;
      default: throw new Error('Unexpected request ' + path);
    }
    return { ok: true, json: async () => data };
  };
  vm.runInNewContext(script, { document, fetch, setInterval: callback => { poll = callback; } });
  byId('key').value = 'fixture';
  await byId('login').onclick();
  assert.deepEqual(byId('chat').children.map(p => p.textContent), ['Venta A']);
  byId('body').value = 'Borrador de ventas';
  const old = poll();
  assert.equal(oldFetches, 2);
  try {
    await byId('tabs').children[1].onclick();
    assert.deepEqual(byId('chat').children.map(p => p.textContent), ['Consulta B']);
    assert.equal(byId('body').value, '');
  } finally {
    pending.resolve();
    await old;
    await new Promise(resolve => setImmediate(resolve));
  }
  assert.deepEqual(byId('chat').children.map(p => p.textContent), ['Consulta B']);
  assert.deepEqual(byId('peers').children.map(p => p.textContent), ['222222']);
});
