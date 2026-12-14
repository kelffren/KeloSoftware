import {randomBytes,randomInt,createHash,timingSafeEqual} from 'node:crypto';
import {iceServersFor} from './src/rooms/meet-ice.mjs';
// KELO Global Rooms (2026-12-14): código corto público de 6 caracteres sobre ESTAS mismas salas y el mismo protocolo mesh.
export const SHORT_ALPHABET='ABCDEFGHJKMNPQRSTUVWXYZ23456789';// sin I L O 0 1
export const normalizeShort=x=>{const c=String(x??'').toUpperCase().replace(/[\s\-_.]/g,'');return /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/.test(c)?c:null};
export function mountMeet(app,adminKey,{env=process.env}={}){
 const rooms=new Map(), ttl=3600000;
 const token=()=>randomBytes(32).toString('hex');
 const hash=x=>createHash('sha256').update(x).digest();
 const equal=(a,b)=>typeof a==='string'&&timingSafeEqual(hash(a),hash(b));
 const sweep=()=>{for(const [id,r] of rooms)if(r.expires<Date.now())rooms.delete(id)};
 app.post('/meet-api/create',(q,s)=>{
  if(!equal(q.get('authorization'),'Bearer '+adminKey))return s.sendStatus(401);
  sweep();if(rooms.size>=100)return s.sendStatus(429);
  const id=token(),host=token(),guest=token(),code=randomBytes(16).toString('base64url');
  rooms.set(id,{host,guest,code,expires:Date.now()+ttl,queues:{host:[],guest:[]},seq:0});
  s.set('Cache-Control','no-store').json({id,host,guest,guestPath:'/m/'+code});
 });
 app.get('/m/:code',(q,s)=>{s.set('Cache-Control','no-store');s.set('Referrer-Policy','no-referrer');s.set('X-Robots-Tag','noindex, nofollow');sweep();if(!/^[A-Za-z0-9_-]{22}$/.test(q.params.code))return s.sendStatus(404);for(const [id,r] of rooms)if(equal(q.params.code,r.code))return s.redirect(302,'/meet.html#'+new URLSearchParams({id,key:r.guest,role:'guest'}));return s.status(404).send('La invitación ha caducado o no existe. Solicita un nuevo enlace.');});
 // --- Global Rooms: código corto (público, con límite por IP). Misma sala/tokens/mesh que Meet; máx 6 personas.
 const shortHits=new Map();
 const shortCount=()=>{let n=0;for(const r of rooms.values())if(r.short)n++;return n};
 const newShortRoom=code=>{const id=token();rooms.set(id,{host:token(),guest:token(),code:randomBytes(16).toString('base64url'),short:code,max:6,expires:Date.now()+ttl,queues:{host:[],guest:[]},seq:0});return id};
 const findShort=code=>{for(const [id,r] of rooms)if(r.short===code)return id;return null};
 app.get('/meet-api/ice',(q,s)=>{s.set('Cache-Control','no-store').json(iceServersFor(env,{id:'g'+randomBytes(3).toString('hex')}))});
 app.post('/meet-api/short',(q,s)=>{
  s.set('Cache-Control','no-store');const ip=q.get('x-forwarded-for')?.split(',')[0]?.trim()||q.ip||'x',now=Date.now();
  for(const [k,v] of shortHits)if(now-v.at>600000)shortHits.delete(k);const h=shortHits.get(ip)||{n:0,at:now};if(h.n>=40)return s.sendStatus(429);h.n++;shortHits.set(ip,h);
  sweep();if(shortCount()>=300)return s.sendStatus(503);
  let code;do{code='';for(let i=0;i<6;i++)code+=SHORT_ALPHABET[randomInt(SHORT_ALPHABET.length)]}while(findShort(code));
  newShortRoom(code);s.json({code});
 });
 // Entrar por código: devuelve la llave de invitado (todas las personas entran como invitado) + ICE.
 // Si la sala caducó o el servidor se reinició, el mismo código válido vuelve a abrir una sala vacía.
 app.post('/meet-api/short/:code',(q,s)=>{
  s.set('Cache-Control','no-store');const code=normalizeShort(q.params.code);if(!code)return s.sendStatus(400);sweep();
  let id=findShort(code);if(!id){if(shortCount()>=300)return s.sendStatus(503);id=newShortRoom(code)}
  const r=rooms.get(id);s.json({id,key:r.guest,code,max:r.max,...iceServersFor(env,{id:'g'+randomBytes(3).toString('hex')})});
 });
 // --- Traducción de respaldo para subtítulos en vivo (cuando el navegador no trae la API Translator). Gratis, sin claves:
 // endpoint público gtx de Google Translate y, si falla, MyMemory. Límite por IP y caché en memoria. Solo texto corto.
 const trCache=new Map(),trHits=new Map();
 app.get('/meet-api/translate',async(q,s)=>{
  s.set('Cache-Control','no-store');const L=/^[a-z]{2}$/;
  const text=String(q.query.q||'').replace(/\s+/g,' ').trim().slice(0,500),from=String(q.query.from||'').slice(0,2),to=String(q.query.to||'').slice(0,2);
  if(!text||!L.test(from)||!L.test(to))return s.sendStatus(400);if(from===to)return s.json({text,provider:'none'});
  const ip=q.get('x-forwarded-for')?.split(',')[0]?.trim()||q.ip||'x',now=Date.now();for(const [k,v] of trHits)if(now-v.at>600000)trHits.delete(k);
  const h=trHits.get(ip)||{n:0,at:now};if(h.n>=400)return s.sendStatus(429);h.n++;trHits.set(ip,h);
  const key=from+'|'+to+'|'+text;if(trCache.has(key))return s.json({text:trCache.get(key),provider:'cache'});
  let out=null,provider=null;
  try{const r=await fetch('https://translate.googleapis.com/translate_a/single?client=gtx&dt=t&sl='+from+'&tl='+to+'&q='+encodeURIComponent(text),{signal:AbortSignal.timeout(6000)});const j=await r.json();out=(j?.[0]||[]).map(x=>x?.[0]||'').join('').trim()||null;provider='gtx'}catch{}
  if(!out)try{const r=await fetch('https://api.mymemory.translated.net/get?q='+encodeURIComponent(text)+'&langpair='+from+'|'+to,{signal:AbortSignal.timeout(6000)});const j=await r.json();out=j?.responseData?.translatedText||null;provider='mymemory'}catch{}
  if(!out)return s.status(502).json({error:'traductor_no_disponible'});
  if(trCache.size>2000)trCache.clear();trCache.set(key,out);s.json({text:out,provider});
 });
 app.use('/meet-api/:id',(q,s,n)=>{
  sweep();s.set('Cache-Control','no-store');
  const r=rooms.get(q.params.id),k=q.get('authorization')?.slice(7);
  if(!r)return s.sendStatus(404);
  const role=equal(k,r.host)?'host':equal(k,r.guest)?'guest':null;
  if(!role)return s.sendStatus(403);
  q.meet={r,role};n();
 });
 // Isolated mesh protocol; legacy one-to-one signaling remains unchanged.
 app.post('/meet-api/:id/mesh/join',(q,s)=>{
  const {r,role}=q.meet;const now=Date.now();
  r.mesh??=new Map();for(const [id,p] of r.mesh)if(now-p.seen>45000)r.mesh.delete(id);
  // Reconnecting host (reload, app update, dropped tab) replaces its previous
  // session instead of being locked out with 409 until the stale entry expires.
  // Safe: reaching here already required the room's host key.
  if(role==='host')for(const [id,p] of r.mesh)if(p.role==='host')r.mesh.delete(id);
  const max=r.max||5,guestMax=r.short?max:max-1;if(r.mesh.size>=max||role==='guest'&&[...r.mesh.values()].filter(p=>p.role==='guest').length>=guestMax)return s.sendStatus(409);
  const id=token(),session=token();r.mesh.set(id,{role,session,seen:now,queue:[],seq:0,guardian:null});
  // Role lets the client show host-only layout controls (class mode / teacher).
  s.json({participant:id,session,role});
 });
 const meshPeer=(q,s,n)=>{const p=q.meet.r.mesh?.get(q.get('x-meet-participant'));if(!p||!equal(q.get('x-meet-session'),p.session)||p.role!==q.meet.role||Date.now()-p.seen>45000)return s.sendStatus(403);p.seen=Date.now();if(q.meet.r.short)q.meet.r.expires=Date.now()+ttl;q.meet.peer=p;n();};
 app.get('/meet-api/:id/mesh',meshPeer,(q,s)=>{
  const {r,peer}=q.meet;const now=Date.now();for(const [id,p] of r.mesh)if(now-p.seen>45000)r.mesh.delete(id);
  const after=Number(q.query.after||0);if(!Number.isSafeInteger(after)||after<0||after>peer.seq)return s.sendStatus(400);
  peer.queue=peer.queue.filter(m=>m.id>after);
  s.json({members:[...r.mesh.keys()],roles:Object.fromEntries([...r.mesh].map(([id,p])=>[id,p.role])),messages:peer.queue,guardian:[...r.mesh].filter(([id,p])=>p.guardian&&now-p.guardian.at<15000&&p.guardian.visible&&!p.guardian.saveData).map(([id,p])=>({id,cap:p.guardian.cap})).sort((a,b)=>b.cap-a.cap)});
 });
 app.post('/meet-api/:id/mesh',meshPeer,(q,s)=>{
  const {r}=q.meet;const {to,type,data}=q.body||{};const from=q.get('x-meet-participant');
  if(type==='leave'){r.mesh.delete(from);return s.json({ok:true});}
  // Layout sync (class mode, teacher, stage): only the host may direct the
  // room's stage; guests apply it. Broadcast to every other participant.
  if(type==='layout'){if(q.meet.role!=='host')return s.sendStatus(403);if(JSON.stringify(data??null).length>2000)return s.sendStatus(400);for(const [id,p] of r.mesh)if(id!==from&&p.queue.length<256)p.queue.push({id:++p.seq,from,role:'host',type,data});return s.json({ok:true});}
  // Participant display name for Connect calls: broadcast to the room.
  if(type==='hello'){const name=String(data?.name||'').slice(0,60);if(!name)return s.sendStatus(400);for(const [id,p] of r.mesh)if(id!==from&&p.queue.length<256)p.queue.push({id:++p.seq,from,type,data:{name}});return s.json({ok:true});}
  if(type==='guardian'){const v=data||{};q.meet.peer.guardian={visible:v.visible===true,saveData:v.saveData===true,cap:Math.max(0,Math.min(750000,Number(v.cap)||0)),at:Date.now()};return s.json({ok:true});}
  const target=r.mesh.get(to);if(!target||to===from||!['offer','answer','ice',...(r.short?['restart']:[])].includes(type)||JSON.stringify(data??null).length>32000)return s.sendStatus(400);
  if(target.queue.length>=256)return s.sendStatus(429);
  target.queue.push({id:++target.seq,from,type,data});s.json({ok:true});
 });
 app.post('/meet-api/:id/signal',(q,s)=>{
  const {r,role}=q.meet, {type,data}=q.body||{};
  if(!['ready','offer','answer','ice','leave'].includes(type))return s.sendStatus(400);
  const queue=r.queues[role==='host'?'guest':'host'];
  if(queue.length>=512)return s.sendStatus(429);
  queue.push({id:++r.seq,type,data});s.json({ok:true});
 });
 app.get('/meet-api/:id/signal',(q,s)=>{
  const {r,role}=q.meet,after=Number(q.query.after||0);
  if(!Number.isSafeInteger(after)||after<0||after>r.seq)return s.sendStatus(400);
  const queue=r.queues[role];
  // Acknowledged signals can be discarded; keep unacknowledged messages for retry.
  while(queue.length&&queue[0].id<=after)queue.shift();
  s.json(queue);
 });
}
