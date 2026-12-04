import test from 'node:test';
import assert from 'node:assert/strict';
import {freeModels,createGateway} from '../src/ai-gateway/router.mjs';
const model=(id,pricing={prompt:'0',completion:'0'})=>({id,pricing,context_length:8192});
const catalog={data:[model('a:free'),model('b:free'),model('paid:free',{prompt:'0',completion:'0.1'}),model('unknown:free',{}),model('normal'),model('tool:free',{prompt:'0',completion:'0',request:'1'})]};
const ok=j=>({ok:true,json:async()=>j});
const error=status=>({ok:false,status});
const env={KELO_OPENROUTER_KEY:'test-only',KELO_FREE_MODELS:'a:free,b:free,paid:free'};
test('rejects paid, unknown and non-free IDs',()=>assert.deepEqual(freeModels(catalog).map(m=>m.id),['a:free','b:free']));
test('private by default, no external prompt',async()=>{
  let calls=0;
  const g=createGateway({env,fetcher:async()=>{calls++;throw Error();}});
  assert.equal((await g.complete({prompt:'secret'})).status,'pending');assert.equal(calls,0);
});
test('local works without external calls',async()=>{
  const g=createGateway({env:{...env,KELO_OLLAMA_MODEL:'local'},fetcher:async(url)=>{assert.match(url,/127.0.0.1/);return ok({message:{content:'done'}});}});
  assert.equal((await g.complete({prompt:'test'})).provider,'ollama');
});
test('fallback after quota; explicit free model only and no provider fallback',async()=>{
  const seen=[];
  const g=createGateway({env,fetcher:async(url,opts)=>{
    if(url.endsWith('/models'))return ok(catalog);
    const body=JSON.parse(opts.body);seen.push(body.model);assert.equal(body.provider.allow_fallbacks,false);
    return body.model==='a:free'?error(429):ok({model:'b:free',choices:[{message:{content:'ok'}}],usage:{cost:0}});
  }});
  assert.equal((await g.complete({prompt:'public fixture',sensitivity:'public'})).model,'b:free');
  assert.equal((await g.complete({prompt:'public fixture',sensitivity:'public'})).model,'b:free');
  assert.deepEqual(seen,['a:free','b:free','b:free']);
});
test('catalog failure does not send external prompt',async()=>{
  let calls=0;const g=createGateway({env,fetcher:async()=>{calls++;return error(503);}});
  assert.equal((await g.complete({prompt:'x',sensitivity:'public'})).status,'pending');assert.equal(calls,1);
});
test('unexpected cost/model stops immediately',async()=>{
  const g=createGateway({env,fetcher:async(url)=>url.endsWith('/models')?ok(catalog):ok({model:'wrong',choices:[{message:{content:'ok'}}]} )});
  assert.equal((await g.complete({prompt:'x',sensitivity:'public'})).status,'blocked');
});
test('no allowlist means no external calls',async()=>{
  const g=createGateway({env:{KELO_OPENROUTER_KEY:'test'},fetcher:async()=>{assert.fail('unexpected request');}});
  assert.equal((await g.complete({prompt:'x',sensitivity:'public'})).status,'pending');
});
