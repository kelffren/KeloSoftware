// Local-first, zero-extra-API-cost gateway. No tools or shell execution.
const CATALOG='https://openrouter.ai/api/v1/models';
const CHAT='https://openrouter.ai/api/v1/chat/completions';
const LOCAL='http://127.0.0.1:11434/api/chat';
const zero=v=>(typeof v==='number'||(typeof v==='string'&&v.trim()!==''))&&Number(v)===0;
export function freeModels(catalog){
  if(!Array.isArray(catalog?.data))return [];
  return catalog.data.filter(m=>typeof m?.id==='string'&&m.id.endsWith(':free')&&m.pricing&&zero(m.pricing.prompt)&&zero(m.pricing.completion)&&Object.values(m.pricing).every(zero)&&Number(m.context_length)>=4096)
    .map(m=>({id:m.id,context:Number(m.context_length),tools:m.supported_parameters?.includes('tools')===true}))
    .sort((a,b)=>a.id.localeCompare(b.id));
}
export function createGateway({env=process.env,fetcher=globalThis.fetch,now=Date.now}={}){
  const local=(env.KELO_OLLAMA_MODEL||'').trim();
  const key=(env.KELO_OPENROUTER_KEY||'').trim();
  const approved=(env.KELO_FREE_MODELS||'').split(',').map(s=>s.trim()).filter(Boolean);
  const cooldown=new Map();
  async function request(url,body,headers={}){
    const res=await fetcher(url,{method:body?'POST':'GET',headers:{...headers,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),redirect:'error',signal:AbortSignal.timeout(45000)});
    if(!res.ok){const err=new Error('Provider HTTP '+res.status);err.status=res.status;throw err;}
    return res.json();
  }
  async function discover(){
    const models=freeModels(await request(CATALOG));
    return models.map(m=>({...m,approved:approved.includes(m.id),available:(cooldown.get(m.id)||0)<=now()}));
  }
  async function complete({prompt,sensitivity='private',preferLocal=true,maxTokens=512}={}){
    if(typeof prompt!=='string'||!prompt.trim()||prompt.length>16000||!['private','public'].includes(sensitivity)||typeof preferLocal!=='boolean'||!Number.isInteger(maxTokens)||maxTokens<1||maxTokens>1024)throw new Error('Invalid request');
    const attempts=[];
    const messages=[{role:'user',content:prompt}];
    const runLocal=async()=>{
      if(!local)return null;
      try{
        const j=await request(LOCAL,{model:local,messages,stream:false,options:{num_predict:maxTokens}});
        if(typeof j.message?.content!=='string'||!j.message.content.trim())throw new Error('Empty response');
        return {status:'ok',provider:'ollama',model:local,text:j.message.content,attempts};
      }catch{attempts.push({provider:'ollama',status:'unavailable'});return null;}
    };
    if(preferLocal||sensitivity==='private'){const v=await runLocal();if(v)return v;}
    // Private is the default. No customer data or source code sent externally by default.
    if(sensitivity==='public'&&key&&approved.length){
      let models=[];
      try{models=await discover();}catch{attempts.push({provider:'openrouter',status:'catalog_unavailable'});}
      const eligible=new Map(models.filter(m=>m.approved&&m.available).map(m=>[m.id,m]));
      // Operator-defined priority. Catalog prices are rechecked for each call.
      for(const id of [...new Set(approved)].filter(id=>eligible.has(id)).slice(0,3)){
        try{
          const j=await request(CHAT,{model:id,messages,max_tokens:maxTokens,stream:false,provider:{allow_fallbacks:false,data_collection:'deny'}},{Authorization:'Bearer '+key});
          const text=j.choices?.[0]?.message?.content;
          if(typeof text!=='string'||!text.trim())throw new Error('Empty response');
          if(j.model!==id|| (j.usage?.cost!==undefined&&!zero(j.usage.cost))){
            return {status:'blocked',reason:'unexpected_model_or_cost',attempts};
          }
          return {status:'ok',provider:'openrouter',model:id,text,attempts};
        }catch(e){
          attempts.push({provider:'openrouter',model:id,status:e.status===429?'rate_limited':'unavailable'});
          if(e.status===429)cooldown.set(id,now()+60000);
          if(e.status===401||e.status===403||e.status===402)break;
        }
      }
    }
    if(!preferLocal&&sensitivity==='public'){const v=await runLocal();if(v)return v;}
    return {status:'pending',reason:'no_eligible_model',attempts};
  }
  return {discover,complete};
}
