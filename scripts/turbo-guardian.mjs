import assert from 'node:assert/strict';import {readFile,readdir} from 'node:fs/promises';import {createHash} from 'node:crypto';import path from 'node:path';
const root='site',m=JSON.parse(await readFile(root+'/update-manifest.json','utf8'));assert.match(m.commit,/^[a-f0-9]{40}$/);assert.equal(m.commit,process.env.GITHUB_SHA);const entries=new Map();for(const f of m.files){assert.match(f.path,/^[a-zA-Z0-9_./-]+$/);assert(!f.path.includes('..')&&!f.path.startsWith('/'));assert(!entries.has(f.path));const b=await readFile(path.join(root,f.path));assert.equal(b.length,f.bytes,f.path);assert.equal(createHash('sha256').update(b).digest('hex'),f.sha,f.path);entries.set(f.path,f)}
async function walk(dir){for(const e of await readdir(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())await walk(p);else if(/\.(html|js|css|svg|png|webmanifest)$/.test(p)&&p!=='site/sw.js')assert(entries.has(path.relative(root,p)),p)}}await walk(root);
for(const p of ['index.html','connect-preview/index.html','pwa-update.js','core/turbo-runtime.js','manifest.webmanifest','icons/kelo-192.png','icons/kelo-512.png'])assert(entries.has(p),p);
for(const p of ['index.html','connect-preview/index.html'])assert((await readFile(root+'/'+p,'utf8')).includes('name="kelo-build" content="'+m.commit+'"'));
const manifest=JSON.parse(await readFile(root+'/manifest.webmanifest','utf8'));for(const i of manifest.icons)assert(entries.has(i.src),i.src);
console.log('Guardian PASS:',entries.size,'verified release objects');
for (const file of entries.values()) {
  if (!file.chunks) continue;
  const parts = [];
  for (const part of file.chunks) {
    assert.match(part.hash,/^[a-f0-9]{64}$/);
    const data = await readFile(root+'/ddd/'+part.hash+'.bin');
    assert.equal(data.length,part.bytes);
    assert.equal(createHash('sha256').update(data).digest('hex'),part.hash);
    parts.push(data);
  }
  assert.equal(createHash('sha256').update(Buffer.concat(parts)).digest('hex'),file.sha);
}
