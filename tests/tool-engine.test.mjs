import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm,readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createToolEngine,executePlan,executeNative} from '../src/ai-gateway/tool-engine.mjs';
import {createSalesCoach,mountSalesCoach} from '../src/ai-gateway/sales-coach.mjs';
test('native artifacts are real, bounded and safe',()=>{
 const r=executeNative('poster',{title:'<script>',subtitle:'Oferta & calidad',brand:'KELO',theme:'gold'});
 assert.match(r.artifact.content,/&lt;script&gt;/);assert.doesNotMatch(r.artifact.content,/<script>/);assert.match(r.artifact.content,/1080/);
 assert.equal(executePlan('{"tool":"document","args":{"title":"A","content":"B"}}').artifact.content,'# A\n\nB\n');
 assert.throws(()=>executePlan('{"tool":"terminal","args":{}}'),/desconocida/);
 assert.throws(()=>executeNative('poster',{title:'a'.repeat(49)}),/requeridos/);
});
test('catalog reports all ten technologies without pretending they are connected',async()=>{
 const engine=createToolEngine({env:{}});assert.equal(engine.catalog().connectors.length,10);assert.ok(engine.catalog().connectors.every(x=>!x.configured));
 await assert.rejects(engine.run({tool:'ffmpeg',name:'image_video',args:{},consent:true}),/pendiente/);
 await assert.rejects(engine.run({tool:'poster',args:{}}),/Confirma/);
});
test('configured MCP calls only explicitly allowed operations',async()=>{
 const env={KELO_TOOL_MCP_CONFIG:JSON.stringify({github:{command:'local',args:['stdio'],allow:['get_file']}})};
 let called=0;const engine=createToolEngine({env,request:async(c,m,p)=>{called++;assert.equal(c.command,'local');assert.equal(m,'tools/call');assert.equal(p.name,'get_file');return {content:[{type:'text',text:'ok'}]}}});
 await assert.rejects(engine.run({tool:'github',name:'write_file',args:{},consent:true}),/autorizada/);assert.equal(called,0);
 assert.equal((await engine.run({tool:'github',name:'get_file',args:{},consent:true})).text,'ok');assert.equal(called,1);
});
test('chat invokes native creation from Groq plan, no free shell',async()=>{
 const env={KELO_AI_GROQ_KEY:'test',KELO_AI_GROQ_MODEL:'test',KELO_AI_GROQ_FREE_APPROVED:'1'};
 let prompt;const coach=createSalesCoach({env,fetcher:async(_u,o)=>{prompt=JSON.parse(o.body);return Response.json({choices:[{message:{content:'{"tool":"poster","args":{"title":"KELO","subtitle":"Oferta","brand":"KELO","theme":"gold"}}'}}]})}});
 const r=await coach.freeChat('u',{consent:true,toolMode:true,messages:[{role:'user',content:'Genera un diseño'}]});
 assert.match(prompt.messages[0].content,/Modo herramientas/);assert.equal(r.artifact.type,'image/svg+xml');assert.match(r.text,/generado/);
});
test('MCP subprocess handshake and local PNG/MP4 integration',async(t)=>{
 let python;try{python=execFileSync('python3',['-c','import sys; print(sys.executable)'],{encoding:'utf8'}).trim();execFileSync(python,['-c','import PIL']);execFileSync('ffmpeg',['-version'])}catch{t.skip('Optional Python/Pillow/FFmpeg unavailable');return}
 const dir=await mkdtemp(join(tmpdir(),'kelo-tools-'));try{
  const script=resolve('modules/tool-engine/local_mcp.py');
  const config=Object.fromEntries([['pillow','poster_png'],['ffmpeg','image_video']].map(([id,name])=>[id,{command:python,args:[script,id],allow:[name],envKeys:['KELO_TOOL_WORKSPACE']}]));
  const engine=createToolEngine({env:{...process.env,KELO_TOOL_WORKSPACE:dir,KELO_TOOL_MCP_CONFIG:JSON.stringify(config)}});
  const image=await engine.run({tool:'pillow',name:'poster_png',args:{title:'KELO',subtitle:'Oferta'},consent:true});
  const b=await readFile(join(dir,image.text));assert.equal(b.subarray(1,4).toString(),'PNG');
  const video=await engine.run({tool:'ffmpeg',name:'image_video',args:{image:image.text,seconds:1},consent:true});
  const v=await readFile(join(dir,video.text));assert.equal(v.subarray(4,8).toString(),'ftyp');
  await assert.rejects(engine.run({tool:'ffmpeg',name:'image_video',args:{image:'../secret.png',seconds:1},consent:true}),/rechazó/);
  assert.equal((await readdir(dir)).length,2);
 }finally{await rm(dir,{recursive:true,force:true})}
});
test('tool routes are administrator only',async()=>{
 const routes=new Map();const app={get:(path,...handlers)=>routes.set(path,handlers),post:(path,...handlers)=>routes.set(path,handlers)};
 mountSalesCoach(app,{lookupUser:async()=>({id:'seller',app_metadata:{kelo_seller:true}}),env:{}});
 const [auth,handler]=routes.get('/coach-api/tools-run');let status;
 const req={get:()=> 'Bearer fake',body:{tool:'poster',consent:true}};
 const res={set(){},sendStatus(n){status=n}};
 await auth(req,res,()=>handler(req,res));assert.equal(status,403);
});

test('external connectors require configured computer owner, not any administrator',async()=>{
 const routes=new Map();const app={get:(path,...handlers)=>routes.set(path,handlers),post:(path,...handlers)=>routes.set(path,handlers)};
 mountSalesCoach(app,{lookupUser:async()=>({id:'other-admin',app_metadata:{kelo_admin:true}}),env:{COMPUTER_OWNER_ID:'owner'}});
 const [auth,handler]=routes.get('/coach-api/tools-run');let status;
 const req={get:()=> 'Bearer fake',body:{tool:'github',consent:true}};
 const res={set(){},sendStatus(n){status=n}};
 await auth(req,res,()=>handler(req,res));assert.equal(status,403);
});
