import assert from 'node:assert/strict';
import {readdir,readFile} from 'node:fs/promises';
import path from 'node:path';
async function walk(dir){const out=[];for(const e of await readdir(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())out.push(...await walk(p));else if(/\.m?js$/.test(p))out.push(p)}return out}
const files=(await walk('site')).map(file=>file.split(path.sep).join('/'));
for(const file of files){const src=await readFile(file,'utf8');for(const m of src.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)['"]([^'"]+)['"]/g)){if(!m[1].startsWith('.'))continue;const target=path.posix.normalize(path.posix.join(path.posix.dirname(file),m[1]));assert.ok(target.startsWith('site/'),file+' escapes site');if(file.startsWith('site/core/'))assert.ok(target.startsWith('site/core/')||target.startsWith('site/shared/'),file+' forbidden dependency '+target);if(file.startsWith('site/modules/')){const own=file.split('/')[2];if(target.startsWith('site/modules/')&&target.split('/')[2]!==own)assert.ok(/\/(index|public-api)\.js$/.test(target),file+' private cross-module dependency '+target);assert.notEqual(target,'site/app.js',file+' imports bootstrap')}}}
console.log('module boundaries PASS');
