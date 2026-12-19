const root=new URL(self.registration.scope),objects='kelo-os-objects-v1',maxBytes=50000000,generation='2026-12-18-wordrush-sesion-1';let staging=false;
const key=s=>new URL('__kelo_object__/'+s,root).href,meta=s=>new URL('__kelo_meta__/'+s,root).href;
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
const read=async(c,k)=>{const r=await c.match(meta(k));return r?await r.json():null};
const write=(c,k,v)=>c.put(meta(k),new Response(JSON.stringify(v)));
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil((async()=>{const c=await caches.open(objects);
if(await read(c,'generation')!==generation){await write(c,'ready',null);await write(c,'previous',null);await write(c,'ready-built-at',null);await write(c,'last-stage-check',null);
if(c.keys)for(const req of await c.keys()){const url=new URL(req.url||req,root);if(url.pathname.includes('__kelo_meta__/client-'))await c.delete(req)}
await write(c,'generation',generation)}
await self.clients.claim()})()));
function lanes(){const n=self.navigator.connection;if(n?.saveData||['slow-2g','2g'].includes(n?.effectiveType)||n?.rtt>200)return 1;return n?.effectiveType==='4g'&&n?.downlink>=5?4: n?.effectiveType==='3g'?1:2}
async function complete(c,manifest){return !!manifest&&await Promise.all(manifest.files.map(f=>c.match(key(f.sha)))).then(a=>a.every(Boolean))}
async function evict(c){
  const keep=new Set();let bytes=0;const ready=await read(c,'ready');let previous=await read(c,'previous');
  const readyMan=ready&&await read(c,'build-'+ready);const prevMan=previous&&await read(c,'build-'+previous);
  for(const f of readyMan?.files||[]){keep.add(f.sha);bytes+=f.bytes||0}
  let prevBytes=0;for(const f of prevMan?.files||[])prevBytes+=f.bytes||0;
  if(previous&&bytes+prevBytes>maxBytes){await write(c,'previous',null);previous=null}else for(const f of prevMan?.files||[])keep.add(f.sha);
  // Preserve assets of every live client, even if older than the rollback release.
  for(const client of await self.clients.matchAll({type:'window',includeUncontrolled:true})){
    const build=await read(c,'client-'+client.id);
    const manifest=build&&await read(c,'build-'+build);
    for(const f of manifest?.files||[])keep.add(f.sha);
  }
  if(!c.keys)return;for(const req of await c.keys()){const url=new URL(req.url||req,root);const marker='__kelo_object__/';const i=url.pathname.indexOf(marker);if(i<0)continue;const sha=decodeURIComponent(url.pathname.slice(i+marker.length));if(!keep.has(sha))await c.delete(req)}
}
async function differential(c, file, previous, signal) {
  if (!file.chunks || !previous?.chunks || !/\.(css|m?js)$/.test(file.path)) return null;
  const valid = f => Array.isArray(f.chunks) && f.chunks.length <= 4096 &&
    f.chunks.every(p => /^[a-f0-9]{64}$/.test(p.hash) && Number.isInteger(p.bytes) && p.bytes > 0 && p.bytes <= 8192) &&
    f.chunks.reduce((sum,p) => sum + p.bytes,0) === f.bytes;
  if (!valid(file) || !valid(previous)) return null;
  const offsets = new Map();
  let offset = 0;
  for (const p of previous.chunks) { offsets.set(p.hash,offset); offset += p.bytes; }
  const missing = file.chunks.filter(p => !offsets.has(p.hash));
  const transferred = missing.reduce((sum,p) => sum+p.bytes,0);
  if (transferred > file.bytes/2 || missing.length > 6) return null;
  if (file.gzipBytes && transferred + missing.length*256 >= file.gzipBytes) return null;
  const prior = await c.match(key(previous.sha));
  if (!prior) return null;
  const old = new Uint8Array(await prior.arrayBuffer()), data = new Uint8Array(file.bytes);
  offset = 0;
  for (const p of file.chunks) {
    let bytes;
    if (offsets.has(p.hash)) bytes = old.subarray(offsets.get(p.hash),offsets.get(p.hash)+p.bytes);
    else {
      const r = await fetch(new URL('ddd/'+p.hash+'.bin',root),{signal,priority:'low'});
      if (!r.ok) return null;
      bytes = new Uint8Array(await r.arrayBuffer());
    }
    if (bytes.length !== p.bytes) return null;
    data.set(bytes,offset); offset += p.bytes;
  }
  if (hex(await crypto.subtle.digest('SHA-256',data)) !== file.sha) return null;
  return {response:new Response(data,{headers:{'Content-Type':file.path.endsWith('.css')?'text/css':'text/javascript'}}),transferred};
}

async function rollback(c,failed,reason){
  const previous=await read(c,'previous');const old=previous&&await read(c,'build-'+previous);
  const restored=await complete(c,old)?previous:null;await write(c,'ready',restored);
  await write(c,'recovery',{failed,restored,at:Date.now(),reason});return restored;
}
async function stage(source){if(staging)return;staging=true;const c=await caches.open(objects);await write(c,'last-stage-check',Date.now());try{const r=await fetch(new URL('update-manifest.json',root),{cache:'no-store',priority:'low',signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('manifest');const m=await r.json();if(!/^[a-f0-9]{40}$/.test(m.commit)||!Array.isArray(m.files)||m.files.length>2000)throw Error('manifest invalid');if(new Set(await read(c,'quarantine')||[]).has(m.commit))throw Error('quarantined');
const readyNow=await read(c,'ready'),previousNow=await read(c,'previous'),readyBuiltAt=await read(c,'ready-built-at');
if(readyNow&&m.commit!==readyNow&&(m.commit===previousNow||(Number.isFinite(m.builtAt)&&Number.isFinite(readyBuiltAt)&&m.builtAt<readyBuiltAt)))throw Error('downgrade');const seen=new Set();for(const f of m.files){if(!/^[a-f0-9]{64}$/.test(f.sha)||!/^[-a-zA-Z0-9_./]+$/.test(f.path)||f.path.includes('..')||f.path.startsWith('/')||seen.has(f.path)||!Number.isSafeInteger(f.bytes)||f.bytes<0)throw Error('invalid entry');seen.add(f.path)}
if(!seen.has('index.html')||!seen.has('pwa-update.js'))throw Error('missing boot');
let bytes=0,hits=0;const start=Date.now(),queue=[];for(const f of m.files){if(await c.match(key(f.sha)))hits++;else if(!queue.some(x=>x.sha===f.sha))queue.push(f)}
const total=queue.length;let done=0;const progress=async()=>{for(const client of await self.clients.matchAll({type:'window'}))client.postMessage({type:'KELO_PROGRESS',commit:m.commit,done,total})};await progress();
const lastBuild=await read(c,'ready');const old=lastBuild&&await read(c,'build-'+lastBuild);
while(queue.length){const n=lanes();if(!n)return;const batch=queue.splice(0,n);const results=await Promise.allSettled(batch.map(async f=>{const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),25000);try{const delta=await differential(c,f,old?.files?.find(v=>v.path===f.path),controller.signal).catch(()=>null);if(delta){await c.put(key(f.sha),delta.response);bytes+=delta.transferred;done++;await progress();return}const res=await fetch(new URL(f.path,root),{cache:'no-store',priority:'low',signal:controller.signal});if(!res.ok)throw Error('fetch');const b=await res.clone().arrayBuffer();if(b.byteLength!==f.bytes||hex(await crypto.subtle.digest('SHA-256',b))!==f.sha)throw Error('integrity');await c.put(key(f.sha),new Response(b,{headers:{'Content-Type':res.headers.get('Content-Type')||'application/octet-stream'}}));bytes+=b.byteLength;done++;await progress()}finally{clearTimeout(timer)}}));if(results.some(x=>x.status==='rejected'))throw Error('batch failed')}
await write(c,'build-'+m.commit,m);const previous=await read(c,'ready');if(previous&&previous!==m.commit)await write(c,'previous',previous);await write(c,'ready',m.commit);await write(c,'ready-built-at',Number.isFinite(m.builtAt)?m.builtAt:null);await evict(c);await write(c,'metrics',{commit:m.commit,bytes,hits,ms:Date.now()-start});for(const client of await self.clients.matchAll({type:'window'}))client.postMessage({type:'KELO_READY',commit:m.commit,bytes,hits,ms:Date.now()-start});
}catch(err){source?.postMessage({type:'KELO_RETRY',reason:String(err.message)})}finally{staging=false}}
async function maybeStage(){const c=await caches.open(objects);const last=await read(c,'last-stage-check');if(await read(c,'ready')&&Number.isFinite(last)&&Date.now()-last<60000)return;await stage(null)}
self.addEventListener('message',e=>{const d=e.data||{};
if(d.type==='KELO_BIND'&&e.source?.id){e.waitUntil((async()=>{const c=await caches.open(objects);if(/^[a-f0-9]{40}$/.test(d.build))await write(c,'client-'+e.source.id,d.build)})());return}
if(d.type==='KELO_BOOT_FAIL'&&/^[a-f0-9]{40}$/.test(d.build)){e.waitUntil((async()=>{const c=await caches.open(objects);const banned=new Set(await read(c,'quarantine')||[]);banned.add(d.build);await write(c,'quarantine',[...banned].slice(-8));if(await read(c,'ready')===d.build)await rollback(c,d.build,'boot');e.source?.postMessage({type:'KELO_QUARANTINE',build:d.build})})());return}
if(d.type!=='KELO_STAGE')return;e.waitUntil(stage(e.source));});
const publicCatalogs=new Set(['academy/imported.json','academy/biblioteca/muestra.json','kelobiblioteca/catalog.json','academy/products/english/product.json']);
// Safari rechaza una navegación si la respuesta del service worker trae redirecciones
// (p. ej. una respuesta cacheada durante la migración de dominio). Servir siempre una
// respuesta limpia en navegaciones y no guardar nunca la respuesta cruda de red.
const clean=async r=>{const h={};r.headers.forEach((v,k)=>{if(k!=='content-encoding'&&k!=='content-length')h[k]=v});return new Response(await r.arrayBuffer(),{status:200,headers:h})};
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==root.origin||!u.pathname.startsWith(root.pathname))return;let p=u.pathname.slice(root.pathname.length);if(!p||p.endsWith('/'))p+='index.html';if(!/\.(html|m?js|css|svg|png|webmanifest)$/.test(p)&&!publicCatalogs.has(p)||p==='sw.js')return;if(e.request.mode==='navigate'&&e.waitUntil)e.waitUntil(maybeStage().catch(()=>{}));e.respondWith((async()=>{const c=await caches.open(objects);const nav=e.request.mode==='navigate';const id=nav?e.resultingClientId:e.clientId;let build=nav?await read(c,'ready'):id?await read(c,'client-'+id):null;if(nav&&build){const candidate=await read(c,'build-'+build);if(!await complete(c,candidate))build=await rollback(c,build,'missing')}if(build){const m=await read(c,'build-'+build);if(m){const f=m.files.find(x=>x.path===p);if(!f){if(!nav)return Response.error()}else{const hit=await c.match(key(f.sha));if(hit){if(nav&&id)await write(c,'client-'+id,build);return nav||hit.redirected?clean(hit):hit}if(!nav)return Response.error()}}}const res=await fetch(e.request,{cache:'no-cache'});return nav&&res.redirected?Response.redirect(res.url,302):res;})());});


// Standard Web Push: only generic text is visible on a locked phone.
self.addEventListener('push', event => {
  let payload={};try{payload=event.data?.json()||{}}catch{}
  const confirmation=payload.kind==='follow_up', test=payload.kind==='test';
  event.waitUntil(self.registration.showNotification(test?'KELO · Avisos activos':confirmation?'Confirmar reserva':'Venta programada',{
    body:test?'Este es un aviso real de prueba de KELO.':confirmation?'Abre KELO para confirmar con tu cliente.':'Abre KELO y consulta la entrega de hoy.',
    tag:typeof payload.tag==='string'?payload.tag:'kelo-reminder',
    icon:new URL('icons/kelo.svg',root).href
  }));
});
self.addEventListener('notificationclick',event=>{
  event.notification.close();
  event.waitUntil((async()=>{
    const target=new URL('./#agenda-recordatorios',root).href;
    const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const current=windows.find(client=>client.url.startsWith(root.href));
    if(current){await current.navigate(target);return current.focus()}
    return self.clients.openWindow(target);
  })());
});
