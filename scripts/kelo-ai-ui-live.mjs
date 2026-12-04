import {createLocalUI} from '../src/ai-gateway/local-ui.mjs';
import {once} from 'node:events';
import assert from 'node:assert/strict';
const server=createLocalUI();server.listen(0,'127.0.0.1');await once(server,'listening');
try{
 const url='http://127.0.0.1:'+server.address().port;
 const page=await (await fetch(url)).text();
 const token=page.match(/'X-Kelo-Token':'([a-f0-9]{64})'/)[1];
 const response=await fetch(url+'/ask',{method:'POST',headers:{'Content-Type':'application/json','X-Kelo-Token':token},body:JSON.stringify({prompt:'Say hello in one short sentence.'})});
 assert.equal(response.status,200);const result=await response.json();
 assert.equal(result.provider,'ollama');assert.ok(result.text.trim());
 console.log(JSON.stringify({verified:true,route:'local-ui',provider:result.provider,model:result.model,response:result.text}));
}finally{server.close();}
