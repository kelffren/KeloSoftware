// Owner-bound outbound creative worker. No remote shell, arbitrary URLs or paths.
import {createHash,timingSafeEqual,randomUUID} from 'node:crypto';
const MAX_BYTES=2*1024*1024, CHUNK=16*1024, TTL=15*60*1000, LEASE=120000;
const bad=(message,status=400)=>Object.assign(Error(message),{status});
const bounded=(v,n)=>typeof v==='string'&&v.trim()&&v.length<=n;
const specs=Object.freeze({
 poster_png:{name:'Pillow · Imagen PNG',example:{title:'KELO DIAMONDS',subtitle:'Brilla con confianza'},type:'image/png',ext:'png'},
 image_video:{name:'FFmpeg · Vídeo MP4',example:{image:'',seconds:5},type:'video/mp4',ext:'mp4'},
 poster_pdf:{name:'Pillow · Folleto PDF',example:{title:'KELO DIAMONDS',subtitle:'Brilla con confianza'},type:'application/pdf',ext:'pdf'},
 promo_video:{name:'Pillow + FFmpeg · Reel vertical',example:{title:'KELO DIAMONDS',subtitle:'Brilla con confianza',seconds:5},type:'video/mp4',ext:'mp4'},
 render_card:{name:'Playwright · Tarjeta PNG',example:{title:'KELO',text:'Una empresa en tu teléfono'},type:'image/png',ext:'png'}
});
const same=(a,b)=>typeof a==='string'&&typeof b==='string'&&a===b;
const fileName=/^kelo-[a-f0-9]{12}\.(png|mp4|pdf)$/;
function validOutput(bytes,type){
 return type==='application/pdf'?bytes.length>16&&bytes.subarray(0,5).toString()==='%PDF-'&&bytes.subarray(-32).toString().includes('%%EOF'):type==='image/png'?bytes.length>24&&bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):type==='video/mp4'&&bytes.length>16&&bytes.subarray(4,8).toString()==='ftyp';
}
export function createToolBridge({now=Date.now,uuid=randomUUID}={}){
 let seen=-Infinity, capabilities=[], installation=null;const jobs=new Map();
 function cleanup(){
  const t=now();for(const [id,j] of jobs){
   if(t-j.createdAt>TTL){jobs.delete(id);continue}
   if(['queued','running'].includes(j.status)&&t>j.deadline){j.status='expired';j.chunks=[];j.bytes=0}
  }
 }
 function online(){return now()-seen<25000}
 function summary(j){return {id:j.id,tool:j.tool,status:j.status,createdAt:j.createdAt,filename:j.filename||null,mime:j.mime||null,error:j.error||null}}
 function state(){cleanup();return {online:online(),tools:online()?capabilities.map(id=>({id,...specs[id]})):[],jobs:[...jobs.values()].reverse().map(summary)}}
 function argsFor(tool,args){
  if(!args||typeof args!=='object'||Array.isArray(args))throw bad('Argumentos inválidos');
  if(['poster_png','poster_pdf','promo_video'].includes(tool)&&bounded(args.title,44)&&bounded(args.subtitle,72)){const text={title:args.title.trim(),subtitle:args.subtitle.trim()};if(tool!=='promo_video')return text;if(Number.isInteger(args.seconds)&&args.seconds>=1&&args.seconds<=10)return {...text,seconds:args.seconds};}
  if(tool==='render_card'&&bounded(args.title,100)&&bounded(args.text,1000))return {title:args.title.trim(),text:args.text.trim()};
  if(tool==='image_video'&&typeof args.image==='string'&&fileName.test(args.image)&&args.image.endsWith('.png')&&Number.isInteger(args.seconds)&&args.seconds>=1&&args.seconds<=15&&[...jobs.values()].some(j=>j.status==='completed'&&j.installation===installation&&j.filename===args.image&&j.mime==='image/png'))return {image:args.image,seconds:args.seconds};
  throw bad(tool==='image_video'?'Argumentos inválidos; usa una imagen generada por este equipo':'Argumentos inválidos; revisa texto y duración');
 }
 function enqueue(body){
  cleanup();if(body?.consent!==true)throw bad('Confirma la ejecución en tu computadora');
  if(!Object.hasOwn(specs,body.tool)||!online()||!capabilities.includes(body.tool))throw bad('Herramienta no disponible en tu computadora',409);
  if([...jobs.values()].filter(j=>['queued','running'].includes(j.status)).length>=4)throw bad('Cola llena',429);
  const args=argsFor(body.tool,body.args);
  // Bounded memory: retain at most 8 jobs, including outputs.
  while(jobs.size>=8){const old=[...jobs.values()].find(j=>!['queued','running'].includes(j.status));if(!old)throw bad('Cola llena',429);jobs.delete(old.id)}
  const j={id:uuid(),tool:body.tool,args,status:'queued',createdAt:now(),deadline:now()+LEASE,installation,chunks:[],bytes:0};jobs.set(j.id,j);return summary(j)
 }
 function cancel(id){
  cleanup();const j=jobs.get(id);
  if(!j||j.status!=='queued')throw bad('Solo se pueden cancelar trabajos en cola',409);
  j.status='cancelled';return summary(j)
 }
 function heartbeat(body){
  cleanup();if(typeof body?.installation!=='string'||!/^[a-f0-9]{32}$/.test(body.installation)||!Array.isArray(body.tools)||body.tools.length>8||body.tools.some(t=>!Object.hasOwn(specs,t)))throw bad('Agente inválido');
  if((online()||[...jobs.values()].some(j=>j.status==='running'))&&installation!==body.installation)throw bad('Otro equipo conectado',409);
  installation=body.installation;seen=now();capabilities=[...new Set(body.tools)];
  if([...jobs.values()].some(j=>j.status==='running'))return {job:null};
  const j=[...jobs.values()].find(j=>j.status==='queued'&&j.installation===installation&&capabilities.includes(j.tool));if(!j)return {job:null};
  j.status='running';j.deadline=now()+LEASE;
  return {job:{id:j.id,tool:j.tool,args:j.args,expiresAt:j.deadline}}
 }
 function active(body){cleanup();const j=jobs.get(body?.id);if(!j||j.status!=='running'||!same(j.installation,body.installation))throw bad('Trabajo vencido o desconocido',409);return j}
 function upload(body){
  const j=active(body);
  if(typeof body.data!=='string'||body.data.length>Math.ceil(CHUNK/3)*4||!/^[A-Za-z0-9+/]+={0,2}$/.test(body.data))throw bad('Fragmento inválido');
  const b=Buffer.from(body.data,'base64');if(b.length>CHUNK||b.toString('base64')!==body.data)throw bad('Fragmento inválido');
  if(Number.isInteger(body.index)&&body.index>=0&&body.index<j.chunks.length){
   if(j.chunks[body.index].equals(b))return {next:body.index+1};
   throw bad('Fragmento repetido con contenido distinto',409)
  }
  if(!Number.isInteger(body.index)||body.index!==j.chunks.length||j.bytes+b.length>MAX_BYTES||j.chunks.length>=Math.ceil(MAX_BYTES/CHUNK)||(j.chunks.length&&j.chunks.at(-1).length!==CHUNK))throw bad('Fragmento fuera de secuencia o límite');
  j.chunks.push(b);j.bytes+=b.length;seen=now();return {next:j.chunks.length}
 }
 function finish(body){
  cleanup();const previous=jobs.get(body?.id);
  if(previous&&same(previous.installation,body.installation)){
   if(previous.status==='completed'&&body.ok===true&&body.filename===previous.filename&&body.sha256===previous.sha256)return summary(previous);
   if(previous.status==='failed'&&body.ok!==true)return summary(previous)
  }
  const j=active(body);
  if(body.ok!==true){j.status='failed';j.error='La herramienta local no pudo completar el trabajo';j.chunks=[];j.bytes=0;return summary(j)}
  const s=specs[j.tool],bytes=Buffer.concat(j.chunks);if(typeof body.filename!=='string'||!fileName.test(body.filename)||!body.filename.endsWith('.'+s.ext)||typeof body.sha256!=='string'||createHash('sha256').update(bytes).digest('hex')!==body.sha256||!validOutput(bytes,s.type))throw bad('Archivo incompleto o inválido');
  j.status='completed';j.sha256=body.sha256;seen=now();j.filename=body.filename;j.mime=s.type;j.bytes=bytes.length;j.data=bytes;j.chunks=[];return summary(j)
 }
 function instruction(){const s=state();if(!s.online)return '';const allowed=s.tools.map(t=>t.id);const images=s.jobs.filter(j=>j.status==='completed'&&j.mime==='image/png').map(j=>j.filename);const contracts={poster_png:'poster_png {title max44, subtitle max72}',poster_pdf:'poster_pdf {title max44, subtitle max72}',promo_video:'promo_video {title max44, subtitle max72,seconds (1-10)}',render_card:'render_card {title max100,text max1000}',image_video:'image_video {image (nombre PNG generado),seconds (1-15)}'};return ' Computadora conectada; además puedes elegir '+allowed.map(id=>contracts[id]).join('; ')+'. PNG disponibles: '+JSON.stringify(images)+'. No inventes nombres; usa promo_video cuando el usuario pide un reel de texto, poster_pdf para folleto PDF y poster_png para imágenes.'}
 function result(id){cleanup();const j=jobs.get(id);if(!j||j.status!=='completed')throw bad('Resultado no disponible',404);return {name:j.filename,type:j.mime,base64:j.data.toString('base64')}}
 return {state,enqueue,cancel,heartbeat,upload,finish,result,instruction};
}
export function mountToolBridge(app,{ownerId,agentHash,lookupUser,bridge=createToolBridge()}){
 const configured=Boolean(ownerId)&&/^[a-f0-9]{64}$/.test(agentHash||'');
 const owner=async(q,s,n)=>{s.set('Cache-Control','no-store');const token=q.get('authorization')?.match(/^Bearer (\S+)$/)?.[1];if(!token)return s.sendStatus(401);try{const u=await lookupUser(token);if(!u?.id)return s.sendStatus(401);if(!configured||u.id!==ownerId||u.app_metadata?.kelo_admin!==true)return s.sendStatus(403);n()}catch{return s.sendStatus(503)}};
 const device=(q,s,n)=>{s.set('Cache-Control','no-store');const token=q.get('authorization')?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];if(!configured||!token||!timingSafeEqual(createHash('sha256').update(token).digest(),Buffer.from(agentHash,'hex')))return s.sendStatus(401);n()};
 const handle=fn=>(q,s)=>{try{s.json(fn(q.body))}catch(e){s.status(e.status||500).json({error:e.status?e.message:'Motor no disponible'})}};
 app.get('/coach-api/local-tools',owner,handle(()=>bridge.state()));
 app.post('/coach-api/local-tools-job',owner,handle(b=>bridge.enqueue(b)));
 app.post('/coach-api/local-tools-cancel',owner,handle(b=>bridge.cancel(b?.id)));
 app.post('/coach-api/local-tools-result',owner,handle(b=>bridge.result(b?.id)));
 app.post('/computer-api/tools/poll',device,handle(b=>bridge.heartbeat(b)));
 app.post('/computer-api/tools/chunk',device,handle(b=>bridge.upload(b)));
 app.post('/computer-api/tools/finish',device,handle(b=>bridge.finish(b)));
 return bridge;
}
