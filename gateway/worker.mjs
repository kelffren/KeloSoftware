export default {async fetch(request,env){
 const url=new URL(request.url);
 const origins=[env.PRIMARY_ORIGIN,env.SECONDARY_ORIGIN].filter(Boolean);
 if(!origins.length)return new Response('No origin configured',{status:503});
 const safe=['GET','HEAD'].includes(request.method)&&url.pathname!='/webhook';
 for(const origin of safe?origins:origins.slice(0,1)){
  try{
   const target=new URL(url.pathname+url.search,origin);
   const response=await fetch(new Request(target,request),{redirect:'manual',signal:AbortSignal.timeout(20000)});
   if(!safe||response.status<500)return response;
  }catch{if(!safe)break;}
 }
 return new Response('Origin unavailable; write not retried',{status:503});
}};