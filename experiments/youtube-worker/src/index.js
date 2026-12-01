import { Innertube } from 'youtubei.js/web';
export default {async fetch(request,env){
 const origin=request.headers.get('Origin');
 const allowed=(env.ALLOWED_ORIGINS||'').split(',').map(s=>s.trim());
 const headers={'Content-Type':'application/json','Vary':'Origin','Cache-Control':'no-store'};
 if(origin && allowed.includes(origin)) headers['Access-Control-Allow-Origin']=origin;
 const reply=(body,status=200)=>new Response(JSON.stringify(body),{status,headers});
 if(!origin||!allowed.includes(origin))return reply({error:'Origin not allowed'},403);
 if(request.method!=='GET')return reply({error:'Method not allowed'},405);
 const url=new URL(request.url),q=(url.searchParams.get('q')||'').trim();
 if(url.pathname!=='/search'||!q||q.length>120)return reply({error:'Invalid search'},400);
 try{
 const yt=await Innertube.create({lang:'es',location:'US',retrieve_player:false,generate_session_locally:true});
 const result=await yt.search(q,{type:'video'});
 const videos=(result.videos||[]).filter(v=>/^[\w-]{11}$/.test(v.id)).slice(0,20).map(v=>({id:v.id,title:String(v.title),channel:String(v.author?.name||'')}));
 return reply({videos});
 }catch{return reply({error:'Search provider unavailable'},502);}
}};