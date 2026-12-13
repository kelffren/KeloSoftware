'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { Updater, blobSha, safeRel, RESTART_EXIT_CODE } = require('../src/updater');

// GitHub simulado: árbol + descargas raw, sin red real.
function fakeGithub(remote) { // remote: {rel: contenido}
  return async (url) => {
    if (url.includes('/git/trees/')) {
      const tree = Object.entries(remote).map(([rel, c]) => ({
        type: 'blob', path: 'stream-bridge/' + rel,
        sha: blobSha(Buffer.from(c)), size: Buffer.byteLength(c),
      }));
      // Ruido que debe ignorarse: fuera del puente, data/ y tools/
      tree.push({ type: 'blob', path: 'site/stream/index.html', sha: 'x', size: 1 });
      tree.push({ type: 'blob', path: 'stream-bridge/data/db.json', sha: 'y', size: 1 });
      tree.push({ type: 'blob', path: 'stream-bridge/tools/ffmpeg.exe', sha: 'z', size: 1 });
      tree.push({ type: 'blob', path: 'stream-bridge/../secreto.txt', sha: 'w', size: 1 });
      return { ok: true, status: 200, arrayBuffer: async () => Buffer.from(JSON.stringify({ tree })) };
    }
    const rel = decodeURIComponent(url.split('/main/stream-bridge/')[1] || '');
    if (!(rel in remote)) return { ok: false, status: 404, arrayBuffer: async () => Buffer.alloc(0) };
    return { ok: true, status: 200, arrayBuffer: async () => Buffer.from(remote[rel]) };
  };
}
function setup(local, remote, opts = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kelo-upd-'));
  const data = path.join(root, 'data');
  for (const [rel, c] of Object.entries(local)) {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), c);
  }
  fs.mkdirSync(path.join(data, 'videos'), { recursive: true });
  fs.writeFileSync(path.join(data, 'db.json'), '{"claves":"intactas"}');
  let restarts = 0;
  const up = new Updater({ rootDir: root, dataDir: data,
    fetchImpl: fakeGithub(remote), log: () => {},
    onRestart: () => { restarts += 1; }, ...opts });
  return { root, data, up, restarts: () => restarts };
}

test('sin cambios no toca nada ni reinicia', async () => {
  const { root, up, restarts } = setup({ 'src/a.js': 'uno' }, { 'src/a.js': 'uno' });
  const r = await up.checkNow();
  assert.equal(r.status, 'sin-cambios');
  assert.equal(fs.readFileSync(path.join(root, 'src/a.js'), 'utf8'), 'uno');
  assert.equal(restarts(), 0);
});

test('con cambios descarga, reemplaza, backup, data intacta y reinicia', async () => {
  const { root, data, up, restarts } = setup(
    { 'src/a.js': 'viejo' }, { 'src/a.js': 'nuevo', 'src/b.js': 'recién llegado' });
  const r = await up.checkNow();
  assert.equal(r.status, 'actualizado');
  assert.deepEqual(r.changed.sort(), ['src/a.js', 'src/b.js']);
  assert.equal(fs.readFileSync(path.join(root, 'src/a.js'), 'utf8'), 'nuevo');
  assert.equal(fs.readFileSync(path.join(root, 'src/b.js'), 'utf8'), 'recién llegado');
  const backups = fs.readdirSync(path.join(data, '.update-backup'));
  assert.equal(backups.length, 1);
  assert.equal(fs.readFileSync(path.join(data, '.update-backup', backups[0], 'src/a.js'), 'utf8'), 'viejo');
  assert.equal(fs.readFileSync(path.join(data, 'db.json'), 'utf8'), '{"claves":"intactas"}');
  assert.ok(JSON.parse(fs.readFileSync(path.join(data, 'version.json'), 'utf8')).treeHash);
  await new Promise((res) => setTimeout(res, 900));
  assert.equal(restarts(), 1);
});

test('fallo de red: sigue con la versión actual', async () => {
  const { root, up } = setup({ 'src/a.js': 'viejo' }, {},
    { fetchImpl: async () => { throw new Error('sin internet'); } });
  const r = await up.checkNow();
  assert.equal(r.status, 'error');
  assert.equal(fs.readFileSync(path.join(root, 'src/a.js'), 'utf8'), 'viejo');
});

test('descarga corrupta no se aplica', async () => {
  const remote = { 'src/a.js': 'nuevo' };
  const fetchImpl = async (url) => {
    const r = await fakeGithub(remote)(url);
    if (url.includes('/main/stream-bridge/'))
      return { ok: true, status: 200, arrayBuffer: async () => Buffer.from('corrupto!') };
    return r;
  };
  const { root, up } = setup({ 'src/a.js': 'viejo' }, remote, { fetchImpl });
  const r = await up.checkNow();
  assert.equal(r.status, 'error');
  assert.equal(fs.readFileSync(path.join(root, 'src/a.js'), 'utf8'), 'viejo');
});

test('con directo en vivo no actualiza; al acabar sí', async () => {
  let live = true;
  const { root, up } = setup({ 'src/a.js': 'viejo' }, { 'src/a.js': 'nuevo' },
    { isLive: () => live });
  assert.equal((await up.checkNow()).status, 'en-vivo');
  assert.equal(fs.readFileSync(path.join(root, 'src/a.js'), 'utf8'), 'viejo');
  live = false;
  assert.equal((await up.checkNow()).status, 'actualizado');
  assert.equal(fs.readFileSync(path.join(root, 'src/a.js'), 'utf8'), 'nuevo');
});

test('anti-bucle: misma versión ya aplicada no se repite sin force', async () => {
  const { root, up } = setup({ 'src/a.js': 'viejo' }, { 'src/a.js': 'nuevo' });
  assert.equal((await up.checkNow()).status, 'actualizado');
  fs.writeFileSync(path.join(root, 'src/a.js'), 'tocado a mano');
  assert.equal((await up.checkNow()).status, 'ya-aplicada');
  assert.equal(fs.readFileSync(path.join(root, 'src/a.js'), 'utf8'), 'tocado a mano');
  assert.equal((await up.checkNow({ force: true })).status, 'actualizado');
  assert.equal(fs.readFileSync(path.join(root, 'src/a.js'), 'utf8'), 'nuevo');
});

test('rutas peligrosas y carpetas intocables se descartan', () => {
  assert.equal(safeRel('../fuera.js'), null);
  assert.equal(safeRel('data/db.json'), null);
  assert.equal(safeRel('tools/ffmpeg.exe'), null);
  assert.equal(safeRel('/absoluto.js'), null);
  assert.equal(safeRel('src/server.js'), 'src/server.js');
});

test('el .bat relanza solo con el código de reinicio y con tope', () => {
  const bat = fs.readFileSync(path.join(__dirname, '..', 'INICIAR-KELO-STREAM.bat'), 'utf8');
  assert.ok(bat.includes(`"%CODIGO%"=="${RESTART_EXIT_CODE}"`));
  assert.ok(bat.includes(':arrancar') && bat.includes('goto arrancar'));
  assert.ok(/REINICIOS% gtr 5/.test(bat));
});
