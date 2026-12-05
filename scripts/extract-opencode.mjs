// Read pinned Git objects only. No checkout, upstream scripts or dependency install.
import {execFileSync} from 'node:child_process'
import {dirname} from 'node:path'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const rev='5b2875caf8c39163786e06fdcbad434b052fed55'
const repo=process.argv.slice(2).find(a=>a!=='--write')
const snapshot='Tecnologías para Despiezar/opencode/selected/'+rev+'/'
const git=(...args)=>execFileSync('git',['-C',repo,...args],{encoding:'utf8',maxBuffer:32e6})
function read(p){
 const file=snapshot+p
 if(!repo)return readFileSync(file,'utf8')
 const source=git('show',rev+':'+p)
 if(process.argv.includes('--write'))mkdirSync(dirname(file),{recursive:true})
 emit(file,source)
 return source
}
const vendor='src/ai-gateway/vendor/opencode/'
assert.equal(read('LICENSE'),readFileSync(vendor+'LICENSE','utf8'))
function emit(path,data){
 if(process.argv.includes('--write'))writeFileSync(path,data)
 else assert.equal(readFileSync(path,'utf8'),data,path)
}
function port(path,source,code){
 emit(path,'// OpenCode MIT © 2025 opencode. See adjacent LICENSE or LICENSE.txt.\n// https://github.com/anomalyco/opencode/blob/'+rev+'/'+source+'\n'+code)
}
emit('site/core/opencode/LICENSE.txt',read('LICENSE'))
const search='packages/app/src/providers/models/search.ts'
port('site/core/opencode/search.js',search,read(search).replaceAll(': string[]','').replaceAll(': string',''))
const abort='packages/util/src/abort.ts'
port(vendor+'abort.mjs',abort,read(abort).replace(': AbortController | undefined',''))
const executor='packages/ai/src/route/executor.ts'
const parser=read(executor).match(/const clampRetryAfterMs[\s\S]+?(?=\nconst addRateLimitValue)/)
assert.ok(parser)
port(vendor+'retry.mjs',executor,parser[0].replace(': number','').replace('const retryAfterMs = (headers: Record<string, string>)','export const retryAfterMs = (headers, now = Date.now())').replace('date - Date.now()','date - now'))
read('packages/core/src/model-retry.ts')
if(!repo){
 console.log('Verified selected OpenCode ports against bundled sources')
 process.exit(0)
}
const counts={}
for(const path of git('ls-tree','-r','--name-only',rev,'packages').trim().split('\n')){
 const pkg=path.split('/')[1]
 counts[pkg]=(counts[pkg]||0)+1
}
emit('docs/opencode-packages.json',JSON.stringify({upstream:'https://github.com/anomalyco/opencode',rev,trackedFilesByPackage:counts},null,2)+'\n')
console.log('Verified OpenCode',rev,Object.keys(counts).length,'package entries')
