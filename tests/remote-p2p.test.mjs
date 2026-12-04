import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import {mountRemoteDesk} from '../src/remote-desk.mjs';
import {readFileSync} from 'node:fs';
import {Script} from 'node:vm';
test('authenticated signaling accepts full SDP only in the correct direction',async()=>{
 const app=express();mountRemoteDesk(app,{ownerId:'owner',lookupUser:async t=>t==='owner'?{id:'owner',app_metadata:{kelo_admin:true}}:null});
 const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));
 const post=async(path,body,auth='owner')=>{const r=await fetch('http://127.0.0.1:'+server.address().port+'/remote-api/'+path,{method:'POST',headers:{authorization:'Bearer '+auth,'content-type':'application/json'},body:JSON.stringify(body)});return {status:r.status,data:await r.json().catch(()=>({}))};};
 try{
 const {data:v}=await post('open',{});const {data:h}=await post('claim',{code:v.code});
 const offer={type:'offer',sdp:'v=0\r\n'+'a'.repeat(6000)};
 assert.equal((await post('signal',{token:h.hostToken,type:'rtc',payload:offer})).status,200);
 assert.equal((await post('signal',{token:v.viewerToken,type:'rtc',payload:offer})).status,400);
 assert.equal((await post('signal',{token:h.hostToken,type:'rtc',payload:offer},'wrong')).status,401);
 const pulled=await post('pull',{token:v.viewerToken,since:0});assert.deepEqual(pulled.data.messages[0].payload,offer);
 assert.equal((await post('signal',{token:v.viewerToken,type:'rtc',payload:{type:'answer',sdp:'v=0\r\n'+'b'.repeat(6000)}})).status,200);
 assert.equal((await post('signal',{token:h.hostToken,type:'rtc',payload:{type:'offer',sdp:'v=0'+'x'.repeat(49000)}})).status,400);
 assert.equal((await post('signal',{token:v.viewerToken,type:'cmd',payload:{t:'tap',x:.5,y:.5}})).status,200);
 assert.equal((await post('bind',{token:v.viewerToken,pin:'123456'})).status,401);
 assert.equal((await post('bind',{token:h.hostToken,pin:'123456'})).status,200);
 const agent=await fetch('http://127.0.0.1:'+server.address().port+'/remote-api/agent/pull',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({pin:'123456',since:0,wait:0})});
 const agentBody=await agent.json();
 assert.equal(agent.status,200);
 assert.equal(agentBody.linked,true);
 assert.equal(agentBody.messages.at(-1).payload.t,'tap');
 const miss=await fetch('http://127.0.0.1:'+server.address().port+'/remote-api/agent/pull',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({pin:'000000',since:0,wait:0})});
 const missBody=await miss.json();
 assert.equal(missBody.linked,false);
 assert.deepEqual(missBody.messages,[]);
 }finally{server.closeAllConnections();await new Promise(r=>server.close(r));}
});
test('local upstream bundle and remote integration parse',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
 for(const p of ['site/remote/app.js','site/remote/vendor/simplepeer-9.11.1.min.js'])assert.doesNotThrow(()=>new Script(read(p)));
 assert.match(read('site/remote/index.html'),/vendor\/simplepeer-9\.11\.1\.min\.js/);
 assert.match(read('site/remote/app.js'),/if \(!active \|\| rtcReady \|\| busy/);
 assert.match(read('site/remote/app.js'),/targetAddressSpace: 'loopback'/);
 assert.doesNotMatch(read('site/remote/app.js'),/targetAddressSpace: 'local'/);
});
