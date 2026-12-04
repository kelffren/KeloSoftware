import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createLocalUI} from '../src/ai-gateway/local-ui.mjs';
test('local UI rejects unauthenticated request and forces private inference',async t=>{
 const gateway={complete:async x=>{assert.equal(x.sensitivity,'private');assert.equal(x.prompt,'hola');return {status:'ok',text:'hello',model:'test'};}};
 const s=createLocalUI({gateway});s.listen(0,'127.0.0.1');await once(s,'listening');t.after(()=>s.close());
 const url='http://127.0.0.1:'+s.address().port;
 const page=await (await fetch(url)).text();
 const token=page.match(/'X-Kelo-Token':'([a-f0-9]{64})'/)[1];
 const opts={method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt:'hola',sensitivity:'public'})};
 assert.equal((await fetch(url+'/ask',opts)).status,403);
 assert.equal((await fetch(url+'/ask',{...opts,headers:{...opts.headers,'X-Kelo-Token':token,Origin:'https://external.example'}})).status,403);
 const response=await fetch(url+'/ask',{...opts,headers:{...opts.headers,'X-Kelo-Token':token}});
 assert.equal(response.status,200);assert.equal((await response.json()).text,'hello');
});
