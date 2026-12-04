import {createServer} from 'node:http';
import {randomBytes,timingSafeEqual} from 'node:crypto';
import {createGateway} from './router.mjs';
const html = token => `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>KELO AI Local</title><style>body{font:16px system-ui;background:#111;color:#fff;max-width:720px;margin:40px auto;padding:16px}textarea,button{font:inherit;padding:14px;border-radius:12px}textarea{width:100%;box-sizing:border-box;background:#222;color:white;border:1px solid #555;min-height:120px}button{background:#fff;color:#111;border:0;margin-top:10px}pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#222;padding:16px;border-radius:12px}small{color:#aaa}</style><h1>KELO AI Local</h1><small>Solo en esta computadora. Sin proveedores externos.</small><form><textarea maxlength="4000" required placeholder="Escribe una instrucción..."></textarea><button>Enviar a la IA</button></form><pre role="status">Escribe una instrucción para empezar.</pre><script>const f=document.querySelector('form'),o=document.querySelector('pre'),b=document.querySelector('button');f.addEventListener('submit',async e=>{e.preventDefault();b.disabled=true;o.textContent='Procesando...';try{const r=await fetch('/ask',{method:'POST',headers:{'Content-Type':'application/json','X-Kelo-Token':'${token}'},body:JSON.stringify({prompt:document.querySelector('textarea').value})});const j=await r.json();o.textContent=j.status==='ok'?j.model+'\\n\\n'+j.text:'IA no disponible: '+(j.reason||'Error');}catch{o.textContent='No se pudo conectar.'}finally{b.disabled=false}})</script></html>`;
export function createLocalUI({gateway=createGateway({env:{KELO_OLLAMA_MODEL:process.env.KELO_OLLAMA_MODEL||'smollm2:135m'}})}={}){
 const token=randomBytes(32).toString('hex');
 let busy=false;
 const server=createServer(async(req,res)=>{
  const send=(status,body,type='application/json')=>{res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; form-action 'none'; base-uri 'none'"});res.end(type==='application/json'?JSON.stringify(body):body);};
  const host='127.0.0.1:'+server.address()?.port;
  if(req.headers.host!==host)return send(403,{reason:'invalid_host'});
  if(req.method==='GET'&&req.url==='/')return send(200,html(token),'text/html; charset=utf-8');
  if(req.method!=='POST'||req.url!=='/ask')return send(404,{reason:'not_found'});
  const supplied=req.headers['x-kelo-token'];
  if(req.headers.origin&&req.headers.origin!=='http://'+host||typeof supplied!=='string'||!/^[a-f0-9]{64}$/.test(supplied)||!timingSafeEqual(Buffer.from(supplied),Buffer.from(token)))return send(403,{reason:'forbidden'});
  if(req.headers['content-type']!=='application/json')return send(415,{reason:'invalid_content_type'});
  if(busy)return send(429,{reason:'busy'});
  busy=true;
  try{
    let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>24000){send(413,{reason:'too_large'});return;}}
    const data=JSON.parse(raw);
    if(typeof data.prompt!=='string'||!data.prompt.trim()||data.prompt.length>4000)return send(400,{reason:'invalid_prompt'});
    const result=await gateway.complete({prompt:data.prompt,sensitivity:'private',maxTokens:512});
    return send(result.status==='ok'?200:503,result);
  }catch{return send(400,{reason:'invalid_request_or_unavailable'});}finally{busy=false;}
 });
 return server;
}
