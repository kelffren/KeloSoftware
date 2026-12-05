import test from 'node:test'
import assert from 'node:assert/strict'
import {matchesModelSearch} from '../site/core/opencode/search.js'
import {providerPause} from '../src/ai-gateway/provider-pause.mjs'
import {abort} from '../src/ai-gateway/vendor/opencode/abort.mjs'
import {createSalesCoach} from '../src/ai-gateway/sales-coach.mjs'
test('OpenCode search tolerates model punctuation, case, Unicode and spacing',()=>{
 for(const [query,value] of [['deep seek','DeepSeek'],['GPT 4.1','gpt-4-1'],['Qwen25','Qwen 2.5'],['模型','模型-2'],['','any']])
  assert.ok(matchesModelSearch(query,[value]))
 assert.equal(matchesModelSearch('other',['DeepSeek']),false)
})
test('disconnect abort is idempotent',()=>{
 const c=new AbortController()
 abort(c);abort(c);abort(undefined)
 assert.throws(()=>c.signal.throwIfAborted(),{name:'AbortError'})
})
test('provider advice is bounded, including HTTP dates and SDK headers',()=>{
 const pause=(headers,statusCode=503)=>providerPause({statusCode,responseHeaders:new Headers(headers)},0)
 assert.equal(pause({'retry-after':new Date(65000).toUTCString()}),65000)
 assert.equal(pause({'retry-after':'36000'}),900000)
 assert.equal(pause({'retry-after':'bad'},429),120000)
 assert.equal(pause({'retry-after':'200','retry-after-ms':'31000.1'}),31001)
 assert.equal(pause({'retry-after':'200'},401),30000)
})
for(const stream of [false,true])test('gateway honors 429 across UTC midnight without replay, stream='+stream,async()=>{
 let now=Date.parse('2026-12-05T23:59:50Z'),calls=0
 const env={KELO_AI_GROQ_KEY:'mock',KELO_AI_GROQ_MODEL:'mock-model',KELO_AI_GROQ_FREE_APPROVED:'1'}
 const coach=createSalesCoach({env,now:()=>now,fetcher:async url=>{
  if(String(url).endsWith('/models'))return Response.json({data:[{id:'mock-model'}]})
  calls++
  return Response.json({error:{message:'limited'}},{status:429,headers:{'retry-after':'300'}})
 }})
 const send=()=>coach.freeChat('u',{consent:true,messages:[{role:'user',content:'hola'}]},undefined,stream?()=>{}:undefined)
 await assert.rejects(send())
 now+=150000
 assert.equal(coach.status().find(p=>p.id==='groq').retryAfterMs,150000)
 await assert.rejects(send(),{status:429})
 assert.equal(calls,1)
 now+=150000
 assert.equal((await coach.liveStatus()).find(p=>p.id==='groq').cooldown,false)
})
