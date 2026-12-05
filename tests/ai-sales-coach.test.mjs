import test from 'node:test';
import assert from 'node:assert/strict';
import {createSalesCoach,providerConfig,localGuide} from '../src/ai-gateway/sales-coach.mjs';
const env={KELO_AI_HORDE_DEMO:'0',KELO_AI_GROQ_KEY:'test',KELO_AI_GROQ_MODEL:'test-model',KELO_AI_GROQ_FREE_APPROVED:'1'};
test('eight providers, explicit zero-cost opt-in',()=>{assert.equal(providerConfig({KELO_AI_HORDE_DEMO:'0'}).length,8);assert.equal(providerConfig({KELO_AI_HORDE_DEMO:'0',KELO_AI_GROQ_KEY:'x'}).some(p=>p.ready),false)});
test('actual API adapter uses synthetic server prompt, never user text',async()=>{let body;const c=createSalesCoach({env,fetcher:async(url,opts)=>{assert.equal(url,'https://api.groq.com/openai/v1/chat/completions');body=JSON.parse(opts.body);return Response.json({choices:[{message:{content:'Prueba'}}],usage:{prompt_tokens:5,completion_tokens:2}})}});const r=await c.chat('u',{preset:'price',text:'PRIVATE',provider:'groq'});assert.equal(r.provider,'groq');assert.equal(r.text,'Prueba');assert.ok(!JSON.stringify(body).includes('PRIVATE'));assert.equal(r.usage.output,2);await assert.rejects(c.chat('u',{text:'PRIVATE'}),/ficticios/)});
test('fallback labeled honestly and cap enforced',async()=>{let calls=0;const c=createSalesCoach({env,fetcher:async()=>{calls++;return new Response('',{status:429})}});for(let i=0;i<10;i++){const r=await c.chat('u',{preset:'price'});assert.equal(r.mode,'rules')}assert.equal(calls,1);await assert.rejects(c.chat('u',{preset:'price'}),/Límite/);assert.match(localGuide('cita'),/Confirma/)});
test('anonymous Horde discovers a live model and sends bounded demo',async()=>{let calls=0;const c=createSalesCoach({env:{},fetcher:async(url,opts)=>{calls++;assert.equal(opts.headers.Authorization,'Bearer 0000000000');if(url.endsWith('/models'))return Response.json({data:[{id:'test-instruct',top_provider:{max_completion_tokens:64}}]});assert.equal(JSON.parse(opts.body).max_tokens,64);return Response.json({choices:[{message:{content:'Ejercicio'}}]})}});const r=await c.chat('u',{preset:'practice',provider:'horde'});assert.equal(r.provider,'horde');assert.equal(calls,2)});

test('provider diagnostics expose status only, not secrets',async()=>{for(const status of [400,401,403,404,429,500]){const c=createSalesCoach({env,fetcher:async()=>new Response('SECRET',{status})});const r=await c.chat('u',{preset:'price',provider:'groq'});assert.deepEqual(r.diagnostics,[{provider:'groq',code:status}]);assert.ok(!JSON.stringify(r).includes('SECRET'));const again=await c.chat('u',{preset:'price',provider:'groq'});assert.equal(again.diagnostics[0].code,'cooldown')}});

test('free chat requires consent, preserves bounded context, and uses Groq',async()=>{let body;const c=createSalesCoach({env,fetcher:async(u,o)=>{body=JSON.parse(o.body);return Response.json({choices:[{message:{content:'Hola'}}]})}});const messages=[{role:'user',content:'Hola'},{role:'assistant',content:'Hola'},{role:'user',content:'Recuerdas?'}];await assert.rejects(c.freeChat('u',{messages}),/Autoriza/);await assert.rejects(c.freeChat('u',{consent:true,messages:[{role:'system',content:'x'}]}),/inválida/);const d=await c.freeChat('u',{messages,consent:true});assert.equal(d.mode,'cloud-chat');assert.equal(d.provider,'groq');assert.deepEqual(body.messages.slice(1),messages)});

test('free chat recovers unavailable Groq model using live catalog',async()=>{const calls=[];const c=createSalesCoach({env,fetcher:async(url,o)=>{calls.push(url);if(url.endsWith('/models'))return Response.json({data:[{id:'llama-3.1-8b-instant',active:true}]});if(JSON.parse(o.body).model==='test-model')return new Response('',{status:404});return Response.json({choices:[{message:{content:'Hola'}}]})}});const r=await c.freeChat('u',{consent:true,messages:[{role:'user',content:'hola'}]});assert.equal(r.model,'llama-3.1-8b-instant');assert.equal(calls.length,3)});

test('free chat recovers using GPT OSS 20B when Llama is absent',async()=>{let models=[];const c=createSalesCoach({env,fetcher:async(url,o)=>{if(url.endsWith('/models'))return Response.json({data:[{id:'openai/gpt-oss-20b',active:true}]});const model=JSON.parse(o.body).model;models.push(model);if(model==='test-model')return new Response('',{status:404});return Response.json({choices:[{message:{content:'Hola'}}]})}});const r=await c.freeChat('u',{consent:true,messages:[{role:'user',content:'hola'}]});assert.equal(r.model,'openai/gpt-oss-20b');assert.deepEqual(models,['test-model','openai/gpt-oss-20b'])});

test('model directory discloses metadata and live Groq IDs, never keys or unapproved models',async()=>{
 const c=createSalesCoach({env,fetcher:async(url,o)=>{
  if(url==='https://models.dev/api.json'){assert.equal(o.headers,undefined);return Response.json({groq:{models:{'openai/gpt-oss-20b':{name:'GPT OSS',limit:{context:131072,output:8192},tool_call:true,reasoning:true,cost:{input:0.1,output:0.3}}}},other:{models:{m:{}}}})}
  assert.equal(o.headers.Authorization,'Bearer test');return Response.json({data:[{id:'openai/gpt-oss-20b'},{id:'paid-unknown'},{id:'test-model',active:false}]});
 }});
 const d=await c.models();assert.equal(d.catalog.models,2);const g=d.providers.find(p=>p.id==='groq');assert.deepEqual(g.models,[{id:'openai/gpt-oss-20b',name:'GPT OSS',context:131072,capabilities:{tool_call:true,reasoning:true},catalogPrice:{input:0.1,output:0.3,unit:'USD/1M tokens'},output:8192}]);assert.equal(g.catalogVerified,true);assert.equal(d.providers.some(p=>p.id==='horde'),false);assert.equal(JSON.stringify(d).includes('Bearer'),false);
});
test('explicit provider routes only to an approved configured model, never Horde',async()=>{
 const e={...env,KELO_AI_GEMINI_KEY:'gem',KELO_AI_GEMINI_MODEL:'gem-model',KELO_AI_GEMINI_FREE_APPROVED:'1'};
 const calls=[];const c=createSalesCoach({env:e,fetcher:async(url,o)=>{calls.push(url);assert.equal(JSON.parse(o.body).model,'gem-model');return Response.json({choices:[{message:{content:'Hola'}}]})}});
 const messages=[{role:'user',content:'hola'}];
 await assert.rejects(c.freeChat('u',{messages,consent:true,provider:'horde'}),/inválido/);
 await assert.rejects(c.freeChat('u',{messages,consent:true,provider:'gemini',model:'unapproved'}),/autorizado/);
 await assert.rejects(c.freeChat('u',{messages,provider:'gemini'}),/Google Gemini/);
 assert.equal((await c.freeChat('u',{messages,consent:true,provider:'gemini'})).provider,'gemini');
 assert.deepEqual(calls,['https://generativelanguage.googleapis.com/v1beta/openai/chat/completions']);
});
test('explicit Groq model must be in allowlist and live catalog; does not silently fall back',async()=>{
 let calls=0;const c=createSalesCoach({env,fetcher:async(url,o)=>{calls++;if(url.endsWith('/models'))return Response.json({data:[{id:'openai/gpt-oss-20b'}]});return new Response('',{status:404})}});
 const messages=[{role:'user',content:'hola'}];
 await assert.rejects(c.freeChat('u',{messages,consent:true,model:'arbitrary'}),/autorizado/);assert.equal(calls,0);
 await assert.rejects(c.freeChat('u',{messages,consent:true,model:'openai/gpt-oss-20b'}),/modelo no disponible/);assert.equal(calls,2);
});
test('catalog outage leaves configured Groq available',async()=>{const c=createSalesCoach({env,fetcher:async()=>{throw Error('network')}});const d=await c.models();assert.equal(d.catalog.available,false);assert.equal(d.providers.find(p=>p.id==='groq').models[0].id,'test-model')});
