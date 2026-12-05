import {videoId} from './engine.mjs';
const API='https://www.googleapis.com/youtube/v3/';
export async function collectYouTube({video,key,max=500,includeReplies=true,signal,fetcher=fetch}){
 const id=videoId(video);if(!id||!key.trim())throw Error('Introduce un vídeo válido y una clave propia.');
 max=Math.max(1,Math.min(1000,Math.trunc(Number(max)||500)));
 const records=[];let requests=0,partial=false;const seen=new Set();
 async function get(endpoint,params){
  if(requests>=40){partial=true;return null;}
  const url=new URL(endpoint,API);for(const [k,v] of Object.entries({...params,key}))if(v)url.searchParams.set(k,v);
  ++requests;
  let response;
  try{response=await fetcher(url,{signal,referrerPolicy:'no-referrer'});}catch(e){throw Error(signal?.aborted?'Cancelado.':'No se pudo conectar a YouTube.');}
  if(!response.ok){throw Error('YouTube rechazó la solicitud (HTTP '+response.status+'). Revisa permisos, cuota o comentarios deshabilitados.');}
  return response.json();
 }
 function add(c){
  if(!c?.id||seen.has(c.id)||records.length>=max)return;
  seen.add(c.id);const text=c.snippet?.textOriginal||c.snippet?.textDisplay;if(text)records.push({text,url:'https://www.youtube.com/watch?v='+id+'&lc='+encodeURIComponent(c.id),platform:'youtube'});
 }
 let pageToken;
 try{
 do{
  const page=await get('commentThreads',{part:'snippet,replies',videoId:id,maxResults:'100',textFormat:'plainText',pageToken});
  if(!page)break;
  for(const row of page.items||[]){
   const parent=row.snippet?.topLevelComment;add(parent);
   if(includeReplies&&row.snippet?.totalReplyCount>0&&parent?.id){
    let token;
    do{
      if(records.length>=max){partial=true;break;}
      const replies=await get('comments',{part:'snippet',parentId:parent.id,maxResults:'100',textFormat:'plainText',pageToken:token});
      if(!replies)break;
      for(const c of replies.items||[])add(c);
      token=replies.nextPageToken;
    }while(token);
   }
   if(records.length>=max){partial=true;break;}
  }
  pageToken=page.nextPageToken;
 }while(pageToken&&records.length<max&&!partial);
 }catch(e){if(!records.length)throw e;return {records,requests,partial:true,warning:e.message};}
 return {records,requests,partial:partial||!!pageToken};
}
