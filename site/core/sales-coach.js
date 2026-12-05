import {readKeloStream} from './kelo-ai-stream.js';
import {mountKeloAI} from './kelo-ai-chat.js';
// CRM coach. Free text never leaves the browser; remote laboratory sends preset IDs only.
export function mountSalesCoach({auth,ensureSession,root=document.getElementById('crmView')}){
 if(!root)return {reset(){}};
 const create=(tag,text)=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=text;return el};
 const button=(text,fn)=>{const b=create('button',text);b.type='button';b.onclick=fn;return b};
 const open=button('✦ Guía IA · KELO',()=>{dialog.showModal();void refresh()});open.className='primary';open.style.margin='8px 0';
 root.prepend(open);
 const home=document.getElementById('homeView');if(home){const b=button('✦ Abrir guía de ventas IA',()=>open.click());b.className='office-demo-entry';b.style.cssText='display:block;width:100%;margin:12px 0';const slot=document.getElementById('homeMore');if(slot)slot.prepend(b);else home.prepend(b)}
 const general=mountKeloAI({auth,api});
 const dialog=create('dialog');dialog.setAttribute('aria-label','KELO Sales Coach');dialog.style.cssText='width:min(92vw,620px);max-height:88dvh;overflow:auto;border:1px solid #d1d5db;border-radius:20px;padding:16px;box-sizing:border-box';
 const title=create('h2','KELO Sales Coach');const bar=create('div');bar.style.cssText='display:flex;justify-content:space-between;align-items:center;gap:10px';bar.append(title,button('Cerrar',()=>dialog.close()));
 const description=create('p','Guía de ventas. El laboratorio remoto solo usa ejemplos ficticios. Tu texto libre se procesa en este dispositivo.');
 const state=create('p','Selecciona un modo.');state.setAttribute('role','status');
 const log=create('div');log.setAttribute('role','log');log.style.cssText='max-height:34dvh;overflow:auto;display:grid;gap:8px;margin:12px 0';
 const select=create('select');select.setAttribute('aria-label','Motor de inteligencia artificial');
 const option=(id,label)=>{const o=create('option',label);o.value=id;select.append(o)};
 option('auto','Automático · laboratorio remoto');for(const [id,name] of [['cloudflare','Cloudflare'],['groq','Groq'],['gemini','Gemini'],['sambanova','SambaNova'],['cohere','Cohere'],['nvidia','NVIDIA NIM'],['ibm','IBM watsonx'],['horde','AI Horde']])option(id,name);
 const list=create('p');list.style.fontSize='.85rem';
 const quick=create('div');quick.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:8px';
 const presets={price:'Resolver objeción de precio',followup:'Preparar seguimiento',appointment:'Organizar cita',practice:'Practicar negociación'};
 let epoch=0,worker=null,busy=false,history=[],timer=null;
 function append(text,role){const p=create('p',text);p.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;padding:10px;border-radius:12px;margin:0;background:'+(role==='user'?'#e0f2fe;color:#123':'#f1f5f9;color:#123');log.append(p);while(log.children.length>20)log.firstChild.remove();log.scrollTop=log.scrollHeight;}
 function setBusy(value){busy=value;for(const b of quick.querySelectorAll('button'))b.disabled=value;send.disabled=value;select.disabled=value}
 async function api(path,body,signal,onDelta){await ensureSession();if(!auth.token())throw Error('Inicia sesión');const res=await fetch('https://kelo-software-inbox.onrender.com/coach-api/'+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+auth.token(),'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{}),signal:signal?AbortSignal.any([signal,AbortSignal.timeout(65000)]):AbortSignal.timeout(65000),cache:'no-store'});if(onDelta)return readKeloStream(res,onDelta,signal);const data=await res.json().catch(()=>({}));if(!res.ok)throw Error(data.error||'Servidor no disponible ('+res.status+')');return data}
 async function refresh(){const e=epoch;try{const d=await api('status');if(e!==epoch)return;list.textContent=d.providers.map(p=>p.id+': '+(p.configured?(p.cooldown?'en pausa':'configurado · '+p.remaining+' pruebas'):'pendiente')).join(' | ');}catch{if(e===epoch)list.textContent='Servidor remoto no disponible; el modo local sigue disponible.'}}
 async function remote(preset){if(busy)return;const e=epoch;append(presets[preset],'user');setBusy(true);state.textContent='Consultando proveedor…';try{const d=await api('chat',{preset,provider:select.value});if(e!==epoch)return;append(d.text,'assistant');state.textContent=d.mode==='cloud-demo'?d.provider+' · '+d.model+' · '+d.latencyMs+' ms':d.notice||'Guía por reglas';}catch(err){if(e===epoch)state.textContent=err.message;}finally{if(e===epoch){setBusy(false);void refresh()}}}
 for(const [id,label] of Object.entries(presets))quick.append(button(label,()=>remote(id)));
 const form=create('form');const input=create('textarea');input.placeholder='Escribe tu pregunta para la IA local…';input.setAttribute('aria-label','Pregunta privada para el modelo local');input.maxLength=1200;input.rows=3;input.required=true;input.style.width='100%';
 const send=create('button','Enviar a IA local');send.type='submit';const stop=button('Detener / limpiar',()=>reset(false));form.append(input,send,stop);
 function reset(close=true){epoch++;clearTimeout(timer);worker?.terminate();worker=null;history=[];log.replaceChildren();input.value='';setBusy(false);state.textContent='Conversación limpiada.';if(close&&dialog.open)dialog.close()}
 form.onsubmit=e=>{e.preventDefault();const text=input.value.trim();if(!text||busy)return;const current=epoch;append(text,'user');input.value='';setBusy(true);state.textContent='Iniciando modelo local…';try{if(!worker)worker=new Worker(new URL('../ai/model-worker.js',import.meta.url),{type:'module'});worker.onmessage=({data})=>{if(current!==epoch)return;if(data.type==='status'){state.textContent=data.text;return;}clearTimeout(timer);if(data.type==='result'){append(data.text,'assistant');history=[...history,{role:'user',content:text},{role:'assistant',content:data.text}].slice(-6);state.textContent='SmolLM2 · respuesta local experimental';}else state.textContent='Error de IA local: '+String(data.text||'desconocido').slice(0,160);setBusy(false)};worker.onerror=()=>{if(current!==epoch)return;clearTimeout(timer);worker?.terminate();worker=null;state.textContent='No se pudo iniciar el motor local.';setBusy(false)};worker.postMessage({messages:[...history,{role:'user',content:text}].slice(-7)});timer=setTimeout(()=>{if(current===epoch){worker?.terminate();worker=null;setBusy(false);state.textContent='Tiempo agotado en el modelo local.'}},240000);}catch{setBusy(false);state.textContent='Este navegador no admite el motor local.'}};
 dialog.append(bar,description,select,list,quick,log,form,state);document.body.append(dialog);
 dialog.addEventListener('close',()=>reset(false));
 return {reset(){reset();general.reset()}};
}
