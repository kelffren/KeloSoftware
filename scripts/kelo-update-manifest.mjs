import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { chunk } from './ddd-chunk.mjs';

const root = 'site', commit = process.env.GITHUB_SHA;
if (!/^[a-f0-9]{40}$/.test(commit || '')) throw Error('Missing release SHA');
for (const page of ['index.html','academy/index.html','connect-preview/index.html']) {
  const name = path.join(root,page);
  const html = (await readFile(name,'utf8')).replace(/<meta name="kelo-build" content="[a-f0-9]{40}">/g,'');
  await writeFile(name,html.replace('</head>', '<meta name="kelo-build" content="'+commit+'"></head>'));
}
// Only static public catalogs belong here. Never stage API or account responses.
const catalogs = new Set(['academy/imported.json','academy/biblioteca/muestra.json','kelobiblioteca/catalog.json','academy/products/english/product.json']);
const files = [];
await mkdir(root+'/ddd',{recursive:true});
async function scan(dir) {
  for (const item of await readdir(dir,{withFileTypes:true})) {
    const name = path.join(dir,item.name);
    if (item.isDirectory()) { if (name !== root+'/ddd') await scan(name); continue; }
    if (name === root+'/sw.js') continue;
    if (!/\.(html|css|m?js|svg|png|webmanifest)$/.test(name) && !catalogs.has(path.relative(root,name))) continue;
    const data = await readFile(name);
    const file = {path:path.relative(root,name),sha:createHash('sha256').update(data).digest('hex'),bytes:data.length};
    if (/\.(css|m?js)$/.test(name) && data.length >= 16384) {
      file.gzipBytes = gzipSync(data).length;
      file.chunks = [];
      for (const part of chunk(data,{min:2048,avg:4096,max:8192})) {
        await writeFile(root+'/ddd/'+part.hash+'.bin',part.data);
        file.chunks.push({hash:part.hash,bytes:part.bytes});
      }
    }
    files.push(file);
  }
}
await scan(root);
await writeFile(root+'/update-manifest.json',JSON.stringify({commit,builtAt:Date.now(),files}));
