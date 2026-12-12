import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,dirname,join} from 'node:path';
import {execFileSync} from 'node:child_process';

test('release includes modules and public catalogs, excludes private JSON and worker',t=>{
 const cwd=mkdtempSync(join(tmpdir(),'kelo-stage-'));
 t.after(()=>rmSync(cwd,{recursive:true,force:true}));
 const files=['index.html','connect-preview/index.html','academy/app.mjs','academy/biblioteca/muestra.json','academy/imported.json','kelobiblioteca/catalog.json','academy/products/english/product.json'];
 for(const file of [...files,'sw.js','private.json']){
  const path=join(cwd,'site',file);
  mkdirSync(dirname(path),{recursive:true});
  writeFileSync(path,file.endsWith('.mjs')?'a'.repeat(20000):'</head>');
 }
 execFileSync(process.execPath,[resolve('scripts/kelo-update-manifest.mjs')],{cwd,env:{GITHUB_SHA:'b'.repeat(40)}});
 const manifest=JSON.parse(readFileSync(join(cwd,'site/update-manifest.json')));
 assert.deepEqual(manifest.files.map(f=>f.path).sort(),files.sort());
 assert.ok(manifest.files.find(f=>f.path==='academy/app.mjs').chunks.length);
});
