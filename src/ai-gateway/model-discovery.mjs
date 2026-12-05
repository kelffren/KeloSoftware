// Public metadata is not authorization or a guarantee of free inference.
const CATALOG='https://models.dev/api.json';
export function createModelDiscovery({fetcher=fetch,now=Date.now}={}){
 let cache=null,expires=0,pending;
 async function catalog(){
  if(cache&&now()<expires)return cache;
  if(!pending)pending=(async()=>{
   const r=await fetcher(CATALOG,{redirect:'error',signal:AbortSignal.timeout(8000)});
   if(!r.ok)throw Error('Catalog unavailable');
   const data=await r.json();
   if(!data||typeof data!=='object'||Array.isArray(data))throw Error('Invalid catalog');
   cache=data;expires=now()+3600000;return data;
  })().finally(()=>{pending=null});
  return pending;
 }
 async function groq(key){
  if(!key)throw Error('Missing credential');
  const r=await fetcher('https://api.groq.com/openai/v1/models',{headers:{Authorization:'Bearer '+key},redirect:'error',signal:AbortSignal.timeout(8000)});
  if(!r.ok)throw Object.assign(Error('Groq catalog unavailable'),{status:r.status});
  const live=await r.json();
  const metadata=await catalog().catch(()=>({}));
  return (live.data||[]).filter(m=>m.active!==false&&typeof m.id==='string').map(m=>{
   const info=metadata.groq?.models?.[m.id];
   return {id:m.id,provider:'groq',context:info?.limit?.context??null,tools:info?.tool_call===true,cost:info?.cost??null,freeVerified:false};
  });
 }
 return {catalog,groq};
}
