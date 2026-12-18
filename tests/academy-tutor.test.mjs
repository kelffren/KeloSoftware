import test from 'node:test';import assert from 'node:assert/strict';
import express from 'express';import {once} from 'node:events';
import {mountSalesCoach} from '../src/ai-gateway/sales-coach.mjs';
import {mountAcademyTutor,createEduTools,validateTutorRequest} from '../src/ai-gateway/academy-tutor.mjs';
import {readKeloStream} from '../site/core/kelo-ai-stream.js';

// Pruebas del tutor educativo de Academy: reutiliza el motor existente (createSalesCoach)
// con proveedores simulados. Sin llamadas reales, sin claves reales, sin producción.
const env={KELO_AI_GROQ_KEY:'mock-secret',KELO_AI_GROQ_MODEL:'mock-model',KELO_AI_GROQ_FREE_APPROVED:'1'};
const enc=new TextEncoder();
const users={student:{id:'student-1',app_metadata:{}},student2:{id:'student-2',app_metadata:{}},admin:{id:'admin-1',app_metadata:{kelo_admin:true}}};
const lookupUser=async token=>users[token]||null;
function chunk(content,finish_reason=null){return `data: ${JSON.stringify({id:'x',object:'chat.completion.chunk',created:1,model:'mock-model',choices:[{index:0,delta:{content},finish_reason}]})}\n\n`}
const lessonContext={courseTitle:'Inglés para trabajar',lessonTitle:'Saludar en el trabajo',lessonBody:'# Saludos\nUsa "Good morning" al llegar.',quiz:{question:'¿Cómo saludas por la mañana?',options:['Good night','Good morning'],correct:1,explanation:'EXPLICACION-SECRETA'}};
async function startApp({fetcher,tutorEnv}={}){
 const app=express();app.use(express.json());
 // El motor consulta el catálogo vivo de Groq (GET /models) en modo automático:
 // el mock lo responde como JSON; el resto de URLs van al handler de cada prueba.
 const routing=async(url,opts)=>String(url).endsWith('/models')?Response.json({data:[{id:'mock-model',active:true}]}):fetcher(url,opts);
 const {coach}=mountSalesCoach(app,{env,lookupUser,fetcher:routing});
 mountAcademyTutor(app,{lookupUser,coach,env:tutorEnv});
 const server=app.listen(0,'127.0.0.1');await once(server,'listening');
 return {server,base:`http://127.0.0.1:${server.address().port}`};
}
async function stop(server){server.closeAllConnections();await new Promise(r=>server.close(r))}
const post=(base,path,token,body,signal)=>fetch(base+path,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body),signal});

test('tutor exige autenticación y un estudiante sin rol admin SÍ puede usarlo (superficie separada del gateway comercial)',async()=>{
 let calls=0;const {server,base}=await startApp({fetcher:async()=>{calls++;return Response.json({choices:[{message:{content:'Hola, practiquemos.'}}]})}});
 try{
  assert.equal((await post(base,'/academy-api/tutor/chat',null,{messages:[{role:'user',content:'hola'}]})).status,401);
  assert.equal((await post(base,'/academy-api/tutor/chat','desconocido',{messages:[{role:'user',content:'hola'}]})).status,401);
  const r=await post(base,'/academy-api/tutor/chat','student',{messages:[{role:'user',content:'hola'}]});
  assert.equal(r.status,200);const data=await r.json();assert.equal(data.text,'Hola, practiquemos.');assert.equal(data.mode,'tutor-chat');
  // El mismo estudiante sigue sin acceso a la ruta administrativa del motor.
  assert.equal((await post(base,'/coach-api/free-chat','student',{messages:[{role:'user',content:'hola'}],consent:true})).status,403);
  assert.equal(calls,1);
 }finally{await stop(server)}
});

test('el prompt del tutor es pedagógico, incluye la lección y nunca filtra la respuesta correcta del cuestionario',async()=>{
 const bodies=[];const {server,base}=await startApp({fetcher:async(url,opts)=>{bodies.push(JSON.parse(opts.body));return Response.json({choices:[{message:{content:'Respuesta del tutor'}}]})}});
 try{
  const r=await post(base,'/academy-api/tutor/chat','student',{messages:[{role:'user',content:'Explícame la lección'}],mode:'explain',context:lessonContext});
  assert.equal(r.status,200);
  const system=bodies[0].messages[0].content;
  assert.match(system,/tutor de KELO Academy/);
  assert.match(system,/Saludar en el trabajo/);
  assert.equal(system.includes('EXPLICACION-SECRETA'),false);
  assert.equal(system.includes('Good morning')&&system.includes('¿Cómo saludas'),true);
 }finally{await stop(server)}
});

test('streaming NDJSON del tutor entrega deltas reales y evento done (contrato reutilizado)',async()=>{
 const {server,base}=await startApp({fetcher:async()=>new Response(new ReadableStream({start(c){c.enqueue(enc.encode(chunk('Primero ')));c.enqueue(enc.encode(chunk('segundo')));c.enqueue(enc.encode(chunk('','stop')+'data: [DONE]\n\n'));c.close()}}),{headers:{'content-type':'text/event-stream'}})});
 try{
  const response=await post(base,'/academy-api/tutor/chat-stream','student',{messages:[{role:'user',content:'hola'}]});
  const deltas=[];const result=await readKeloStream(response,t=>deltas.push(t));
  assert.deepEqual(deltas,['Primero ','segundo']);assert.equal(result.text,'Primero segundo');assert.equal(result.mode,'tutor-chat');
 }finally{await stop(server)}
});

test('cancelación del estudiante detiene el stream y el servidor sigue sano',async()=>{
 let unlock;const gate=new Promise(r=>unlock=r);
 const {server,base}=await startApp({fetcher:async()=>new Response(new ReadableStream({async start(c){c.enqueue(enc.encode(chunk('Uno ')));await gate;c.enqueue(enc.encode(chunk('dos')+chunk('','stop')+'data: [DONE]\n\n'));c.close()}}),{headers:{'content-type':'text/event-stream'}})});
 try{
  const controller=new AbortController();
  const response=await post(base,'/academy-api/tutor/chat-stream','student',{messages:[{role:'user',content:'hola'}]},controller.signal);
  assert.equal(response.status,200);
  const reader=response.body.getReader();
  const first=await reader.read();
  assert.equal(first.done,false);
  assert.match(new TextDecoder().decode(first.value),/Uno/);
  controller.abort();
  await assert.rejects(reader.read());
  unlock();
  const ok=await fetch(base+'/academy-api/tutor/status',{headers:{Authorization:'Bearer student'}});
  assert.equal(ok.status,200);
 }finally{unlock();await stop(server)}
});

test('cuota diaria propia del tutor: al agotarse responde la guía local y no llama al proveedor; otro estudiante no se ve afectado',async()=>{
 let calls=0;const {server,base}=await startApp({tutorEnv:{KELO_TUTOR_DAILY:'1'},fetcher:async()=>{calls++;return Response.json({choices:[{message:{content:'Respuesta IA'}}]})}});
 try{
  const first=await (await post(base,'/academy-api/tutor/chat','student',{messages:[{role:'user',content:'hola'}],context:lessonContext})).json();
  assert.equal(first.mode,'tutor-chat');assert.equal(calls,1);
  const second=await (await post(base,'/academy-api/tutor/chat','student',{messages:[{role:'user',content:'otra vez'}],context:lessonContext})).json();
  assert.equal(second.mode,'local-guide');assert.equal(second.reason,'quota');assert.match(second.text,/Guía local de KELO/);assert.equal(calls,1);
  const other=await (await post(base,'/academy-api/tutor/chat','student2',{messages:[{role:'user',content:'hola'}]})).json();
  assert.equal(other.mode,'tutor-chat');assert.equal(calls,2);
 }finally{await stop(server)}
});

test('sin proveedor configurado el tutor cae a la guía local gratuita con el contenido real de la lección',async()=>{
 const app=express();app.use(express.json());
 const {coach}=mountSalesCoach(app,{env:{},lookupUser,fetcher:async()=>{throw Error('no debe llamarse')}});
 mountAcademyTutor(app,{lookupUser,coach,env:{}});
 const server=app.listen(0,'127.0.0.1');await once(server,'listening');
 const base=`http://127.0.0.1:${server.address().port}`;
 try{
  const data=await (await post(base,'/academy-api/tutor/chat','student',{messages:[{role:'user',content:'Explícame'}],context:lessonContext})).json();
  assert.equal(data.mode,'local-guide');assert.equal(data.reason,'provider_unavailable');
  assert.match(data.text,/Saludar en el trabajo/);assert.match(data.text,/¿Cómo saludas por la mañana\?/);
 }finally{await stop(server)}
});

test('agente educativo: usa solo herramientas educativas y completa en pasos acotados',async()=>{
 const replies=[JSON.stringify({type:'tool',name:'student_progress',args:{}}),JSON.stringify({type:'tool',name:'recommend_activity',args:{}}),'{"type":"final","text":"Sigue así: repasa lo vencido hoy."}'];
 let calls=0;const {server,base}=await startApp({fetcher:async()=>Response.json({choices:[{message:{content:replies[calls++]}}]})});
 try{
  const data=await (await post(base,'/academy-api/tutor/chat','student',{messages:[{role:'user',content:'¿Qué me recomiendas?'}],agent:true,progress:{xp:30,level:1,mastered:[],due:['Saludar en el trabajo'],weak:[],phrases:[]}})).json();
  assert.equal(calls,3);assert.equal(data.agent.status,'complete');
  assert.deepEqual(data.agent.steps.map(s=>s.name),['student_progress','recommend_activity']);
  assert.match(data.text,/repasa lo vencido/);
 }finally{await stop(server)}
});

test('agente educativo: herramientas administrativas o creativas pedidas por el modelo quedan denegadas',async()=>{
 for(const name of ['poster','document','github','terminal','mcp']){
  const replies=[JSON.stringify({type:'tool',name,args:{}})];
  let calls=0;const {server,base}=await startApp({fetcher:async()=>Response.json({choices:[{message:{content:replies[calls++]}}]})});
  try{
   const data=await (await post(base,'/academy-api/tutor/chat','student',{messages:[{role:'user',content:'haz eso'}],agent:true})).json();
   assert.equal(data.agent.status,'blocked',name);assert.equal(data.agent.reason,'tool_not_allowed',name);
   assert.deepEqual(data.artifacts||[],[]);
  }finally{await stop(server)}
 }
});

test('evaluate_answer evalúa en el servidor y la explicación solo aparece tras el intento',async()=>{
 const replies=[JSON.stringify({type:'tool',name:'evaluate_answer',args:{answer:'Good morning'}}),'{"type":"final","text":"¡Correcto!"}'];
 let calls=0;const systems=[];
 const {server,base}=await startApp({fetcher:async(url,opts)=>{systems.push(JSON.parse(opts.body).messages[0].content);return Response.json({choices:[{message:{content:replies[calls++]}}]})}});
 try{
  const data=await (await post(base,'/academy-api/tutor/chat','student',{messages:[{role:'user',content:'Mi respuesta es Good morning'}],agent:true,context:lessonContext})).json();
  assert.equal(data.agent.status,'complete');assert.equal(data.agent.steps[0].status,'ok');
  assert.match(data.agent.steps[0].name,/evaluate_answer/);
  // Antes del intento (primera llamada) la explicación no viaja al modelo; solo puede
  // aparecer después, dentro del resultado de la herramienta ya ejecutada.
  assert.equal(systems[0].includes('EXPLICACION-SECRETA'),false);
 }finally{await stop(server)}
});

test('createEduTools no contiene ninguna herramienta fuera de la lista educativa',()=>{
 const {tools,allowed}=createEduTools({});
 assert.deepEqual([...allowed].sort(),['create_exercise','evaluate_answer','frequent_errors','lesson_context','mastered_words','recommend_activity','search_content','student_progress']);
 for(const banned of ['poster','document','github','terminal','shell','mcp','read_file','write_file'])assert.equal(Object.hasOwn(tools,banned),false,banned);
});

test('validateTutorRequest rechaza modos del motor general y conversaciones inválidas',()=>{
 assert.throws(()=>validateTutorRequest({messages:[{role:'system',content:'x'}]}),/Conversación inválida/);
 assert.throws(()=>validateTutorRequest({messages:[{role:'user',content:'hola'}],provider:'desconocido'}),/no autorizado/);
 const ok=validateTutorRequest({messages:[{role:'user',content:'hola'}],agentMode:true,toolMode:true,teamMode:'code'});
 assert.equal(ok.provider,'groq');assert.equal(ok.agent,false);
});
