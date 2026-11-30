import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { chunk } from './ddd-chunk.mjs';

const root = 'site', commit = process.env.GITHUB_SHA;
if (!/^[a-f0-9]{40}$/.test(commit || '')) throw Error('Missing release SHA');
for (const page of ['index.html','connect-preview/index.html']) {
  const name = path.join(root,page);
  const html = (await readFile(name,'utf8')).replace(/<meta name="kelo-build" content="[a-f0-9]{40}">/g,'');
  await writeFile(name,html.replace('</head>', '<meta name="kelo-build" content="'+commit+'"></head>'));
}
const files = [];
await mkdir(root+'/ddd',{recursive:true});
async function scan(dir) {
  for (const item of await readdir(dir,{withFileTypes:true})) {
    const name = path.join(dir,item.name);
    if (item.isDirectory()) { if (name !== root+'/ddd') await scan(name); continue; }
    if (!/\.(html|css|js|svg|png|webmanifest)$/.test(name) || name === root+'/sw.js') continue;
    const data = await readFile(name);
    const file = {path:path.relative(root,name),sha:createHash('sha256').update(data).digest('hex'),bytes:data.length};
    if (/\.(css|js)$/.test(name) && data.length >= 16384) {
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
await writeFile(root+'/update-manifest.json',JSON.stringify({commit,files}));
