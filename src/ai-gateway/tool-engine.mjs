// KELO Tool Engine: bounded local tools and opt-in MCP stdio connectors.
import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline';
const error=(message,status=400)=>Object.assign(Error(message),{status});
const str=(x,max)=>typeof x==='string'&&x.trim()&&x.length<=max?x.trim():null;
const xml=x=>x.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
export const TECHNOLOGIES=Object.freeze([
 ['playwright','Playwright','Capturas web'],['ffmpeg','FFmpeg','Vídeo'],['opencut','OpenCut','Edición audiovisual'],
 ['pillow','Pillow','Diseños PNG'],['node-red','Node-RED','Automatización'],['github','GitHub MCP','Repositorios'],
 ['pyautogui','PyAutoGUI','Escritorio local'],['openvoice','OpenVoice','Voz autorizada'],['docling','Docling','Documentos'],['comfyui','ComfyUI','Imágenes IA']
]);
const native=[
 {id:'poster',name:'Diseño promocional SVG',description:'Genera un diseño cuadrado descargable.',example:{title:'KELO DIAMONDS',subtitle:'Brilla con confianza',brand:'KELO',theme:'gold'}},
 {id:'document',name:'Documento de texto',description:'Crea un archivo Markdown descargable.',example:{title:'Plan de campaña',content:'Contenido del documento'}}
];
export function executeNative(id,args){
 if(!args||typeof args!=='object'||Array.isArray(args))throw error('Argumentos inválidos');
 if(id==='document'){
  const title=str(args.title,100),content=str(args.content,12000);if(!title||!content)throw error('Título y contenido requeridos');
  return {text:'Documento generado.',artifact:{name:'kelo-documento.md',type:'text/markdown',content:'# '+title+'\n\n'+content+'\n'}};
 }
 if(id==='poster'){
  const title=str(args.title,48),subtitle=str(args.subtitle,72),brand=str(args.brand,30);if(!title||!subtitle||!brand)throw error('Título, subtítulo y marca requeridos');
  const themes={gold:['#15110e','#e2bc77'],blue:['#112542','#9ed9fa'],light:['#f5eee3','#493018']};const [bg,fg]=Object.hasOwn(themes,args.theme)?themes[args.theme]:themes.gold;
  const size=Math.min(84,Math.floor(880/Math.max(10,[...title].length)*1.5));
  const content='<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080"><rect width="1080" height="1080" fill="'+bg+'"/><rect x="54" y="54" width="972" height="972" rx="28" fill="none" stroke="'+fg+'" stroke-width="2"/><path d="M540 190 640 290 540 390 440 290Z" fill="none" stroke="'+fg+'" stroke-width="4"/><g fill="'+fg+'" text-anchor="middle" font-family="Arial,sans-serif"><text x="540" y="560" font-size="'+size+'" font-weight="bold">'+xml(title)+'</text><text x="540" y="640" font-size="27">'+xml(subtitle)+'</text><text x="540" y="940" font-size="25" letter-spacing="5">'+xml(brand)+'</text></g></svg>';
  return {text:'Diseño SVG de 1080 × 1080 generado.',artifact:{name:'kelo-promocion.svg',type:'image/svg+xml',content}};
 }
 throw error('Herramienta desconocida');
}
export const PLAN_INSTRUCTION='Modo herramientas KELO: devuelve únicamente JSON válido sin Markdown, con tool y args. Herramientas disponibles: poster {title (máx 48),subtitle (máx 72),brand (máx 30),theme: gold|blue|light}; document {title (máx 100),content}. Si el pedido no encaja, devuelve {"tool":"none","message":"explica qué falta"}. No inventes acciones ejecutadas. El servidor ejecutará exclusivamente herramientas autorizadas.';
export function executePlan(text,bridge=null){
 let plan;try{plan=JSON.parse(text.trim().replace(/^\x60\x60\x60(?:json)?\s*/i,'').replace(/\s*\x60\x60\x60$/,''))}catch{throw error('El modelo no devolvió un plan válido; no se ejecutó nada',502)}
 if(plan?.tool==='none')return {text:str(plan.message,2000)||'No hay herramienta compatible.'};
 if(bridge&&['poster_png','image_video','render_card','poster_pdf','promo_video'].includes(plan?.tool)){const job=bridge.enqueue({tool:plan.tool,args:plan.args,consent:true});return {text:'Trabajo enviado a tu computadora. Puedes consultar el estado y descargar el resultado en Herramientas.',job};}
 return executeNative(plan?.tool,plan?.args);
}
function configs(env){
 let all;try{all=JSON.parse(env.KELO_TOOL_MCP_CONFIG||'{}')}catch{return {}}
 if(!all||typeof all!=='object'||Array.isArray(all))return {};
 return Object.fromEntries(TECHNOLOGIES.flatMap(([id])=>{const c=all[id];return c&&typeof c.command==='string'&&c.command&&Array.isArray(c.args)&&c.args.every(x=>typeof x==='string')&&Array.isArray(c.allow)&&c.allow.length&&c.allow.every(x=>typeof x==='string'&&/^[\w.-]{1,100}$/.test(x))?[[id,c]]:[]}));
}
export async function mcpRequest(config,method,params={},env=process.env){
 // Only deployment-owned configuration chooses executables. No shell/client commands.
 const baseEnv=Object.fromEntries(['PATH','Path','SYSTEMROOT','SystemRoot','WINDIR','HOME','USERPROFILE','TEMP','TMP','LANG','LOCALAPPDATA'].filter(k=>typeof env[k]==='string').map(k=>[k,env[k]]));
 for(const k of config.envKeys||[])if(typeof k==='string'&&/^KELO_TOOL_|^GITHUB_PERSONAL_ACCESS_TOKEN$/.test(k)&&typeof env[k]==='string')baseEnv[k]=env[k];
 const child=spawn(config.command,config.args,{shell:false,windowsHide:true,stdio:['pipe','pipe','ignore'],env:baseEnv});
 const reader=createInterface({input:child.stdout});let id=0,total=0;const pending=new Map();
 function fail(e){for(const v of pending.values())v.reject(e);pending.clear()}
 child.on('error',()=>fail(error('Conector no instalado o no disponible',503)));child.on('exit',()=>fail(error('Conector cerrado',503)));child.stdin.on('error',()=>fail(error('Conector no disponible',503)));
 reader.on('line',line=>{total+=Buffer.byteLength(line);if(total>262144){fail(error('Respuesta del conector demasiado grande',502));child.kill();return}let v;try{v=JSON.parse(line)}catch{return}const p=pending.get(v.id);if(!p)return;pending.delete(v.id);v.error?p.reject(error('El conector rechazó la operación',502)):p.resolve(v.result)});
 const send=(m,p)=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,{resolve,reject});child.stdin.write(JSON.stringify({jsonrpc:'2.0',id:n,method:m,params:p})+'\n')});
 const timer=setTimeout(()=>{fail(error('Tiempo de herramienta agotado',503));child.kill()},45000);
 try{
  const init=await send('initialize',{protocolVersion:'2024-11-05',capabilities:{},clientInfo:{name:'KELO',version:'1.0'}});
  if(!init?.capabilities?.tools)throw error('El conector no ofrece herramientas',503);
  child.stdin.write(JSON.stringify({jsonrpc:'2.0',method:'notifications/initialized'})+'\n');
  if(method==='tools/call'){
   const list=await send('tools/list',{});if(!list?.tools?.some(t=>t.name===params.name))throw error('Herramienta no anunciada por el conector',503);
  }
  return await send(method,params);
 }finally{clearTimeout(timer);reader.close();child.stdin.end();child.kill()}
}
export function createToolEngine({env=process.env,request=mcpRequest}={}){
 const conf=configs(env);let running=false;
 function catalog(){return {native,connectors:TECHNOLOGIES.map(([id,name,description])=>({id,name,description,configured:!!conf[id],allowed:conf[id]?.allow||[]}))}}
 async function run(body){
  if(body?.consent!==true)throw error('Confirma la ejecución de la herramienta');
  if(native.some(t=>t.id===body.tool))return executeNative(body.tool,body.args);
  if(!Object.hasOwn(conf,body.tool))throw error('Conector pendiente de instalación/configuración',503);
  const c=conf[body.tool];if(!c.allow.includes(body.name))throw error('Operación no autorizada');
  const args=body.args;if(!args||typeof args!=='object'||Array.isArray(args)||JSON.stringify(args).length>12000)throw error('Argumentos inválidos');
  if(running)throw error('Otra herramienta está en ejecución',429);running=true;
  try{const result=await request(c,'tools/call',{name:body.name,arguments:args},env);
   if(result?.isError)throw error('La herramienta informó un error',502);
   const output=(result?.content||[]).filter(v=>v.type==='text').map(v=>v.text).join('\n').slice(0,16000);
   return {text:output||'Operación finalizada; el conector no devolvió texto.',connector:body.tool};
  }finally{running=false}
 }
 return {catalog,run};
}
