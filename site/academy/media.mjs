// Adapted from Headless LMS video-tracking.ts and Euron Open LMS domain/progress.ts.
// MIT notices in LICENSE-HEADLESS.txt and LICENSE-EURON.txt.
// Track unique viewed intervals, not the scrubber or repeated viewing of the same segment.
const finite=n=>typeof n==='number'&&Number.isFinite(n);
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
export const emptyMedia=()=>({position:0,ranges:[],duration:0});
export function mergeRanges(ranges,duration){
 if(!finite(duration)||duration<=0||!Array.isArray(ranges))return [];
 const sorted=ranges.filter(r=>Array.isArray(r)&&r.length===2&&r.every(finite)&&r[1]>r[0]).map(([a,b])=>[clamp(a,0,duration),clamp(b,0,duration)]).filter(([a,b])=>b>a).sort((a,b)=>a[0]-b[0]);
 const result=[];for(const [a,b] of sorted){const last=result.at(-1);if(last&&a<=last[1]+0.01)last[1]=Math.max(last[1],b);else result.push([a,b])}return result;
}
export function applyMediaTick(state,{position,duration,previous,elapsed,rate=1,continuous=false}){
 if(![position,duration,previous,elapsed,rate].every(finite)||duration<=0||elapsed<0||rate<=0||rate>4)throw Error('Lectura multimedia inválida');
 const pos=clamp(position,0,duration),prev=clamp(previous,0,duration),delta=pos-prev;
 const ranges=mergeRanges(state.ranges||[],duration);
 // Cap forward progress to plausible wall-clock playback; reject discontinuities.
 if(continuous&&delta>0&&delta<=Math.min(3,elapsed*rate+0.35))ranges.push([prev,pos]);
 return {position:pos,duration,ranges:mergeRanges(ranges,duration)};
}
export function mediaProgress(state){
 const ranges=mergeRanges(state.ranges||[],state.duration),watched=ranges.reduce((s,[a,b])=>s+b-a,0);
 return {watched,percent:state.duration>0?clamp(Math.floor(100*watched/state.duration),0,100):0};
}
export function mediaType(file){
 const type=file?.type||'',name=file?.name||'';
 if(!Number.isFinite(file?.size)||file.size<=0||file.size>100*1024*1024)throw Error('El archivo debe pesar entre 1 byte y 100 MB.');
 if(/^video\/(mp4|webm|ogg|quicktime)$/.test(type)||(!type&&/\.(mp4|webm|ogv|mov)$/i.test(name)))return 'video';
 if(/^audio\/(mpeg|mp4|wav|x-wav|ogg|webm|aac|flac|x-m4a)$/.test(type)||(!type&&/\.(mp3|wav|ogg|m4a|aac|flac)$/i.test(name)))return 'audio';
 throw Error('Formato no admitido: selecciona un vídeo o audio compatible.');
}
export async function mediaIdentity(file){mediaType(file);const bytes=await file.arrayBuffer();const digest=await crypto.subtle.digest('SHA-256',bytes);return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')}
export function createMediaStore(storage){
 const key='kelo-academy-media-v1';let rows={};try{const raw=JSON.parse(storage.getItem(key)||'{}');if(raw&&typeof raw==='object'&&!Array.isArray(raw))rows=raw}catch{}
 return {get(id){if(!/^[a-f0-9]{64}$/.test(id))return emptyMedia();const r=rows[id];return r&&finite(r.duration)&&finite(r.position)&&Array.isArray(r.ranges)?{position:clamp(r.position,0,Math.max(0,r.duration)),duration:r.duration,ranges:mergeRanges(r.ranges,r.duration)}:emptyMedia()},save(id,state){if(!/^[a-f0-9]{64}$/.test(id))throw Error('Identidad inválida');const now=Date.now();rows[id]={...state,updatedAt:now};rows=Object.fromEntries(Object.entries(rows).sort((a,b)=>(b[1]?.updatedAt||0)-(a[1]?.updatedAt||0)).slice(0,50));try{storage.setItem(key,JSON.stringify(rows));return true}catch{return false}}};
}
