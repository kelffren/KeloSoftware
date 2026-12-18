import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
import { webcrypto, createHash } from 'node:crypto';

const handlers = {}, store = new Map(), messages = [];
let manifest, corrupt = false, downloads = 0;
const root = 'https://example.test/KeloSoftware/';
const client = { id: 'a', postMessage: x => messages.push(x) };
const cache = {
  async match(k) {
    const stored = store.get(String(k));
    return stored ? stored.clone() : undefined;
  },
  async put(k, v) { store.set(String(k), v.clone()); },
  async delete(k) { store.delete(typeof k === 'string' ? k : k.url); },
  async keys() { return [...store.keys()].map(url => ({ url })); }
};
const self = {
  registration: { scope: root },
  navigator: { connection: { effectiveType: '4g', downlink: 10 } },
  clients: { matchAll: async () => [client], claim: async () => {} },
  addEventListener: (n, f) => { handlers[n] = f; },
  skipWaiting() {}
};
const files = { 'index.html': 'hello', 'pwa-update.js': 'world' };
function release(commit) {
  return {
    commit,
    files: Object.entries(files).map(([path, body]) => ({
      path, bytes: Buffer.byteLength(body), sha: createHash('sha256').update(body).digest('hex')
    }))
  };
}
vm.runInNewContext(await readFile('site/sw.js', 'utf8'), {
  self,
  caches: { open: async () => cache },
  URL, Response, AbortSignal, AbortController, setTimeout, clearTimeout,
  crypto: webcrypto,
  fetch: async u => {
    const p = String(typeof u === 'string' ? u : (u.href || u.url)).slice(root.length) || 'index.html';
    if (p === 'update-manifest.json') return Response.json(manifest);
    downloads++;
    return new Response(corrupt ? 'bad' : files[p]);
  }
});
async function stage() {
  let task;
  handlers.message({ data: { type: 'KELO_STAGE' }, source: client, waitUntil: p => { task = p; } });
  await task;
}
async function meta(name) {
  const hit = store.get(root + '__kelo_meta__/' + name);
  return hit ? hit.clone().json() : undefined;
}

manifest = release('a'.repeat(40));
const firstIndex = manifest.files[0].sha;
await stage();
assert.equal(downloads, 2);
assert.equal(messages.at(-1).type, 'KELO_READY');
await stage();
assert.equal(downloads, 2);
files['index.html'] = 'changed';
manifest = release('b'.repeat(40));
corrupt = true;
await stage();
assert.equal(messages.at(-1).type, 'KELO_RETRY');
assert.equal(await meta('ready'), 'a'.repeat(40));
corrupt = false;
await stage();
assert.equal(await meta('ready'), 'b'.repeat(40));
assert.equal(await meta('previous'), 'a'.repeat(40));
console.log('Turbo worker: initial, zero delta, corrupt rejection, retry, previous release PASS');

store.delete(root + '__kelo_object__/' + manifest.files[0].sha);
let response;
handlers.fetch({ request: { url: root, method: 'GET', mode: 'navigate' }, resultingClientId: 'b', respondWith: p => { response = p; } });
assert.equal(await (await response).text(), 'hello');
assert.equal(await meta('ready'), 'a'.repeat(40));
console.log('Missing object rollback PASS');

files['index.html'] = 'third';
manifest = release('c'.repeat(40));
await stage();
files['index.html'] = 'fourth';
manifest = release('d'.repeat(40));
await stage();
assert.equal(store.has(root + '__kelo_object__/' + firstIndex), false);
console.log('Orphan object eviction PASS');

let boot;
handlers.message({ data: { type: 'KELO_BOOT_FAIL', build: 'd'.repeat(40) }, source: client, waitUntil: p => { boot = p; } });
await boot;
assert.equal(await meta('ready'), 'c'.repeat(40));
assert.ok((await meta('quarantine')).includes('d'.repeat(40)));
files['index.html'] = 'fourth';
manifest = release('d'.repeat(40));
await stage();
assert.equal(messages.at(-1).reason, 'quarantined');
assert.equal(await meta('ready'), 'c'.repeat(40));
console.log('Boot quarantine PASS');

// A live tab bound to an older build must survive subsequent staging and eviction.
let binding;
handlers.message({data:{type:'KELO_BIND',build:'c'.repeat(40)},source:client,waitUntil:p=>{binding=p}});
await binding;
const liveManifest=await meta('build-'+'c'.repeat(40));
files['index.html']='fifth';manifest=release('e'.repeat(40));await stage();
files['index.html']='sixth';manifest=release('f'.repeat(40));await stage();
for(const f of liveManifest.files)assert.ok(store.has(root+'__kelo_object__/'+f.sha));
console.log('Live client assets retained PASS');

// Reconstruct changed JS from a previous response. Corrupt chunks fall back to the full asset.
const digest = s => createHash('sha256').update(s).digest('hex');
const makePart = s => ({hash:digest(s),bytes:s.length});
const parts = ['a'.repeat(4000),'b'.repeat(4000),'c'.repeat(4000)];
async function stageChunks(commit) {
  files['bundle.js']=parts.join('');
  manifest=release(commit.repeat(40));
  manifest.files.find(f=>f.path==='bundle.js').chunks=parts.map(makePart);
  await stage();
  assert.equal(await meta('ready'),manifest.commit);
}
await stageChunks('1');
parts[1]='d'.repeat(4000);
const newPath='ddd/'+digest(parts[1])+'.bin';
// Chunk blobs are outside the release manifest.
Object.defineProperty(files,newPath,{value:parts[1],configurable:true});
await stageChunks('2');
assert.equal((await meta('metrics')).bytes,4000);
assert.equal(await store.get(root+'__kelo_object__/'+digest(parts.join(''))).clone().text(),parts.join(''));
parts[2]='e'.repeat(4000);
Object.defineProperty(files,'ddd/'+digest(parts[2])+'.bin',{value:'bad',configurable:true});
await stageChunks('3');
assert.equal((await meta('metrics')).bytes,12000);
console.log('Worker DDD verified reconstruction and corrupt chunk fallback PASS');

// Una versión antigua staged nunca pisa una más nueva (incidente 2026-12-14:
// la home antigua «home-restore» resucitó en el iPhone y tapó Tu ruta/lección).
manifest = release('2'.repeat(40));
await stage();
assert.equal(messages.at(-1).reason, 'downgrade');
assert.equal(await meta('ready'), '3'.repeat(40));
console.log('Downgrade staged rechazado PASS');

// Al activar un SW de generación nueva se purga ready/previous/clientes:
// ninguna versión staged anterior puede volver a servirse.
let activation;
handlers.activate({ waitUntil: p => { activation = p; } });
await activation;
assert.equal(await meta('ready'), null);
assert.equal(await meta('previous'), null);
assert.equal(await meta('generation'), '2026-12-18-wordrush-embebido-1');
console.log('Purga de generación al activar PASS');

// Tras la purga, navegar sirve de red y stagea la versión vigente en segundo plano.
files['index.html'] = 'seventh';
manifest = release('4'.repeat(40));
let navTask, navResponse;
handlers.fetch({ request: { url: root, method: 'GET', mode: 'navigate' }, resultingClientId: 'b',
  waitUntil: p => { navTask = p; }, respondWith: p => { navResponse = p; } });
assert.equal(await (await navResponse).text(), 'seventh');
await navTask;
assert.equal(await meta('ready'), '4'.repeat(40));
console.log('Navegación post-purga stagea la vigente PASS');

// Nunca mezclar assets de dos versiones: archivo fuera del manifiesto ligado = error, no red.
let binding2;
handlers.message({ data: { type: 'KELO_BIND', build: '4'.repeat(40) }, source: client, waitUntil: p => { binding2 = p; } });
await binding2;
let mixed;
handlers.fetch({ request: { url: root + 'academy/no-existe.js', method: 'GET', mode: 'cors' }, clientId: 'a',
  respondWith: p => { mixed = p; } });
assert.equal((await mixed).type, 'error');
console.log('Sin mezcla de versiones PASS');
