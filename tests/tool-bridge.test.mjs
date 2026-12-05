import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {execFile,execFileSync} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {createToolBridge,mountToolBridge} from '../src/ai-gateway/tool-bridge.mjs';
import {executePlan} from '../src/ai-gateway/tool-engine.mjs';
const id='a'.repeat(32),tools=['poster_png','image_video'],token='a'.repeat(64);
const req=(tool,args)=>({tool,args,consent:true});
const png=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),Buffer.alloc(30)]);
const name='kelo-123456789abc.png';
test('queue only dispatches approved typed tools, never replays, expires',()=>{
 let t=1000;const b=createToolBridge({now:()=>t});
 assert.throws(()=>b.enqueue(req('poster_png',{title:'a',subtitle:'b'})),/no disponible/);
 b.heartbeat({installation:id,tools});
 assert.throws(()=>b.enqueue(req('shell',{cmd:'x'})),/no disponible/);
 assert.throws(()=>b.enqueue(req('image_video',{image:'../secret.png',seconds:2})),/Argumentos/);
 const j=b.enqueue(req('poster_png',{title:'a',subtitle:'b'}));
 assert.equal(b.heartbeat({installation:id,tools}).job.id,j.id);
 assert.equal(b.heartbeat({installation:id,tools}).job,null);
 assert.throws(()=>b.heartbeat({installation:'b'.repeat(32),tools}),/Otro equipo/);
 t+=121000;assert.equal(b.state().jobs[0].status,'expired');assert.throws(()=>b.result(j.id),/no disponible/);
});
test('verified bounded upload and dependent video job',()=>{
 const b=createToolBridge();b.heartbeat({installation:id,tools});
 const j=b.enqueue(req('poster_png',{title:'a',subtitle:'b'}));b.heartbeat({installation:id,tools});
 const x={id:j.id,installation:id};
 assert.throws(()=>b.upload({...x,index:1,data:png.toString('base64')}),/secuencia/);
 assert.throws(()=>b.upload({...x,installation:'b'.repeat(32),index:0,data:png.toString('base64')}),/vencido/);
 b.upload({...x,index:0,data:png.toString('base64')});
 assert.throws(()=>b.upload({...x,index:1,data:'YQ=='}),/secuencia/);
 assert.throws(()=>b.finish({...x,ok:true,filename:name,sha256:'bad'}),/inválido/);
 b.finish({...x,ok:true,filename:name,sha256:createHash('sha256').update(png).digest('hex')});
 assert.equal(b.result(j.id).base64,png.toString('base64'));
 assert.match(b.instruction(),/image_video/);
 const plan=executePlan(JSON.stringify({tool:'image_video',args:{image:name,seconds:5}}),b);assert.equal(plan.job.status,'queued');
 assert.throws(()=>executePlan('{"tool":"shell","args":{}}',b),/desconocida/);
});
test('owner and device routes reject wrong credentials',async()=>{
 const routes=new Map();const app={get:(p,...h)=>routes.set(p,h),post:(p,...h)=>routes.set(p,h)};
 mountToolBridge(app,{ownerId:'owner',agentHash:createHash('sha256').update(token).digest('hex'),lookupUser:async t=>({id:t,app_metadata:{kelo_admin:true}})});
 const invoke=async(path,auth,body)=>{let status=200,value;const s={set(){},sendStatus(n){status=n},status(n){status=n;return this},json(v){value=v}};const q={get:()=>auth,body};const [a,h]=routes.get(path);await a(q,s,()=>h(q,s));return {status,value}};
 assert.equal((await invoke('/coach-api/local-tools','Bearer other')).status,403);
 assert.equal((await invoke('/computer-api/tools/poll','Bearer wrong',{})).status,401);
 assert.equal((await invoke('/coach-api/local-tools','Bearer owner')).status,200);
 assert.equal((await invoke('/computer-api/tools/poll','Bearer '+token,{installation:id,tools})).status,200);
});
test('real Python worker over HTTP transfers generated PNG and MP4',async t=>{
 try{execFileSync('python3',['-c','import PIL']);execFileSync('ffmpeg',['-version'])}catch{t.skip('Optional dependencies unavailable');return}
 const dir=await mkdtemp(join(tmpdir(),'kelo-bridge-')),b=createToolBridge();
 const server=createServer(async(q,s)=>{let raw='';for await(const c of q)raw+=c;try{assert.equal(q.headers.authorization,'Bearer '+token);const fn={poll:'heartbeat',chunk:'upload',finish:'finish'}[q.url.slice(1)];const result=b[fn](JSON.parse(raw));s.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(result))}catch(e){s.writeHead(400).end(JSON.stringify({error:e.message}))}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const py=resolve('modules/tool-engine');const endpoint='http://127.0.0.1:'+server.address().port+'/';
 const run=()=>promisify(execFile)('python3',['-c','import sys; sys.path.insert(0,sys.argv[1]); import worker; worker.cycle(sys.argv[2],sys.argv[3],["poster_png","image_video"],lambda t,p,b:worker.post(t,p,b,sys.argv[4]))',py,token,id,endpoint],{env:{...process.env,KELO_TOOL_WORKSPACE:dir},timeout:60000});
 try{
  b.heartbeat({installation:id,tools});
  const j=b.enqueue(req('poster_png',{title:'KELO',subtitle:'Oferta'}));await run();const img=b.result(j.id);assert.equal(Buffer.from(img.base64,'base64').subarray(1,4).toString(),'PNG');
  const v=b.enqueue(req('image_video',{image:img.name,seconds:1}));await run();assert.equal(Buffer.from(b.result(v.id).base64,'base64').subarray(4,8).toString(),'ftyp');
 }finally{await new Promise(r=>server.close(r));await rm(dir,{recursive:true,force:true})}
});

test('Groq planner can enqueue a computer tool for owner, not another administrator',async()=>{
 const {createSalesCoach}=await import('../src/ai-gateway/sales-coach.mjs');
 const bridge=createToolBridge();bridge.heartbeat({installation:id,tools});
 const env={COMPUTER_OWNER_ID:'owner',KELO_AI_GROQ_KEY:'test',KELO_AI_GROQ_MODEL:'test',KELO_AI_GROQ_FREE_APPROVED:'1'};
 const requests=[];const fetcher=async(_u,o)=>{requests.push(JSON.parse(o.body));return Response.json({choices:[{message:{content:'{"tool":"poster_png","args":{"title":"KELO","subtitle":"Oferta"}}'}}]})};
 const coach=createSalesCoach({env,fetcher,toolBridge:bridge});
 const body={consent:true,toolMode:true,messages:[{role:'user',content:'Genera PNG'}]};
 const r=await coach.freeChat('owner',body);assert.equal(r.job.status,'queued');assert.match(requests[0].messages[0].content,/poster_png/);
 await assert.rejects(coach.freeChat('other-admin',body));assert.equal(bridge.state().jobs.length,1);
});
